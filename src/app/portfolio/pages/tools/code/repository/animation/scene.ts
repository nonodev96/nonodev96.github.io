import type { Change_t, RepoCommit_t } from '../repository.types';
import { fileType } from '../stats';
import { colorOf, type Rgb_t } from './colors';
import { Layout, spiral } from './layout';

/** Números por archivo en `Scene.files`: carpeta, x, y, cuándo se tocó, color y si es nuevo. */
export const FILE_SIZE = 8;

/** Lo que tarda en apagarse lo que se acaba de tocar, en segundos. */
export const GLOW_S = 0.8;
const BEAM_S = 0.7;
/** Los rayos de un commit salen uno tras otro, como mucho durante esto. */
const VOLLEY_S = 0.4;
const BETWEEN_S = 0.03;
/** El muelle que lleva cada carpeta a su sitio, con el freno justo para no rebotar. */
const SPRING = 90;
const DAMPING = 2 * Math.sqrt(SPRING);
/** Con más no se distinguen. */
const MAX_BEAMS = 300;
/** Un autor se va si lleva este tiempo sin hacer nada. */
const AUTHOR_S = 4;
/** Con más se taparían: se van los que llevan más tiempo sin hacer nada. */
const MAX_AUTHORS = 12;
/** Lo que se separan de lo que cambian y entre ellos, en píxeles de la página. */
const AWAY = 40;
const APART = 28;

export interface Beam_t {
  author: number;
  folder: number;
  file: number;
  /** Respecto a su carpeta. */
  x: number;
  y: number;
  change: Change_t;
  /** De 1 a 0. Con más de 1 aún no ha salido. */
  life: number;
}

/** Un archivo borrado, mientras se apaga. */
export interface Ghost_t {
  folder: number;
  x: number;
  y: number;
  life: number;
}

export interface Author_t {
  id: number;
  x: number;
  y: number;
  /** Hacia dónde va. */
  toX: number;
  toY: number;
  seen: number;
}

/**
 * Qué archivos hay en cada momento de la historia y dónde están. No sabe nada de
 * dibujar. Los archivos no se mueven dentro de su carpeta, así que por fotograma
 * solo hay que calcular las carpetas.
 */
export class Scene {
  readonly fileNames: string[] = [];
  readonly filePaths: string[] = [];
  readonly folderNames: string[] = [''];
  readonly authorNames: string[] = [];
  readonly parents: Int32Array;
  readonly layout: Layout;

  /** Dónde está cada carpeta ahora mismo, de camino a su sitio. */
  readonly x: Float32Array;
  readonly y: Float32Array;
  /** Los archivos que hay, seguidos, tal como los lee la tarjeta gráfica. */
  readonly files: Float32Array;
  fileCount = 0;
  /** El trozo de `files` que ha cambiado. */
  changedFrom = Number.POSITIVE_INFINITY;
  changedTo = 0;

  beams: Beam_t[] = [];
  ghosts: Ghost_t[] = [];
  /** Cuántos archivos hay de cada extensión. */
  readonly types = new Map<string, number>();
  readonly authors = new Map<number, Author_t>();
  /** El último commit aplicado; -1, ninguno. */
  index = -1;
  time = 0;
  /** Lo que mide un píxel de la página: depende de lo cerca que esté la cámara. */
  pixel = 1;

  /** Los archivos de cada commit van en `changes`, desde starts[i] hasta starts[i + 1]. */
  private readonly starts: Uint32Array;
  /** De los de cada commit, cuántos no son cosa de su autor. Van los primeros. */
  private readonly quiet: Uint32Array;
  private readonly changes: Uint32Array;
  private readonly kinds: Change_t[] = [];
  private readonly commitAuthors: Uint32Array;

