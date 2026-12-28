import type { Palette_t } from './colors';
import type { Camera_t } from './renderer';
import type { Scene } from './scene';

const MAX_FOLDERS = 40;
const MAX_FILES = 25;

/** Escribe los nombres encima del dibujo, sin que se tapen: van antes los que importan. */
export class Labels {
  private readonly context: CanvasRenderingContext2D;
  private used: [left: number, top: number, right: number, bottom: number][] =
    [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly scene: Scene
  ) {
    this.context = canvas.getContext('2d')!;
  }

  draw(camera: Camera_t, palette: Palette_t, names: boolean): void {
    const { context, canvas, scene } = this;
    const ratio = devicePixelRatio;
    context.clearRect(0, 0, canvas.width, canvas.height);
    this.used = [];
    context.textBaseline = 'middle';
    context.lineJoin = 'round';
    context.lineWidth = 3 * ratio;
    context.strokeStyle = palette.halo;
    const write = (text: string, x: number, y: number, size: number) => {
      const left = (x - camera.x) * camera.zoom + canvas.width / 2;
      const top = (y - camera.y) * camera.zoom + canvas.height / 2;
      this.write(text, left, top, size * ratio);
    };

    context.fillStyle = palette.ink;
    context.font = `700 ${13 * ratio}px ${palette.font}`;
    for (const { id, x, y } of [...scene.authors.values()].reverse())
      write(scene.authorNames[id], x + (13 * ratio) / camera.zoom, y, 13);
    if (!names) return;

    context.font = `${11 * ratio}px ${palette.font}`;
    const beside = (7 * ratio) / camera.zoom;
    for (const { folder, file, x, y } of scene.beams.slice(-MAX_FILES))
      write(
        scene.fileNames[file],
        scene.x[folder] + x + beside,
        scene.y[folder] + y,
        11
      );
    context.fillStyle = palette.text;
    context.font = `700 ${11 * ratio}px ${palette.font}`;
    for (const folder of this.largest())
      write(
        scene.folderNames[folder],
        scene.x[folder] + beside,
        scene.y[folder],
        11
      );
  }

  /** Las carpetas con más archivos. */
  private largest(): number[] {
    const { scene } = this;
    const folders: number[] = [];
    for (let i = 1; i < scene.folderCount; i++)
      if (scene.exists(i)) folders.push(i);
    return folders
      .sort((a, b) => scene.filesUnder(b) - scene.filesUnder(a))
      .slice(0, MAX_FOLDERS);
  }

  private write(text: string, left: number, middle: number, size: number) {
    const { context, canvas, used } = this;
    if (left > canvas.width || middle < 0 || middle > canvas.height) return;
    const right = left + context.measureText(text).width;
    const top = middle - size * 0.6;
    const bottom = middle + size * 0.6;
    if (right < 0) return;
    for (const [l, t, r, b] of used)
      if (left < r && right > l && top < b && bottom > t) return;
    used.push([left, top, right, bottom]);
    context.strokeText(text, left, middle);
    context.fillText(text, left, middle);
  }
}
