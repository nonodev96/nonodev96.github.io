/** Lectura, limpieza y escritura de tablas CSV y TSV. */
export const DELIMITERS = [',', ';', '\t', '|'] as const;
export type Delimiter_t = (typeof DELIMITERS)[number];

export interface Table_t {
  header: string[];
  rows: string[][];
}

/** Filas de un CSV (RFC 4180): admite comillas, saltos de línea dentro y `""`. */
export function parseCsv(
  text: string,
  delimiter: string,
  limit = Infinity
): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let at = text.startsWith('\uFEFF') ? 1 : 0;
  const { length } = text;
  while (at < length && rows.length < limit) {
    let cell: string;
    if (text[at] === '"') {
      cell = '';
      for (at++; ; ) {
        const end = text.indexOf('"', at);
        if (end < 0) {
          cell += text.slice(at);
          at = length;
          break;
        }
        cell += text.slice(at, end);
        at = end + 1;
        if (text[at] !== '"') break;
        cell += '"';
        at++;
      }
    } else {
      cell = '';
    }
    // Lo que quede hasta el separador, también lo que va detrás de unas comillas.
    let end = at;
    while (
      end < length &&
      text[end] !== delimiter &&
      text[end] !== '\n' &&
      text[end] !== '\r'
    )
      end++;
    row.push(cell + text.slice(at, end));
    at = end;
    if (text[at] === delimiter) {
      at++;
      if (at < length) continue;
      row.push('');
    } else if (text[at] === '\r' && text[at + 1] === '\n') {
      at += 2;
    } else {
      at++;
    }
    // Una línea vacía no es una fila.
    if (row.length > 1 || row[0] !== '') rows.push(row);
    row = [];
  }
  return rows;
}

/** El separador que da más columnas y el mismo número en todas las filas. */
export function detectDelimiter(text: string): Delimiter_t {
  const sample = text.slice(0, 100_000);
  let best: Delimiter_t = ',';
  let score = 0;
  for (const delimiter of DELIMITERS) {
    const sizes = parseCsv(sample, delimiter, 50).map((row) => row.length);
    // La última puede estar cortada.
    if (sizes.length > 2 && text.length > sample.length) sizes.pop();
    const [columns] = sizes;
    if (!columns || columns < 2) continue;
    const regular =
      sizes.filter((size) => size === columns).length / sizes.length;
    const own = regular * 100 + Math.min(columns, 50);
    if (own > score) [best, score] = [delimiter, own];
  }
  return best;
}