  private readonly folderOf: Uint32Array;
  private readonly colors: Rgb_t[];
  private readonly typeOf: string[];
  private readonly speedX: Float32Array;
  private readonly speedY: Float32Array;
  /**
   * Los archivos de cada carpeta, y el puesto de cada uno en ella. Al borrar uno queda
   * un hueco (-1) para el siguiente: así los demás no cambian de sitio.
   */
  private readonly inFolder: number[][];
  private readonly slots: Uint32Array;
  /** En qué puesto de `files` está cada archivo, y al revés. */
  private readonly places: Int32Array;
  private readonly atPlace: Uint32Array;
  /** Los archivos de cada carpeta con los de las que lleva dentro. */
  private readonly totals: Uint32Array;
  private readonly shown: Uint8Array;

  constructor(readonly commits: RepoCommit_t[]) {
    const ids = new Map<string, number>();
    const folders = new Map([['', 0]]);
    const authors = new Map<string, number>();
    const parents = [-1];
    const folderOf: number[] = [];
    const changes: number[] = [];
    const folderId = (path: string): number => {
      const known = folders.get(path);
      if (known !== undefined) return known;
      const slash = path.lastIndexOf('/');
      const parent = folderId(path.slice(0, Math.max(slash, 0)));
      folders.set(path, parents.length);
      this.folderNames.push(path.slice(slash + 1));
      return parents.push(parent) - 1;
    };
    this.starts = new Uint32Array(commits.length + 1);
    this.quiet = new Uint32Array(commits.length);
    this.commitAuthors = new Uint32Array(commits.length);
    commits.forEach(({ author, files, fixes = [] }, i) => {
      this.quiet[i] = fixes.length;
      let who = authors.get(author);
      if (who === undefined) {
        who = this.authorNames.push(author) - 1;
        authors.set(author, who);
      }
      this.commitAuthors[i] = who;
      for (const [change, path] of [...fixes, ...files]) {
        let id = ids.get(path);
        if (id === undefined) {
          const slash = path.lastIndexOf('/');
          id = this.filePaths.push(path) - 1;
          ids.set(path, id);
          this.fileNames.push(path.slice(slash + 1));
          folderOf.push(folderId(path.slice(0, Math.max(slash, 0))));
        }
        changes.push(id);
        this.kinds.push(change);
      }
      this.starts[i + 1] = changes.length;
    });
    this.changes = Uint32Array.from(changes);
    this.folderOf = Uint32Array.from(folderOf);
    this.parents = Int32Array.from(parents);
    this.colors = this.fileNames.map(colorOf);
    this.typeOf = this.fileNames.map(fileType);
    this.speedX = new Float32Array(parents.length);
    this.speedY = new Float32Array(parents.length);
    const count = folderOf.length;
    this.files = new Float32Array(count * FILE_SIZE);
    this.slots = new Uint32Array(count);
    this.places = new Int32Array(count).fill(-1);
    this.atPlace = new Uint32Array(count);
    this.inFolder = parents.map(() => []);
    this.totals = new Uint32Array(parents.length);
    this.shown = new Uint8Array(parents.length);
    this.x = new Float32Array(parents.length);
    this.y = new Float32Array(parents.length);
    this.layout = new Layout(this.parents);
  }

  get folderCount(): number {
    return this.parents.length;
  }

  exists(folder: number): boolean {
    return this.totals[folder] > 0 || folder === 0;
  }

  filesUnder(folder: number): number {
    return this.totals[folder];
  }

  /** El archivo que ocupa un puesto de `files`. */
  fileAt(place: number): number {
    return this.atPlace[place];
  }

  /** Aplica el commit siguiente, con sus rayos. */
  next(): void {
    this.apply(this.index + 1, true);
  }

  /** Salta a un commit, sin animar el camino. */
  seek(index: number): void {
    this.beams = [];
    this.ghosts = [];
    this.authors.clear();
    if (index < this.index) this.clear();
    while (this.index < index) this.apply(this.index + 1, false);
    this.layout.settle();
    this.x.set(this.layout.x);
    this.y.set(this.layout.y);
    this.speedX.fill(0);
    this.speedY.fill(0);
    this.shown.fill(1);
  }

