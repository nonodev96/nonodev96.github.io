/**
 * La animación de la historia de un repositorio, inspirada en Gource. No depende de
 * Angular: recibe dos lienzos, uno para el dibujo y otro encima para los nombres.
 */
import type { RepoCommit_t } from '../repository.types';
import { type Palette_t, readPalette } from './colors';
import { Labels } from './labels';
import { type Camera_t, Renderer } from './renderer';
import { FILE_SIZE, Scene } from './scene';

/** A velocidad normal, la historia entera dura más o menos esto. */
const DURATION_S = 60;
/** En los repositorios pequeños, que los commits se vean de uno en uno. */
const MAX_COMMIT_S = 1.5;
/** Tras una pausa larga, como al cambiar de pestaña, no da un salto. */
const MAX_STEP_S = 0.05;
/** Con más no se nota, y un móvil no podría con tantos píxeles. */
const MAX_RATIO = 2;
/** Si los fotogramas tardan más que esto, se dibuja con menos detalle. */
const SLOW_S = 1 / 40;
/** Lo que tarda la cámara en llegar. */
const CAMERA_S = 0.8;
const CHASE_S = 0.8;
const MARGIN = 40;
/** Arriba van la fecha y el commit. */
const MARGIN_TOP = 76;
/** Cuánto cuenta dónde hay más archivos para centrar, de 0 a 1. */
const MASS = 0.3;
/** Al seguir la acción, lo mínimo que se ve alrededor. */
const AROUND = 90;
const MAX_ZOOM = 20;
/** Al alejar, lo pequeño que puede quedar todo respecto a cuando cabe justo. */
const MIN_ZOOM = 0.5;
/** Lo que tarda en acercarse con un botón o con dos toques. */
const GLIDE_S = 0.12;
/** Lo cerca que hay que apuntar a un archivo, en píxeles. */
const REACH = 12;

export class Player {
  readonly scene: Scene;
  speed = 1;
  /** Lo que tapan los controles por abajo, en píxeles de la página. */
  below = 0;
  names = true;
  playing = false;

