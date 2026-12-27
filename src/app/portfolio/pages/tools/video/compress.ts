import type { Encoding_t, VideoInfo_t } from './video.types';

export const LEVELS = ['light', 'medium', 'strong'] as const;
export type Level_t = (typeof LEVELS)[number];

/** Resoluciones a las que se puede bajar, por el lado corto. */
export const SIDES = [1440, 1080, 720, 480, 360];

/** Hasta dónde se comprime: un nivel, o lo que puede ocupar en bytes. */
export type Goal_t = { level: Level_t } | { bytes: number };

/**
 * Bits por píxel de cada nivel en H.264 y lo máximo que puede quedar del original,
 * para que un vídeo ya comprimido también baje.
 */
const AMOUNT: Record<Level_t, { density: number; share: number }> = {
  light: { density: 0.1, share: 0.75 },
  medium: { density: 0.06, share: 0.5 },
  strong: { density: 0.035, share: 0.3 }
};
/** En kbit/s: con menos sonido se oye mal, y con más casi no se nota. */
const AUDIO = { min: 48e3, max: 128e3 };
/** Con menos no hay imagen que se entienda. */
const MIN_VIDEO = 50e3;
/** Con menos bits por píxel la imagen se ve borrosa. */
const BLURRY = 0.03;
/** Lo que ocupa el propio MP4, sin imagen ni sonido. */
const OVERHEAD = 0.98;

export interface Plan_t extends Encoding_t {
  /** Lo que ocupará, más o menos. */
  bytes: number;
  /** No cabe en el tamaño pedido. */
  impossible: boolean;
  blurry: boolean;
}

/** Medidas pares, con el lado corto de `side` píxeles como mucho. */
function fit({ width, height }: VideoInfo_t, side: number | null) {
  const scale = Math.min(1, (side ?? Infinity) / Math.min(width, height));
  const even = (value: number) => Math.max(2, Math.round((value * scale) / 2) * 2);
  return { width: even(width), height: even(height) };
}

/**
 * Cómo codificar un vídeo que ahora ocupa `size` bytes para llegar a `goal`. Si se
 * pide un tamaño sin decir la resolución, se baja lo justo para que no salga borroso.
 */
export function planFor(
  info: VideoInfo_t,
  size: number,
  goal: Goal_t,
  side: number | null
): Plan_t {
  const plan = planAt(info, size, goal, side);
  if ('level' in goal || side || !plan.blurry) return plan;
  const smaller = SIDES.filter((s) => s < Math.min(info.width, info.height)).map(
    (s) => planAt(info, size, goal, s)
  );
  return smaller.find(({ blurry }) => !blurry) ?? smaller.at(-1) ?? plan;
}

/** Otro intento, porque el de `plan` ha ocupado `size` bytes y se pasa de `max`. */
export function planAgain(
  info: VideoInfo_t,
  plan: Encoding_t,
  size: number,
  max: number,
  side: number | null
): Encoding_t {
  const videoBitrate = Math.round(plan.videoBitrate * (max / size) * 0.95);
  // A una resolución dada, los códecs no bajan de cierto tamaño por mucho que se pida.
  const current = Math.min(plan.width, plan.height);
  const smaller = side ? undefined : SIDES.find((value) => value < current);
  const stuck = size > max * 1.1 && smaller;
  return stuck
    ? { ...plan, ...fit(info, smaller) }
    : { ...plan, videoBitrate };
}

function planAt(
  info: VideoInfo_t,
  size: number,
  goal: Goal_t,
  side: number | null
): Plan_t {
  const { width, height } = fit(info, side);
  const perSecond = width * height * info.frameRate;
  const source = (size * 8) / info.duration;
  const share = 'level' in goal ? source * AMOUNT[goal.level].share : 0;
  const total =
    'level' in goal ? share : ((goal.bytes * 8) / info.duration) * OVERHEAD;
  const audioBitrate = info.audioCodec
    ? Math.round(Math.min(AUDIO.max, Math.max(AUDIO.min, total * 0.15)))
    : 0;
  let video = total - audioBitrate;
  if ('level' in goal) {
    video = Math.min(video, perSecond * AMOUNT[goal.level].density);
  }
  const videoBitrate = Math.round(Math.max(MIN_VIDEO, video));
  return {
    width,
    height,
    videoBitrate,
    audioBitrate,
    bytes: ((videoBitrate + audioBitrate) * info.duration) / 8 / OVERHEAD,
    impossible: 'bytes' in goal && video < MIN_VIDEO,
    blurry: videoBitrate / perSecond < BLURRY
  };
}