  /** Avanza el tiempo. Devuelve si algo se está moviendo. */
  step(seconds: number): boolean {
    this.time += seconds;
    const settling = this.layout.step();
    const brake = Math.exp(-seconds * DAMPING);
    let moved = 0;
    const { x, y, speedX, speedY, layout, parents, shown } = this;
    for (let folder = 0; folder < parents.length; folder++) {
      if (!this.exists(folder)) {
        shown[folder] = 0;
        continue;
      }
      // Las nuevas salen de su madre.
      if (!shown[folder]) {
        shown[folder] = 1;
        const from = Math.max(parents[folder], 0);
        x[folder] = x[from];
        y[folder] = y[from];
        speedX[folder] = 0;
        speedY[folder] = 0;
      }
      const dx = layout.x[folder] - x[folder];
      const dy = layout.y[folder] - y[folder];
      speedX[folder] = (speedX[folder] + dx * SPRING * seconds) * brake;
      speedY[folder] = (speedY[folder] + dy * SPRING * seconds) * brake;
      x[folder] += speedX[folder] * seconds;
      y[folder] += speedY[folder] * seconds;
      moved = Math.max(
        moved,
        Math.abs(dx),
        Math.abs(dy),
        Math.abs(speedX[folder]),
        Math.abs(speedY[folder])
      );
    }
    this.beams = this.beams.filter((beam) => {
      beam.life -= seconds / BEAM_S;
      return beam.life > 0;
    });
    this.ghosts = this.ghosts.filter((ghost) => {
      ghost.life -= seconds / GLOW_S;
      return ghost.life > 0;
    });
    this.moveAuthors(seconds);
    return (
      settling ||
      moved > 0.05 ||
      this.ghosts.length > 0 ||
      this.beams.length > 0 ||
      this.authors.size > 0
    );
  }

  /** De 1 a 0, mientras un autor se va. */
  presence({ seen }: Author_t): number {
    return Math.min(1, AUTHOR_S - (this.time - seen));
  }

  private moveAuthors(seconds: number): void {
    const ease = 1 - Math.exp(-seconds * 4);
    const all = [...this.authors.values()];
    for (const author of all) {
      if (this.presence(author) <= 0) this.authors.delete(author.id);
      author.x += (author.toX - author.x) * ease;
      author.y += (author.toY - author.y) * ease;
      // Que no se tapen entre ellos.
      for (const other of all) {
        if (other === author) continue;
        const dx = author.x - other.x || author.id - other.id;
        const dy = author.y - other.y;
        const distance = Math.hypot(dx, dy);
        const push = Math.max(0, APART * this.pixel - distance) / distance;
        author.x += dx * push * ease;
        author.y += dy * push * ease;
      }
    }
  }

  private apply(index: number, animate: boolean): void {
    this.index = index;
    const author = this.commitAuthors[index];
    const from = this.starts[index] + this.quiet[index];
    const to = this.starts[index + 1];
    for (let i = this.starts[index]; i < from; i++) {
      const file = this.changes[i];
      if (this.kinds[i] === 'D') this.remove(file);
      else if (this.places[file] < 0) {
        this.add(file);
        // Que se vean crecer, pero sin rayo: no se sabe de quién son.
        if (animate) this.write(file, this.time + Math.random() * 0.3, true);
      }
    }
    let sumX = 0;
    let sumY = 0;
    const between = Math.min(BETWEEN_S, VOLLEY_S / Math.max(to - from, 1));
    for (let i = from; i < to; i++) {
      const file = this.changes[i];
      const change = this.kinds[i];
      const folder = this.folderOf[file];
      const [x, y] = spiral(
        this.places[file] < 0 ? this.freeSlot(folder) : this.slots[file]
      );
      const delay = (i - from) * between;
      const isNew = this.places[file] < 0;
      if (change === 'D') this.remove(file);
      else if (isNew) this.add(file);
      if (!animate) continue;
      if (change !== 'D') this.write(file, this.time + delay, isNew);
      else if (!isNew && this.ghosts.length < MAX_BEAMS)
        this.ghosts.push({ folder, x, y, life: 1 + delay / GLOW_S });
      const near = this.shown[folder] ? folder : this.closest(folder);
      sumX += this.x[near] + x;
      sumY += this.y[near] + y;
      if (this.beams.length < MAX_BEAMS)
        this.beams.push({
          author,
          folder,
          file,
          x,
          y,
          change,
          life: 1 + delay / BEAM_S
        });
    }
    if (!animate || from === to) return;
    this.call(author, sumX / (to - from), sumY / (to - from));
  }

