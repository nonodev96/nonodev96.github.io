/**
 * Álgebra mínima para simular unos pocos qubits en el navegador: números
 * complejos, vectores de estado y las puertas que usan las animaciones del
 * blog. El qubit 0 es el de la izquierda (el bit más significativo), como en
 * la entrada de computación cuántica.
 */

/** Número complejo como par [real, imaginaria]. */
export type C = readonly [number, number];

export const cx = (re: number, im = 0): C => [re, im];
export const cAdd = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
export const cMul = (a: C, b: C): C => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0]
];
export const cConj = (a: C): C => [a[0], -a[1]];
export const cScale = (a: C, k: number): C => [a[0] * k, a[1] * k];
export const cAbs2 = (a: C): number => a[0] * a[0] + a[1] * a[1];
export const cAbs = (a: C): number => Math.hypot(a[0], a[1]);
export const cArg = (a: C): number => Math.atan2(a[1], a[0]);
export const cExp = (phi: number): C => [Math.cos(phi), Math.sin(phi)];

export type State = C[];

const S2 = Math.SQRT1_2;

/** Matrices 2x2 de las puertas de un qubit. */
export const GATES_1Q = {
  I: [
    [cx(1), cx(0)],
    [cx(0), cx(1)]
  ],
  X: [
    [cx(0), cx(1)],
    [cx(1), cx(0)]
  ],
  Y: [
    [cx(0), cx(0, -1)],
    [cx(0, 1), cx(0)]
  ],
  Z: [
    [cx(1), cx(0)],
    [cx(0), cx(-1)]
  ],
  H: [
    [cx(S2), cx(S2)],
    [cx(S2), cx(-S2)]
  ],
  S: [
    [cx(1), cx(0)],
    [cx(0), cx(0, 1)]
  ],
  T: [
    [cx(1), cx(0)],
    [cx(0), cExp(Math.PI / 4)]
  ]
} as const satisfies Record<string, C[][]>;

export type Gate1Name = keyof typeof GATES_1Q;

/**
 * Una operación de un circuito, tal como se escribe en el JSON del post:
 * `{"g":"H","t":0}`, `{"g":"CX","c":0,"t":1}`, `{"g":"CCX","c":[0,1],"t":2}`,
 * `{"g":"CZ","c":0,"t":1}`, `{"g":"ORACLE","w":3}` o `{"g":"DIFF"}`.
 */
export type Op =
  | { g: Gate1Name; t: number }
  | { g: 'CX' | 'CZ'; c: number; t: number }
  | { g: 'CCX'; c: [number, number]; t: number }
  | { g: 'ORACLE'; w: number; label?: string }
  | { g: 'DIFF'; label?: string };

/** Una columna del circuito: operaciones que ocurren a la vez. */
export type Step = Op[];

const bit = (n: number, q: number) => 1 << (n - 1 - q);

export function basisState(n: number, index = 0): State {
  return Array.from({ length: 2 ** n }, (_, i) => cx(i === index ? 1 : 0));
}

/** Estado inicial a partir de una cadena de bits, p. ej. "01". */
export function fromBits(bits: string): State {
  return basisState(bits.length, Number.parseInt(bits, 2));
}

