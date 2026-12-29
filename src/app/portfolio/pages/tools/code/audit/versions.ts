/**
 * Compara versiones de cualquier gestor. No sigue al pie de la letra las reglas de
 * cada uno, pero ordena bien lo que tienen en común: números, versiones previas
 * (alpha, rc…) antes que la final y revisiones (post, sp…) después.
 */
const RANKS: Record<string, number> = {
  dev: -6,
  snapshot: -5,
  a: -4,
  alpha: -4,
  b: -3,
  beta: -3,
  m: -3,
  milestone: -3,
  pre: -2,
  preview: -2,
  c: -2,
  rc: -2,
  cr: -2,
  // Lo mismo que la versión sin nada detrás.
  final: 0,
  ga: 0,
  release: 0,
  jre: 0,
  android: 0,
  post: 1,
  patch: 1,
  p: 1,
  pl: 1,
  sp: 1
};

/** Otro texto, como «canary», también es una versión previa en semver. */
const OTHER = -5;

function parse(version: string): (number | string)[] {
  return (
    (
      version
        .trim()
        .toLowerCase()
        .replace(/^[v=]+/, '')
        // Lo de después del + son datos de la compilación, y no cuentan.
        .replace(/\+.*$/, '')
        .match(/\d+|[a-z]+/g) ?? []
    ).map((part) => (/^\d/.test(part) ? Number(part) : part))
  );
}

/** Negativo si `a` es anterior a `b`, positivo si es posterior y 0 si son la misma. */
export function compareVersions(a: string, b: string): number {
  const left = parse(a);
  const right = parse(b);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const x = left[i] ?? 0;
    const y = right[i] ?? 0;
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    const rankX = typeof x === 'number' ? 0 : (RANKS[x] ?? OTHER);
    const rankY = typeof y === 'number' ? 0 : (RANKS[y] ?? OTHER);
    if (rankX !== rankY) return rankX - rankY;
    if (typeof x === 'string' && typeof y === 'string') {
      if (RANKS[x] === undefined) return x < y ? -1 : 1;
      continue;
    }
    // Un número frente a «final» o «release»: 1.0.1 va después que 1.0.final.
    if (typeof x === 'number' && x) return 1;
    if (typeof y === 'number' && y) return -1;
  }
  return 0;
}

/** Si es una versión final, y no una previa como 3.0.0-beta3. */
export const isStable = (version: string) =>
  parse(version).every(
    (part) => typeof part === 'number' || (RANKS[part] ?? OTHER) >= 0
  );

/** Los tres primeros números. */
const numbers = (version: string) => {
  const parts = parse(version);
  const end = parts.findIndex((part) => typeof part === 'string');
  return (end < 0 ? parts : parts.slice(0, end)).slice(0, 3) as number[];
};

/** Cuánto cambia de una versión a otra posterior, o null si no lo es. */
export function updateKind(
  current: string,
  latest: string
): 'major' | 'minor' | 'patch' | null {
  if (compareVersions(latest, current) <= 0) return null;
  const from = numbers(current);
  const to = numbers(latest);
  if (from[0] !== to[0]) return 'major';
  return (from[1] ?? 0) !== (to[1] ?? 0) ? 'minor' : 'patch';
}

/**
 * La versión que hay en un rango, como ^1.2 o >=2.0,<3, y si es exacta. Es la
 * mínima que admite. Null si no dice ninguna: *, latest o <2.
 */
export function fromRange(
  range: string
): { version: string; exact: boolean } | null {
  const found = /^\s*([[(]|[~^=><!]*)\s*(v?\d[\w.+-]*)/.exec(
    range.split('||')[0]
  );
  if (!found) return null;
  const [all, operator, text] = found;
  if (/[<!]/.test(operator)) return null;
  const version = text.replace(/(\.[x*])+$/i, '').replace(/\.$/, '');
  const exact =
    ['', '=', '==', '==='].includes(operator) &&
    version === text &&
    !/[*,|<>]|\s-\s/.test(range.slice(all.length));
  return { version, exact };
}