  /** Lleva a un autor cerca de lo que ha cambiado. */
  private call(id: number, x: number, y: number): void {
    // Un poco apartado, y cada uno hacia un lado.
    const angle = id * 2.4;
    const toX = x + Math.cos(angle) * AWAY * this.pixel;
    const toY = y + Math.sin(angle) * AWAY * this.pixel;
    const { x: atX, y: atY } = this.authors.get(id) ?? { x: toX, y: toY };
    // Al volver a ponerlo pasa al final: el primero es el que lleva más sin salir.
    this.authors.delete(id);
    this.authors.set(id, { id, x: atX, y: atY, toX, toY, seen: this.time });
    if (this.authors.size > MAX_AUTHORS)
      this.authors.delete(this.authors.keys().next().value!);
  }

  private closest(folder: number): number {
    let at = folder;
    while (at > 0 && !this.shown[at]) at = this.parents[at];
    return at;
  }

  private add(file: number): void {
    const folder = this.folderOf[file];
    const place = this.fileCount++;
    this.places[file] = place;
    this.atPlace[place] = file;
    const slot = this.freeSlot(folder);
    this.inFolder[folder][slot] = file;
    this.slots[file] = slot;
    this.count(folder, 1);
    this.types.set(
      this.typeOf[file],
      (this.types.get(this.typeOf[file]) ?? 0) + 1
    );
    this.write(file, -GLOW_S);
  }

  private remove(file: number): void {
    const place = this.places[file];
    if (place < 0) return;
    const folder = this.folderOf[file];
    this.types.set(this.typeOf[file], this.types.get(this.typeOf[file])! - 1);
    const siblings = this.inFolder[folder];
    siblings[this.slots[file]] = -1;
    while (siblings.at(-1) === -1) siblings.pop();
    // El último de la lista ocupa su puesto en la memoria, no en el dibujo.
    this.fileCount--;
    const last = this.atPlace[this.fileCount];
    this.places[file] = -1;
    if (last !== file) {
      const old = this.fileCount * FILE_SIZE;
      const touched = this.files[old + 3];
      const isNew = this.files[old + 7] > 0;
      this.places[last] = place;
      this.atPlace[place] = last;
      this.write(last, touched, isNew);
    }
    this.count(folder, -1);
  }

  private freeSlot(folder: number): number {
    const siblings = this.inFolder[folder];
    const hole = siblings.indexOf(-1);
    return hole < 0 ? siblings.length : hole;
  }

  private count(folder: number, by: number): void {
    for (let at = folder; at >= 0; at = this.parents[at]) {
      this.totals[at] += by;
      this.layout.resize(at, this.inFolder[at].length, this.exists(at));
    }
  }

  private write(file: number, touched?: number, isNew = false): void {
    const place = this.places[file];
    const at = place * FILE_SIZE;
    const [x, y] = spiral(this.slots[file]);
    this.files[at] = this.folderOf[file];
    this.files[at + 1] = x;
    this.files[at + 2] = y;
    if (touched !== undefined) {
      this.files[at + 3] = touched;
      this.files[at + 7] = Number(isNew);
    }
    this.files.set(this.colors[file], at + 4);
    this.changedFrom = Math.min(this.changedFrom, place);
    this.changedTo = Math.max(this.changedTo, place + 1);
  }

  private clear(): void {
    this.index = -1;
    this.fileCount = 0;
    this.places.fill(-1);
    this.totals.fill(0);
    this.types.clear();
    for (const files of this.inFolder) files.length = 0;
    for (let folder = 0; folder < this.folderCount; folder++)
      this.layout.resize(folder, 0, folder === 0);
  }
}
