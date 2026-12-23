import * as THREE from 'three';

import {
  COLORS,
  Stage,
  button,
  ease,
  el,
  reduceMotion
} from '../quantum/three-kit';

/** Medio lado del terreno en unidades de la escena. */
export const HALF = 1.6;
const SEGMENTS = 64;

/** Duración de una animación, o 0 si el usuario prefiere menos movimiento. */
export const duration = (seconds: number) => (reduceMotion() ? 0 : seconds);

/** Números aleatorios con semilla: la escena es igual en cada visita. */
export function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Valor con distribución normal de media 0 y desviación 1. */
export const gaussian = (random: () => number) =>
  Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

/** Lleva un punto (x, y) entre -1 y 1, con su altura, a la escena. */
export const place = (x: number, y: number, h = 0) =>
  new THREE.Vector3(x * HALF, h, -y * HALF);

export interface TerrainPoint {
  height: number;
  color: THREE.Color;
}

/**
 * Lo que responde un modelo ante cada entrada posible: una superficie en la
 * que el color es la respuesta y la altura, la seguridad con que la da.
 */
export class Terrain {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private from: Float32Array;
  private to: Float32Array;
  private fromColor: Float32Array;
  private toColor: Float32Array;

  constructor(fn: (x: number, y: number) => TerrainPoint) {
    const geometry = new THREE.PlaneGeometry(
      2 * HALF,
      2 * HALF,
      SEGMENTS,
      SEGMENTS
    );
    geometry.rotateX(-Math.PI / 2);
    const n = geometry.attributes['position'].count;
    geometry.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(n * 3), 3)
    );
    this.mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.85,
        side: THREE.DoubleSide
      })
    );
    this.from = new Float32Array(n);
    this.to = new Float32Array(n);
    this.fromColor = new Float32Array(n * 3);
    this.toColor = new Float32Array(n * 3);
    this.target(fn);
    this.morph(1);
  }

  /** Fija la forma a la que tiende el terreno; morph() lo lleva hasta ella. */
  target(fn: (x: number, y: number) => TerrainPoint): void {
    const { position, color } = this.mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      this.from[i] = position.getY(i);
      this.fromColor.set([color.getX(i), color.getY(i), color.getZ(i)], i * 3);
      const p = fn(position.getX(i) / HALF, -position.getZ(i) / HALF);
      this.to[i] = p.height;
      this.toColor.set([p.color.r, p.color.g, p.color.b], i * 3);
    }
  }

  morph(k: number): void {
    const { position, color } = this.mesh.geometry.attributes;
    const e = ease(k);
    const mix = (a: number, b: number) => a + (b - a) * e;
    for (let i = 0; i < position.count; i++) {
      position.setY(i, mix(this.from[i], this.to[i]));
      const j = i * 3;
      color.setXYZ(
        i,
        mix(this.fromColor[j], this.toColor[j]),
        mix(this.fromColor[j + 1], this.toColor[j + 1]),
        mix(this.fromColor[j + 2], this.toColor[j + 2])
      );
    }
    position.needsUpdate = true;
    color.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/** Lienzo 3D que se puede girar, con la cámara mirando al terreno desde arriba. */
export function terrainStage(
  root: HTMLElement,
  label: string,
  width = 2 * HALF
): Stage {
  const stage = new Stage(root, {
    camera: 'perspective',
    height: (w) => Math.max(300, Math.min(440, w * 0.55)),
    label,
    draggable: true
  });
  stage.onResize((w, h) => {
    // En pantallas estrechas la cámara se aleja para que quepa todo el ancho.
    const distance = Math.max(5.3, (width * 1.68 * h) / (w * 0.63));
    stage.camera.position.set(0, distance * 0.62, distance * 0.78);
    stage.camera.lookAt(0, 0.2, 0);
  });
  stage.world.rotation.y = -0.35;
  return stage;
}

export function ball(radius: number, color: number): THREE.Mesh<
  THREE.SphereGeometry,
  THREE.MeshStandardMaterial
> {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 24, 16),
    new THREE.MeshStandardMaterial({ color, roughness: 0.4, transparent: true })
  );
}

export const BLUE = new THREE.Color(COLORS.blue);
export const BROWN = new THREE.Color(COLORS.accent);
export const BLANK = new THREE.Color(COLORS.line);

export interface Example {
  x: number;
  y: number;
  /** -1 (azul) o 1 (marrón); en la extracción, cualquier valor intermedio. */
  label: number;
}

/**
 * Un modelo muy sencillo que aprende de verdad de sus ejemplos: responde la
 * media de los más cercanos. Devuelve un valor entre -1 y 1.
 */
export function learn(
  examples: Example[],
  reach: number
): (x: number, y: number) => number {
  return (x, y) => {
    const squared = examples.map((p) => (p.x - x) ** 2 + (p.y - y) ** 2);
    // Se mide desde el más cercano: lejos de todos, decide él.
    const nearest = Math.min(...squared);
    let sum = 0;
    let weight = 0;
    for (const [i, p] of examples.entries()) {
      const w = Math.exp((nearest - squared[i]) / (2 * reach * reach));
      sum += w * p.label;
      weight += w;
    }
    return sum / weight;
  };
}

/** Pinta en el terreno una respuesta entre -1 (azul) y 1 (marrón). */
export function answerPoint(score: number): TerrainPoint {
  const confidence = Math.min(1, Math.abs(score));
  return {
    height: 0.45 * confidence,
    color: BLANK.clone().lerp(score < 0 ? BLUE : BROWN, 0.25 + 0.75 * confidence)
  };
}

/** Grupo de botones de los que solo hay uno elegido. */
export function choices<K extends string>(
  root: HTMLElement,
  label: string,
  options: [K, string][],
  selected: K,
  onPick: (key: K) => void
): void {
  const group = el('div', 'q-variants');
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', label);
  const buttons = options.map(([key, text]) => {
    const b = button(
      text,
      () => {
        for (const other of buttons) {
          other.setAttribute('aria-checked', String(other === b));
        }
        onPick(key);
      },
      'q-btn q-btn--choice'
    );
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(key === selected));
    return b;
  });
  group.append(...buttons);
  root.append(group);
}

/** Línea de datos y línea de explicación bajo el lienzo. */
export function readout(root: HTMLElement): {
  values: (...parts: string[]) => void;
  note: (text: string) => void;
} {
  const values = el('div', 'q-readout');
  const note = el('p', 'q-status');
  note.setAttribute('aria-live', 'polite');
  root.append(values, note);
  return {
    values: (...parts) =>
      values.replaceChildren(...parts.map((p) => el('span', '', p))),
    note: (text) => {
      note.textContent = text;
    }
  };
}

export const percent = (value: number) => `${Math.round(value * 100)} %`;
