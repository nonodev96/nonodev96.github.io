import type { Palette_t } from './colors';
import { AUTHOR_RADIUS, type Camera_t } from './renderer';
import type { Scene } from './scene';

const MAX_FOLDERS = 40;
const MAX_FILES = 25;
/** En un lienzo pequeño, uno por cada tantos píxeles de la página. */
const PER_FOLDER = 9000;
const PER_FILE = 25_000;
/** Lo que tarda un nombre en aparecer o irse. */
const FADE_S = 0.25;
const FOLDER_SIZE = 11;

/** «Ana Belén Cruz» es AC, y «nonodev96», N. */
const initialsOf = (name: string): string => {
  const words = name.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word));
  const [first = '', last = ''] = [words[0], words.slice(1).at(-1)];
  return [first, last]
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
};

type Box_t = [left: number, top: number, right: number, bottom: number];

/**
 * Escribe los nombres encima del dibujo, sin que se tapen. Los de las carpetas aparecen
 * y se van poco a poco, y el que ya está tiene preferencia: así no parpadean.
 */
export class Labels {
  private readonly context: CanvasRenderingContext2D;
  private readonly initials: string[];
  /** Lo que mide cada nombre, con letra de un píxel. */
  private readonly widths = new Map<string, number>();
  private used: Box_t[] = [];
  /** Las carpetas con más archivos, y de qué commit son. */
  private largest: number[] = [];
  private largestAt = -1;
  /** Cuánto se ve el nombre de cada carpeta, de 0 a 1. */
  private readonly seen = new Map<number, number>();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly scene: Scene
  ) {
    this.context = canvas.getContext('2d')!;
    this.initials = scene.authorNames.map(initialsOf);
  }

  /** Decide qué carpetas llevan nombre. Devuelve si alguno está apareciendo o yéndose. */
  step(seconds: number, camera: Camera_t, names: boolean): boolean {
    const { scene, seen } = this;
    if (this.largestAt !== scene.index) {
      this.largestAt = scene.index;
      this.largest = this.findLargest();
    }
    const boxes: Box_t[] = [];
    const most = this.room(camera, PER_FOLDER, MAX_FOLDERS);
    const wanted = new Set<number>();
    const candidates = names
      ? [
          ...[...seen.keys()].filter((folder) => scene.exists(folder)),
          ...this.largest.filter((folder) => !seen.has(folder))
        ]
      : [];
    for (const folder of candidates) {
      if (wanted.size >= most) break;
      const box = this.folderBox(folder, camera);
      if (!box || overlaps(boxes, box)) continue;
      boxes.push(box);
      wanted.add(folder);
      if (!seen.has(folder)) seen.set(folder, 0);
    }
    let isFading = false;
    for (const [folder, alpha] of seen) {
      const goal = Number(wanted.has(folder));
      if (alpha === goal) {
        if (!goal) seen.delete(folder);
        continue;
      }
      isFading = true;
      const change = seconds / FADE_S;
      seen.set(
        folder,
        goal ? Math.min(1, alpha + change) : Math.max(0, alpha - change)
      );
    }
    return isFading;
  }

  draw(camera: Camera_t, palette: Palette_t, names: boolean): void {
    const { context, canvas, scene } = this;
    const { ratio } = camera;
    context.clearRect(0, 0, canvas.width, canvas.height);
    this.used = [];
    context.textBaseline = 'middle';
    context.lineJoin = 'round';
    context.lineWidth = 3 * ratio;
    context.strokeStyle = palette.halo;
    const toLeft = (x: number) =>
      (x - camera.x) * camera.zoom + canvas.width / 2;
    const toTop = (y: number) =>
      (y - camera.y) * camera.zoom + canvas.height / 2;

    context.fillStyle = palette.text;
    context.font = `700 ${FOLDER_SIZE * ratio}px ${palette.font}`;
    for (const [folder, alpha] of this.seen) {
      const box = this.folderBox(folder, camera);
      if (!box) continue;
      context.globalAlpha = alpha;
      this.text(scene.folderNames[folder], box[0], (box[1] + box[3]) / 2);
    }

    const authors = [...scene.authors.values()];
    context.fillStyle = '#fff';
    context.font = `700 ${11 * ratio}px ${palette.font}`;
    context.textAlign = 'center';
    for (const author of authors) {
      context.globalAlpha = Math.max(0, scene.presence(author));
      context.fillText(
        this.initials[author.id],
        toLeft(author.x),
        toTop(author.y) + ratio
      );
    }
    context.textAlign = 'left';
    context.fillStyle = palette.ink;
    context.font = `700 ${13 * ratio}px ${palette.font}`;
    for (const author of authors.reverse()) {
      context.globalAlpha = Math.max(0, scene.presence(author));
      const left = toLeft(author.x) + (AUTHOR_RADIUS + 5) * ratio;
      this.write(
        scene.authorNames[author.id],
        left,
        toTop(author.y),
        13 * ratio
      );
    }

    if (names) {
      context.font = `${11 * ratio}px ${palette.font}`;
      const hit = scene.beams.filter(({ life }) => life < 0.9);
      for (const { folder, file, x, y, life } of hit.slice(
        -this.room(camera, PER_FILE, MAX_FILES)
      )) {
        context.globalAlpha = Math.min(1, (0.9 - life) * 8, life * 3);
        this.write(
          scene.fileNames[file],
          toLeft(scene.x[folder] + x) + 7 * ratio,
          toTop(scene.y[folder] + y),
          11 * ratio
        );
      }
    }
    context.globalAlpha = 1;
  }

  private room({ ratio }: Camera_t, each: number, most: number): number {
    const { width, height } = this.canvas;
    return Math.min(Math.ceil((width * height) / ratio ** 2 / each), most);
  }

  private findLargest(): number[] {
    const { scene } = this;
    const folders: number[] = [];
    for (let i = 1; i < scene.folderCount; i++)
      if (scene.exists(i)) folders.push(i);
    return folders
      .sort((a, b) => scene.filesUnder(b) - scene.filesUnder(a))
      .slice(0, MAX_FOLDERS * 2);
  }

  /** Lo que ocupa el nombre de una carpeta, o null si cae fuera. */
  private folderBox(folder: number, camera: Camera_t): Box_t | null {
    const { canvas, scene } = this;
    const { ratio, zoom } = camera;
    const size = FOLDER_SIZE * ratio;
    const left =
      (scene.x[folder] - camera.x) * zoom + canvas.width / 2 + 7 * ratio;
    const middle = (scene.y[folder] - camera.y) * zoom + canvas.height / 2;
    const right = left + this.widthOf(scene.folderNames[folder]) * size;
    if (
      right < 0 ||
      left > canvas.width ||
      middle < 0 ||
      middle > canvas.height
    )
      return null;
    return [left, middle - size * 0.6, right, middle + size * 0.6];
  }

  private widthOf(text: string): number {
    let width = this.widths.get(text);
    if (width === undefined) {
      const { context } = this;
      const { font } = context;
      context.font = `700 100px ${getComputedStyle(this.canvas).fontFamily}`;
      width = context.measureText(text).width / 100;
      context.font = font;
      this.widths.set(text, width);
    }
    return width;
  }

  private write(text: string, left: number, middle: number, size: number) {
    const { canvas, used } = this;
    const box: Box_t = [
      left,
      middle - size * 0.6,
      left + this.widthOf(text) * size,
      middle + size * 0.6
    ];
    if (left > canvas.width || middle < 0 || middle > canvas.height) return;
    if (box[2] < 0 || overlaps(used, box)) return;
    used.push(box);
    this.text(text, left, middle);
  }

  private text(text: string, left: number, middle: number): void {
    this.context.strokeText(text, left, middle);
    this.context.fillText(text, left, middle);
  }
}

const overlaps = (boxes: Box_t[], [left, top, right, bottom]: Box_t) =>
  boxes.some(([l, t, r, b]) => left < r && right > l && top < b && bottom > t);
