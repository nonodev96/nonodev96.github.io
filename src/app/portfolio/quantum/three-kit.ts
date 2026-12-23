import * as THREE from 'three';

import { type Drawable, renderLoop } from './render-loop';

/** Colores de la web (ver blog-post.page.scss). */
export const COLORS = {
  ink: 0x111827,
  muted: 0x6b7280,
  line: 0xd1d5db,
  accent: 0xb38b6d,
  accentDark: 0x8a6446,
  cream: 0xf5f1e8,
  blue: 0x2f5d8a,
  red: 0xb4413c,
  green: 0x2e7d5b
} as const;

export const css = (hex: number) => `#${hex.toString(16).padStart(6, '0')}`;

/** Color de una fase: el ángulo del número complejo recorre la rueda de color. */
export const phaseHue = (phi: number) =>
  (((30 + (phi * 180) / Math.PI) % 360) + 360) % 360;

/**
 * Color de una fase: el ángulo del número complejo recorre la rueda de color,
 * empezando en el tono de la web para la fase 0 (amplitud real positiva).
 */
export const phaseColor = (phi: number) =>
  new THREE.Color().setHSL(phaseHue(phi) / 360, 0.5, 0.45);

export const reduceMotion = () =>
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Suaviza una animación lineal 0..1. */
export const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

type FrameFn = (dt: number, time: number) => boolean | undefined;

export interface StageOptions {
  /** Alto del lienzo en píxeles CSS, o función del ancho. */
  height: number | ((width: number) => number);
  /** Cámara 3D (perspectiva) o 2D (ortográfica). */
  camera: 'perspective' | 'orthographic';
  /** Descripción accesible del lienzo. */
  label: string;
  /** Permite girar la escena arrastrando o con las flechas (solo 3D). */
  draggable?: boolean;
  /** La perspectiva acompaña con suavidad al ratón y al scroll (solo 3D). */
  sway?: boolean;
}

interface Tag {
  element: HTMLElement;
  anchor: THREE.Object3D;
}

/**
 * Una escena de Three.js dentro de un post. La pinta el bucle común
 * (render-loop.ts) solo mientras está cerca de la pantalla y algo cambia.
 */
export class Stage implements Drawable {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  /** Grupo que gira al arrastrar. */
  readonly world = new THREE.Group();
  readonly host: HTMLDivElement;
  readonly output: CanvasRenderingContext2D | null;
  width = 1;
  height = 1;
  /** Dibuja una alternativa en 2D cuando no hay WebGL. */
  fallback: ((ctx: CanvasRenderingContext2D) => void) | null = null;

  /** Grupo que se inclina con el ratón y el scroll, sin tocar lo que gira el usuario. */
  private readonly pivot = new THREE.Group();
  private readonly tags: Tag[] = [];
  private readonly frames: FrameFn[] = [];
  private readonly resizers: ((w: number, h: number) => void)[] = [];
  private dirty = true;
  private readonly io: IntersectionObserver;
  private readonly ro: ResizeObserver;
  private readonly events = new AbortController();

