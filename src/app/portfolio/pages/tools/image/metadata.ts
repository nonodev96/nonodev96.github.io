/**
 * Datos ocultos de una foto: qué cuentan y cómo quitarlos sin volver a
 * comprimirla. Solo se copian las partes que hacen falta para verla (imagen,
 * animación y perfil de color), así que lo desconocido también se queda fuera.
 */

export interface HiddenData_t {
  gps: { latitude: number; longitude: number } | null;
  date: Date | null;
  camera: string;
  serial: string;
  software: string;
  author: string;
  description: string;
}

const text = (...values: unknown[]) =>
  values
    .filter((value) => typeof value === 'string' || typeof value === 'number')
    .map((value) => String(value).trim())
    .filter(Boolean)
    .join(' ');

/** null si no hay nada que contar. Falla si no se ha podido averiguar. */
export async function readHiddenData(blob: Blob): Promise<HiddenData_t | null> {
  const { parse } = await import('exifr');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const options = { iptc: true, xmp: true, ihdr: true };
  // exifr no lee WebP, pero sí el bloque EXIF que lleva dentro.
  const input = kindOf(bytes) === 'webp' ? webpExif(bytes) : bytes;
  if (!input) return null;
  let tags = await parse(input, options);
  if (tags?.errors) {
    // Hay HEIC cuyo bloque EXIF no sabe encontrar: se busca a mano.
    const exif = findExif(bytes);
    if (!exif) throw new Error('metadata');
    tags = await parse(exif, options);
  }
  if (!tags) return null;
  const date = tags.DateTimeOriginal ?? tags.CreateDate ?? tags.ModifyDate;
  const { latitude, longitude } = tags;
  const data: HiddenData_t = {
    gps:
      Number.isFinite(latitude) && Number.isFinite(longitude)
        ? { latitude, longitude }
        : null,
    date: date instanceof Date && !Number.isNaN(+date) ? date : null,
    camera: text(tags.Make, tags.Model, tags.LensModel),
    serial: text(tags.SerialNumber ?? tags.BodySerialNumber),
    software: text(tags.Software ?? tags.CreatorTool),
    author: text(tags.Artist ?? tags.Byline, tags.Copyright),
    description: text(tags.ImageDescription ?? tags.Caption)
  };
  return Object.values(data).some(Boolean) ? data : null;
}

/** Bloque EXIF suelto: «Exif», dos ceros y la cabecera TIFF. */
function findExif(bytes: Uint8Array): Uint8Array | null {
  let at = bytes.indexOf(0x45);
  while (at >= 0) {
    if (/^Exif\0\0(MM\0\*|II\*\0)/.test(ascii(bytes, at, 10))) {
      return bytes.slice(at + 6);
    }
    at = bytes.indexOf(0x45, at + 1);
  }
  return null;
}

/** Copia sin datos ocultos, o null si el formato no se puede limpiar así. */
export async function stripHiddenData(blob: Blob): Promise<Blob | null> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const kind = kindOf(bytes);
  if (!kind) return null;
  const parts = { jpeg: cleanJpeg, png: cleanPng, webp: cleanWebp }[kind](
    bytes,
    await orientationOf(kind === 'webp' ? webpExif(bytes) : bytes)
  );
  return parts && new Blob(parts as BlobPart[], { type: `image/${kind}` });
}

const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length));
const encodeAscii = (value: string) =>
  Uint8Array.from(value, (c) => c.charCodeAt(0));
const viewOf = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

function kindOf(bytes: Uint8Array): 'jpeg' | 'png' | 'webp' | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpeg';
  if (ascii(bytes, 1, 3) === 'PNG') return 'png';
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    return 'webp';
  }
  return null;
}

/* ------------------------------------------------------------- orientación */

/** Sin este dato, una foto hecha con el móvil en vertical saldría tumbada. */
async function orientationOf(bytes: Uint8Array | null): Promise<number> {
  if (!bytes) return 1;
  const { orientation } = await import('exifr');
  return (await orientation(bytes).catch(() => 1)) ?? 1;
}

/** Bloque EXIF que solo dice cómo está girada la foto. */
function orientationExif(orientation: number): Uint8Array {
  return Uint8Array.of(
    ...[0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1],
    ...[0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0],
    ...[0, 0, 0, 0]
  );
}

/* -------------------------------------------------------------------- JPEG */

