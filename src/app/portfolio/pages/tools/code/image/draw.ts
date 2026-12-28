import { THEMES, type ThemeKey_t } from './themes';
import type { Row_t } from './tokens';

/** Colores del degradado, de una esquina a la otra. */
export const BACKDROPS = {
  sand: ['#d9bfa3', '#a3785a'],
  ocean: ['#5aa9e6', '#2b4c9b'],
  sunset: ['#f7a072', '#c2476b'],
  forest: ['#7fc8a0', '#1f6f5c'],
  ink: ['#4b5563', '#111827'],
  /** El color que se elija. */
  custom: null,
  none: null
} satisfies Record<string, [string, string] | null>;

export type Backdrop_t = keyof typeof BACKDROPS;
export const BACKDROP_KEYS = Object.keys(BACKDROPS) as Backdrop_t[];

export interface Shot_t {
  rows: Row_t[];
  theme: ThemeKey_t;
  backdrop: Backdrop_t;
  /** Con el fondo `custom`. */
  color: string;
  /** Margen alrededor de la ventana, en píxeles. */
  padding: number;
  title: string;
  /** La barra de arriba, con los tres botones. */
  window: boolean;
  /** El número de la primera línea del código; null para no ponerlos. */
  firstNumber: number | null;
  rounded: boolean;
  shadow: boolean;
  /** Caracteres de ancho; 0 para ajustarse al código. */
  columns: number;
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
const MAX_PIXELS = /iP(?:hone|ad|od)/.test(
  globalThis.navigator?.userAgent ?? ''
)
  ? 16_000_000
  : 100_000_000;

/** La letra se descarga al usarla en la página: hay que pedirla antes de dibujar. */
export const loadFont = (): Promise<unknown> =>
  document.fonts.load(FONT).catch(() => {});

/** Dibuja la captura. Devuelve su tamaño, o null si no cabe en una imagen. */
export function drawShot(
  canvas: HTMLCanvasElement,
  shot: Shot_t
): { width: number; height: number } | null {
  const {
    rows,
    theme,
    backdrop,
    padding,
    title,
    window,
    firstNumber,
    columns,
    scale
  } = shot;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const colors = THEMES[theme];
  const hasBar = window || !!title;

  context.font = FONT;
  const numbers = rows.map(({ line }) =>
    firstNumber === null || line === null ? '' : String(firstNumber + line)
  );
  const longest = Math.max(...numbers.map((number) => number.length));
  const gutter = longest
    ? context.measureText('0'.repeat(longest)).width + 24
    : 0;
  const widest = rows.reduce(
    (max, { pieces }) =>
      Math.max(
        max,
        context.measureText(pieces.map(({ text }) => text).join('')).width
      ),
    columns * context.measureText('0').width
  );
  context.font = TITLE_FONT;
  const titleWidth = title
    ? context.measureText(title).width + (window ? 160 : 0)
    : 0;

  const boxWidth = Math.ceil(
    Math.max(320, gutter + widest, titleWidth) + INNER * 2
  );
  const boxHeight =
    rows.length * LINE + INNER * (hasBar ? 1.25 : 2) + (hasBar ? BAR : 0);
  const width = Math.round((boxWidth + padding * 2) * scale);
  const height = Math.round((boxHeight + padding * 2) * scale);
  if (Math.max(width, height) > MAX_SIDE || width * height > MAX_PIXELS)
    return null;

  // Al cambiar el tamaño el lienzo se borra y olvida la letra y la escala.
  canvas.width = width;
  canvas.height = height;
  context.scale(scale, scale);

  const stops = BACKDROPS[backdrop];
  if (backdrop === 'custom') {
    context.fillStyle = shot.color;
    context.fillRect(0, 0, width / scale, height / scale);
  } else if (stops) {
    const fill = context.createLinearGradient(
      0,
      0,
      width / scale,
      height / scale
    );
    stops.forEach((color, i) => fill.addColorStop(i, color));
    context.fillStyle = fill;
    context.fillRect(0, 0, width / scale, height / scale);
  }

  context.save();
  if (padding && shot.shadow) {
    context.shadowColor = 'rgba(0, 0, 0, 0.35)';
    // Las sombras no siguen la escala del lienzo.
    context.shadowBlur = Math.min(padding, 32) * scale;
    context.shadowOffsetY = Math.min(padding / 4, 10) * scale;
  }
  context.fillStyle = colors.background;
  context.beginPath();
  context.roundRect(
    padding,
    padding,
    boxWidth,
    boxHeight,
    shot.rounded ? RADIUS : 0
  );
  context.fill();
  context.restore();

  context.textBaseline = 'middle';
  if (window) {
    BUTTONS.forEach((color, i) => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(
        padding + INNER + i * 20,
        padding + BAR / 2,
        6,
        0,
        Math.PI * 2
      );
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
  rows.forEach(({ pieces }, i) => {
    const y = top + i * LINE;
    if (numbers[i]) {
      context.textAlign = 'right';
      context.fillStyle = colors.muted;
      context.fillText(numbers[i], left + gutter - 24, y);
    }
    context.textAlign = 'left';
    let x = left + gutter;
    for (const { text, ink } of pieces) {
      context.fillStyle = colors[ink];
      context.fillText(text, x, y);
      x += context.measureText(text).width;
    }
  });
  return { width, height };
}
