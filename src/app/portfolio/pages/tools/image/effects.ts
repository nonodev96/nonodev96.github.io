import type { ImageTask_t } from '@app/portfolio/i18n/lang';
import { MAX_SIDE, createCanvas, scaleTo } from './canvas';
import {
  type Adjust_t,
  type Area_t,
  type Background_t,
  type Crop_t,
  FONTS,
  type Mark_t,
  type Rect_t,
  type Resize_t,
  type Rotate_t,
  type Settings_t
} from './image.types';

type Canvas_t = HTMLCanvasElement;
export type Logos_t = ReadonlyMap<string, HTMLCanvasElement>;

const LINE_HEIGHT = 1.2;
const WHOLE: Rect_t = { x: 0, y: 0, width: 1, height: 1 };
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** Aplica una tarea. No cambia el canvas que recibe. */
export function applyTask(
  task: ImageTask_t,
  source: Canvas_t,
  settings: Settings_t,
  extras: { logos: Logos_t; mask?: Canvas_t }
): Canvas_t {
  switch (task) {
    case 'crop':
      return crop(source, settings.crop);
    case 'rotate':
      return rotate(source, settings.rotate);
    case 'resize': {
      const [width, height] = resizedSize(settings.resize, source);
      return scaleTo(source, width, height);
    }
    case 'adjust':
      return adjust(source, settings.adjust);
    case 'background':
      return extras.mask
        ? cutOut(source, extras.mask, settings.background)
        : source;
    case 'text':
      return drawMarks(source, settings.marks, extras.logos);
    case 'hide':
      return hideAreas(source, settings.areas, settings.blocks);
    default:
      return source;
  }
}

/* ---------------------------------------------------------------- recortar */

/** Lo más grande que cabe con esa proporción, en fracciones de la imagen. */
function largest(ratio: number, { width, height }: Canvas_t | Size_t) {
  const relative = (ratio * height) / width;
  return { width: Math.min(1, relative), height: Math.min(1, 1 / relative) };
}

interface Size_t {
  width: number;
  height: number;
}

/**
 * Lo que queda al quitar los bordes lisos o transparentes. Se toma como fondo el
 * color de la esquina superior izquierda.
 */
export function contentRect(source: Canvas_t): Rect_t {
  const { width, height } = source;
  const data = source.getContext('2d')?.getImageData(0, 0, width, height).data;
  if (!data) return WHOLE;
  // Margen para el ruido de los JPG.
  const tolerance = 24;
  const isEmpty = (i: number) =>
    data[i + 3] < 8
      ? data[3] < 8
      : [0, 1, 2, 3].every((c) => Math.abs(data[i + c] - data[c]) < tolerance);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let first = 0;
    while (first < width && isEmpty((row + first) * 4)) first++;
    if (first === width) continue;
    let last = width - 1;
    while (isEmpty((row + last) * 4)) last--;
    left = Math.min(left, first);
    right = Math.max(right, last);
    top = Math.min(top, y);
    bottom = y;
  }
  // Una imagen lisa no tiene nada que conservar: se deja como está.
  if (right < 0) return WHOLE;
  return {
    x: left / width,
    y: top / height,
    width: (right - left + 1) / width,
    height: (bottom - top + 1) / height
  };
}

/** `content` es lo que devuelve contentRect(), para quitar los márgenes. */
export function cropRect(crop: Crop_t, size: Size_t, content = WHOLE): Rect_t {
  if (crop.trim) return content;
  if (!crop.ratio) return crop.rect;
  const max = largest(crop.ratio, size);
  const width = max.width * crop.scale;
  const height = max.height * crop.scale;
  return {
    x: clamp(crop.cx - width / 2, 0, 1 - width),
    y: clamp(crop.cy - height / 2, 0, 1 - height),
    width,
    height
  };
}

/** El recorte con la zona cambiada a mano. */
export function moveCrop(crop: Crop_t, rect: Rect_t, size: Size_t): Crop_t {
  if (!crop.ratio) return { ...crop, trim: false, rect };
  return {
    ...crop,
    cx: rect.x + rect.width / 2,
    cy: rect.y + rect.height / 2,
    scale: clamp(rect.width / largest(crop.ratio, size).width, 0.01, 1)
  };
}

