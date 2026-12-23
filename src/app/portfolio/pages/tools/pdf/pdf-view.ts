import {
  GlobalWorkerOptions,
  type PDFDocumentProxy,
  getDocument,
  version
} from 'pdfjs-dist/legacy/build/pdf.mjs';

import { type BoxStamp_t, PdfToolError } from './pdf.types';

/** Ficheros de pdf.js que angular.json copia junto a la web. */
const ASSETS = new URL('assets/pdfjs/', document.baseURI).href;

const MAX_CANVAS_SIDE = 4096;

// La versión evita que el navegador mezcle un worker en caché con otra API.
GlobalWorkerOptions.workerSrc = `${ASSETS}pdf.worker.min.mjs?v=${version}`;

/** Abre un PDF en pdf.js. Recibe una copia, porque el worker se queda los datos. */
export async function openPdf(bytes: Uint8Array): Promise<PDFDocumentProxy> {
  try {
    return await getDocument({
      data: bytes.slice(),
      cMapUrl: `${ASSETS}cmaps/`,
      standardFontDataUrl: `${ASSETS}standard_fonts/`,
      wasmUrl: `${ASSETS}wasm/`,
      iccUrl: `${ASSETS}iccs/`,
      verbosity: 0
    }).promise;
  } catch (error) {
    throw new PdfToolError(
      (error as Error)?.name === 'PasswordException'
        ? 'protected'
        : 'unreadable'
    );
  }
}

/** Texto de una página, con los saltos de línea que detecta pdf.js. */
export async function pageText(
  doc: PDFDocumentProxy,
  index: number
): Promise<string> {
  const page = await doc.getPage(index + 1);
  const { items } = await page.getTextContent();
  return items
    .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : ''))
    .join('')
    .trim();
}

/** Pinta una página en un canvas a la resolución pedida. */
export async function pageCanvas(
  doc: PDFDocumentProxy,
  index: number,
  dpi: number,
  boxes: BoxStamp_t[] = []
): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const page = await doc.getPage(index + 1);
  const { width, height } = page.getViewport({ scale: 1 });
  // Por encima de este lado, algunos navegadores devuelven un canvas vacío.
  const scale = Math.min(dpi / 72, MAX_CANVAS_SIDE / Math.max(width, height));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  await page.render({ canvas, viewport, intent: 'print' }).promise;
  const context = canvas.getContext('2d');
  if (!context) throw new PdfToolError('export');
  context.fillStyle = '#000';
  for (const box of boxes) {
    context.setTransform(
      ...(viewport.transform as [
        number,
        number,
        number,
        number,
        number,
        number
      ])
    );
    context.translate(box.x, box.y);
    context.rotate((box.angle * Math.PI) / 180);
    // Un punto más por lado, para no dejar a la vista el borde de las letras.
    context.fillRect(-1, -1, box.width + 2, box.height + 2);
  }
  page.cleanup();
  return { canvas, width, height };
}

export async function canvasBytes(
  canvas: HTMLCanvasElement,
  format: 'png' | 'jpeg'
): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, `image/${format}`, 0.92)
  );
  if (!blob) throw new PdfToolError('export');
  return new Uint8Array(await blob.arrayBuffer());
}
