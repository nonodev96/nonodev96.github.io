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
    LANGUAGE_KEYS.find((key) => LANGUAGES[key][1] === extension) ?? SYNONYMS[extension] ?? null
  );
}

/** El código en líneas, cada una a trozos de un color. Sin Prism, de un solo color. */
export async function colorize(code: string, language: Language_t | null): Promise<Piece_t[][]> {
  const text = code.replace(/\r\n?/g, '\n').replace(/\t/g, '  ').replace(/\s+$/, '');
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
