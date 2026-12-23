import { type PdfImage_t, PdfToolError } from './pdf.types';

/** Lado máximo: unos 350 ppp en un A4, y dentro de lo que admite un canvas en iOS. */
const MAX_SIDE = 4096;

/**
 * Prepara una imagen para meterla en un PDF. Pasa por un canvas porque pdf-lib
 * solo admite JPEG y PNG y no aplica la orientación EXIF de las fotos; de paso
 * se quitan sus metadatos (ubicación, cámara...).
 */
export async function readImage(file: Blob): Promise<PdfImage_t> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PdfToolError('image');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // Solo el JPEG se queda en JPEG: el resto puede tener transparencia.
  const format = file.type === 'image/jpeg' ? 'jpeg' : 'png';
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, `image/${format}`, 0.92)
  );
  if (!blob) throw new PdfToolError('image');
  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    format,
    width: canvas.width,
    height: canvas.height,
    url: URL.createObjectURL(blob)
  };
}