export function applyOp(state: State, n: number, op: Op): State {
  const size = state.length;
  switch (op.g) {
    case 'CX':
    case 'CCX': {
      const controls = Array.isArray(op.c) ? op.c : [op.c];
      const mask = controls.reduce((m, q) => m | bit(n, q), 0);
      const flip = bit(n, op.t);
      const out = state.slice();
      for (let i = 0; i < size; i++) {
        if ((i & mask) === mask) out[i ^ flip] = state[i];
      }
      return out;
    }
    case 'CZ': {
      const mask = bit(n, op.c) | bit(n, op.t);
      return state.map((a, i) => ((i & mask) === mask ? cScale(a, -1) : a));
    }
    case 'ORACLE':
      return state.map((a, i) => (i === op.w ? cScale(a, -1) : a));
    case 'DIFF': {
      // 2|s><s| - I: inversión respecto a la media de las amplitudes.
      const mean = cScale(
        state.reduce((s, a) => cAdd(s, a), cx(0)),
        1 / size
      );
      return state.map((a) => cAdd(cScale(mean, 2), cScale(a, -1)));
    }
    default: {
      const m = GATES_1Q[op.g];
      const b = bit(n, op.t);
      const out = state.slice();
      for (let i = 0; i < size; i++) {
        if (i & b) continue;
        const a0 = state[i];
        const a1 = state[i | b];
        out[i] = cAdd(cMul(m[0][0], a0), cMul(m[0][1], a1));
        out[i | b] = cAdd(cMul(m[1][0], a0), cMul(m[1][1], a1));
      }
      return out;
    }
  }
}

export function applyStep(state: State, n: number, step: Step): State {
  return step.reduce((s, op) => applyOp(s, n, op), state);
}

/**
 * Contribuciones de cada amplitud de entrada a cada amplitud de salida:
 * `result[i]` es la lista de términos U_ij · a_j (no nulos) cuya suma da la
 * nueva amplitud i. Es lo que dibuja la animación de interferencia.
 */
export function contributions(state: State, n: number, step: Step): C[][] {
  const size = state.length;
  const result: C[][] = Array.from({ length: size }, () => []);
  for (let j = 0; j < size; j++) {
    if (cAbs2(state[j]) < 1e-12) continue;
    const column = applyStep(basisState(n, j), n, step);
    for (let i = 0; i < size; i++) {
      const term = cMul(column[i], state[j]);
      if (cAbs2(term) > 1e-12) result[i].push(term);
    }
  }
  return result;
}

export const probabilities = (state: State) => state.map(cAbs2);

/** Muestrea un resultado de medir todos los qubits (regla de Born). */
export function sample(state: State, rnd = Math.random()): number {
  let acc = 0;
  const p = probabilities(state);
  for (let i = 0; i < p.length; i++) {
    acc += p[i];
    if (rnd < acc) return i;
  }
  return p.length - 1;
}

/**
 * Vector de Bloch del qubit q (estado reducido). Mide 1 si el qubit está en
 * un estado puro y es más corto cuanto más entrelazado está con el resto.
 */
export function blochVector(state: State, n: number, q: number) {
  const b = bit(n, q);
  let rho00 = 0;
  let rho11 = 0;
  let rho01: C = cx(0);
  for (let i = 0; i < state.length; i++) {
    if (i & b) {
      rho11 += cAbs2(state[i]);
    } else {
      rho00 += cAbs2(state[i]);
      rho01 = cAdd(rho01, cMul(state[i], cConj(state[i | b])));
    }
  }
  return { x: 2 * rho01[0], y: -2 * rho01[1], z: rho00 - rho11 };
}

/** Etiqueta de la base, p. ej. |01⟩. */
export const ket = (i: number, n: number) =>
  `|${i.toString(2).padStart(n, '0')}⟩`;

/** Texto corto de un complejo: 0.707, −0.5i, 0.5+0.5i… */
export function formatC(a: C, digits = 3): string {
  const r = (v: number) => {
    const s = Math.abs(v)
      .toFixed(digits)
      .replace(/\.?0+$/, '');
    return s === '' ? '0' : s;
  };
  const re = Math.abs(a[0]) < 5e-4 ? 0 : a[0];
  const im = Math.abs(a[1]) < 5e-4 ? 0 : a[1];
  if (im === 0) return `${re < 0 ? '−' : ''}${r(re)}`;
  if (re === 0) return `${im < 0 ? '−' : ''}${r(im)}i`;
  return `${re < 0 ? '−' : ''}${r(re)}${im < 0 ? '−' : '+'}${r(im)}i`;
}
