/** gifenc no trae tipos: solo lo que se usa. */
declare module 'gifenc' {
  type Color_t = [red: number, green: number, blue: number];

  export function quantize(
    rgba: Uint8ClampedArray,
    maxColors: number
  ): Color_t[];
  export function applyPalette(
    rgba: Uint8ClampedArray,
    palette: Color_t[]
  ): Uint8Array;
  export function GIFEncoder(): {
    writeFrame(
      index: Uint8Array,
      width: number,
      height: number,
      options: {
        palette: Color_t[];
        /** Milisegundos. */
        delay: number;
        /** 0 para repetir siempre y -1 para una sola vez. */
        repeat: number;
        transparent: boolean;
        transparentIndex: number;
        dispose: number;
      }
    ): void;
    finish(): void;
    bytes(): Uint8Array<ArrayBuffer>;
  };
}
