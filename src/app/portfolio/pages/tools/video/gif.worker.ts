import { GIFEncoder, applyPalette, quantize } from 'gifenc';

import type { GifRequest_t, GifResponse_t } from './gif.types';

/** Diferencia por canal que no se nota: es ruido de la compresión del vídeo. */
const NOISE = 6;
/** Lo más que admite el formato para un fotograma, en centésimas. */
const MAX_DELAY = 65535;

let options: Extract<GifRequest_t, { kind: 'start' }>;
const gif = GIFEncoder();
/** Los píxeles que se están viendo, para guardar solo lo que cambia. */
let shown: Uint8ClampedArray | null = null;
/** Se escribe al llegar el siguiente, cuando ya se sabe cuánto dura. */
let waiting: { write: (delay: number) => void; delay: number } | null = null;

addEventListener('message', ({ data }: MessageEvent<GifRequest_t>) => {
  let response: GifResponse_t = {};
  try {
    if (data.kind === 'start') {
      options = data;
    } else if (data.kind === 'frame') {
      addFrame(new Uint8ClampedArray(data.pixels), data.delay);
    } else {
      waiting?.write(waiting.delay);
      gif.finish();
      response = { bytes: gif.bytes().buffer };
    }
  } catch (error) {
    response = { error: String(error) };
  }
  postMessage(response);
});

function addFrame(pixels: Uint8ClampedArray, delay: number): void {
  const same = shown && unchanged(pixels, shown);
  if (waiting && same?.all && waiting.delay + delay <= MAX_DELAY) {
    waiting.delay += delay;
    return;
  }
  const { width, height, colors, loop } = options;
  // Un color se reserva para lo que no cambia, que va transparente.
  const palette = quantize(pixels, colors - 1);
  const index = applyPalette(pixels, palette);
  const transparentIndex = palette.length;
  palette.push([0, 0, 0]);
  if (same && shown) {
    for (let i = 0; i < index.length; i++) {
      if (same.pixels[i]) index[i] = transparentIndex;
      else shown.set(pixels.subarray(i * 4, i * 4 + 4), i * 4);
    }
  } else {
    shown = pixels;
  }
  waiting?.write(waiting.delay);
  waiting = {
    delay,
    write: (total) =>
      gif.writeFrame(index, width, height, {
        palette,
        delay: total * 10,
        repeat: loop ? 0 : -1,
        transparent: !!same,
        transparentIndex,
        dispose: 1
      })
  };
}

function unchanged(now: Uint8ClampedArray, before: Uint8ClampedArray) {
  const pixels = new Uint8Array(now.length / 4);
  let count = 0;
  for (let i = 0; i < pixels.length; i++) {
    const at = i * 4;
    if (
      Math.abs(now[at] - before[at]) <= NOISE &&
      Math.abs(now[at + 1] - before[at + 1]) <= NOISE &&
      Math.abs(now[at + 2] - before[at + 2]) <= NOISE
    ) {
      pixels[i] = 1;
      count++;
    }
  }
  return { pixels, all: count === pixels.length };
}
