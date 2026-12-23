import type { PDFDocumentProxy } from 'pdfjs-dist';

/** Un PDF abierto. Las imágenes y las páginas en blanco se convierten antes en PDF. */
export interface PdfSource_t {
  id: string;
  name: string;
  kind: 'pdf' | 'image' | 'blank';
  /** Contenido original, que es sobre el que trabaja pdf-lib. */
  bytes: Uint8Array;
  /** El mismo documento abierto en pdf.js, para pintarlo. */
  doc: PDFDocumentProxy;
}

/** Una página del documento que se está montando. */
export interface PdfPage_t {
  id: string;
  sourceId: string;
  /** Posición en el PDF de origen, desde 0. */
  index: number;
  /** Giro añadido al que ya trae la página: 0, 90, 180 o 270. */
  rotation: number;
}

/**
 * Texto o imagen añadidos a una página. `x`, `y` son coordenadas del PDF
 * (puntos, con el origen abajo a la izquierda) y `angle` el giro, en sentido
 * antihorario, con el que se ve recto en la página tal y como estaba al ponerlo.
 */
interface StampBase_t {
  id: string;
  pageId: string;
  x: number;
  y: number;
  angle: number;
}

export interface TextStamp_t extends StampBase_t {
  type: 'text';
  text: string;
  size: number;
  color: string;
}

export interface ImageStamp_t extends StampBase_t {
  type: 'image';
  imageId: string;
  width: number;
  height: number;
}

export type Stamp_t = TextStamp_t | ImageStamp_t;

export interface PdfImage_t {
  bytes: Uint8Array;
  format: 'png' | 'jpeg';
  width: number;
  height: number;
  /** URL local para enseñarla en la página. */
  url: string;
}

/** Valores escritos en los formularios: PDF de origen -> campo -> valor. */
export type FormValues_t = Record<string, Record<string, string>>;

export type PdfErrorCode_t =
  | 'protected'
  | 'unreadable'
  | 'image'
  | 'characters'
  | 'export';

export class PdfToolError extends Error {
  constructor(
    readonly code: PdfErrorCode_t,
    readonly detail = ''
  ) {
    super(code);
  }
}

/** Interlineado del texto añadido, en múltiplos del tamaño de letra. */
export const LINE_HEIGHT = 1.2;