/** Zona en píxeles enteros, sin salirse de la imagen. */
export function toPixels(rect: Rect_t, { width, height }: Size_t): Rect_t {
  const x = clamp(Math.round(rect.x * width), 0, width - 1);
  const y = clamp(Math.round(rect.y * height), 0, height - 1);
  return {
    x,
    y,
    width: clamp(Math.round(rect.width * width), 1, width - x),
    height: clamp(Math.round(rect.height * height), 1, height - y)
  };
}

function crop(source: Canvas_t, settings: Crop_t): Canvas_t {
  const { x, y, width, height } = toPixels(
    cropRect(settings, source, settings.trim ? contentRect(source) : undefined),
    source
  );
  const [canvas, context] = createCanvas(width, height);
  context.drawImage(source, -x, -y);
  return settings.output ? scaleTo(canvas, ...settings.output) : canvas;
}

/* ------------------------------------------------------------------- girar */

function rotate(source: Canvas_t, settings: Rotate_t): Canvas_t {
  const { turns, flipX, flipY, angle } = settings;
  const sideways = turns % 2 === 1;
  const width = sideways ? source.height : source.width;
  const height = sideways ? source.width : source.height;
  // Al enderezar se recorta lo justo para que no queden esquinas vacías.
  const radians = (angle * Math.PI) / 180;
  const sin = Math.abs(Math.sin(radians));
  const cos = Math.cos(radians);
  const scale = Math.min(
    width / (width * cos + height * sin),
    height / (width * sin + height * cos)
  );
  const [canvas, context] = createCanvas(width * scale, height * scale);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(radians);
  context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  context.rotate((turns * Math.PI) / 2);
  context.drawImage(source, -source.width / 2, -source.height / 2);
  return canvas;
}

/* ----------------------------------------------------------- redimensionar */

export function resizedSize(
  { mode, percent, width, height, locked }: Resize_t,
  source: Size_t
): [number, number] {
  const ratio = source.width / source.height;
  let size: [number, number] = [source.width, source.height];
  if (mode === 'percent') {
    size = [(source.width * percent) / 100, (source.height * percent) / 100];
  } else if (locked && width) {
    size = [width, width / ratio];
  } else if (locked && height) {
    size = [height * ratio, height];
  } else if (!locked) {
    size = [width ?? source.width, height ?? source.height];
  }
  return [
    clamp(Math.round(size[0]), 1, MAX_SIDE),
    clamp(Math.round(size[1]), 1, MAX_SIDE)
  ];
}

/* ----------------------------------------------------------------- ajustar */

