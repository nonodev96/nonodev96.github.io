import { loadPrism } from '@shared/prism/load-prism';
import { INKS, type Ink_t } from './themes';

export interface Piece_t {
  text: string;
  ink: Ink_t;
}

interface PrismToken_t {
  type: string;
  alias?: string | string[];
  content: PrismStream_t;
}
type PrismStream_t = string | PrismToken_t | (string | PrismToken_t)[];

interface Prism_t {
  languages: Record<string, unknown>;
  tokenize(text: string, grammar: unknown): PrismStream_t;
}

/** Lo que se añade a los lenguajes de los artículos. Se descarga al elegirlo. */
const EXTRA: Record<string, () => Promise<unknown>> = {
  csharp: () => import('prismjs/components/prism-csharp.js'),
  go: () => import('prismjs/components/prism-go.js'),
  java: () => import('prismjs/components/prism-java.js'),
  kotlin: () => import('prismjs/components/prism-kotlin.js'),
  php: () =>
    import('prismjs/components/prism-markup-templating.js').then(
      () => import('prismjs/components/prism-php.js')
    ),
  rust: () => import('prismjs/components/prism-rust.js'),
  sql: () => import('prismjs/components/prism-sql.js')
};

/** Con el nombre que se enseña y la extensión de sus archivos. */
export const LANGUAGES = {
  bash: ['Bash', 'sh'],
  c: ['C', 'c'],
  cpp: ['C++', 'cpp'],
  csharp: ['C#', 'cs'],
  css: ['CSS', 'css'],
  diff: ['Diff', 'diff'],
  docker: ['Dockerfile', 'dockerfile'],
  go: ['Go', 'go'],
  markup: ['HTML / XML', 'html'],
  ini: ['INI / .env', 'ini'],
  java: ['Java', 'java'],
  javascript: ['JavaScript', 'js'],
  json: ['JSON', 'json'],
  kotlin: ['Kotlin', 'kt'],
  latex: ['LaTeX', 'tex'],
  markdown: ['Markdown', 'md'],
  php: ['PHP', 'php'],
  powershell: ['PowerShell', 'ps1'],
  python: ['Python', 'py'],
  rust: ['Rust', 'rs'],
  sql: ['SQL', 'sql'],
  toml: ['TOML', 'toml'],
  typescript: ['TypeScript', 'ts'],
  yaml: ['YAML', 'yaml']
} satisfies Record<string, [name: string, extension: string]>;

/** Los que en Monaco se llaman de otra forma. LaTeX y Diff no los tiene. */
const MONACO: Record<string, string> = {
  bash: 'shell',
  diff: 'plaintext',
  docker: 'dockerfile',
  latex: 'plaintext',
  markup: 'html',
  toml: 'ini'
};

export const monacoLanguage = (language: Language_t | null): string =>
  language ? (MONACO[language] ?? language) : 'plaintext';

export type Language_t = keyof typeof LANGUAGES;
export const LANGUAGE_KEYS = Object.keys(LANGUAGES) as Language_t[];

const SYNONYMS: Record<string, Language_t> = {
  yml: 'yaml',
  xml: 'markup',
  svg: 'markup',
  mjs: 'javascript',
  htm: 'markup',
  env: 'ini',
  h: 'c',
  hpp: 'cpp',
  patch: 'diff'
};

/** El lenguaje de un archivo, por su nombre. */
export function languageOf(fileName: string): Language_t | null {
  const extension = fileName.toLowerCase().split('.').at(-1) ?? '';
  return (
    LANGUAGE_KEYS.find((key) => LANGUAGES[key][1] === extension) ??
    SYNONYMS[extension] ??
    null
  );
}

/** El código en líneas, cada una a trozos de un color. Sin Prism, de un solo color. */
export async function colorize(
  code: string,
  language: Language_t | null
): Promise<Piece_t[][]> {
  const text = code
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/\s+$/, '');
  let stream: PrismStream_t = text;
  if (language) {
    await loadPrism();
    const prism = (globalThis as unknown as { Prism?: Prism_t }).Prism;
    if (prism?.languages) {
      if (!prism.languages[language]) await EXTRA[language]?.().catch(() => {});
      const grammar = prism.languages[language];
      if (grammar) stream = prism.tokenize(text, grammar);
    }
  }
  const lines: Piece_t[][] = [[]];
  const add = (part: PrismStream_t, ink: Ink_t): void => {
    if (typeof part === 'string') {
      part.split('\n').forEach((line, i) => {
        if (i) lines.push([]);
        if (line) lines[lines.length - 1].push({ text: line, ink });
      });
    } else if (Array.isArray(part)) {
      for (const item of part) add(item, ink);
    } else {
      const names = [part.type, ...[part.alias ?? []].flat()];
      const own = names.map((name) => INKS[name]).find(Boolean);
      add(part.content, own ?? ink);
    }
  };
  add(stream, 'text');
  return lines;
}

/** Líneas que toca una selección, desde 0; null si no hay nada seleccionado. */
export function selectedLines(
  code: string,
  [start, end]: [number, number]
): { from: number; to: number } | null {
  if (start === end) return null;
  const lineAt = (offset: number) =>
    code.slice(0, offset).split('\n').length - 1;
  // Si acaba al principio de una línea, esa no cuenta.
  return {
    from: lineAt(start),
    to: lineAt(code[end - 1] === '\n' ? end - 1 : end)
  };
}

export interface Row_t {
  pieces: Piece_t[];
  /** Línea del código, desde 0; null si es la continuación de la anterior. */
  line: number | null;
}

/** Trozos de una línea entre dos columnas. */
function cut(pieces: Piece_t[], from: number, to: number): Piece_t[] {
  const result: Piece_t[] = [];
  let at = 0;
  for (const { text, ink } of pieces) {
    const part = text.slice(Math.max(0, from - at), Math.max(0, to - at));
    if (part) result.push({ text: part, ink });
    at += text.length;
  }
  return result;
}

const textOf = (pieces: Piece_t[]) => pieces.map(({ text }) => text).join('');
const indentOf = (text: string) => text.length - text.trimStart().length;

/**
 * Las filas de la imagen: solo las líneas elegidas, sin la sangría que comparten, y
 * partidas si no caben en `columns` (0 para no partirlas).
 */
export function layoutRows(
  lines: Piece_t[][],
  range: { from: number; to: number } | null,
  columns: number
): Row_t[] {
  const first = range?.from ?? 0;
  const chosen = lines.slice(first, (range?.to ?? lines.length) + 1);
  const texts = chosen.map(textOf);
  const shared = range
    ? Math.min(...texts.filter((text) => text.trim()).map(indentOf), Infinity)
    : 0;
  return chosen.flatMap((pieces, i): Row_t[] => {
    const text = texts[i].slice(shared);
    let rest = cut(pieces, shared, Infinity);
    const rows: Row_t[] = [];
    const margin = Math.min(indentOf(text) + 2, Math.floor(columns / 2));
    for (let line: number | null = first + i; ; line = null) {
      const own = textOf(rest);
      const room = line === null ? columns - margin : columns;
      const pad =
        line === null
          ? [{ text: ' '.repeat(margin), ink: 'text' as const }]
          : [];
      if (!columns || own.length <= room) {
        rows.push({ pieces: [...pad, ...rest], line });
        return rows;
      }
      // Mejor por un espacio, salvo que solo quede la sangría.
      const space = own.lastIndexOf(' ', room);
      const end = space > indentOf(own) ? space : room;
      rows.push({ pieces: [...pad, ...cut(rest, 0, end)], line });
      rest = cut(rest, end === space ? end + 1 : end, Infinity);
    }
  });
}