  constructor(
    parent: HTMLElement,
    private readonly options: StageOptions
  ) {
    this.host = document.createElement('div');
    this.host.className = 'q-canvas';
    this.host.setAttribute('role', options.draggable ? 'group' : 'img');
    this.host.setAttribute('aria-label', options.label);
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    this.output = canvas.getContext('2d');
    this.host.appendChild(canvas);
    parent.appendChild(this.host);

    this.camera =
      options.camera === 'perspective'
        ? new THREE.PerspectiveCamera(35, 1, 0.1, 100)
        : new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    this.pivot.add(this.world);
    this.scene.add(this.pivot);
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(3, 4, 5);
    this.scene.add(sun);

    const { signal } = this.events;
    // El bucle duerme cuando nada cambia: cualquier acción en la figura lo despierta.
    for (const type of ['click', 'keydown'] as const) {
      parent.addEventListener(type, () => this.invalidate(), { signal });
    }
    if (options.draggable) this.enableDrag(signal);
    if (options.sway && !reduceMotion()) this.enableSway(signal);

    renderLoop.add(this);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.host);
    this.io = new IntersectionObserver(
      ([entry]) => {
        this.dirty = true;
        renderLoop.setVisible(this, entry.isIntersecting);
      },
      { rootMargin: '100px 0px' }
    );
    this.io.observe(this.host);
    this.resize();
  }

  /** Función que se llama en cada fotograma; devuelve true mientras anima. */
  onFrame(fn: FrameFn): void {
    this.frames.push(fn);
  }

  onResize(fn: (w: number, h: number) => void): void {
    this.resizers.push(fn);
    fn(this.width, this.height);
  }

  /** Pide volver a pintar aunque no haya animaciones en marcha. */
  invalidate(): void {
    this.dirty = true;
    renderLoop.wake();
  }

  /**
   * Rótulo HTML anclado a un punto de la escena: se lee nítido a cualquier
   * tamaño y nunca queda tapado por la geometría.
   */
  tag(text: string, parent: THREE.Object3D, position: THREE.Vector3): Tag {
    const element = el('span', 'q-tag', text);
    element.setAttribute('aria-hidden', 'true');
    this.host.appendChild(element);
    const anchor = new THREE.Object3D();
    anchor.position.copy(position);
    parent.add(anchor);
    const tag = { element, anchor };
    this.tags.push(tag);
    return tag;
  }

  advance(dt: number, time: number): boolean {
    let animating = false;
    for (const fn of this.frames) animating = fn(dt, time) || animating;
    const paint = animating || this.dirty;
    this.dirty = false;
    return paint;
  }

  painted(webgl: boolean): void {
    if (!webgl) {
      this.host.classList.toggle('q-canvas--nowebgl', !this.fallback);
      this.host.classList.add('q-canvas--flat');
      if (this.output) this.fallback?.(this.output);
      return;
    }
    const v = new THREE.Vector3();
    for (const { element, anchor } of this.tags) {
      element.hidden = !anchor.visible;
      if (!anchor.visible) continue;
      anchor.getWorldPosition(v).project(this.camera);
      const x = ((v.x + 1) / 2) * this.width;
      const y = ((1 - v.y) / 2) * this.height;
      element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  dispose(): void {
    this.events.abort();
    this.io.disconnect();
    this.ro.disconnect();
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      if (obj instanceof THREE.InstancedMesh) obj.dispose();
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : mesh.material
          ? [mesh.material]
          : [];
      for (const m of materials) {
        (m as THREE.MeshBasicMaterial).map?.dispose();
        m.dispose();
      }
    });
    renderLoop.remove(this);
  }

  private resize(): void {
    const w = Math.max(1, this.host.clientWidth);
    const { height } = this.options;
    const h = Math.round(typeof height === 'function' ? height(w) : height);
    this.host.style.height = `${h}px`;
    this.width = w;
    this.height = h;
    if (this.camera instanceof THREE.PerspectiveCamera) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    for (const fn of this.resizers) fn(w, h);
    this.invalidate();
  }

  /**
   * Arrastrar en horizontal gira la escena, con algo de inercia; en vertical,
   * con ratón, la inclina. Con el dedo el gesto vertical sigue desplazando la
   * página. Con el teclado, las flechas hacen lo mismo.
   */
  private enableDrag(signal: AbortSignal): void {
    const host = this.host;
    host.tabIndex = 0;
    host.style.touchAction = 'pan-y';
    host.style.cursor = 'grab';
    let drag: { x: number; y: number; id: number; mouse: boolean } | null =
      null;
    let spin = 0;
    let moved = 0;
    const turn = (dx: number, dy: number) => {
      this.world.rotation.y += dx;
      this.world.rotation.x = THREE.MathUtils.clamp(
        this.world.rotation.x + dy,
        -1.2,
        1.2
      );
      this.invalidate();
    };
    host.addEventListener(
      'pointerdown',
      (e) => {
        spin = 0;
        drag = {
          x: e.clientX,
          y: e.clientY,
          id: e.pointerId,
          mouse: e.pointerType === 'mouse'
        };
        host.style.cursor = 'grabbing';
      },
      { signal }
    );
    window.addEventListener(
      'pointermove',
      (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = (e.clientX - drag.x) * 0.01;
        turn(dx, drag.mouse ? (e.clientY - drag.y) * 0.01 : 0);
        spin = dx * 60;
        moved = e.timeStamp;
        drag.x = e.clientX;
        drag.y = e.clientY;
      },
      { signal }
    );
    for (const type of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(
        type,
        (e) => {
          if (!drag) return;
          drag = null;
          host.style.cursor = 'grab';
          // Si se suelta en parado, no hay inercia.
          if (reduceMotion() || e.timeStamp - moved > 60) spin = 0;
          this.invalidate();
        },
        { signal }
      );
    }
    host.addEventListener(
      'keydown',
      (e) => {
        const step = {
          ArrowLeft: [-0.15, 0],
          ArrowRight: [0.15, 0],
          ArrowUp: [0, -0.1],
          ArrowDown: [0, 0.1]
        }[e.key];
        if (!step || e.target !== host) return;
        e.preventDefault();
        turn(step[0], step[1]);
      },
      { signal }
    );
    this.onFrame((dt) => {
      spin *= Math.exp(-5 * dt);
      if (drag || Math.abs(spin) < 0.02) return false;
      this.world.rotation.y += spin * dt;
      return true;
    });
  }

  private enableSway(signal: AbortSignal): void {
    const target = { x: 0, y: 0 };
    let pointer = { x: 0, y: 0 };
    const aim = () => {
      const box = this.host.getBoundingClientRect();
      // De -1 (entra por abajo) a 1 (sale por arriba).
      const scroll = THREE.MathUtils.clamp(
        1 - (2 * (box.top + box.height / 2)) / window.innerHeight,
        -1,
        1
      );
      target.y = 0.16 * scroll + 0.07 * pointer.x;
      target.x = 0.05 * pointer.y;
      renderLoop.wake();
    };
    this.host.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        const box = this.host.getBoundingClientRect();
        pointer = {
          x: ((e.clientX - box.left) / box.width) * 2 - 1,
          y: ((e.clientY - box.top) / box.height) * 2 - 1
        };
        aim();
      },
      { signal }
    );
    this.host.addEventListener(
      'pointerleave',
      () => {
        pointer = { x: 0, y: 0 };
        aim();
      },
      { signal }
    );
    window.addEventListener('scroll', aim, { signal, passive: true });
    this.onFrame((dt) => {
      const k = 1 - Math.exp(-6 * dt);
      const dx = target.x - this.pivot.rotation.x;
      const dy = target.y - this.pivot.rotation.y;
      if (Math.abs(dx) + Math.abs(dy) < 1e-3) return false;
      this.pivot.rotation.x += dx * k;
      this.pivot.rotation.y += dy * k;
      return true;
    });
  }
}

