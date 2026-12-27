export type GifRequest_t =
  | {
      kind: 'start';
      width: number;
      height: number;
      colors: number;
      loop: boolean;
    }
  | {
      kind: 'frame';
      pixels: ArrayBuffer;
      /** Cuánto se ve, en centésimas de segundo, la unidad de los GIF. */
      delay: number;
    }
  | { kind: 'finish' };

/** Responde a cada petición, para no acumular fotogramas sin comprimir. */
export type GifResponse_t = { bytes?: ArrayBuffer } | { error: string };
