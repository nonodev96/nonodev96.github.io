import type { CodecRequest_t, CodecResponse_t } from './codecs.types';

/**
 * Hace una conversión en un trabajador. Se cierra al acabar, para devolver la
 * memoria, o antes si ya no hace falta el resultado.
 */
function run(
  request: CodecRequest_t,
  signal?: AbortSignal
): Promise<CodecResponse_t> {
  const worker = new Worker(new URL('./codecs.worker', import.meta.url), {
    type: 'module'
  });
  return new Promise<CodecResponse_t>((resolve, reject) => {
    const abort = () => reject(new Error('aborted'));
    if (signal?.aborted) abort();
    signal?.addEventListener('abort', abort);
    worker.onmessage = ({ data }: MessageEvent<CodecResponse_t>) =>
      resolve(data);
    worker.onerror = () => reject(new Error('worker'));
    worker.postMessage(request);
  }).finally(() => worker.terminate());
}

export async function encodeWith(
  request: Exclude<CodecRequest_t, { kind: 'heic' }>,
  signal?: AbortSignal
): Promise<Blob> {
  const response = await run(request, signal);
  if (!('bytes' in response)) throw new Error(request.kind);
  return new Blob([response.bytes], { type: `image/${request.kind}` });
}

export async function decodeHeic(blob: Blob): Promise<ImageData> {
  const response = await run({ kind: 'heic', bytes: await blob.arrayBuffer() });
  if (!('pixels' in response)) throw new Error('heic');
  return response.pixels;
}

/** Los HEIC se reconocen por su contenido: Windows no les pone tipo. */
export async function isHeic(blob: Blob): Promise<boolean> {
  const head = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  const brand = String.fromCharCode(...head.subarray(4));
  return /^ftyp(hei[cxms]|hev[cxms]|mif1|msf1)/.test(brand);
}
