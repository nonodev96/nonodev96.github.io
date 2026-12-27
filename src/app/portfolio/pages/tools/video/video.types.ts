export type VideoErrorCode_t =
  | 'unreadable'
  | 'noVideo'
  | 'codec'
  | 'noAudio'
  | 'download'
  | 'larger'
  | 'target'
  | 'export';

export class VideoToolError extends Error {
  constructor(readonly code: VideoErrorCode_t) {
    super(code);
  }
}

/** Contenedores en los que se puede guardar un vídeo. */
export const CONTAINERS = ['mp4', 'mov', 'webm', 'mkv'] as const;
export type Container_t = (typeof CONTAINERS)[number];

/**
 * Los códecs que se abren sin problemas en cada formato. MP4 y MOV admiten más, como
 * HEVC, pero quien convierte a MP4 busca que funcione en cualquier sitio. En
 * Matroska cabe todo.
 */
export const COMMON_CODECS: Record<
  Container_t,
  { video: string[]; audio: string[] } | null
> = {
  mp4: { video: ['avc'], audio: ['aac', 'mp3'] },
  mov: { video: ['avc'], audio: ['aac', 'mp3'] },
  webm: { video: ['vp9', 'vp8', 'av1'], audio: ['opus', 'vorbis'] },
  mkv: null
};

export interface VideoInfo_t {
  container: Container_t;
  /** Segundos. */
  duration: number;
  /** Medidas con las que se ve, ya girado. */
  width: number;
  height: number;
  /** Se guardó tumbado, con el aviso de girarlo al verlo. */
  rotated: boolean;
  /** Fotogramas por segundo, de media. */
  frameRate: number;
  /** El navegador puede leer sus fotogramas. */
  decodable: boolean;
  /** Grabado en HDR, con más brillo y color de los que enseña una pantalla normal. */
  hdr: boolean;
  /** Códec de la imagen; null si no se conoce. */
  videoCodec: string | null;
  /** Códec del sonido; null si no tiene. */
  audioCodec: string | null;
}

/** La imagen sirve para ese formato sin volver a codificarla. */
export function copiesVideo(
  { videoCodec, rotated }: VideoInfo_t,
  to: Container_t
): boolean {
  // WebM y MKV no guardan el giro de forma que lo entiendan los reproductores.
  if (rotated && (to === 'webm' || to === 'mkv')) return false;
  const common = COMMON_CODECS[to];
  return !common || common.video.includes(videoCodec ?? '');
}

export interface VideoItem_t {
  /** Nombre del archivo, sin extensión. */
  name: string;
  original: Blob;
  /** El original o el resultado de la última tarea. */
  blob: Blob;
  /** URL de `blob`, para el reproductor. */
  url: string;
  info: VideoInfo_t;
}

/** Tramo de un vídeo, en segundos. */
export interface Range_t {
  start: number;
  end: number;
}

export interface Trim_t extends Range_t {
  /** Vuelve a codificar la imagen para empezar en el instante justo. */
  exact: boolean;
}

export const AUDIO_FORMATS = ['mp3', 'original', 'wav'] as const;
export type AudioFormat_t = (typeof AUDIO_FORMATS)[number];

export interface Audio_t extends Range_t {
  format: AudioFormat_t;
  /** Del MP3, en kbit/s. */
  bitrate: number;
}

export interface Gif_t extends Range_t {
  width: number;
  frameRate: number;
  colors: number;
  loop: boolean;
}

/** Cómo va un trabajo largo y con qué se cancela. */
export interface Job_t {
  signal: AbortSignal;
  /** De 0 a 1. */
  onProgress: (value: number) => void;
}

/** Da un fotograma por cada instante, al ancho pedido o al suyo. */
export type FramesAt_t = (
  blob: Blob,
  info: VideoInfo_t,
  times: number[],
  onFrame: (canvas: HTMLCanvasElement, i: number) => unknown,
  signal: AbortSignal,
  width?: number
) => Promise<void>;

/** Medidas y bits por segundo de un vídeo nuevo. */
export interface Encoding_t {
  width: number;
  height: number;
  videoBitrate: number;
  /** Cero si no tiene sonido. */
  audioBitrate: number;
}

export interface MediaFile_t {
  blob: Blob;
  extension: string;
}
