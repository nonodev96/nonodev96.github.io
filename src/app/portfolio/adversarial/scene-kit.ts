import * as THREE from 'three';

import {
  COLORS,
  Stage,
  button,
  el,
  reduceMotion
} from '../quantum/three-kit';
import { HALF, type Terrain, type TerrainPoint } from './terrain';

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

/** Lienzo 3D que se puede girar, con la cámara mirando al terreno desde arriba. */
export function terrainStage(
  root: HTMLElement,
  label: string,
  width = 2 * HALF,
  minHeight = 300
): Stage {
  const stage = new Stage(root, {
    camera: 'perspective',
    height: (w) => Math.max(minHeight, Math.min(460, w * 0.55)),
    label,
    draggable: true,
    sway: true
  });
  stage.onResize((w, h) => {
    // En pantallas estrechas la cámara se aleja para que quepa todo el ancho.
    const distance = Math.max(4.7, (width * 1.33 * h) / (w * 0.63));
    stage.camera.position.set(0, distance * 0.62, distance * 0.78);
    stage.camera.lookAt(0, 0.22, 0);
  });
  stage.world.rotation.y = -0.35;
  return stage;
}

export interface FlatDot {
  x: number;
  y: number;
  color: number;
}

/**
 * Lo que comparten las escenas de un solo terreno: aparece al llegar a él, se
 * puede tocar un punto, y al pasar el ratón se lee qué respondería el modelo.
 */
export function exploreTerrain(
  stage: Stage,
  terrain: Terrain,
  options: {
    /** Texto de la sonda en un punto. */
    describe: (x: number, y: number) => string;
    /** Toque o clic en un punto del terreno. */
    onPick?: (x: number, y: number) => void;
    /** Puntos que se dibujan sobre el mapa plano si no hay WebGL. */
    dots: () => FlatDot[];
  }
): void {
  stage.world.add(terrain.mesh);
  const probe = stage.tag('', stage.world, new THREE.Vector3());
  probe.element.classList.add('q-tag--probe');
  probe.anchor.visible = false;

  const ray = new THREE.Raycaster();
  const inverse = new THREE.Matrix4();
  /** Punto del terreno bajo el puntero, o null si cae fuera. */
  const locate = (e: PointerEvent): [number, number] | null => {
    const box = stage.host.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - box.left) / box.width) * 2 - 1,
        1 - ((e.clientY - box.top) / box.height) * 2
      ),
      stage.camera
    );
    const { origin, direction } = ray.ray.applyMatrix4(
      inverse.copy(stage.world.matrixWorld).invert()
    );
    // Se avanza por el rayo hasta que queda por debajo del relieve.
    for (let y = 1.4; y > -0.05; y -= 0.02) {
      const t = (y - origin.y) / direction.y;
      if (t < 0) continue;
      const px = (origin.x + direction.x * t) / HALF;
      const py = -(origin.z + direction.z * t) / HALF;
      if (Math.max(Math.abs(px), Math.abs(py)) > 0.93) continue;
      if (terrain.heightAt(px, py) >= y) return [px, py];
    }
    return null;
  };

  const hide = () => {
    if (!probe.anchor.visible) return;
    probe.anchor.visible = false;
    terrain.probe(0, 0, false);
    stage.invalidate();
  };
  let press: { x: number; y: number; at: number } | null = null;
  stage.host.addEventListener('pointerdown', (e) => {
    press = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    hide();
  });
  stage.host.addEventListener('pointerup', (e) => {
    const tapped =
      press &&
      Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6 &&
      e.timeStamp - press.at < 400;
    press = null;
    const point = tapped ? locate(e) : null;
    if (point) options.onPick?.(...point);
  });
  stage.host.addEventListener('pointermove', (e) => {
    if (press || e.pointerType !== 'mouse') return;
    const point = locate(e);
    if (!point) return hide();
    const [x, y] = point;
    probe.element.textContent = options.describe(x, y);
    probe.anchor.position.set(x * HALF, terrain.heightAt(x, y), -y * HALF);
    probe.anchor.visible = true;
    terrain.probe(x, y, true);
    stage.invalidate();
  });
  stage.host.addEventListener('pointerleave', hide);

  stage.fallback = (ctx) => {
    const { width, height } = ctx.canvas;
    const size = Math.min(width, height) * 0.92;
    const left = (width - size) / 2;
    const top = (height - size) / 2;
    ctx.clearRect(0, 0, width, height);
    terrain.drawFlat(ctx, left, top, size);
    for (const dot of options.dots()) {
      ctx.beginPath();
      ctx.arc(
        left + ((dot.x + 1) / 2) * size,
        top + ((1 - dot.y) / 2) * size,
        size / 60,
        0,
        2 * Math.PI
      );
      ctx.fillStyle = `#${dot.color.toString(16).padStart(6, '0')}`;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    }
  };
  riseWhenSeen(stage, [terrain]);
  stage.onFrame((dt) => terrain.update(dt));
}

/** El relieve se levanta la primera vez que se ve de verdad en pantalla. */
export function riseWhenSeen(stage: Stage, terrains: Terrain[]): void {
  const seconds = duration(1.6);
  if (!seconds) return;
  for (const terrain of terrains) terrain.start(1e9);
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      for (const terrain of terrains) {
        if (!terrain.settled) terrain.start(seconds);
      }
      stage.invalidate();
    },
    { threshold: 0.25 }
  );
  observer.observe(stage.host);
}

