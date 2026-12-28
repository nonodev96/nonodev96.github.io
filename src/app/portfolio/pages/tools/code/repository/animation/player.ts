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
const MARGIN = 40;
const MAX_ZOOM = 20;
/** Lo cerca que hay que apuntar a un archivo, en píxeles. */
const REACH = 12;

export class Player {
  readonly scene: Scene;
  speed = 1;
  names = true;
  playing = false;

  private readonly renderer: Renderer;
  private readonly labels: Labels;
  private palette: Palette_t;
  private readonly camera: Camera_t = { x: 0, y: 0, zoom: 1 };
  private follow = true;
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

  seek(index: number): void {
    this.position = index;
    this.scene.seek(index);
    if (this.follow) this.fit(1);
    this.stale = true;
  }

  zoom(factor: number): void {
    this.follow = false;
    this.camera.zoom = Math.min(
      Math.max(this.camera.zoom * factor, 0.005),
      MAX_ZOOM * devicePixelRatio
    );
    this.stale = true;
  }

  /** En píxeles de la página. */
  pan(x: number, y: number): void {
    this.follow = false;
    this.camera.x -= (x * devicePixelRatio) / this.camera.zoom;
    this.camera.y -= (y * devicePixelRatio) / this.camera.zoom;
    this.stale = true;
  }

  /** Vuelve a encuadrar todo, y a seguirlo mientras crece. */
  showAll(): void {
    this.follow = true;
    this.stale = true;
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
  resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    for (const canvas of [this.canvas, this.overlay]) {
      canvas.width = Math.max(1, Math.round(clientWidth * devicePixelRatio));
      canvas.height = Math.max(1, Math.round(clientHeight * devicePixelRatio));
    }
    this.scene.layout.setTall(clientHeight > clientWidth);
    if (this.follow) this.fit(1);
    // Al cambiar de tamaño se borran: sin esto parpadearían.
    this.draw();
  }

  /** Dibuja el fotograma de este momento, en milisegundos. */
  frame(time: number): void {
    const seconds = Math.min((time - this.last) / 1000, MAX_STEP_S);
    this.last = time;
    this.scene.pixel = devicePixelRatio / this.camera.zoom;
    if (this.playing) this.advance(seconds);
    const moving = this.scene.step(seconds);
    const turning = this.follow && this.fit(1 - Math.exp(-seconds * 4));
    // Parada y sin nada en marcha, no gasta batería.
    if (moving || turning || this.stale) this.draw();
  }

  /** La ruta del archivo que hay en un punto del lienzo, en píxeles de la página. */
  pathAt(left: number, top: number): string | null {
    const { scene, camera, canvas } = this;
    const x =
      (left * devicePixelRatio - canvas.width / 2) / camera.zoom + camera.x;
    const y =
      (top * devicePixelRatio - canvas.height / 2) / camera.zoom + camera.y;
    let best = ((REACH * devicePixelRatio) / camera.zoom) ** 2;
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

  /** Acerca la cámara a donde se ve todo. Devuelve si le falta para llegar. */
  private fit(part: number): boolean {
    const { scene, camera, canvas } = this;
    const { layout } = scene;
    let left = 0;
    let right = 0;
    let top = 0;
    let bottom = 0;
    for (let i = 0; i < scene.folderCount; i++) {
      if (!scene.exists(i)) continue;
      const radius = layout.radius[i];
      left = Math.min(left, layout.x[i] - radius);
      right = Math.max(right, layout.x[i] + radius);
      top = Math.min(top, layout.y[i] - radius);
      bottom = Math.max(bottom, layout.y[i] + radius);
    }
    const margin = 2 * MARGIN * devicePixelRatio;
    const zoom = Math.min(
      Math.max(canvas.width - margin, 1) / Math.max(right - left, 1),
      Math.max(canvas.height - margin, 1) / Math.max(bottom - top, 1),
      3 * devicePixelRatio
    );
    const dx = (left + right) / 2 - camera.x;
    const dy = (top + bottom) / 2 - camera.y;
    const dz = zoom - camera.zoom;
    camera.x += dx * part;
    camera.y += dy * part;
    camera.zoom += dz * part;
    return (
      Math.abs(dx) * zoom > 0.2 ||
      Math.abs(dy) * zoom > 0.2 ||
      Math.abs(dz / zoom) > 0.0005
    );
  }
}