/** Todas las filas quedan con las mismas columnas, y todas las columnas con nombre. */
export function toTable(
  rows: string[][],
  hasHeader: boolean,
  columnName: (n: number) => string
): Table_t {
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const names = hasHeader ? (rows[0] ?? []) : [];
  const used = new Set<string>();
  const header = Array.from({ length: width }, (_, i) => {
    const base = names[i]?.trim() || columnName(i + 1);
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base} (${n})`;
    used.add(name);
    return name;
  });
  const body = hasHeader ? rows.slice(1) : rows;
  return {
    header,
    rows: body.map((row) =>
      row.length === width
        ? row
        : Array.from({ length: width }, (_, i) => row[i] ?? '')
    )
  };
}

export function writeCsv({ header, rows }: Table_t, delimiter: string): string {
  const special = new RegExp(
    `["\\n\\r${delimiter === '|' ? '\\|' : delimiter}]|^\\s|\\s$`
  );
  const cell = (value: string) =>
    special.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  return [header, ...rows]
    .map((row) => `${row.map(cell).join(delimiter)}\r\n`)
    .join('');
}

/* -------------------------------------------------------------- limpieza */

export const CLEANERS = {
  /** Espacios al principio y al final, y repetidos en medio. */
  trim: ({ header, rows }: Table_t): Table_t => ({
    header,
    rows: rows.map((row) =>
      row.map((value) => value.trim().replace(/[^\S\r\n]{2,}/g, ' '))
    )
  }),
  duplicates: ({ header, rows }: Table_t): Table_t => {
    const seen = new Set<string>();
    return {
      header,
      rows: rows.filter((row) => {
        const key = JSON.stringify(row);
        return !seen.has(key) && !!seen.add(key);
      })
    };
  },
  /** Filas y columnas sin ningún dato. */
  empty: ({ header, rows }: Table_t): Table_t => {
    const filled = rows.filter((row) => row.some((value) => value.trim()));
    if (!filled.length) return { header, rows: filled };
    const kept = header
      .map((_, i) => i)
      .filter((i) => filled.some((row) => row[i].trim()));
    return {
      header: kept.map((i) => header[i]),
      rows: filled.map((row) => kept.map((i) => row[i]))
    };
  }
} satisfies Record<string, (table: Table_t) => Table_t>;

export type Cleaner_t = keyof typeof CLEANERS;

/* -------------------------------------------------------------- columnas */

export type ColumnType_t = 'number' | 'date' | 'boolean' | 'text' | 'empty';

export interface Column_t {
  index: number;
  name: string;
  type: ColumnType_t;
  filled: number;
  unique: number;
  /** Número de una celda; NaN si está vacía o no lo es. */
  toNumber: (value: string) => number;
  /** Con qué se ordena: el número, la fecha en formato ISO o el propio texto. */
  toKey: (value: string) => string | number;
  /** Solo en columnas de números. */
  stats: { min: number; max: number; sum: number; mean: number } | null;
}

const PLAIN_RE = /^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?$/i;
/** 1.234,56: con coma decimal y, si acaso, puntos de millares. */
const COMMA_RE = /^[+-]?(?:0|[1-9]\d{0,2}(?:\.\d{3})+|[1-9]\d*)(?:,\d+)?$/;
/** 1,234.56: con comas de millares. */
const GROUPED_RE = /^[+-]?(?:0|[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d*)(?:\.\d+)?$/;
const ISO_RE = /^\d{4}-(?:0\d|1[0-2])-(?:[0-2]\d|3[01])(?:[T ]\d{2}:\d{2}.*)?$/;
const SLASH_RE = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(.*)$/;
const BOOLEAN_RE = /^(?:true|false|verdadero|falso|sí|si|no|yes)$/i;

const NOT_NUMBER = () => Number.NaN;

/** Cómo se leen los números de una columna; null si no son todos números. */
function numberReader(
  values: string[],
  decimalComma: boolean
): ((value: string) => number) | null {
  const all = (pattern: RegExp) => values.every((value) => pattern.test(value));
  const read = (clean: (value: string) => string) => (value: string) => {
    const text = clean(value.trim());
    return text ? Number(text) : Number.NaN;
  };
  if (all(PLAIN_RE)) return read((value) => value);
  const comma = all(COMMA_RE);
  const grouped = all(GROUPED_RE);
  // «1,234» vale para los dos.
  if (grouped && !(comma && decimalComma)) {
    return read((value) => value.replace(/,/g, ''));
  }
  if (comma) return read((value) => value.replace(/\./g, '').replace(',', '.'));
  return null;
}

/** De día/mes/año o mes/día/año a ISO, para poder ordenar. */
function dateReader(values: string[]): ((value: string) => string) | null {
  if (values.every((value) => ISO_RE.test(value)))
    return (value) => value.trim();
  const parts = values.map((value) => SLASH_RE.exec(value));
  if (!parts.every((match) => match !== null)) return null;
  const dayFirst = parts.every(([, , month]) => Number(month) <= 12);
  const monthFirst = parts.every(([, month]) => Number(month) <= 12);
  if (!dayFirst && !monthFirst) return null;
  return (value) => {
    const match = SLASH_RE.exec(value.trim());
    if (!match) return '';
    const [, first, second, year, time] = match;
    const [day, month] = dayFirst ? [first, second] : [second, first];
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}${time}`;
  };
}

/**
 * `decimalComma` decide qué es «1,234» cuando no hay más pistas. Donde la coma es
 * para los decimales, los CSV se separan con punto y coma.
 */
export function readColumn(
  { header, rows }: Table_t,
  index: number,
  decimalComma = false
): Column_t {
  const values = rows.map((row) => row[index].trim()).filter(Boolean);
  const base = {
    index,
    name: header[index],
    filled: values.length,
    unique: new Set(values).size,
    toNumber: NOT_NUMBER,
    toKey: (value: string): string | number => value.trim(),
    stats: null
  };
  if (!values.length) return { ...base, type: 'empty' };
  const toNumber = numberReader(values, decimalComma);
  if (toNumber) {
    let [min, max, sum] = [Infinity, -Infinity, 0];
    for (const value of values) {
      const number = toNumber(value);
      min = Math.min(min, number);
      max = Math.max(max, number);
      sum += number;
    }
    const stats = { min, max, sum, mean: sum / values.length };
    return { ...base, type: 'number', toNumber, toKey: toNumber, stats };
  }
  const toDate = dateReader(values);
  if (toDate) return { ...base, type: 'date', toKey: toDate };
  const boolean = values.every((value) => BOOLEAN_RE.test(value));
  return { ...base, type: boolean ? 'boolean' : 'text' };
}

/** Filas ordenadas por una columna. Las celdas vacías van siempre al final. */
export function sortRows(
  rows: string[][],
  { index, type, toKey }: Column_t,
  descending: boolean
): string[][] {
  const { compare } = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: 'base'
  });
  const sign = descending ? -1 : 1;
  return rows
    .map((row) => ({ row, key: row[index].trim() ? toKey(row[index]) : null }))
    .sort((a, b) => {
      if (a.key === null || b.key === null)
        return Number(a.key === null) - Number(b.key === null);
      if (type === 'number') return sign * (Number(a.key) - Number(b.key));
      return sign * compare(String(a.key), String(b.key));
    })
    .map(({ row }) => row);
}

/** Sin mayúsculas ni tildes, para buscar. */
const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function searchRows(rows: string[][], query: string): string[][] {
  const wanted = plain(query.trim());
  return wanted
    ? rows.filter((row) => row.some((value) => plain(value).includes(wanted)))
    : rows;
}

/** Una lista de objetos, con los números y los sí o no de `true`/`false` como tales. */
export function writeJson(
  { header, rows }: Table_t,
  columns: Column_t[]
): string {
  const read = (value: string, { type, toNumber }: Column_t) => {
    const text = value.trim();
    if (!text) return null;
    if (type === 'number') {
      const number = toNumber(text);
      // Un identificador muy largo perdería cifras.
      return Number.isInteger(number) && !Number.isSafeInteger(number)
        ? value
        : number;
    }
    if (type === 'boolean' && /^(?:true|false)$/i.test(text))
      return text.toLowerCase() === 'true';
    return value;
  };
  const items = rows.map(
    (row) =>
      `  {${header.map((name, i) => `${JSON.stringify(name)}: ${JSON.stringify(read(row[i], columns[i]))}`).join(', ')}}`
  );
  return items.length ? `[\n${items.join(',\n')}\n]\n` : '[]\n';
}
