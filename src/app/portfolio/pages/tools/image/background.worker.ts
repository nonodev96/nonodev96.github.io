import { setWasmPaths } from '@tensorflow/tfjs-backend-wasm';
import { type GraphModel, loadGraphModel } from '@tensorflow/tfjs-converter';
import {
  type Tensor,
  env,
  ready,
  setBackend,
  tensor4d,
  tidy
} from '@tensorflow/tfjs-core';

import type { MaskRequest_t, MaskResponse_t } from './background.types';

/**
 * Separa lo principal de una imagen de su fondo con U²-Netp y
 * TensorFlow.js. Va en un trabajador para que la página no se quede parada mientras tanto.
 */
const MODEL = '/assets/models/u2netp/model.json';
const MEAN = [0.485, 0.456, 0.406];
const DEVIATION = [0.229, 0.224, 0.225];

setWasmPaths('/assets/tfjs/');
// Sin hilos: GitHub Pages no envía las cabeceras que exigen.
env().set('WASM_HAS_MULTITHREAD_SUPPORT', false);

let model: Promise<GraphModel> | undefined;

function open(): Promise<GraphModel> {
  model ??= load().catch((error) => {
    model = undefined; // si falla la descarga, se puede reintentar
    throw error;
  });
  return model;
}

async function load(): Promise<GraphModel> {
  if (!(await setBackend('wasm'))) throw new Error('wasm');
  await ready();
  return loadGraphModel(MODEL);
}

addEventListener('message', async ({ data }: MessageEvent<MaskRequest_t>) => {
  const { id, input, guide } = data;
  try {
    const mask = refine(await predict(input), input.width, guide);
    postMessage({ id, mask } satisfies MaskResponse_t, [mask.data.buffer]);
  } catch (error) {
    postMessage({ id, error: String(error) } satisfies MaskResponse_t);
  }
});

async function predict({ data, width, height }: ImageData) {
  const network = await open();
  const size = width * height;
  let max = 1;
  for (let i = 0; i < data.length; i++) {
    if (i % 4 !== 3 && data[i] > max) max = data[i];
  }
  const values = new Float32Array(size * 3);
  for (let i = 0; i < size; i++) {
    for (let c = 0; c < 3; c++) {
      values[i * 3 + c] = (data[i * 4 + c] / max - MEAN[c]) / DEVIATION[c];
    }
  }
  const output = tidy(
    () => network.predict(tensor4d(values, [1, height, width, 3])) as Tensor
  );
  const mask = (await output.data()) as Float32Array;
  output.dispose();
  let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (const value of mask) {
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return mask.map((value) => (value - low) / (high - low || 1));
}

/**
 * La máscara sale a 320 x 320 y con bordes borrosos. Un filtro guiado (He et
 * al., 2010) la amplía siguiendo los contornos de la imagen original.
 */
function refine(small: Float32Array, side: number, guide: ImageData) {
  const { width, height, data } = guide;
  const size = width * height;
  const light = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const at = i * 4;
    light[i] =
      (0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2]) / 255;
  }
  const mask = enlarge(small, side, width, height);

  const radius = Math.max(2, Math.round(Math.max(width, height) / 100));
  const mean = (values: Float32Array) => blur(values, width, height, radius);
  const meanLight = mean(light);
  const meanMask = mean(mask);
  const meanBoth = mean(light.map((value, i) => value * mask[i]));
  const meanSquare = mean(light.map((value) => value * value));
  const slope = new Float32Array(size);
  const offset = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    slope[i] =
      (meanBoth[i] - meanLight[i] * meanMask[i]) /
      (meanSquare[i] - meanLight[i] * meanLight[i] + 1e-4);
    offset[i] = meanMask[i] - slope[i] * meanLight[i];
  }
  const meanSlope = mean(slope);
  const meanOffset = mean(offset);

  const result = new ImageData(width, height);
  for (let i = 0; i < size; i++) {
    const value = meanSlope[i] * light[i] + meanOffset[i];
    // Lo casi transparente se quita del todo y lo casi opaco se queda entero.
    const t = Math.min(1, Math.max(0, (value - 0.1) / 0.8));
    result.data[i * 4 + 3] = 255 * t * t * (3 - 2 * t);
  }
  return result;
}

/** Ampliación bilineal. */
function enlarge(
  source: Float32Array,
  side: number,
  width: number,
  height: number
): Float32Array {
  const result = new Float32Array(width * height);
  const place = (value: number, length: number) =>
    Math.min(side - 1, Math.max(0, ((value + 0.5) * side) / length - 0.5));
  for (let y = 0; y < height; y++) {
    const sy = place(y, height);
    const top = Math.floor(sy);
    const bottom = Math.min(side - 1, top + 1);
    for (let x = 0; x < width; x++) {
      const sx = place(x, width);
      const left = Math.floor(sx);
      const right = Math.min(side - 1, left + 1);
      const mix = (row: number) =>
        source[row * side + left] * (1 - sx + left) +
        source[row * side + right] * (sx - left);
      result[y * width + x] =
        mix(top) * (1 - sy + top) + mix(bottom) * (sy - top);
    }
  }
  return result;
}

/** Media de cada punto con sus vecinos, en dos pasadas. */
function blur(
  source: Float32Array,
  width: number,
  height: number,
  radius: number
): Float32Array {
  const rows = new Float32Array(source.length);
  const result = new Float32Array(source.length);
  for (let y = 0; y < height; y++) {
    slide(source, rows, y * width, 1, width, radius);
  }
  for (let x = 0; x < width; x++) {
    slide(rows, result, x, width, height, radius);
  }
  return result;
}

function slide(
  from: Float32Array,
  to: Float32Array,
  start: number,
  step: number,
  length: number,
  radius: number
): void {
  const at = (i: number) =>
    from[start + Math.min(length - 1, Math.max(0, i)) * step];
  let sum = 0;
  for (let i = -radius; i <= radius; i++) sum += at(i);
  for (let i = 0; i < length; i++) {
    to[start + i * step] = sum / (2 * radius + 1);
    sum += at(i + radius + 1) - at(i - radius);
  }
}
