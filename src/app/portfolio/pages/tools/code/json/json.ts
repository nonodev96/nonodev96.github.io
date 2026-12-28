/**
 * Lector de JSON propio. JSON.parse pierde cosas que aquí importan: redondea los
 * números largos, cambia de sitio las claves que parecen números, se queda solo
 * con la última de las repetidas y no dice bien dónde está el error.
 */
export type JsonNode_t =
  | { type: 'object'; entries: JsonEntry_t[] }
  | { type: 'array'; items: JsonNode_t[] }
  /** `raw` es el texto tal como estaba escrito, con comillas y escapes. */
  | { type: 'string'; raw: string; value: string }
  | { type: 'number'; raw: string }
  | { type: 'boolean'; value: boolean }
  | { type: 'null' };

export interface JsonEntry_t {
  key: string;
  raw: string;
  value: JsonNode_t;
}

export type JsonErrorCode_t =
  | 'end'
  | 'unexpected'
  | 'quotes'
  | 'comment'
  | 'trailingComma'
  | 'comma'
  | 'colon'
  | 'string'
  | 'escape'
  | 'number'
  | 'extra'
  | 'deep';

export class JsonError extends Error {
  constructor(
    readonly code: JsonErrorCode_t,
    readonly line: number,
    readonly column: number
  ) {
    super(code);
  }
}

/** Más niveles desbordarían la pila al recorrerlo. */
const MAX_DEPTH = 1000;
const NUMBER_RE = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const WORD_RE = /[\p{L}\p{N}_$.+-]+/uy;

