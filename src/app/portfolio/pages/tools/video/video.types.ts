export type VideoErrorCode_t =
  | 'unreadable'
  | 'noVideo'
  | 'codec'
  | 'noAudio'
  | 'export';

export class VideoToolError extends Error {
  constructor(readonly code: VideoErrorCode_t) {
    super(code);
  }
}

/** Contenedores en los que se puede guardar un vídeo. */
export type Container_t = 'mp4' | 'mov' | 'webm' | 'mkv';

export interface VideoInfo_t {
  container: Container_t;
  /** Segundos. */
  duration: number;
  /** Medidas con las que se ve, ya girado. */
  width: number;
  height: number;
  /** Fotogramas por segundo, de media. */
  frameRate: number;
  /** El navegador puede leer sus fotogramas. */
  decodable: boolean;
  /** Códec del sonido; null si no tiene. */
  audioCodec: string | null;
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

export interface MediaFile_t {
  blob: Blob;
  extension: string;
}
