import type { CodecRequest_t, CodecResponse_t } from './codecs.types';

/**
 * Formatos que el navegador no sabe abrir o guardar por sí solo. Cada uno trae su
 * librería, que solo se descarga al usarlo.
 */
addEventListener('message', async ({ data }: MessageEvent<CodecRequest_t>) => {
  let response: CodecResponse_t;
  try {
    response = await run(data);
  } catch (error) {
    response = { error: String(error) };
  }
  postMessage(response);
});

async function run(request: CodecRequest_t): Promise<CodecResponse_t> {
  switch (request.kind) {
    case 'avif':
      return { bytes: await encodeAvif(request.pixels, request.quality) };
    case 'webp':
      return { bytes: await encodeWebp(request.pixels, request.quality) };
    case 'png':
      return { bytes: await reduceColors(request.pixels, request.colors) };
    case 'heic':
      return { pixels: await decodeHeic(request.bytes) };
  }
}

async function encodeAvif({ data, width, height }: ImageData, quality: number) {
  // Se usa el códec sin hilos: GitHub Pages no envía las cabeceras que exigen.
  const [{ default: create }, { defaultOptions }] = await Promise.all([
    import('@jsquash/avif/codec/enc/avif_enc'),
    import('@jsquash/avif/meta')
  ]);
  const codec = await create({
    noInitialRun: true,
    locateFile: (file: string) => `/assets/avif/${file}`
  });
  const bytes = codec.encode(new Uint8Array(data.buffer), width, height, {
    ...defaultOptions,
    // A igual número, AVIF guarda más detalle que JPG o WebP.
    quality: Math.round(quality * 0.75),
    speed: 8
  });
  if (!bytes) throw new Error('avif');
  return bytes.slice().buffer as ArrayBuffer;
}

async function encodeWebp(pixels: ImageData, quality: number) {
  const { default: encode, init } = await import('@jsquash/webp/encode');
  await init({ locateFile: (file: string) => `/assets/webp/${file}` });
  return encode(pixels, { quality });
}

async function reduceColors(pixels: ImageData, colors: number) {
  const { default: UPNG } = await import('upng-js');
  const { data, width, height } = pixels;
  return UPNG.encode([data.buffer as ArrayBuffer], width, height, colors);
}

interface HeifImage_t {
  get_width(): number;
  get_height(): number;
  display(target: ImageData, done: (result: ImageData | null) => void): void;
}
interface Heif_t {
  HeifDecoder: new () => { decode(bytes: Uint8Array): HeifImage_t[] };
}

async function decodeHeic(bytes: ArrayBuffer): Promise<ImageData> {
  // libheif es LGPL: va en su propio archivo, sin mezclarla con el resto.
  const url = '/assets/heif/libheif-bundle.mjs';
  const { default: load } = await import(/* @vite-ignore */ url);
  const heif: Heif_t = await load();
  const [image] = new heif.HeifDecoder().decode(new Uint8Array(bytes));
  if (!image) throw new Error('heic');
  const pixels = new ImageData(image.get_width(), image.get_height());
  return new Promise((resolve, reject) => {
    image.display(pixels, (result) =>
      result ? resolve(pixels) : reject(new Error('heic'))
    );
  });
}