/** Textura con un texto, para etiquetas en la escena. */
export function textTexture(
  text: string,
  {
    color = css(COLORS.ink),
    font = '500 64px Inter, system-ui, sans-serif',
    background = ''
  } = {}
): { texture: THREE.CanvasTexture; aspect: number } {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.font = font;
  const pad = 16;
  const w = Math.ceil(ctx.measureText(text).width) + pad * 2;
  const h = 96;
  canvas.width = w;
  canvas.height = h;
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 4);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: w / h };
}

/** Etiqueta que siempre mira a la cámara (escenas 3D). */
export function labelSprite(text: string, height: number, color?: string) {
  const { texture, aspect } = textTexture(text, { color });
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, depthTest: false })
  );
  sprite.scale.set(height * aspect, height, 1);
  sprite.renderOrder = 10;
  return sprite;
}

/** Etiqueta plana (escenas 2D). */
export function labelPlane(text: string, height: number, color?: string) {
  const { texture, aspect } = textTexture(text, { color });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(height * aspect, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true })
  );
  return mesh;
}

/** Cambia el texto de una etiqueta plana o de un sprite. */
export function setLabel(
  obj: THREE.Mesh | THREE.Sprite,
  text: string,
  height: number,
  color?: string
) {
  const material = obj.material as THREE.MeshBasicMaterial;
  material.map?.dispose();
  const { texture, aspect } = textTexture(text, { color });
  material.map = texture;
  material.needsUpdate = true;
  if (obj instanceof THREE.Sprite) {
    obj.scale.set(height * aspect, height, 1);
  } else {
    obj.geometry.dispose();
    obj.geometry = new THREE.PlaneGeometry(height * aspect, height);
  }
}

const UP = new THREE.Vector3(0, 1, 0);

/** Flecha 3D (cilindro y cono) que se orienta con set(dir, length). */
export class Arrow3D extends THREE.Group {
  private readonly shaft: THREE.Mesh;
  private readonly head: THREE.Mesh<THREE.ConeGeometry>;
  readonly material: THREE.MeshStandardMaterial;