  private readonly renderer: Renderer;
  private readonly labels: Labels;
  private palette: Palette_t;
  private readonly camera: Camera_t = {
    x: 0,
    y: 0,
    zoom: 1,
    ratio: Math.min(devicePixelRatio, MAX_RATIO)
  };
  /** La velocidad de la cámara, para que arranque y frene sin tirones. */
  private readonly speeds = { x: 0, y: 0, zoom: 0 };
  /** Lo que tarda un fotograma, de media. */
  private pace = 0;
  private follow = true;
  /** Si la cámara va a lo que cambia, en vez de enseñarlo todo. */
  private chase = false;
  /** Lo que falta por acercar, y hacia qué punto. */
  private gliding: { left?: number; top?: number; log: number } | null = null;
  private target = { x: 0, y: 0, zoom: 1 };
  /** Por dónde va, con decimales. */
  private position = 0;
  private last = 0;
  private stale = true;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly overlay: HTMLCanvasElement,
    commits: RepoCommit_t[]
  ) {
    this.scene = new Scene(commits);
    this.renderer = new Renderer(canvas, this.scene);
    this.labels = new Labels(overlay, this.scene);
    this.palette = readPalette(canvas);
    this.resize();
    this.seek(0);
  }

  get length(): number {
    return this.scene.commits.length;
  }

  get index(): number {
    return this.scene.index;
  }

  play(): void {
    if (this.index >= this.length - 1) this.seek(0);
    this.playing = true;
  }

  pause(): void {
    this.playing = false;
  }

  /** Un commit adelante o atrás. */
  move(by: number): void {
    this.pause();
    const index = Math.min(Math.max(this.index + by, 0), this.length - 1);
    if (by === 1 && index > this.index) {
      // Hacia delante, con sus rayos.
      this.scene.next();
      this.position = index;
    } else this.seek(index);
  }

  seek(index: number): void {
    this.position = index;
    this.scene.seek(index);
    if (this.follow) this.jump();
    this.stale = true;
  }

  /** Acerca o aleja sin mover un punto, en píxeles de la página: si no se da, el centro. */
  zoom(factor: number, left?: number, top?: number): void {
    const { camera, canvas } = this;
    this.follow = false;
    const before = camera.zoom;
    this.aimAtAll();
    const min = Math.min(before, this.target.zoom * MIN_ZOOM);
    camera.zoom = Math.min(
      Math.max(before * factor, min),
      MAX_ZOOM * this.camera.ratio
    );
    if (left !== undefined && top !== undefined) {
      const change = 1 / before - 1 / camera.zoom;
      camera.x += (left * this.camera.ratio - canvas.width / 2) * change;
      camera.y += (top * this.camera.ratio - canvas.height / 2) * change;
    }
    this.stale = true;
  }

  /** Como zoom(), pero poco a poco. */
  glide(factor: number, left?: number, top?: number): void {
    this.follow = false;
    this.gliding = {
      left,
      top,
      // Pulsando varias veces seguidas, se suman.
      log: (this.gliding?.log ?? 0) + Math.log(factor)
    };
  }

  /** En píxeles de la página. */
  pan(x: number, y: number): void {
    this.follow = false;
    this.camera.x -= (x * this.camera.ratio) / this.camera.zoom;
    this.camera.y -= (y * this.camera.ratio) / this.camera.zoom;
    this.stale = true;
  }

  /** Vuelve a encuadrar todo, y a seguirlo mientras crece. */
  showAll(): void {
    this.gliding = null;
    this.follow = true;
    this.stale = true;
  }

  setChase(chase: boolean): void {
    this.chase = chase;
    this.showAll();
  }

  /** Vuelve a leer los colores: ha cambiado el tema. */
  repaint(): void {
    this.palette = readPalette(this.canvas);
    this.stale = true;
  }

  setNames(show: boolean): void {
    this.names = show;
    this.stale = true;
  }

  /** Ajusta los lienzos a lo que ocupan en pantalla. */
  resize(reframe = true): void {
    const { clientWidth, clientHeight } = this.canvas;
    for (const canvas of [this.canvas, this.overlay]) {
      canvas.width = Math.max(1, Math.round(clientWidth * this.camera.ratio));
      canvas.height = Math.max(1, Math.round(clientHeight * this.camera.ratio));
    }
    if (reframe)
      this.scene.layout.setShape(
        Math.max(clientWidth, 1) /
          Math.max(clientHeight - MARGIN_TOP - this.below, 1)
      );
    if (this.follow && reframe) this.jump();
    // Al cambiar de tamaño se borran: sin esto parpadearían.
    this.draw();
  }

  /** Dibuja el fotograma de este momento, en milisegundos. */
  frame(time: number): void {
    const elapsed = (time - this.last) / 1000;
    const seconds = Math.min(elapsed, MAX_STEP_S);
    this.last = time;
    this.scene.pixel = this.camera.ratio / this.camera.zoom;
    if (this.playing) {
      this.lighten(elapsed);
      this.advance(seconds);
    }
    if (this.gliding) {
      const { left, top, log } = this.gliding;
      const part =
        Math.abs(log) < 0.002 ? log : log * (1 - Math.exp(-seconds / GLIDE_S));
      this.zoom(Math.exp(part), left, top);
      this.gliding = part === log ? null : { left, top, log: log - part };
    }
    const moving = this.scene.step(seconds);
    const turning = this.follow && this.fit(seconds);
    const fading = this.labels.step(seconds, this.camera, this.names);
    // Parada y sin nada en marcha, no gasta batería.
    if (moving || turning || fading || this.stale) this.draw();
  }

  /** Si no llega a tiempo, dibuja menos píxeles. */
  private lighten(elapsed: number): void {
    // Un parón suelto, como al cambiar de pestaña, no cuenta.
    if (elapsed > 0.25) return;
    this.pace += (elapsed - this.pace) * 0.03;
    if (this.pace < SLOW_S || this.camera.ratio <= 1) return;
    this.pace = 0;
    const before = this.camera.ratio;
    this.camera.ratio = Math.max(1, before * 0.75);
    this.camera.zoom *= this.camera.ratio / before;
    this.speeds.zoom = 0;
    this.resize(false);
  }

  /** La ruta del archivo que hay en un punto del lienzo, en píxeles de la página. */
  pathAt(left: number, top: number): string | null {
    const { scene, camera, canvas } = this;
    const x =
      (left * this.camera.ratio - canvas.width / 2) / camera.zoom + camera.x;
    const y =
      (top * this.camera.ratio - canvas.height / 2) / camera.zoom + camera.y;
    let best = ((REACH * this.camera.ratio) / camera.zoom) ** 2;
    let found = -1;
    for (let place = 0; place < scene.fileCount; place++) {
      const at = place * FILE_SIZE;
      const folder = scene.files[at];
      const dx = scene.x[folder] + scene.files[at + 1] - x;
      const dy = scene.y[folder] + scene.files[at + 2] - y;
      const distance = dx * dx + dy * dy;
      if (distance >= best) continue;
      best = distance;
      found = place;
    }
    return found < 0 ? null : scene.filePaths[scene.fileAt(found)];
  }

  dispose(): void {
    this.playing = false;
    this.renderer.dispose();
  }

  private advance(seconds: number): void {
    const perCommit = Math.min(DURATION_S / this.length, MAX_COMMIT_S);
    const end = this.length - 1;
    this.position = Math.min(
      this.position + (seconds * this.speed) / perCommit,
      end
    );
    while (this.scene.index < Math.floor(this.position)) this.scene.next();
    if (this.scene.index >= end) this.playing = false;
  }

  private draw(): void {
    this.stale = false;
    this.renderer.draw(this.camera, this.palette);
    this.labels.draw(this.camera, this.palette, this.names);
  }

  private jump(): void {
    this.aimAtAll();
    Object.assign(this.camera, this.target);
    Object.assign(this.speeds, { x: 0, y: 0, zoom: 0 });
  }

  /** Lleva la cámara hacia donde toca. Devuelve si le falta para llegar. */
  private fit(seconds: number): boolean {
    const { camera, speeds } = this;
    // Parada, o entre un commit y otro, se queda donde estaba.
    if (!this.chase || !this.playing) this.aimAtAll();
    else if (this.scene.beams.length) this.aimAtAction();
    // Un muelle con el freno justo: ni arranca de golpe ni se pasa.
    const pull = 2 / (this.chase ? CHASE_S : CAMERA_S);
    const brake = Math.exp(-2 * pull * seconds);
    const go = (key: 'x' | 'y' | 'zoom', gap: number) => {
      speeds[key] = (speeds[key] + gap * pull * pull * seconds) * brake;
      return speeds[key] * seconds;
    };
    // El zum, en proporción: así acerca igual de rápido que aleja.
    const gap = Math.log(this.target.zoom / camera.zoom);
    const { x, y } = this.target;
    camera.zoom *= Math.exp(go('zoom', gap));
    camera.x += go('x', x - camera.x);
    camera.y += go('y', y - camera.y);
    return (
      Math.abs(x - camera.x) * camera.zoom > 0.2 ||
      Math.abs(y - camera.y) * camera.zoom > 0.2 ||
      Math.abs(gap) > 0.0005
    );
  }

  private aimAtAction(): void {
    const { scene } = this;
    let left = Number.POSITIVE_INFINITY;
    let right = Number.NEGATIVE_INFINITY;
    let top = left;
    let bottom = right;
    for (const { folder, x, y } of scene.beams) {
      left = Math.min(left, scene.x[folder] + x - AROUND);
      right = Math.max(right, scene.x[folder] + x + AROUND);
      top = Math.min(top, scene.y[folder] + y - AROUND);
      bottom = Math.max(bottom, scene.y[folder] + y + AROUND);
    }
    this.aim(left, right, top, bottom);
  }

  /**
   * Encuadra el grafo entero. Se centra entre el medio de su contorno y donde hay más
   * archivos: así una rama larga y suelta no lo descoloca.
   */
  private aimAtAll(): void {
    const { scene } = this;
    const { layout } = scene;
    let left = Number.POSITIVE_INFINITY;
    let right = Number.NEGATIVE_INFINITY;
    let top = left;
    let bottom = right;
    let sumX = 0;
    let sumY = 0;
    let weight = 0;
    for (let i = 0; i < scene.folderCount; i++) {
      if (!scene.exists(i)) continue;
      const radius = layout.radius[i];
      const x = layout.x[i];
      const y = layout.y[i];
      left = Math.min(left, x - radius);
      right = Math.max(right, x + radius);
      top = Math.min(top, y - radius);
      bottom = Math.max(bottom, y + radius);
      // Lo que ocupa, que va con sus archivos.
      const area = radius * radius;
      sumX += x * area;
      sumY += y * area;
      weight += area;
    }
    const x = (left + right) / 2 + (sumX / weight - (left + right) / 2) * MASS;
    const y = (top + bottom) / 2 + (sumY / weight - (top + bottom) / 2) * MASS;
    const halfX = Math.max(x - left, right - x);
    const halfY = Math.max(y - top, bottom - y);
    this.aim(x - halfX, x + halfX, y - halfY, y + halfY);
  }

  /** Encuadra un rectángulo en lo que dejan libre los márgenes. */
  private aim(left: number, right: number, top: number, bottom: number): void {
    const { canvas } = this;
    const side = MARGIN * this.camera.ratio;
    // En un lienzo bajo, el margen de arriba no puede comérselo.
    const above = Math.min(MARGIN_TOP * this.camera.ratio, canvas.height / 4);
    const under = side + this.below * this.camera.ratio;
    const zoom = Math.min(
      Math.max(canvas.width - 2 * side, 1) / Math.max(right - left, 1),
      Math.max(canvas.height - above - under, 1) / Math.max(bottom - top, 1),
      3 * this.camera.ratio
    );
    this.target = {
      x: (left + right) / 2,
      y: (top + bottom) / 2 - (above - under) / 2 / zoom,
      zoom
    };
  }
}
