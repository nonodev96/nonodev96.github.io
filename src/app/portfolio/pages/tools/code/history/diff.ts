import type { Piece_t } from '../image/tokens';

/** Con más cambios que estos, lo de en medio se da por cambiado entero. */
const MAX_EDITS = 2000;

/** Con más líneas nuevas que estas no se animan: sería lento y no se seguiría. */
const MAX_ANIMATED = 200;

/** Las líneas sin cambios que se dejan alrededor de cada cambio. */
const CONTEXT = 3;

/**
 * Qué línea de `a` es cada línea de `b`, o -1 si es nueva. Es el algoritmo de
 * Myers, el que usa Git: el menor número de líneas quitadas y añadidas.
 */
export function matchLines(a: string[], b: string[]): Int32Array {
  const match = new Int32Array(b.length).fill(-1);
  let start = 0;
  let endA = a.length;
  let endB = b.length;
  while (start < endA && start < endB && a[start] === b[start]) {
    match[start] = start;
    start++;
  }
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    match[--endB] = --endA;
  }
  const n = endA - start;
  const m = endB - start;
  if (!n || !m) return match;

  const max = Math.min(n + m, MAX_EDITS);
  const zero = max + 1;
  /** Hasta dónde se llega en `a` por cada diagonal, y cómo estaba en cada paso. */
  const reach = new Int32Array(2 * max + 3);
  const steps: Int32Array[] = [];
  const goesDown = (at: (k: number) => number, k: number, d: number) =>
    k === -d || (k !== d && at(k - 1) < at(k + 1));

  for (let d = 0; d <= max; d++) {
    steps.push(reach.slice(zero - d - 1, zero + d + 2));
    const at = (k: number) => reach[zero + k];
    for (let k = -d; k <= d; k += 2) {
      let x = goesDown(at, k, d) ? at(k + 1) : at(k - 1) + 1;
      while (x < n && x - k < m && a[start + x] === b[start + x - k]) x++;
      reach[zero + k] = x;
      if (x < n || x - k < m) continue;
      // Se ha llegado al final: se vuelve atrás apuntando las que coinciden.
      let [i, j] = [n, m];
      for (let back = d; back >= 0; back--) {
        const before = (key: number) => steps[back][key + back + 1];
        const now = i - j;
        const from = goesDown(before, now, back) ? now + 1 : now - 1;
        const oldI = back ? before(from) : 0;
        const oldJ = back ? oldI - from : 0;
        while (i > oldI && j > oldJ) match[start + --j] = start + --i;
        [i, j] = [oldI, oldJ];
      }
      return match;
    }
  }
  return match;
}

export type RowKind_t = 'same' | 'added' | 'removed';

export interface Row_t {
  /** El mismo mientras la línea siga en pantalla, para que se vea moverse. */
  id: number;
  kind: RowKind_t;
  pieces: Piece_t[];
  text: string;
  /** Línea del archivo, desde 1; null si está quitada. */
  line: number | null;
  /** Acaba de aparecer y se anima. */
  isNew: boolean;
}

export interface Gap_t {
  id: number;
  /** Cuántas líneas sin cambios se han saltado. */
  hidden: number;
}

const textOf = (pieces: Piece_t[]) => pieces.map(({ text }) => text).join('');

let lastId = 0;

/**
 * Las filas de una versión comparada con la anterior: lo quitado va delante de lo
 * que lo sustituye. Las líneas que ya estaban en `shown` conservan su identificador.
 */
export function buildRows(
  older: Piece_t[][],
  newer: Piece_t[][],
  shown: Row_t[]
): Row_t[] {
  const oldTexts = older.map(textOf);
  const newTexts = newer.map(textOf);
  const match = matchLines(oldTexts, newTexts);
  const rows: Row_t[] = [];
  const add = (
    kind: RowKind_t,
    pieces: Piece_t[],
    text: string,
    line: number | null
  ) => rows.push({ id: 0, kind, pieces, text, line, isNew: false });

  let nextOld = 0;
  let firstAdded = 0;
  /** Escribe lo quitado hasta `oldEnd` y lo añadido hasta `newEnd`. */
  const flush = (oldEnd: number, newEnd: number) => {
    for (; nextOld < oldEnd; nextOld++)
      add('removed', older[nextOld], oldTexts[nextOld], null);
    for (; firstAdded < newEnd; firstAdded++)
      add('added', newer[firstAdded], newTexts[firstAdded], firstAdded + 1);
  };
  match.forEach((old, i) => {
    if (old < 0) return;
    flush(old, i);
    add('same', newer[i], newTexts[i], i + 1);
    nextOld = old + 1;
    firstAdded = i + 1;
  });
  flush(older.length, newer.length);

  const kept = matchLines(
    shown.map((row) => row.text),
    rows.map((row) => row.text)
  );
  const fresh = kept.reduce((sum, old) => sum + (old < 0 ? 1 : 0), 0);
  const animated = shown.length > 0 && fresh <= MAX_ANIMATED;
  rows.forEach((row, i) => {
    row.id = kept[i] < 0 ? ++lastId : shown[kept[i]].id;
    row.isNew = animated && kept[i] < 0;
  });
  return rows;
}

/** Solo los cambios, con unas líneas alrededor y un hueco en lugar del resto. */
export function onlyChanges(rows: Row_t[]): (Row_t | Gap_t)[] {
  const near = new Uint8Array(rows.length);
  rows.forEach(({ kind }, i) => {
    if (kind !== 'same')
      near.fill(1, Math.max(0, i - CONTEXT), i + CONTEXT + 1);
  });
  const result: (Row_t | Gap_t)[] = [];
  for (let i = 0; i < rows.length; i++) {
    if (near[i]) {
      result.push(rows[i]);
      continue;
    }
    const first = i;
    while (i + 1 < rows.length && !near[i + 1]) i++;
    result.push({ id: -rows[first].id, hidden: i - first + 1 });
  }
  return result;
}