  constructor(color: number, radius = 0.025) {
    super();
    this.material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.4,
      metalness: 0.1,
      transparent: true
    });
    this.shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, 1, 16),
      this.material
    );
    this.head = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 3, radius * 7, 20),
      this.material
    );
    this.add(this.shaft, this.head);
  }

  set(dir: THREE.Vector3, length = dir.length()) {
    const headLen = this.head.geometry.parameters.height;
    const visible = length > 1e-3;
    this.visible = visible;
    if (!visible) return;
    const shaftLen = Math.max(0.0001, length - headLen);
    this.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    this.shaft.scale.set(1, shaftLen, 1);
    this.shaft.position.y = shaftLen / 2;
    this.head.position.y = shaftLen + headLen / 2;
    this.head.visible = length > headLen;
  }
}

/** Flecha plana para escenas 2D: set(from, to). */
export class Arrow2D extends THREE.Group {
  private readonly shaft: THREE.Mesh;
  private readonly head: THREE.Mesh;
  readonly material: THREE.MeshBasicMaterial;

  constructor(
    color: number | THREE.Color,
    private readonly widthPx = 0.035
  ) {
    super();
    this.material = new THREE.MeshBasicMaterial({ color, transparent: true });
    this.shaft = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.material);
    const tri = new THREE.Shape();
    tri.moveTo(0, 0);
    tri.lineTo(-1, 0.5);
    tri.lineTo(-1, -0.5);
    tri.closePath();
    this.head = new THREE.Mesh(new THREE.ShapeGeometry(tri), this.material);
    this.add(this.shaft, this.head);
  }

  set(fx: number, fy: number, tx: number, ty: number) {
    const dx = tx - fx;
    const dy = ty - fy;
    const len = Math.hypot(dx, dy);
    this.visible = len > 1e-3;
    if (!this.visible) return;
    const headLen = Math.min(this.widthPx * 4, len * 0.45);
    this.position.set(fx, fy, 0);
    this.rotation.z = Math.atan2(dy, dx);
    this.shaft.scale.set(len - headLen, this.widthPx, 1);
    this.shaft.position.x = (len - headLen) / 2;
    this.head.scale.set(headLen, headLen * 0.9, 1);
    this.head.position.x = len;
  }
}

/** Mapea un vector de Bloch (x, y, z) a la escena: z arriba, x hacia el lector. */
export const blochToScene = (x: number, y: number, z: number) =>
  new THREE.Vector3(y, z, x);

/**
 * Esfera de Bloch: esfera translúcida, ecuador, meridianos, ejes y las
 * etiquetas de los seis estados de referencia.
 */
export function blochSphere(radius = 1, labels = true): THREE.Group {
  const g = new THREE.Group();
  g.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(radius, 48, 32),
      new THREE.MeshStandardMaterial({
        color: COLORS.cream,
        transparent: true,
        opacity: 0.35,
        roughness: 0.9,
        depthWrite: false
      })
    )
  );
  const ringMat = new THREE.LineBasicMaterial({
    color: COLORS.muted,
    transparent: true,
    opacity: 0.55
  });
  const circle = (rotate: (v: THREE.Vector3) => THREE.Vector3) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      pts.push(
        rotate(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius))
      );
    }
    return new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      ringMat
    );
  };
  g.add(circle((v) => v));
  g.add(circle((v) => new THREE.Vector3(v.x, v.z, 0)));
  g.add(circle((v) => new THREE.Vector3(0, v.z, v.x)));

  const axisMat = new THREE.LineBasicMaterial({ color: COLORS.muted });
  for (const [x, y, z] of [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1]
  ]) {
    const d = blochToScene(x, y, z).multiplyScalar(radius * 1.15);
    g.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([d.clone().negate(), d]),
        axisMat
      )
    );
  }
  if (labels) {
    const s = radius * 0.17;
    const put = (text: string, x: number, y: number, z: number, k = 1.32) => {
      const label = labelSprite(text, s);
      label.position.copy(blochToScene(x, y, z).multiplyScalar(radius * k));
      g.add(label);
    };
    put('|0⟩', 0, 0, 1, 1.28);
    put('|1⟩', 0, 0, -1, 1.28);
    put('|+⟩', 1, 0, 0);
    put('|−⟩', -1, 0, 0);
    put('|+i⟩', 0, 1, 0);
    put('|−i⟩', 0, -1, 0);
  }
  return g;
}

/** Botón HTML con texto y acción. */
export function button(
  text: string,
  onClick: () => void,
  className = 'q-btn'
): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = text;
  b.addEventListener('click', onClick);
  return b;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = ''
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
}
