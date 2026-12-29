import { packEnclose, packSiblings } from 'd3-hierarchy';

/** Separación entre archivos, y lo que ocupa una carpeta vacía. */
const GAP = 5.2;
const BASE = 7;
/** Hueco entre una carpeta y la de al lado. */
const MARGIN = 5;

/** Dónde va el archivo número `i` de una carpeta: en espiral, como las pipas de un girasol. */
export const spiral = (i: number): [x: number, y: number] => {
  const angle = i * 2.399963;
  const radius = BASE + GAP * Math.sqrt(i);
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
};

/**
 * Redondea hacia arriba, más cuanto mayor es el número: así una carpeta no cambia
 * de tamaño, ni mueve a las demás, con cada archivo nuevo.
 */
function roomFor(files: number): number {
  if (files < 8) return files;
  const step = 2 ** (Math.floor(Math.log2(files)) - 2);
  return Math.ceil(files / step) * step;
}

/**
 * Coloca las carpetas para que ninguna tape a otra: cada una es un círculo que
 * encierra sus archivos y los círculos de las que lleva dentro. Las madres van
 * siempre antes que las hijas en las listas.
 */
export class Layout {
  /** Dónde debe estar cada carpeta. */
  readonly x: Float32Array;
  readonly y: Float32Array;
  /** Lo que ocupan los archivos de cada una. */
  readonly radius: Float32Array;

  private readonly children: number[][];
  private readonly room: Int32Array;
  /** El círculo que lo encierra todo, y dónde cae dentro el de sus archivos. */
  private readonly outer: Float32Array;
  private readonly ownX: Float32Array;
  private readonly ownY: Float32Array;
  /** Dónde está el centro de cada una en el círculo de su madre. */
  private readonly inX: Float32Array;
  private readonly inY: Float32Array;
  private readonly dirty: Uint8Array;
  private anyDirty = true;
  /** Hacia dónde crece: a la derecha, o hacia arriba si el lienzo es alto. */
  private heading = 0;
  private turned = 0;

  constructor(private readonly parents: Int32Array) {
    const count = parents.length;
    const list = () => new Float32Array(count);
    this.x = list();
    this.y = list();
    this.radius = list();
    this.outer = list();
    this.ownX = list();
    this.ownY = list();
    this.inX = list();
    this.inY = list();
    this.room = new Int32Array(count).fill(-1);
    this.dirty = new Uint8Array(count).fill(1);
    this.children = Array.from({ length: count }, () => []);
    parents.forEach((parent, folder) => {
      if (parent >= 0) this.children[parent].push(folder);
    });
  }

  /** Avisa de que una carpeta tiene ahora estos archivos, o de que se queda sin nada. */
  resize(folder: number, files: number, exists: boolean): void {
    const room = exists ? roomFor(files) : -1;
    if (room === this.room[folder]) return;
    this.room[folder] = room;
    for (let at = folder; at >= 0; at = this.parents[at]) this.dirty[at] = 1;
    this.anyDirty = true;
  }

  setTall(tall: boolean): void {
    const heading = tall ? -Math.PI / 2 : 0;
    if (heading === this.heading) return;
    this.heading = heading;
    this.anyDirty = true;
  }

  /** Vuelve a colocar lo que haya cambiado. Devuelve si ha hecho falta. */
  update(): boolean {
    if (!this.anyDirty) return false;
    this.anyDirty = false;
    for (let folder = this.parents.length - 1; folder >= 0; folder--)
      if (this.dirty[folder]) this.pack(folder);
    this.place();
    return true;
  }

  private pack(folder: number): void {
    this.dirty[folder] = 0;
    const room = this.room[folder];
    if (room < 0) return;
    const radius = BASE + GAP * Math.sqrt(room);
    this.radius[folder] = radius;
    const inside = this.children[folder].filter((c) => this.room[c] >= 0);
    const circles = packSiblings([
      { r: radius + MARGIN },
      ...inside.map((child) => ({ r: this.outer[child] + MARGIN }))
    ]);
    const { x, y, r } = packEnclose(circles);
    this.outer[folder] = r;
    this.ownX[folder] = circles[0].x - x;
    this.ownY[folder] = circles[0].y - y;
    inside.forEach((child, i) => {
      this.inX[child] = circles[i + 1].x - x;
      this.inY[child] = circles[i + 1].y - y;
    });
  }

  /** De dentro del círculo de cada madre a su sitio, con la raíz en el centro. */
  private place(): void {
    const { x, y, ownX, ownY, inX, inY } = this;
    const count = this.parents.length;
    const centerX = new Float32Array(count);
    const centerY = new Float32Array(count);
    const angle = new Float32Array(count);
    // Se gira todo para que lo más largo vaya a lo largo del lienzo. Si la raíz ya
    // está en medio no hay un lado más largo, y se queda como estaba.
    if (Math.hypot(ownX[0], ownY[0]) > this.outer[0] * 0.15)
      this.turned = Math.atan2(-ownY[0], -ownX[0]);
    angle[0] = this.heading - this.turned;
    const cos0 = Math.cos(angle[0]);
    const sin0 = Math.sin(angle[0]);
    centerX[0] = -(ownX[0] * cos0 - ownY[0] * sin0);
    centerY[0] = -(ownX[0] * sin0 + ownY[0] * cos0);
    x[0] = 0;
    y[0] = 0;
    for (let folder = 1; folder < count; folder++) {
      if (this.room[folder] < 0) continue;
      const parent = this.parents[folder];
      const cos = Math.cos(angle[parent]);
      const sin = Math.sin(angle[parent]);
      const cx = centerX[parent] + inX[folder] * cos - inY[folder] * sin;
      const cy = centerY[parent] + inX[folder] * sin + inY[folder] * cos;
      centerX[folder] = cx;
      centerY[folder] = cy;
      // Se gira para que sus archivos queden del lado de la madre.
      const turn =
        Math.atan2(y[parent] - cy, x[parent] - cx) -
        Math.atan2(ownY[folder], ownX[folder]);
      angle[folder] = turn;
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      x[folder] = cx + ownX[folder] * c - ownY[folder] * s;
      y[folder] = cy + ownX[folder] * s + ownY[folder] * c;
    }
  }
}
