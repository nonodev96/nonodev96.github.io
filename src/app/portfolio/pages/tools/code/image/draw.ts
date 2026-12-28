import { THEMES, type ThemeKey_t } from './themes';
import type { Piece_t } from './tokens';

/** Colores del degradado, de una esquina a la otra. */
export const BACKDROPS = {
  sand: ['#d9bfa3', '#a3785a'],
  ocean: ['#5aa9e6', '#2b4c9b'],
  sunset: ['#f7a072', '#c2476b'],
  forest: ['#7fc8a0', '#1f6f5c'],
  ink: ['#4b5563', '#111827'],
  none: null
} satisfies Record<string, [string, string] | null>;

export type Backdrop_t = keyof typeof BACKDROPS;
export const BACKDROP_KEYS = Object.keys(BACKDROPS) as Backdrop_t[];

export interface Shot_t {
  lines: Piece_t[][];
  theme: ThemeKey_t;
  backdrop: Backdrop_t;
  /** Margen alrededor de la ventana, en píxeles. */
  padding: number;
  title: string;
  /** La barra de arriba, con los tres botones. */
  window: boolean;
  numbers: boolean;
  scale: number;
}

const FONT_SIZE = 16;
const LINE = 25;
const INNER = 24;
const BAR = 44;
const RADIUS = 10;
const FONT = `${FONT_SIZE}px DMMono-Regular, ui-monospace, monospace`;
const TITLE_FONT = '14px DMMono-Regular, ui-monospace, monospace';
const BUTTONS = ['#ff5f57', '#febc2e', '#28c840'];

/** Los navegadores no pasan de aquí; Safari en el móvil, ni de 16 millones. */
const MAX_SIDE = 16_384;
const MAX_PIXELS = /iP(?:hone|ad|od)/.test(globalThis.navigator?.userAgent ?? '')
  ? 16_000_000
  : 100_000_000;

/** La letra se descarga al usarla en la página: hay que pedirla antes de dibujar. */
export const loadFont = (): Promise<unknown> => document.fonts.load(FONT).catch(() => {});

/** Dibuja la captura. Devuelve su tamaño, o null si no cabe en una imagen. */
export function drawShot(
  canvas: HTMLCanvasElement,
  { lines, theme, backdrop, padding, title, window, numbers, scale }: Shot_t
): { width: number; height: number } | null {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const colors = THEMES[theme];
  const hasBar = window || !!title;

  context.font = FONT;
  const gutter = numbers ? context.measureText(String(lines.length)).width + 24 : 0;
  const widest = lines.reduce(
    (max, line) => Math.max(max, context.measureText(line.map(({ text }) => text).join('')).width),
    0
  );
  context.font = TITLE_FONT;
  const titleWidth = title ? context.measureText(title).width + (window ? 160 : 0) : 0;

  const boxWidth = Math.ceil(Math.max(320, gutter + widest, titleWidth) + INNER * 2);
  const boxHeight = lines.length * LINE + INNER * (hasBar ? 1.25 : 2) + (hasBar ? BAR : 0);
  const width = Math.round((boxWidth + padding * 2) * scale);
  const height = Math.round((boxHeight + padding * 2) * scale);
  if (Math.max(width, height) > MAX_SIDE || width * height > MAX_PIXELS) return null;

  // Al cambiar el tamaño el lienzo se borra y olvida la letra y la escala.
  canvas.width = width;
  canvas.height = height;
  context.scale(scale, scale);

  const stops = BACKDROPS[backdrop];
  if (stops) {
    const fill = context.createLinearGradient(0, 0, width / scale, height / scale);
    stops.forEach((color, i) => fill.addColorStop(i, color));
    context.fillStyle = fill;
    context.fillRect(0, 0, width / scale, height / scale);
  }

  context.save();
  if (padding) {
    context.shadowColor = 'rgba(0, 0, 0, 0.35)';
    // Las sombras no siguen la escala del lienzo.
    context.shadowBlur = Math.min(padding, 32) * scale;
    context.shadowOffsetY = Math.min(padding / 4, 10) * scale;
  }
  context.fillStyle = colors.background;
  context.beginPath();
  // Sin margen ni transparencia, unas esquinas redondas enseñarían el fondo.
  context.roundRect(padding, padding, boxWidth, boxHeight, padding || !stops ? RADIUS : 0);
  context.fill();
  context.restore();

  context.textBaseline = 'middle';
  if (window) {
    BUTTONS.forEach((color, i) => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(padding + INNER + i * 20, padding + BAR / 2, 6, 0, Math.PI * 2);
      context.fill();
    });
  }
  if (title) {
    context.font = TITLE_FONT;
    context.fillStyle = colors.muted;
    context.textAlign = 'center';
    context.fillText(title, padding + boxWidth / 2, padding + BAR / 2);
  }

  context.font = FONT;
  const left = padding + INNER;
  const top = padding + (hasBar ? BAR + INNER / 4 : INNER) + LINE / 2;
  lines.forEach((line, i) => {
    const y = top + i * LINE;
    if (numbers) {
      context.textAlign = 'right';
      context.fillStyle = colors.muted;
      context.fillText(String(i + 1), left + gutter - 24, y);
    }
    context.textAlign = 'left';
    let x = left + gutter;
    for (const { text, ink } of line) {
      context.fillStyle = colors[ink];
      context.fillText(text, x, y);
      x += context.measureText(text).width;
    }
  });
  return { width, height };
}