function cleanJpeg(bytes: Uint8Array, orientation: number) {
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  const exif = orientationExif(orientation);
  const orientationSegment = Uint8Array.of(
    ...[0xff, 0xe1, 0, exif.length + 8],
    ...encodeAscii('Exif\0\0'),
    ...exif
  );
  let oriented = orientation === 1;
  let at = 2;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at++; // relleno
      continue;
    }
    // Lo que venga después del final (vídeo, otras fotos) también se quita.
    if (marker === 0xd9) break;
    let end = at + 2 + ((bytes[at + 2] << 8) | bytes[at + 3]);
    if (marker === 0xda) {
      // Tras la cabecera vienen los píxeles, hasta la siguiente marca real.
      while (
        end < bytes.length &&
        !(
          bytes[end] === 0xff &&
          bytes[end + 1] !== 0 &&
          !(bytes[end + 1] >= 0xd0 && bytes[end + 1] <= 0xd7)
        )
      ) {
        end++;
      }
    }
    const isApp = marker >= 0xe0 && marker <= 0xef;
    if (!isApp && !oriented) {
      parts.push(orientationSegment);
      oriented = true;
    }
    const keep = isApp
      ? (marker === 0xe0 && ascii(bytes, at + 4, 4) === 'JFIF') ||
        (marker === 0xe2 && ascii(bytes, at + 4, 11) === 'ICC_PROFILE') ||
        (marker === 0xee && ascii(bytes, at + 4, 5) === 'Adobe')
      : marker !== 0xfe;
    if (keep) parts.push(bytes.subarray(at, end));
    at = end;
  }
  parts.push(Uint8Array.of(0xff, 0xd9));
  return parts;
}

/* --------------------------------------------------------------------- PNG */

const PNG_CHUNKS = new Set(
  'IHDR PLTE IDAT IEND tRNS gAMA cHRM sRGB iCCP cICP mDCV mDCv cLLI cLLi sBIT bKGD pHYs acTL fcTL fdAT'.split(
    ' '
  )
);

function cleanPng(bytes: Uint8Array, orientation: number) {
  const view = viewOf(bytes);
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  let at = 8;
  while (at + 12 <= bytes.length) {
    const type = ascii(bytes, at + 4, 4);
    const end = at + 12 + view.getUint32(at);
    if (PNG_CHUNKS.has(type)) parts.push(bytes.subarray(at, end));
    if (type === 'IHDR' && orientation !== 1) {
      parts.push(pngChunk('eXIf', orientationExif(orientation)));
    }
    if (type === 'IEND') return parts;
    at = end;
  }
  return null;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(data.length + 12);
  const view = viewOf(chunk);
  view.setUint32(0, data.length);
  chunk.set(encodeAscii(type), 4);
  chunk.set(data, 8);
  let crc = -1;
  for (const byte of chunk.subarray(4, data.length + 8)) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 && 0xedb88320);
  }
  view.setUint32(data.length + 8, ~crc);
  return chunk;
}

/* -------------------------------------------------------------------- WebP */

const WEBP_CHUNKS = new Set([
  'VP8 ',
  'VP8L',
  'VP8X',
  'ALPH',
  'ANIM',
  'ANMF',
  'ICCP'
]);
const HAS_EXIF = 0x08;
const HAS_XMP = 0x04;

function* webpChunks(bytes: Uint8Array) {
  const view = viewOf(bytes);
  let at = 12;
  while (at + 8 <= bytes.length) {
    const size = view.getUint32(at + 4, true);
    const end = at + 8 + size + (size % 2);
    yield { type: ascii(bytes, at, 4), start: at, size, end };
    at = end;
  }
}

function webpExif(bytes: Uint8Array): Uint8Array | null {
  for (const { type, start, size } of webpChunks(bytes)) {
    if (type !== 'EXIF') continue;
    const data = bytes.slice(start + 8, start + 8 + size);
    return ascii(data, 0, 4) === 'Exif' ? data.slice(6) : data;
  }
  return null;
}

function cleanWebp(bytes: Uint8Array, orientation: number) {
  const parts: Uint8Array[] = [];
  for (const { type, start, end } of webpChunks(bytes)) {
    if (!WEBP_CHUNKS.has(type)) continue;
    const chunk = bytes.slice(start, end);
    if (type === 'VP8X') {
      chunk[8] &= ~(HAS_EXIF | HAS_XMP);
      if (orientation !== 1) chunk[8] |= HAS_EXIF;
    }
    parts.push(chunk);
  }
  if (orientation !== 1) {
    const exif = orientationExif(orientation);
    parts.push(encodeAscii('EXIF'), Uint8Array.of(exif.length, 0, 0, 0), exif);
  }
  const header = bytes.slice(0, 12);
  const size = parts.reduce((sum, part) => sum + part.length, 4);
  viewOf(header).setUint32(4, size, true);
  return [header, ...parts];
}
