export const OUTPUT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif'
] as const;
/** Formatos en los que se puede guardar. */
export type OutputType_t = (typeof OUTPUT_TYPES)[number];

/** Cómo se guarda. */
export interface Output_t {
  /** `same` es el formato que ya tenía la imagen. */
  type: OutputType_t | 'same';
  /** De 10 a 100. El PNG no la usa. */
  quality: number;
  /** Máximo de colores de un PNG; null para conservarlos todos. */
  colors: number | null;
}

export type ImageErrorCode_t = 'unreadable' | 'large' | 'export' | 'model';

export class ImageToolError extends Error {
  constructor(readonly code: ImageErrorCode_t) {
    super(code);
  }
}

/** Imagen abierta. `blob` es el original o el resultado de la última tarea. */
export interface ImageItem_t {
  id: string;
  /** Nombre del archivo, sin extensión. */
  name: string;
  original: Blob;
  blob: Blob;
  width: number;
  height: number;
  /** Formato en el que se guarda si no se elige otro. */
  type: OutputType_t;
  /** URL de la miniatura. */
  thumb: string;
}

/**
 * Zona de una imagen en fracciones de su ancho y su alto (de 0 a 1), para que
 * valga igual en la vista previa, en el original y en imágenes de otro tamaño.
 */
export interface Rect_t {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Crop_t {
  /** Quita los márgenes vacíos de cada imagen; no se mira lo demás. */
  trim: boolean;
  /** Ancho entre alto; null si es libre. */
  ratio: number | null;
  /** Tamaño final en píxeles, en los recortes para redes. */
  output: [number, number] | null;
  /** Zona del recorte libre. */
  rect: Rect_t;
  /** Centro y tamaño (de 0 a 1, respecto al máximo que cabe) con proporción fija. */
  cx: number;
  cy: number;
  scale: number;
}

export interface Rotate_t {
  /** Cuartos de vuelta a la derecha. */
  turns: number;
  flipX: boolean;
  flipY: boolean;
  /** Grados para enderezar, de -45 a 45. */
  angle: number;
}

export interface Resize_t {
  mode: 'pixels' | 'percent';
  percent: number;
  /** Con las proporciones bloqueadas, el lado que no se ha escrito es null. */
  width: number | null;
  height: number | null;
  locked: boolean;
}

export interface Adjust_t {
  /** De -100 a 100. */
  brightness: number;
  contrast: number;
  saturation: number;
  gray: boolean;
}

export interface Background_t {
  fill: 'transparent' | 'color';
  color: string;
}

export const FONTS = {
  sans: 'Helvetica, Arial, "Liberation Sans", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"Courier New", Courier, monospace'
};
export type Font_t = keyof typeof FONTS;

/** Texto o logo sobre la imagen. Los tamaños son fracciones del lado corto. */
export interface Mark_t {
  id: string;
  /** Centro, en fracciones de la imagen. */
  x: number;
  y: number;
  size: number;
  angle: number;
  opacity: number;
  /** Repetido por toda la imagen. */
  tile: boolean;
  text: string;
  color: string;
  font: Font_t;
  bold: boolean;
  /** Si es un logo, su id; entonces no hay texto. */
  logo: string | null;
}

export interface Area_t extends Rect_t {
  id: string;
  style: 'pixelate' | 'solid';
  color: string;
}

export interface Settings_t {
  crop: Crop_t;
  rotate: Rotate_t;
  resize: Resize_t;
  adjust: Adjust_t;
  background: Background_t;
  marks: Mark_t[];
  areas: Area_t[];
  /** Cuadros que caben en el lado largo de cada zona pixelada. */
  blocks: number;
}

export const INITIAL_SETTINGS: Settings_t = {
  crop: {
    trim: false,
    ratio: null,
    output: null,
    rect: { x: 0, y: 0, width: 1, height: 1 },
    cx: 0.5,
    cy: 0.5,
    scale: 1
  },
  rotate: { turns: 0, flipX: false, flipY: false, angle: 0 },
  resize: {
    mode: 'pixels',
    percent: 50,
    width: null,
    height: null,
    locked: true
  },
  adjust: { brightness: 0, contrast: 0, saturation: 0, gray: false },
  background: { fill: 'transparent', color: '#ffffff' },
  marks: [],
  areas: [],
  blocks: 8
};