export function parseJson(text: string): JsonNode_t {
  let at = 0;

  const fail = (code: JsonErrorCode_t, where = at): never => {
    const before = text.slice(0, where);
    const line = before.split('\n').length;
    throw new JsonError(code, line, where - before.lastIndexOf('\n'));
  };
  const skip = () => {
    while (' \n\r\t'.includes(text[at] || '-')) at++;
  };
  /** Lo que hay no encaja: se busca el motivo más probable. */
  const unexpected = (): never => {
    if (at >= text.length) return fail('end');
    if (text[at] === '/' || text[at] === '#') return fail('comment');
    if (text[at] === "'" || text[at] === '“' || text[at] === '`')
      return fail('quotes');
    return fail('unexpected');
  };

  const readString = (): { raw: string; value: string } => {
    const start = at++;
    for (; ; at++) {
      const char = text[at];
      if (char === undefined || char < ' ') return fail('string', start);
      if (char === '"') break;
      if (char !== '\\') continue;
      at++;
      const valid =
        text[at] === 'u'
          ? /^[\da-f]{4}$/i.test(text.slice(at + 1, at + 5))
          : text[at] && '"\\/bfnrt'.includes(text[at]);
      if (!valid) return fail('escape', at - 1);
    }
    const raw = text.slice(start, ++at);
    return { raw, value: JSON.parse(raw) };
  };

  const readWord = (): JsonNode_t => {
    WORD_RE.lastIndex = at;
    const word = WORD_RE.exec(text)?.[0] ?? '';
    const start = at;
    if (word === 'true' || word === 'false') {
      at += word.length;
      return { type: 'boolean', value: word === 'true' };
    }
    if (word === 'null') {
      at += word.length;
      return { type: 'null' };
    }
    if (/^[-+.\d]/.test(word)) {
      NUMBER_RE.lastIndex = at;
      const raw = NUMBER_RE.exec(text)?.[0];
      if (raw !== word) return fail('number', start);
      at += raw.length;
      return { type: 'number', raw };
    }
    return unexpected();
  };

  /** Tras un elemento: sigue otro (true) o se cierra (false). */
  const more = (close: string): boolean => {
    skip();
    if (text[at] === close) {
      at++;
      return false;
    }
    if (text[at] !== ',') {
      const missing = /["{[\d\-\p{L}]/u.test(text[at] ?? '');
      return missing ? fail('comma') : unexpected();
    }
    const comma = at++;
    skip();
    return text[at] === close ? fail('trailingComma', comma) : true;
  };

  const readValue = (depth: number): JsonNode_t => {
    if (depth > MAX_DEPTH) return fail('deep');
    skip();
    if (text[at] === '"') return { type: 'string', ...readString() };
    if (text[at] === '[') {
      at++;
      const items: JsonNode_t[] = [];
      skip();
      if (text[at] === ']') at++;
      else
        do items.push(readValue(depth + 1));
        while (more(']'));
      return { type: 'array', items };
    }
    if (text[at] === '{') {
      at++;
      const entries: JsonEntry_t[] = [];
      skip();
      if (text[at] === '}') at++;
      else {
        do {
          skip();
          if (text[at] !== '"') {
            return /[\p{L}\p{N}_$]/u.test(text[at] ?? '')
              ? fail('quotes')
              : unexpected();
          }
          const { raw, value: key } = readString();
          skip();
          if (text[at] !== ':')
            return at < text.length ? fail('colon') : fail('end');
          at++;
          entries.push({ key, raw, value: readValue(depth + 1) });
        } while (more('}'));
      }
      return { type: 'object', entries };
    }
    return readWord();
  };

  // La marca de orden de bytes que dejan algunos programas al principio.
  if (text.startsWith('\uFEFF')) at++;
  const root = readValue(0);
  skip();
  return at < text.length ? fail('extra') : root;
}

/** `indent` vacío lo deja en una línea, sin espacios. */
export function formatJson(
  node: JsonNode_t,
  indent: string,
  sortKeys = false
): string {
  const parts: string[] = [];
  const write = (value: JsonNode_t, margin: string): void => {
    const inner = margin + indent;
    const list = <T>(
      open: string,
      close: string,
      items: T[],
      each: (item: T) => void
    ) => {
      if (!items.length) return void parts.push(open, close);
      parts.push(open);
      items.forEach((item, i) => {
        parts.push(i ? ',' : '', indent && `\n${inner}`);
        each(item);
      });
      parts.push(indent && `\n${margin}`, close);
    };
    switch (value.type) {
      case 'object': {
        const entries = sortKeys
          ? [...value.entries].sort((a, b) =>
              a.key < b.key ? -1 : a.key > b.key ? 1 : 0
            )
          : value.entries;
        list('{', '}', entries, (entry) => {
          parts.push(entry.raw, indent ? ': ' : ':');
          write(entry.value, inner);
        });
        break;
      }
      case 'array':
        list('[', ']', value.items, (item) => write(item, inner));
        break;
      case 'null':
        parts.push('null');
        break;
      case 'boolean':
        parts.push(String(value.value));
        break;
      default:
        parts.push(value.raw);
    }
  };
  write(node, '');
  return parts.join('');
}

export interface JsonStats_t {
  keys: number;
  values: number;
  depth: number;
  /** Rutas de las claves repetidas dentro de su objeto. */
  duplicates: string[];
}

export function jsonStats(root: JsonNode_t): JsonStats_t {
  const stats: JsonStats_t = { keys: 0, values: 0, depth: 0, duplicates: [] };
  const visit = (node: JsonNode_t, path: string, depth: number): void => {
    stats.depth = Math.max(stats.depth, depth);
    if (node.type === 'object') {
      const seen = new Set<string>();
      for (const { key, value } of node.entries) {
        const own = childPath(path, key);
        if (seen.has(key)) stats.duplicates.push(own);
        seen.add(key);
        stats.keys++;
        visit(value, own, depth + 1);
      }
    } else if (node.type === 'array') {
      node.items.forEach((item, i) => visit(item, `${path}[${i}]`, depth + 1));
    } else {
      stats.values++;
    }
  };
  visit(root, '$', 0);
  return stats;
}

/* ---------------------------------------------------------------- rutas */

const IDENTIFIER_RE = /^[\p{L}_$][\p{L}\p{N}_$]*$/u;

export const childPath = (path: string, key: string): string =>
  IDENTIFIER_RE.test(key)
    ? `${path}.${key}`
    : `${path}[${JSON.stringify(key)}]`;

export interface JsonMatch_t {
  path: string;
  node: JsonNode_t;
}

/** Los hijos de un objeto o de una lista, con su ruta. */
export function childrenOf({
  path,
  node
}: JsonMatch_t): (JsonMatch_t & { key: string })[] {
  if (node.type === 'object') {
    return node.entries.map(({ key, value }) => ({
      key,
      path: childPath(path, key),
      node: value
    }));
  }
  if (node.type === 'array') {
    return node.items.map((item, i) => ({
      key: String(i),
      path: `${path}[${i}]`,
      node: item
    }));
  }
  return [];
}

type Step_t = { deep: boolean; key?: string; index?: number };

const STEP_RE =
  /(?<deep>\.\.)?(?:\.?(?<name>[\p{L}_$][\p{L}\p{N}_$-]*)|\.?(?<any>\*)|\[(?:(?<all>\*)|(?<index>-?\d+)|(?<quoted>"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'))\])/uy;

/** Los pasos de una ruta; null si está mal escrita. */
function parsePath(query: string): Step_t[] | null {
  const text = query.trim().replace(/^\$(?=$|[.[])/, '');
  const steps: Step_t[] = [];
  STEP_RE.lastIndex = 0;
  while (STEP_RE.lastIndex < text.length) {
    const start = STEP_RE.lastIndex;
    const groups = STEP_RE.exec(text)?.groups;
    if (!groups) return null;
    const { deep, name, index, quoted } = groups;
    // Dos nombres seguidos solo se separan con un punto.
    if (start && name && !deep && text[start] !== '.') return null;
    steps.push({
      deep: !!deep,
      key: quoted ? quoted.slice(1, -1).replace(/\\(.)/g, '$1') : name,
      index: index === undefined ? undefined : Number(index)
    });
  }
  return steps;
}

/**
 * Busca con la parte más usada de JSONPath: `$.a.b`, `[0]`, `[-1]`, `[*]`,
 * `["clave rara"]` y `..clave`, que mira en todos los niveles.
 */
export function queryJson(
  root: JsonNode_t,
  query: string
): JsonMatch_t[] | null {
  const steps = parsePath(query);
  if (!steps) return null;
  let found: JsonMatch_t[] = [{ path: '$', node: root }];
  for (const { deep, key, index } of steps) {
    const next: JsonMatch_t[] = [];
    const visit = (match: JsonMatch_t): void => {
      const children = childrenOf(match);
      const { type } = match.node;
      if (key === undefined && index === undefined)
        for (const child of children) next.push(child);
      else if (key !== undefined && type === 'object') {
        for (const child of children) if (child.key === key) next.push(child);
      } else if (index !== undefined && type === 'array') {
        const child = children.at(index);
        if (child) next.push(child);
      }
      if (deep) children.forEach(visit);
    };
    found.forEach(visit);
    // Con dos `..` seguidos se llega por varios caminos al mismo sitio.
    found = [...new Map(next.map((match) => [match.node, match])).values()];
  }
  return found;
}

/* ----------------------------------------------------------- comparación */

export interface JsonChange_t {
  kind: 'added' | 'removed' | 'changed';
  path: string;
  before?: JsonNode_t;
  after?: JsonNode_t;
}

function sameNumber(a: string, b: string): boolean {
  if (a === b) return true;
  const value = Number(a);
  // 1.0 y 1 son lo mismo, pero dos números largos pueden redondearse al mismo valor.
  return (
    value === Number(b) &&
    Math.abs(value) <= Number.MAX_SAFE_INTEGER &&
    Math.max(a.length, b.length) <= 16
  );
}

/** Diferencias de contenido: ni los espacios ni el orden de las claves cuentan. */
export function diffJson(
  before: JsonNode_t,
  after: JsonNode_t
): JsonChange_t[] {
  const changes: JsonChange_t[] = [];
  const visit = (a: JsonNode_t, b: JsonNode_t, path: string): void => {
    if (a.type === 'object' && b.type === 'object') {
      const left = new Map(a.entries.map(({ key, value }) => [key, value]));
      const right = new Map(b.entries.map(({ key, value }) => [key, value]));
      for (const [key, value] of left) {
        const other = right.get(key);
        const own = childPath(path, key);
        if (other) visit(value, other, own);
        else changes.push({ kind: 'removed', path: own, before: value });
      }
      for (const [key, value] of right) {
        if (!left.has(key))
          changes.push({
            kind: 'added',
            path: childPath(path, key),
            after: value
          });
      }
      return;
    }
    if (a.type === 'array' && b.type === 'array') {
      for (let i = 0; i < Math.max(a.items.length, b.items.length); i++) {
        const own = `${path}[${i}]`;
        const [left, right] = [a.items[i], b.items[i]];
        if (!right) changes.push({ kind: 'removed', path: own, before: left });
        else if (!left)
          changes.push({ kind: 'added', path: own, after: right });
        else visit(left, right, own);
      }
      return;
    }
    const same =
      a.type === 'number' && b.type === 'number'
        ? sameNumber(a.raw, b.raw)
        : a.type === b.type &&
          (a as { value?: unknown }).value === (b as { value?: unknown }).value;
    if (!same) changes.push({ kind: 'changed', path, before: a, after: b });
  };
  visit(before, after, '$');
  return changes;
}
