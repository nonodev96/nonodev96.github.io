import type { ImageTask_t } from '@app/portfolio/i18n/lang';
import { isRecord, persisted } from '@app/services/pomodoro/persisted';
import { createCanvas, decode, fitWithin } from './canvas';
import type { Output_t, Settings_t } from './image.types';

/** Opciones de una tarea guardadas con un nombre. */
export interface Preset_t {
  name: string;
  task: ImageTask_t;
  settings: Partial<Settings_t>;
  output: Output_t;
  /** Logos de la marca de agua, por su id, como data URL. */
  logos: Record<string, string>;
}

/** Ajustes propios de cada tarea que se pueden guardar. */
export const PRESET_KEYS: Partial<Record<ImageTask_t, (keyof Settings_t)[]>> = {
  crop: ['crop'],
  resize: ['resize'],
  convert: [],
  adjust: ['adjust'],
  background: ['background'],
  text: ['marks']
};

/** Los guarda el propio navegador: caben pocas imágenes. */
const LOGO_SIDE = 512;

export const presets = persisted<Preset_t[]>('image-presets', [], (raw) =>
  Array.isArray(raw) ? raw.filter(isPreset) : []
);

function isPreset(raw: unknown): raw is Preset_t {
  return (
    isRecord(raw) &&
    typeof raw['name'] === 'string' &&
    typeof raw['task'] === 'string' &&
    isRecord(raw['settings']) &&
    isRecord(raw['output']) &&
    isRecord(raw['logos'])
  );
}

export function logoToUrl(logo: HTMLCanvasElement): string {
  const small = fitWithin(logo, LOGO_SIDE);
  const [canvas, context] = createCanvas(small.width, small.height);
  context.drawImage(small, 0, 0);
  return canvas.toDataURL('image/png');
}

export async function urlToLogo(url: string): Promise<HTMLCanvasElement> {
  return decode(await (await fetch(url)).blob());
}
