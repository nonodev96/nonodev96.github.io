import * as THREE from 'three';

import { COLORS } from '../quantum/three-kit';

/** Medio lado del terreno en unidades de la escena. */
export const HALF = 1.6;
/** Puntos por lado en los que se calcula la respuesta del modelo. */
const N = 88;
/** Divisiones de la malla que deforma la GPU. */
const SEGMENTS = 120;
const RIPPLES = 10;
const RIPPLE_LIFE = 1.5;
/** Cuánto se retrasa el cambio en el punto más alejado del origen de la onda. */
const LAG = 0.9;

export interface TerrainPoint {
  /** Altura: lo seguro que está el modelo. */
  height: number;
  /** Peso de las dos primeras clases; el resto es de la tercera. */
  a: number;
  b: number;
  /** Cantidad de color, de 0 (no sabe nada) a 1. */
  ink: number;
}

export type Surface = (x: number, y: number) => TerrainPoint;

/** Lleva un punto (x, y) entre -1 y 1, con su altura, a la escena. */
export const place = (x: number, y: number, h = 0) =>
  new THREE.Vector3(x * HALF, h, -y * HALF);

/** Funciones GLSL que comparten el vertex y el fragment shader. */
const FIELD = /* glsl */ `
  uniform sampler2D uFrom;
  uniform sampler2D uTo;
  uniform float uMix;
  uniform vec2 uOrigin;
  uniform vec4 uRipples[${RIPPLES}];
  uniform int uRippleCount;

  // El cambio se extiende como una onda desde uOrigin.
  float wave(vec2 p) {
    float lag = ${LAG} * distance(p, uOrigin) / 2.83;
    return smoothstep(0.0, 1.0, clamp(uMix * (1.0 + ${LAG}) - lag, 0.0, 1.0));
  }

  // x: altura, y y z: pesos de las clases, w: cantidad de color.
  vec4 field(vec2 p) {
    vec2 uv = (p * 0.5 + 0.5) * ${((N - 1) / N).toFixed(6)} + ${(0.5 / N).toFixed(6)};
    return mix(texture2D(uFrom, uv), texture2D(uTo, uv), wave(p));
  }

  // Ondas que dejan los impactos: (x, y, segundos, fuerza).
  float ripples(vec2 p) {
    float h = 0.0;
    for (int i = 0; i < ${RIPPLES}; i++) {
      if (i >= uRippleCount) break;
      vec4 r = uRipples[i];
      float d = (distance(p, r.xy) - 0.55 * r.z) * 11.0;
      h += r.w * exp(-d * d) * exp(-2.6 * r.z);
    }
    return h;
  }

  float height(vec2 p) { return field(p).x + ripples(p); }
`;

const VERTEX = /* glsl */ `
  ${FIELD}
  varying vec2 vPoint;
  varying vec3 vView;

  void main() {
    vPoint = position.xy;
    vec3 p = vec3(position.x * ${HALF.toFixed(2)}, height(position.xy), -position.y * ${HALF.toFixed(2)});
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vView = -view.xyz;
    gl_Position = projectionMatrix * view;
  }
`;

