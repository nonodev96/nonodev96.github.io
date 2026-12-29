import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum
} from 'd3-force';
import { packEnclose, packSiblings } from 'd3-hierarchy';

/** Separación entre archivos, y lo que ocupa una carpeta vacía. */
const GAP = 5.2;
const BASE = 7;
/** Hueco entre una carpeta y la de al lado, y lo que mide una rama. */
const MARGIN = 5;
const BRANCH = 12;
/** Cuánto se agita todo al cambiar algo, de 0 a 1: poco, para que no tiemble. */
const NUDGE = 0.12;
/** Lo que tira de todo hacia el centro, y cuánto puede cambiar entre lo ancho y lo alto. */
const PULL = 0.03;
const MAX_LEAN = 12;
/** Lo que puede tardar en asentarse al saltar a otro momento. */
const SETTLE_MS = 40;

/** Dónde va el archivo número `i` de una carpeta: en espiral, como las pipas de un girasol. */
export const spiral = (i: number): [x: number, y: number] => {
  const angle = i * 2.399963;
  const radius = BASE + GAP * Math.sqrt(i);
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
};

interface Node_t extends SimulationNodeDatum {
  id: number;
  radius: number;
  x: number;
  y: number;
}

type Link_t = SimulationLinkDatum<Node_t> & { source: Node_t; target: Node_t };

/**
 * Coloca las carpetas con fuerzas, como Gource: cada una tira de sus hijas y empuja a
 * las demás. Así, al aparecer una, las otras se apartan poco a poco y nada da saltos.
 * Las madres van siempre antes que las hijas en las listas.
 */
export class Layout {
  /** Dónde debe estar cada carpeta. */
  readonly x: Float32Array;
  readonly y: Float32Array;
  /** Lo que ocupan los archivos de cada una. */
  readonly radius: Float32Array;

  private readonly nodes: Node_t[];
  private readonly placed: Uint8Array;
  private readonly exists: Uint8Array;
  private readonly children: number[][];
  private hasChanged = true;
  /** Lo ancho del lienzo entre lo alto. */
  private shape = 1;
  /** Con más de 1 aprieta de lado, y con menos, de arriba abajo. */
  private lean = 1;
  /** Con muchas carpetas, cada cuántos fotogramas se calculan las fuerzas. */
  private every = 1;
  private turn = 0;

  private readonly links = forceLink<Node_t, Link_t>()
    .distance(({ source, target }) => source.radius + target.radius + BRANCH)
    .strength(0.7);
  private readonly pullX = forceX<Node_t>(0);
  private readonly pullY = forceY<Node_t>(0);
  private readonly simulation = forceSimulation<Node_t, Link_t>()
    .force('link', this.links)
    .force(
      'push',
      forceManyBody<Node_t>()
        .strength(({ radius }) => -6 * radius)
        .distanceMax(600)
    )
    .force(
      'collide',
      forceCollide<Node_t>(({ radius }) => radius + MARGIN).strength(0.5)
    )
    .force('x', this.pullX)
    .force('y', this.pullY)
    .velocityDecay(0.45)
    .stop();

  constructor(private readonly parents: Int32Array) {
    const count = parents.length;
    this.x = new Float32Array(count);
    this.y = new Float32Array(count);
    this.radius = new Float32Array(count).fill(BASE);
    this.placed = new Uint8Array(count);
    this.exists = new Uint8Array(count);
    this.nodes = Array.from({ length: count }, (_, id) => ({
      id,
      radius: BASE,
      x: 0,
      y: 0
    }));
    this.children = Array.from({ length: count }, () => []);
    parents.forEach((parent, folder) => {
      if (parent >= 0) this.children[parent].push(folder);
    });
  }

  /** Avisa de que una carpeta tiene ahora estos archivos, o de que se queda sin nada. */
  resize(folder: number, files: number, exists: boolean): void {
    const radius = BASE + GAP * Math.sqrt(files);
    if (
      radius === this.radius[folder] &&
      Number(exists) === this.exists[folder]
    )
      return;
    this.radius[folder] = radius;
    this.nodes[folder].radius = radius;
    this.exists[folder] = Number(exists);
    if (!exists) this.placed[folder] = 0;
    this.hasChanged = true;
  }

  /** Lo ancho del lienzo entre lo alto: el dibujo procura tener la misma forma. */
  setShape(shape: number): void {
    if (Math.abs(shape / this.shape - 1) < 0.02) return;
    this.shape = shape;
    this.hasChanged = true;
  }

  /** Un paso de las fuerzas. Aprieta por donde sobra, para llenar el lienzo. */
  private tick(): void {
    let left = 0;
    let right = 0;
    let top = 0;
    let bottom = 0;
    for (const { x, y, radius } of this.simulation.nodes()) {
      left = Math.min(left, x - radius);
      right = Math.max(right, x + radius);
      top = Math.min(top, y - radius);
      bottom = Math.max(bottom, y + radius);
    }
    const excess = (right - left) / (bottom - top) / this.shape;
    this.lean = Math.min(
      Math.max(this.lean * excess ** 0.03, 1 / MAX_LEAN),
      MAX_LEAN
    );
    this.pullX.strength(PULL * this.lean);
    this.pullY.strength(PULL / this.lean);
    this.simulation.tick();
  }

