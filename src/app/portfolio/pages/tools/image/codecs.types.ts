/** Lo que se dicen la página y codecs.worker.ts. */
export type CodecRequest_t =
  | { kind: 'avif' | 'webp'; pixels: ImageData; quality: number }
  | { kind: 'png'; pixels: ImageData; colors: number }
  | { kind: 'heic'; bytes: ArrayBuffer };

export type CodecResponse_t =
  | { bytes: ArrayBuffer }
  | { pixels: ImageData }
  | { error: string };
