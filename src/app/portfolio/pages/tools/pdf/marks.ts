/**
 * Lo que se calcula igual para la vista previa y para el PDF final: dónde van
 * los números de página y la marca de agua, y qué zona queda al recortar.
 *
 * Las coordenadas "de vista" van en puntos desde la esquina superior izquierda
 * de la página ya girada, tal y como se lee.
 */

/** Caja visible [x0, y0, x1, y1] en coordenadas del PDF y giro horario. */
export interface PageBox_t {
  box: number[];
  rotation: number;
}

export interface TextMark_t {
  text: string;
  /** Punto de anclaje, sobre la línea base, en coordenadas del PDF. */
  x: number;
  y: number;
  angle: number;
  size: number;
  color: string;
  opacity: number;
  anchor: 'start' | 'middle' | 'end';
}

export const NUMBER_POSITIONS = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right'
] as const;
export type NumberPosition_t = (typeof NUMBER_POSITIONS)[number];

export interface NumberOptions_t {
  position: NumberPosition_t;
  /** `{n}` es el número de página y `{total}`, el último. */
  format: string;
  start: number;
  /** Páginas del principio que se quedan sin número, como la portada. */
  skip: number;
  size: number;
}

export interface WatermarkOptions_t {
  text: string;
  size: number;
  color: string;
  /** De 0 a 1. */
  opacity: number;
  diagonal: boolean;
}

/** Márgenes que se quitan, en puntos y según se ve la página. */
export interface Margins_t {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface CropOptions_t {
  margins: Margins_t;
  /** Solo esta página; si no, todas. */
  pageId: string | null;
}

/** Cambios que afectan a todo el documento y solo valen en su propia tarea. */
export interface Decor_t {
  numbers?: NumberOptions_t;
  watermark?: WatermarkOptions_t;
  crop?: CropOptions_t;
}

const NUMBER_MARGIN = 28;
/** Lo mínimo que queda de una página al recortarla. */
const MIN_SIDE = 20;

export function viewSize({ box, rotation }: PageBox_t): [number, number] {
  const [width, height] = [box[2] - box[0], box[3] - box[1]];
  return rotation % 180 ? [height, width] : [width, height];
}

export function viewToPdf(
  { box: [x0, y0, x1, y1], rotation }: PageBox_t,
  x: number,
  y: number
): [number, number] {
  switch (rotation) {
    case 90:
      return [x0 + y, y0 + x];
    case 180:
      return [x1 - x, y0 + y];
    case 270:
      return [x1 - y, y1 - x];
    default:
      return [x0 + x, y1 - y];
  }
}

export function pageMarks(
  page: PageBox_t,
  index: number,
  count: number,
  decor: Decor_t
): TextMark_t[] {
  const marks: TextMark_t[] = [];
  const [width, height] = viewSize(page);

  const { watermark, numbers } = decor;
  if (watermark?.text.trim()) {
    const tilt = watermark.diagonal
      ? (Math.atan2(height, width) * 180) / Math.PI
      : 0;
    const a = (tilt * Math.PI) / 180;
    // Baja la línea base para que el texto quede centrado en la página.
    const drop = watermark.size * 0.35;
    const [x, y] = viewToPdf(
      page,
      width / 2 + drop * Math.sin(a),
      height / 2 + drop * Math.cos(a)
    );
    marks.push({
      text: watermark.text,
      x,
      y,
      angle: page.rotation + tilt,
      size: watermark.size,
      color: watermark.color,
      opacity: watermark.opacity,
      anchor: 'middle'
    });
  }

  if (numbers && index >= numbers.skip) {
    const [vertical, side] = numbers.position.split('-');
    const vx = { left: NUMBER_MARGIN, right: width - NUMBER_MARGIN }[side];
    const vy =
      vertical === 'top'
        ? NUMBER_MARGIN + numbers.size
        : height - NUMBER_MARGIN;
    const [x, y] = viewToPdf(page, vx ?? width / 2, vy);
    const number = numbers.start + index - numbers.skip;
    const last = numbers.start + count - numbers.skip - 1;
    marks.push({
      text: numbers.format
        .replaceAll('{n}', String(number))
        .replaceAll('{total}', String(last)),
      x,
      y,
      angle: page.rotation,
      size: numbers.size,
      color: '#000000',
      opacity: 1,
      anchor: side === 'left' ? 'start' : side === 'right' ? 'end' : 'middle'
    });
  }
  return marks;
}

/** Zona que queda de la página, en coordenadas de vista; null si no se recorta. */
export function cropArea(
  page: PageBox_t,
  pageId: string,
  crop?: CropOptions_t
): { x: number; y: number; width: number; height: number } | null {
  if (!crop || (crop.pageId && crop.pageId !== pageId)) return null;
  const { top, right, bottom, left } = crop.margins;
  if (!top && !right && !bottom && !left) return null;
  const [width, height] = viewSize(page);
  const x = Math.min(left, width - MIN_SIDE);
  const y = Math.min(top, height - MIN_SIDE);
  return {
    x,
    y,
    width: Math.max(MIN_SIDE, width - x - right),
    height: Math.max(MIN_SIDE, height - y - bottom)
  };
}
