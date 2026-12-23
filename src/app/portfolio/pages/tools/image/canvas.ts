import { decodeHeic, encodeWith, isHeic } from './codecs';
import { ImageToolError, type OutputType_t } from './image.types';

/** Lado máximo de un canvas en los navegadores de escritorio. */
export const MAX_SIDE = 16384;
const MAX_AREA = MAX_SIDE * MAX_SIDE;

export function createCanvas(
  width: number,
  height: number
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  if (
    Math.max(canvas.width, canvas.height) > MAX_SIDE ||
    canvas.width * canvas.height > MAX_AREA
  ) {
    throw new ImageToolError('large');
  }
  const context = canvas.getContext('2d');
  if (!context) throw new ImageToolError('large');
  context.imageSmoothingQuality = 'high';
  return [canvas, context];
}

/** Abre una imagen ya enderezada según su orientación EXIF. */
export async function decode(blob: Blob): Promise<HTMLCanvasElement> {
  const source = await createImageBitmap(blob).catch(() => openOther(blob));
  const [canvas, context] = createCanvas(source.width, source.height);
  if (source instanceof ImageData) {
    context.putImageData(source, 0, 0);
  } else {
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    if (source instanceof ImageBitmap) source.close();
  }
  return canvas;
}

/** Lo que createImageBitmap no abre: HEIC (salvo en Safari) y SVG. */
async function openOther(blob: Blob): Promise<ImageData | HTMLImageElement> {
  if (blob.type === 'image/svg+xml') return openSvg(blob);
  if (await isHeic(blob)) {
    const pixels = await decodeHeic(blob).catch(() => null);
    if (pixels) return pixels;
  }
  throw new ImageToolError('unreadable');
}

async function openSvg(blob: Blob): Promise<HTMLImageElement> {
  const image = new Image();
  const url = URL.createObjectURL(blob);
  try {
    image.src = url;
    await image.decode();
  } catch {
    throw new ImageToolError('unreadable');
  } finally {
    URL.revokeObjectURL(url);
  }
  // Un SVG sin medidas propias no tiene tamaño natural.
  image.width = image.naturalWidth || 1024;
  image.height = image.naturalHeight || 1024;
  return image;
}

/**
 * Cambia el tamaño. Para reducir mucho va por mitades: de una sola vez, algunos
 * navegadores se saltan píxeles y la imagen queda dentada.
 */
export function scaleTo(
  source: HTMLCanvasElement,
  width: number,
  height: number
): HTMLCanvasElement {
  let current = source;
  while (current.width / 2 >= width && current.height / 2 >= height) {
    const [half, context] = createCanvas(current.width / 2, current.height / 2);
    context.drawImage(current, 0, 0, half.width, half.height);
    current = half;
  }
  const [canvas, context] = createCanvas(width, height);
  context.drawImage(current, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Copia reducida para que quepa en un cuadrado; si ya cabe, la misma. */
export function fitWithin(
  source: HTMLCanvasElement,
  side: number
): HTMLCanvasElement {
  const scale = side / Math.max(source.width, source.height);
  return scale < 1
    ? scaleTo(source, source.width * scale, source.height * scale)
    : source;
}

export interface EncodeOptions_t {
  type: OutputType_t;
  /** De 10 a 100. */
  quality: number;
  /** Máximo de colores de un PNG; null para guardarlo sin pérdidas. */
  colors: number | null;
}

/** Guarda en el formato pedido. El JPG no tiene transparencia: va sobre blanco. */
export async function encode(
  source: HTMLCanvasElement,
  { type, quality, colors }: EncodeOptions_t,
  signal?: AbortSignal
): Promise<Blob> {
  if (type === 'image/avif') {
    return encodeWith(
      { kind: 'avif', pixels: pixelsOf(source), quality },
      signal
    );
  }
  if (type === 'image/png' && colors) {
    return encodeWith(
      { kind: 'png', pixels: pixelsOf(source), colors },
      signal
    );
  }
  let canvas = source;
  if (type === 'image/jpeg') {
    const [flat, context] = createCanvas(source.width, source.height);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, flat.width, flat.height);
    context.drawImage(source, 0, 0);
    canvas = flat;
  }
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, quality / 100)
  );
  if (blob?.type === type) return blob;
  // Safari no sabe guardar WebP y devuelve un PNG.
  if (blob && type === 'image/webp') {
    return encodeWith(
      { kind: 'webp', pixels: pixelsOf(canvas), quality },
      signal
    );
  }
  throw new ImageToolError('export');
}

/** PNG sin pérdidas, para lo que se queda dentro del editor. */
export function toPng(source: HTMLCanvasElement): Promise<Blob> {
  return encode(source, { type: 'image/png', quality: 100, colors: null });
}

function pixelsOf(canvas: HTMLCanvasElement): ImageData {
  const context = canvas.getContext('2d');
  if (!context) throw new ImageToolError('export');
  return context.getImageData(0, 0, canvas.width, canvas.height);
}