  /** Avanza un fotograma. Devuelve si algo se mueve aún. */
  step(): boolean {
    if (this.hasChanged) {
      this.refresh();
      this.simulation.alpha(Math.max(this.simulation.alpha(), NUDGE));
    }
    if (this.simulation.alpha() < 0.004) return false;
    if (++this.turn % this.every) return true;
    const start = performance.now();
    this.tick();
    // Que no se lleve más de una parte del fotograma.
    const spent = performance.now() - start;
    this.every = Math.min(Math.max(Math.round(spent / 5), 1), 6);
    this.save();
    return true;
  }

  /** Coloca de una vez lo que hay ahora, para saltar a otro momento. */
  settle(): void {
    if (!this.hasChanged) return;
    let missing = 0;
    let total = 0;
    for (let folder = 1; folder < this.nodes.length; folder++) {
      if (!this.exists[folder]) continue;
      total++;
      if (!this.placed[folder]) missing++;
    }
    // Si casi todo es nuevo, se parte de unos círculos que no se cruzan.
    if (missing > total * 0.3) this.pack();
    this.refresh();
    this.simulation.alpha(missing ? 0.6 : 0.2);
    const end = performance.now() + SETTLE_MS;
    while (this.simulation.alpha() > 0.02 && performance.now() < end)
      this.tick();
    this.save();
  }

  /** Pone en marcha las carpetas que hay. Las nuevas salen de su madre, hacia fuera. */
  private refresh(): void {
    this.hasChanged = false;
    const { nodes, parents, placed, exists } = this;
    const active = nodes.filter(({ id }) => id === 0 || exists[id]);
    for (const node of active) {
      const { id } = node;
      if (!id || placed[id]) continue;
      placed[id] = 1;
      const parent = nodes[parents[id]];
      const before = nodes[Math.max(parents[parent.id], 0)];
      const out = Math.atan2(parent.y - before.y, parent.x - before.x);
      const angle = out + (((id * 0.618) % 1) - 0.5) * 2.4;
      node.x = parent.x + Math.cos(angle) * parent.radius;
      node.y = parent.y + Math.sin(angle) * parent.radius;
      node.vx = 0;
      node.vy = 0;
    }
    this.simulation.nodes(active);
    this.links.links(
      active
        .slice(1)
        .map((target) => ({ source: nodes[parents[target.id]], target }))
    );
  }

  private save(): void {
    for (const { id, x, y } of this.simulation.nodes()) {
      this.x[id] = x;
      this.y[id] = y;
    }
  }

  /** Cada carpeta es un círculo que encierra sus archivos y los de las que lleva dentro. */
  private pack(): void {
    const { nodes, parents, exists, children, radius } = this;
    const count = nodes.length;
    const outer = new Float32Array(count);
    const own = Array.from({ length: count }, () => ({ x: 0, y: 0 }));
    const inside = Array.from({ length: count }, () => ({ x: 0, y: 0 }));
    for (let folder = count - 1; folder >= 0; folder--) {
      if (folder && !exists[folder]) continue;
      const kids = children[folder].filter((child) => exists[child]);
      const circles = packSiblings([
        { r: radius[folder] + MARGIN },
        ...kids.map((child) => ({ r: outer[child] + MARGIN }))
      ]);
      const { x, y, r } = packEnclose(circles);
      outer[folder] = r;
      own[folder] = { x: circles[0].x - x, y: circles[0].y - y };
      kids.forEach((child, i) => {
        inside[child] = { x: circles[i + 1].x - x, y: circles[i + 1].y - y };
      });
    }
    nodes[0].x = 0;
    nodes[0].y = 0;
    const centers = Array.from({ length: count }, () => ({ x: 0, y: 0 }));
    const angles = new Float32Array(count);
    // Lo más largo, a lo largo del lienzo.
    angles[0] =
      (this.shape < 1 ? -Math.PI / 2 : 0) - Math.atan2(-own[0].y, -own[0].x);
    const rotate = ({ x, y }: { x: number; y: number }, angle: number) => ({
      x: x * Math.cos(angle) - y * Math.sin(angle),
      y: x * Math.sin(angle) + y * Math.cos(angle)
    });
    const root = rotate(own[0], angles[0]);
    centers[0] = { x: -root.x, y: -root.y };
    for (let folder = 1; folder < count; folder++) {
      if (!exists[folder]) continue;
      const parent = parents[folder];
      const at = rotate(inside[folder], angles[parent]);
      const x = centers[parent].x + at.x;
      const y = centers[parent].y + at.y;
      centers[folder] = { x, y };
      // Se gira para que sus archivos queden del lado de la madre.
      angles[folder] =
        Math.atan2(nodes[parent].y - y, nodes[parent].x - x) -
        Math.atan2(own[folder].y, own[folder].x);
      const place = rotate(own[folder], angles[folder]);
      nodes[folder].x = x + place.x;
      nodes[folder].y = y + place.y;
      nodes[folder].vx = 0;
      nodes[folder].vy = 0;
      this.placed[folder] = 1;
    }
    // La raíz queda en un extremo: se corre todo para que el centro sea el del dibujo.
    const all = nodes.filter(({ id }) => !id || exists[id]);
    const middleX = all.reduce((sum, { x }) => sum + x, 0) / all.length;
    const middleY = all.reduce((sum, { y }) => sum + y, 0) / all.length;
    for (const node of all) {
      node.x -= middleX;
      node.y -= middleY;
    }
  }
}
