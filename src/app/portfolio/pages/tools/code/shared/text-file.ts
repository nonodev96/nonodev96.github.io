/** Más grande no cabe con holgura en la memoria de un móvil. */
const MAX_BYTES = 100 * 1024 * 1024;

export type TextFileError_t = 'tooLarge' | 'binary';

export class TextFileError extends Error {
  constructor(readonly code: TextFileError_t) {
    super(code);
  }
}

/**
 * Lee un archivo de texto. Suele ser UTF-8, pero Excel en español guarda los CSV en
 * Windows-1252, donde «ñ» no es UTF-8 válido, y otros programas usan UTF-16.
 */
export async function readTextFile(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new TextFileError('tooLarge');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mark = `${bytes[0]},${bytes[1]}`;
  if (mark === '255,254') return new TextDecoder('utf-16le').decode(bytes);
  if (mark === '254,255') return new TextDecoder('utf-16be').decode(bytes);
  if (bytes.subarray(0, 8000).includes(0)) throw new TextFileError('binary');
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** Más texto en un <textarea> deja la página bloqueada. */
export const MAX_EDITABLE = 300_000;
