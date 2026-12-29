/** Rojo, verde y azul, de 0 a 1. */
export type Rgb_t = [number, number, number];

/** Los de GitHub, algo más claros u oscuros para que se vean en los dos temas. */
const BY_TYPE: Record<string, string> = {
  c: '#7a7f87',
  cpp: '#e0527e',
  cs: '#2f9e2f',
  css: '#8a63c9',
  go: '#00a3c4',
  html: '#e34c26',
  java: '#b07219',
  js: '#c9a500',
  json: '#8a8f98',
  jsx: '#c9a500',
  kt: '#a97bff',
  md: '#4f7fd9',
  mjs: '#c9a500',
  php: '#7178b5',
  py: '#3f7fb5',
  rb: '#b5343f',
  rs: '#c98560',
  scss: '#c6538c',
  sh: '#5fae2f',
  sql: '#d9822b',
  svg: '#d98a1f',
  swift: '#f05138',
  toml: '#a8552f',
  ts: '#3b82d0',
  tsx: '#3b82d0',
  vue: '#36a273',
  yaml: '#cb3a3a',
  yml: '#cb3a3a'
};
const OTHER = '#8a8f98';

export function toRgb(hex: string): Rgb_t {
  const full = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex;
  const part = (at: number) =>
    Number.parseInt(full.slice(at, at + 2), 16) / 255;
  return [part(1), part(3), part(5)];
}

/** El color de un archivo, por su extensión. */
export const colorOf = (name: string): Rgb_t => toRgb(hexOf(name));

export const hexOf = (name: string): string =>
  BY_TYPE[name.slice(name.lastIndexOf('.') + 1).toLowerCase()] ?? OTHER;

/** Uno distinto para cada autor, siempre el mismo. */
export function authorColor(name: string): Rgb_t {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  const hue = ((hash % 360) / 180) * Math.PI;
  const part = (turn: number) => 0.52 + 0.3 * Math.cos(hue - turn);
  return [part(0), part(2.1), part(4.2)];
}

/** «Ana Belén Cruz» es AC, y «nonodev96», N. */
export const initialsOf = (name: string): string => {
  const words = name.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word));
  const [first = '', last = ''] = [words[0], words.slice(1).at(-1)];
  return [first, last]
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
};

/** El mismo color, para CSS. */
export const authorCss = (name: string): string =>
  `rgb(${authorColor(name).map((part) => Math.round(part * 255))})`;

/** Los colores de la web en el tema que se esté usando. */
export interface Palette_t {
  /** Sobre oscuro, el brillo suma luz; sobre claro, tiñe. */
  isDark: boolean;
  background: Rgb_t;
  line: Rgb_t;
  added: Rgb_t;
  modified: Rgb_t;
  removed: Rgb_t;
  /** Para escribir. */
  ink: string;
  text: string;
  halo: string;
  font: string;
}

export function readPalette(element: HTMLElement): Palette_t {
  const style = getComputedStyle(element);
  const value = (name: string) =>
    style.getPropertyValue(`--swiss-${name}`).trim();
  const background = toRgb(value('bg'));
  return {
    isDark: background[1] < 0.5,
    background,
    line: toRgb(value('line')),
    added: toRgb(value('added-ink')),
    modified: toRgb(value('tan')),
    removed: toRgb(value('error')),
    ink: value('ink'),
    text: value('text'),
    halo: value('bg'),
    font: style.fontFamily
  };
}