/** Muchas bolas pequeñas en una sola llamada de dibujo. */
export class Beads {
  readonly mesh: THREE.InstancedMesh;
  private readonly matrix = new THREE.Matrix4();
  private readonly rotation = new THREE.Quaternion();
  private readonly scale = new THREE.Vector3();

  constructor(count: number, radius: number) {
    this.mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(radius, 16, 12),
      new THREE.MeshStandardMaterial({ roughness: 0.35 }),
      count
    );
    this.mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) this.hide(i);
  }

  /** `stretch` alarga la bola en vertical, para las que caen. */
  set(i: number, position: THREE.Vector3, size = 1, stretch = 1): void {
    this.scale.set(size, size * stretch, size);
    this.matrix.compose(position, this.rotation, this.scale);
    this.mesh.setMatrixAt(i, this.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  color(i: number, color: THREE.Color): void {
    this.mesh.setColorAt(i, color);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  hide(i: number): void {
    this.matrix.makeScale(0, 0, 0);
    this.mesh.setMatrixAt(i, this.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export function ball(
  radius: number,
  color: number
): THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial> {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 24),
    new THREE.MeshStandardMaterial({ color, roughness: 0.3 })
  );
}

export const BLUE = new THREE.Color(COLORS.blue);
export const BROWN = new THREE.Color(COLORS.accent);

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
    // Se mide desde el más cercano: lejos de todos, decide él.
    let nearest = Number.POSITIVE_INFINITY;
    for (const p of examples) {
      nearest = Math.min(nearest, (p.x - x) ** 2 + (p.y - y) ** 2);
    }
    let sum = 0;
    let weight = 0;
    for (const p of examples) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      const w = Math.exp((nearest - d) / (2 * reach * reach));
      sum += w * p.label;
      weight += w;
    }
    return sum / weight;
  };
}

/** Convierte una respuesta entre -1 (azul) y 1 (marrón) en un punto del terreno. */
export function answerPoint(score: number): TerrainPoint {
  const confidence = Math.min(1, Math.abs(score));
  return {
    height: 0.45 * confidence,
    a: (1 - score) / 2,
    b: (1 + score) / 2,
    ink: 0.3 + 0.7 * confidence
  };
}

/** Fila única con las opciones y las acciones de una animación. */
export function toolbar(root: HTMLElement): HTMLElement {
  const bar = el('div', 'q-toolbar');
  root.append(bar);
  return bar;
}

/** Grupo de botones de los que solo hay uno elegido; se recorre con las flechas. */
export function choices<K extends string>(
  bar: HTMLElement,
  label: string,
  options: [K, string][],
  selected: K,
  onPick: (key: K) => void
): void {
  const group = el('div', 'q-variants');
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', label);
  const buttons: HTMLButtonElement[] = [];
  const mark = (index: number) => {
    for (const [i, b] of buttons.entries()) {
      b.setAttribute('aria-checked', String(i === index));
      b.tabIndex = i === index ? 0 : -1;
    }
    // Se desplaza solo la fila, nunca la página.
    const b = buttons[index];
    bar.scrollTo({
      left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2,
      behavior: reduceMotion() ? 'auto' : 'smooth'
    });
  };
  for (const [i, [key, text]] of options.entries()) {
    const b = button(
      text,
      () => {
        mark(i);
        onPick(key);
      },
      'q-btn q-btn--choice'
    );
    b.setAttribute('role', 'radio');
    buttons.push(b);
  }
  group.addEventListener('keydown', (e) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
      e.key
    ];
    if (!move) return;
    e.preventDefault();
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = buttons[(at + move + buttons.length) % buttons.length];
    next.focus({ preventScroll: true });
    next.click();
  });
  group.append(...buttons);
  bar.append(group);
  mark(options.findIndex(([key]) => key === selected));
}

const ICONS = {
  reset: '<path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5V5h2.5"/>',
  play: '<path d="M5 3.2v9.6L12.5 8z"/>',
  pause: '<path d="M5.5 3.5v9M10.5 3.5v9"/>'
};

/** Botón con un icono y su nombre para lectores de pantalla. */
export function iconButton(
  icon: keyof typeof ICONS,
  label: string,
  onClick: () => void,
  className = 'q-btn q-btn--ghost'
): HTMLButtonElement {
  const b = button('', onClick, `${className} q-btn--icon`);
  setIcon(b, icon, label);
  return b;
}

export function setIcon(
  b: HTMLButtonElement,
  icon: keyof typeof ICONS,
  label: string
): void {
  b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${ICONS[icon]}</svg>`;
  b.setAttribute('aria-label', label);
  b.title = label;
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
  let shown = '';
  return {
    values: (...parts) => {
      // Se llama en cada fotograma: solo toca la página si algo cambia.
      const text = parts.join('\n');
      if (text === shown) return;
      shown = text;
      values.replaceChildren(...parts.map((p) => el('span', '', p)));
    },
    note: (text) => {
      if (note.textContent !== text) note.textContent = text;
    }
  };
}

export const percent = (value: number) => `${Math.round(value * 100)} %`;