const FRAGMENT = /* glsl */ `
  ${FIELD}
  uniform vec3 uColors[3];
  uniform vec3 uPaper;
  uniform vec3 uInk;
  uniform float uBoundary;
  uniform vec3 uReach;   // centro y radio de lo que se puede alcanzar
  uniform float uLevel;  // altura marcada con una línea
  uniform vec3 uLevelColor;
  uniform vec3 uProbe;   // punto señalado y si está activo
  uniform vec3 uShadow;  // sombra de la bola: punto y altura sobre el suelo
  uniform mat3 normalMatrix;
  varying vec2 vPoint;
  varying vec3 vView;

  // Línea de grosor constante en pantalla donde v pasa por cero.
  float line(float v, float width) {
    float w = max(fwidth(v), 1e-5);
    return 1.0 - smoothstep(width - 0.5, width + 0.5, abs(v) / w);
  }

  // Curvas de nivel; se apagan donde el terreno es llano.
  float contour(float h, float every, float width) {
    float v = h / every;
    float w = fwidth(v);
    float d = abs(fract(v - 0.5) - 0.5) / max(w, 1e-5);
    float fade = smoothstep(0.004, 0.03, w) * (1.0 - smoothstep(0.35, 0.8, w));
    return (1.0 - smoothstep(width - 0.5, width + 0.5, d)) * fade;
  }

  void main() {
    vec4 f = field(vPoint);
    float h = f.x + ripples(vPoint);
    vec3 weight = vec3(f.y, f.z, max(0.0, 1.0 - f.y - f.z));
    float top = max(weight.x, max(weight.y, weight.z));
    float low = min(weight.x, min(weight.y, weight.z));
    float margin = top - (1.0 - top - low);

    // Normal a partir de la pendiente, sin recalcular la malla en la CPU.
    float e = ${(2 / N).toFixed(5)};
    float dx = height(vPoint + vec2(e, 0.0)) - height(vPoint - vec2(e, 0.0));
    float dy = height(vPoint + vec2(0.0, e)) - height(vPoint - vec2(0.0, e));
    vec3 n = normalize(vec3(-dx, 2.0 * e * ${HALF.toFixed(2)}, dy));
    vec3 eye = normalize(vView);
    vec3 facing = normalize(normalMatrix * n);
    float light = dot(n, normalize(vec3(-0.55, 0.75, 0.3)));

    vec3 tint = uColors[0] * weight.x + uColors[1] * weight.y + uColors[2] * weight.z;
    float ink = clamp(f.w, 0.0, 1.0);

    // Fuera del alcance del atacante el relieve se queda en papel.
    float away = distance(vPoint, uReach.xy) - uReach.z;
    float outside = uReach.z > 0.0 ? smoothstep(-0.01, 0.02, away) : 0.0;
    vec3 color = mix(uPaper, tint, 0.92 * ink * (1.0 - 0.6 * outside));

    color *= mix(0.62, 1.12, smoothstep(-0.1, 1.0, light));
    float rim = pow(1.0 - clamp(abs(dot(facing, eye)), 0.0, 1.0), 3.0);
    color = mix(color, uPaper, 0.45 * rim);

    float lines = max(0.2 * contour(h, 0.05, 0.6), 0.42 * contour(h, 0.25, 0.8));
    // Mientras el modelo no sabe nada, el terreno es una hoja cuadriculada.
    vec2 cell = abs(fract(vPoint * 5.0 - 0.5) - 0.5) / fwidth(vPoint * 5.0);
    float grid = 1.0 - smoothstep(0.0, 1.0, min(cell.x, cell.y));
    lines = max(lines, 0.3 * uBoundary * grid * (1.0 - smoothstep(0.0, 0.25, ink)));
    color = mix(color, uInk, lines);
    color = mix(color, uInk, 0.9 * uBoundary * line(margin, 1.1) * smoothstep(0.0, 0.05, abs(1.0 - top)));
    if (uLevel > 0.0) color = mix(color, uLevelColor, line(h - uLevel, 1.3));

    // Anillo de trazos: hasta dónde puede cambiar la entrada.
    if (uReach.z > 0.0) {
      vec2 q = vPoint - uReach.xy;
      float dash = step(0.38, fract(atan(q.y, q.x) * 9.0 * max(uReach.z, 0.3)));
      color = mix(color, uInk, 0.85 * dash * line(away, 0.9));
    }

    float shade = distance(vPoint, uShadow.xy) / (0.05 + 0.1 * uShadow.z);
    color *= 1.0 - 0.5 * exp(-shade * shade) / (1.0 + 3.0 * uShadow.z);
    float probe = line(distance(vPoint, uProbe.xy) - 0.055, 0.9);
    color = mix(color, uInk, probe * uProbe.z);

    // El borde se deshace: primero el color y al final las curvas de nivel.
    vec2 a = abs(vPoint);
    float edge = pow(pow(a.x, 6.0) + pow(a.y, 6.0), 1.0 / 6.0);
    float alpha = 1.0 - smoothstep(0.86, 1.0, edge + 0.05 * (0.5 - lines));
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

const ease = (k: number) => k * k * (3 - 2 * k);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function dataTexture(): THREE.DataTexture {
  // Media precisión: se interpola en cualquier móvil con WebGL 2.
  const texture = new THREE.DataTexture(
    new Uint16Array(N * N * 4),
    N,
    N,
    THREE.RGBAFormat,
    THREE.HalfFloatType
  );
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

export interface TerrainOptions {
  /** Color de cada clase. */
  colors: [number, number, number?];
  /** Marca la línea en la que el modelo cambia de respuesta. */
  boundary?: boolean;
  /** Altura que se marca con una línea azul. */
  level?: number;
}

/**
 * Lo que responde un modelo ante cada entrada posible, como un relieve
 * topográfico: el color es la respuesta y la altura, la seguridad con que la
 * da. La CPU calcula la respuesta una vez por cambio; la GPU hace el resto.
 */
export class Terrain {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  readonly colors: THREE.Color[];
  private readonly textures = [dataTexture(), dataTexture()];
  private from = new Float32Array(N * N * 4);
  private to = new Float32Array(N * N * 4);
  private k = 1;
  private seconds = 0;
  private origin: [number, number] = [0, 0];
  private hits: THREE.Vector4[] = [];

  constructor(options: TerrainOptions, surface: Surface) {
    const [a, b, c = COLORS.ink] = options.colors;
    this.colors = [a, b, c].map((v) => new THREE.Color(v));
    const geometry = new THREE.PlaneGeometry(2, 2, SEGMENTS, SEGMENTS);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: THREE.DoubleSide,
      transparent: true,
      uniforms: {
        uFrom: { value: this.textures[0] },
        uTo: { value: this.textures[1] },
        uMix: { value: 1 },
        uOrigin: { value: new THREE.Vector2() },
        uRipples: {
          value: Array.from({ length: RIPPLES }, () => new THREE.Vector4())
        },
        uRippleCount: { value: 0 },
        uColors: { value: this.colors },
        uPaper: { value: new THREE.Color(0xf7f3ea) },
        uInk: { value: new THREE.Color(COLORS.ink) },
        uBoundary: { value: options.boundary ? 1 : 0 },
        uReach: { value: new THREE.Vector3() },
        uLevel: { value: options.level ?? 0 },
        uLevelColor: { value: new THREE.Color(COLORS.blue) },
        uProbe: { value: new THREE.Vector3() },
        uShadow: { value: new THREE.Vector3(9, 9, 0) }
      }
    });
    this.mesh = new THREE.Mesh(geometry, material);
    // La malla se deforma en la GPU: su caja no sirve para descartarla.
    this.mesh.frustumCulled = false;
    material.addEventListener('dispose', () => {
      for (const texture of this.textures) texture.dispose();
    });
    // Empieza como una hoja en blanco y se levanta al aparecer.
    this.fill(this.from, surface);
    for (let i = 0; i < this.from.length; i += 4) {
      this.from[i] = 0;
      this.from[i + 3] = 0;
    }
    this.fill(this.to, surface);
    this.upload();
  }

  /** Cambia la forma del terreno: la onda sale de `origin`. */
  change(surface: Surface, seconds: number, origin: [number, number]): void {
    this.settle();
    this.fill(this.to, surface);
    this.start(seconds, origin);
  }

  /** Repite la aparición desde la hoja en blanco. */
  start(seconds: number, origin: [number, number] = [0, 0]): void {
    this.seconds = seconds;
    this.origin = origin;
    this.k = seconds > 0 ? 0 : 1;
    this.upload();
  }

  /** Onda que deja un impacto en (x, y). */
  ripple(x: number, y: number, strength = 0.09): void {
    if (this.hits.length === RIPPLES) this.hits.shift();
    this.hits.push(new THREE.Vector4(x, y, 0, strength));
  }

  /** Avanza la onda y los impactos; devuelve true mientras se mueve. */
  update(dt: number): boolean {
    if (this.k >= 1 && this.hits.length === 0) return false;
    if (this.k < 1) this.k = Math.min(1, this.k + dt / this.seconds);
    for (const hit of this.hits) hit.z += dt;
    this.hits = this.hits.filter((hit) => hit.z < RIPPLE_LIFE);
    const { uniforms } = this.mesh.material;
    uniforms['uMix'].value = this.k;
    uniforms['uRippleCount'].value = this.hits.length;
    const slots = uniforms['uRipples'].value as THREE.Vector4[];
    for (const [i, hit] of this.hits.entries()) slots[i].copy(hit);
    return true;
  }

  get settled(): boolean {
    return this.k >= 1;
  }

  /** Altura actual del terreno, con la misma onda que calcula el shader. */
  heightAt(x: number, y: number): number {
    let h = this.sample(x, y)[0];
    for (const hit of this.hits) {
      const d = (Math.hypot(x - hit.x, y - hit.y) - 0.55 * hit.z) * 11;
      h += hit.w * Math.exp(-d * d - 2.6 * hit.z);
    }
    return h;
  }

  /** Marca hasta dónde puede llegar una entrada (radio 0: nada). */
  reach(x: number, y: number, radius: number): void {
    this.mesh.material.uniforms['uReach'].value.set(x, y, radius);
  }

  shadow(x: number, y: number, above: number): void {
    this.mesh.material.uniforms['uShadow'].value.set(x, y, above);
  }

  probe(x: number, y: number, on: boolean): void {
    this.mesh.material.uniforms['uProbe'].value.set(x, y, on ? 1 : 0);
  }

  /** El mismo mapa visto desde arriba, para cuando no hay WebGL. */
  drawFlat(
    ctx: CanvasRenderingContext2D,
    left: number,
    top: number,
    size: number
  ): void {
    const cells = 44;
    const cell = size / cells;
    const paper = new THREE.Color(0xf7f3ea);
    for (let j = 0; j < cells; j++) {
      for (let i = 0; i < cells; i++) {
        const x = (2 * (i + 0.5)) / cells - 1;
        const y = 1 - (2 * (j + 0.5)) / cells;
        const [, a, b, ink] = this.sample(x, y);
        const weights = [a, b, Math.max(0, 1 - a - b)];
        const color = new THREE.Color(0, 0, 0);
        for (const [c, weight] of weights.entries()) {
          color.add(this.colors[c].clone().multiplyScalar(weight));
        }
        color.lerp(paper, 1 - 0.9 * clamp01(ink));
        ctx.fillStyle = `#${color.getHexString()}`;
        ctx.fillRect(left + i * cell, top + j * cell, cell + 1, cell + 1);
      }
    }
    const reach = this.mesh.material.uniforms['uReach'].value as THREE.Vector3;
    if (reach.z <= 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, size, size);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(
      left + ((reach.x + 1) / 2) * size,
      top + ((1 - reach.y) / 2) * size,
      (reach.z / 2) * size,
      0,
      2 * Math.PI
    );
    ctx.setLineDash([size / 40, size / 60]);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = Math.max(1, size / 200);
    ctx.stroke();
    ctx.restore();
  }

  private sample(x: number, y: number): number[] {
    const u = clamp01(x * 0.5 + 0.5) * (N - 1);
    const v = clamp01(y * 0.5 + 0.5) * (N - 1);
    const i = Math.min(N - 2, Math.floor(u));
    const j = Math.min(N - 2, Math.floor(v));
    const lag =
      (LAG * Math.hypot(x - this.origin[0], y - this.origin[1])) / 2.83;
    const k = ease(clamp01(this.k * (1 + LAG) - lag));
    const at = (p: number, q: number, c: number) => {
      const o = (q * N + p) * 4 + c;
      return this.from[o] + (this.to[o] - this.from[o]) * k;
    };
    const s = u - i;
    const t = v - j;
    return [0, 1, 2, 3].map(
      (c) =>
        (at(i, j, c) * (1 - s) + at(i + 1, j, c) * s) * (1 - t) +
        (at(i, j + 1, c) * (1 - s) + at(i + 1, j + 1, c) * s) * t
    );
  }

  /** Congela lo que se ve ahora como punto de partida del siguiente cambio. */
  private settle(): void {
    const now = new Float32Array(this.from.length);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const point = this.sample((2 * i) / (N - 1) - 1, (2 * j) / (N - 1) - 1);
        now.set(point, (j * N + i) * 4);
      }
    }
    this.from = now;
  }

  private fill(target: Float32Array, surface: Surface): void {
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const p = surface((2 * i) / (N - 1) - 1, (2 * j) / (N - 1) - 1);
        target.set([p.height, p.a, p.b, p.ink], (j * N + i) * 4);
      }
    }
  }

  private upload(): void {
    for (const [i, source] of [this.from, this.to].entries()) {
      const texture = this.textures[i];
      const data = texture.image.data as Uint16Array;
      for (let o = 0; o < source.length; o++) {
        data[o] = THREE.DataUtils.toHalfFloat(source[o]);
      }
      texture.needsUpdate = true;
    }
    const { uniforms } = this.mesh.material;
    uniforms['uMix'].value = this.k;
    uniforms['uOrigin'].value.set(...this.origin);
  }
}