function adjust(source: Canvas_t, settings: Adjust_t): Canvas_t {
  const [canvas, context] = createCanvas(source.width, source.height);
  context.drawImage(source, 0, 0);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;

  const brightness = 1 + settings.brightness / 100;
  const contrast =
    settings.contrast < 0
      ? 1 + settings.contrast / 100
      : 1 + settings.contrast / 50;
  const saturation = settings.gray ? 0 : 1 + settings.saturation / 100;
  const tone = Uint8ClampedArray.from(
    { length: 256 },
    (_, value) => (value * brightness - 128) * contrast + 128
  );
  for (let i = 0; i < data.length; i += 4) {
    const r = tone[data[i]];
    const g = tone[data[i + 1]];
    const b = tone[data[i + 2]];
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    data[i] = luma + (r - luma) * saturation;
    data[i + 1] = luma + (g - luma) * saturation;
    data[i + 2] = luma + (b - luma) * saturation;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/* ---------------------------------------------------------- quitar el fondo */

/** La máscara lleva en su transparencia cuánto se conserva de cada punto. */
function cutOut(
  source: Canvas_t,
  mask: Canvas_t,
  { fill, color }: Background_t
): Canvas_t {
  const [canvas, context] = createCanvas(source.width, source.height);
  context.drawImage(mask, 0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = 'source-in';
  context.drawImage(source, 0, 0);
  if (fill === 'color') {
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = color;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

/* --------------------------------------------------- texto y marca de agua */

function setFont(
  context: CanvasRenderingContext2D,
  mark: Mark_t,
  size: number
): void {
  context.font = `${mark.bold ? '700' : '400'} ${size}px ${FONTS[mark.font]}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
}

/** Ancho y alto de un texto o logo, en píxeles, sin girar. */
function markSize(
  context: CanvasRenderingContext2D,
  mark: Mark_t,
  short: number,
  logos: Logos_t
): Size_t {
  const size = mark.size * short;
  if (mark.logo) {
    const logo = logos.get(mark.logo);
    return {
      width: size,
      height: logo ? (size * logo.height) / logo.width : 0
    };
  }
  setFont(context, mark, size);
  const lines = mark.text.split('\n');
  return {
    width: Math.max(...lines.map((line) => context.measureText(line).width)),
    height: lines.length * size * LINE_HEIGHT
  };
}

/** Dónde queda un texto o logo, para poder arrastrarlo. */
export function markRect(mark: Mark_t, size: Size_t, logos: Logos_t): Rect_t {
  const [, context] = createCanvas(1, 1);
  const short = Math.min(size.width, size.height);
  const box = markSize(context, mark, short, logos);
  const width = box.width / size.width;
  const height = box.height / size.height;
  return { x: mark.x - width / 2, y: mark.y - height / 2, width, height };
}

function drawMarks(
  source: Canvas_t,
  marks: Mark_t[],
  logos: Logos_t
): Canvas_t {
  const [canvas, context] = createCanvas(source.width, source.height);
  context.drawImage(source, 0, 0);
  const short = Math.min(canvas.width, canvas.height);
  for (const mark of marks) {
    const box = markSize(context, mark, short, logos);
    if (!box.width || !box.height) continue;
    context.save();
    context.globalAlpha = mark.opacity;
    context.fillStyle = mark.color;
    if (mark.tile) {
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate((mark.angle * Math.PI) / 180);
      const gap = Math.max(mark.size * short, box.height);
      const stepX = box.width + gap;
      const stepY = box.height + gap;
      // Girada, la cuadrícula tiene que cubrir hasta la diagonal.
      const reach = Math.hypot(canvas.width, canvas.height) / 2;
      const columns = Math.ceil(reach / stepX);
      const rows = Math.ceil(reach / stepY);
      for (let row = -rows; row <= rows; row++) {
        for (let column = -columns; column <= columns; column++) {
          const shift = row % 2 ? stepX / 2 : 0;
          drawMark(
            context,
            mark,
            box,
            logos,
            column * stepX + shift,
            row * stepY
          );
        }
      }
    } else {
      context.translate(mark.x * canvas.width, mark.y * canvas.height);
      context.rotate((mark.angle * Math.PI) / 180);
      drawMark(context, mark, box, logos, 0, 0);
    }
    context.restore();
  }
  return canvas;
}

function drawMark(
  context: CanvasRenderingContext2D,
  mark: Mark_t,
  box: Size_t,
  logos: Logos_t,
  x: number,
  y: number
): void {
  if (mark.logo) {
    const logo = logos.get(mark.logo);
    if (!logo) return;
    const { width, height } = box;
    context.drawImage(logo, x - width / 2, y - height / 2, width, height);
    return;
  }
  const lines = mark.text.split('\n');
  const step = box.height / lines.length;
  lines.forEach((line, i) =>
    context.fillText(line, x, y + (i - (lines.length - 1) / 2) * step)
  );
}

/* --------------------------------------------------------- pixelar o tapar */

function hideAreas(
  source: Canvas_t,
  areas: Area_t[],
  blocks: number
): Canvas_t {
  const [canvas, context] = createCanvas(source.width, source.height);
  context.drawImage(source, 0, 0);
  for (const area of areas) {
    const { x, y, width, height } = toPixels(area, canvas);
    if (area.style === 'solid') {
      context.fillStyle = area.color;
      context.fillRect(x, y, width, height);
      continue;
    }
    const [piece, pieceContext] = createCanvas(width, height);
    pieceContext.drawImage(canvas, -x, -y);
    const block = Math.max(width, height) / blocks;
    const small = scaleTo(
      piece,
      Math.max(1, Math.round(width / block)),
      Math.max(1, Math.round(height / block))
    );
    context.imageSmoothingEnabled = false;
    context.clearRect(x, y, width, height);
    context.drawImage(small, x, y, width, height);
  }
  return canvas;
}
