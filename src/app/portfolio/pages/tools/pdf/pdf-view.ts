import {
  GlobalWorkerOptions,
  type PDFDocumentProxy,
  getDocument,
  version
} from 'pdfjs-dist/legacy/build/pdf.mjs';

import { PdfToolError } from './pdf.types';

/** Ficheros de pdf.js que angular.json copia junto a la web. */
const ASSETS = new URL('assets/pdfjs/', document.baseURI).href;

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
