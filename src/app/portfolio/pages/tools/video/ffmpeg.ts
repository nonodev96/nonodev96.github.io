/**
 * Lo que el navegador no puede hacer con sus propios códecs, como leer HEVC o
 * abrir un AVI, con FFmpeg. Es mucho más lento que media.ts y ocupa unos 12 MB, así
 * que solo se carga cuando hace falta y quien usa la herramienta lo pide.
 */
import { type FFFSType, FFmpeg } from '@ffmpeg/ffmpeg';

import {
  type Audio_t,
  COMMON_CODECS,
  type Container_t,
  type Encoding_t,
  type Job_t,
  type MediaFile_t,
  type Range_t,
  type Trim_t,
  type VideoInfo_t,
  VideoToolError,
  copiesVideo
} from './video.types';

/**
 * FFmpeg es GPL: va en sus propios archivos, sin mezclarlo con el resto. Es la
 * versión sin hilos: GitHub Pages no envía las cabeceras que exige la otra.
 */
const CORE = '/assets/ffmpeg/ffmpeg-core.js';
const FOLDER = '/in';
const INPUT = `${FOLDER}/video`;
/** Lo que pueden ocupar los fotogramas que salen de una vez. */
const MAX_BYTES = 64e6;
/** Segundos que se leen antes de un instante para dar con su fotograma. */
const LEAD = 0.5;

/** Con el trabajador compilado junto al resto de la web. */
class Engine extends FFmpeg {
  protected override createWorker(): Worker {
    return new Worker(new URL('./ffmpeg.worker', import.meta.url), {
      type: 'module'
    });
  }
}

const engine = new Engine();
/** Se hace un trabajo detrás de otro: el trabajador es solo uno. */
let queue: Promise<unknown> = Promise.resolve();

/** Descarga FFmpeg, si no estaba ya. */
export async function load(): Promise<void> {
  if (engine.loaded) return;
  try {
    await engine.load({ coreURL: new URL(CORE, location.origin).href });
    await engine.createDir(FOLDER);
  } catch (error) {
    engine.terminate();
    console.warn(error);
    throw new VideoToolError('download');
  }
}

/** Corta en seco lo que esté haciendo. Se vuelve a cargar solo al usarlo. */
export function stop(): void {
  engine.terminate();
}

/** Deja el vídeo a mano, sin copiarlo a la memoria, mientras dura `use`. */
function withFile<T>(
  blob: Blob,
  signal: AbortSignal | null,
  use: () => Promise<T>
): Promise<T> {
  const result = queue.then(async () => {
    signal?.throwIfAborted();
    await load();
    const blobs = [{ name: 'video', data: blob }];
    await engine.mount('WORKERFS' as FFFSType, { blobs }, FOLDER);
    try {
      return await use();
    } finally {
      if (engine.loaded) await engine.unmount(FOLDER);
    }
  });
  queue = result.catch(() => undefined);
  return result;
}

/** Ejecuta una orden que deja un archivo y lo devuelve. */
async function run(
  args: string[],
  output: string,
  onTime?: (seconds: number) => void
): Promise<Uint8Array<ArrayBuffer>> {
  const log: string[] = [];
  const onLog = ({ message }: { message: string }) => log.push(message);
  const onProgress = ({ time }: { time: number }) => onTime?.(time / 1e6);
  engine.on('log', onLog);
  engine.on('progress', onProgress);
  try {
    const code = await engine.exec([...args, output]);
    if (code !== 0) {
      console.warn(log.slice(-10).join('\n'));
      throw new VideoToolError('export');
    }
    return (await engine.readFile(output)) as Uint8Array<ArrayBuffer>;
  } finally {
    engine.off('log', onLog);
    engine.off('progress', onProgress);
    // Tras un fallo puede que no exista.
    if (engine.loaded) await engine.deleteFile(output).catch(() => undefined);
  }
}

/* -------------------------------------------------------------- fotogramas */

/** Pasa los colores HDR, que muchos móviles usan al grabar, a los normales. */
const TO_SDR =
  'zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,' +
  'tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv';

/**
 * Los fotogramas que se ven en `count` instantes seguidos, a partir de `start` y
 * separados por `step` segundos. Con `rough` valen los fotogramas clave, que se leen
 * mucho antes.
 */
async function decode(
  { hdr }: VideoInfo_t,
  { start, step, count }: { start: number; step: number; count: number },
  [width, height]: [number, number],
  rough: boolean
): Promise<ImageData[]> {
  const filters = [
    // El primer instante pasa a ser el cero, y el último fotograma se alarga por si
    // el sonido dura más. `round=up` da el que se está viendo, no el más cercano.
    `setpts=PTS-${start}/TB`,
    'tpad=stop=-1:stop_mode=clone',
    `fps=${1 / step}:round=up:start_time=0`,
    `scale=${width}:${height}`,
    ...(hdr ? [TO_SDR] : []),
    'format=rgba'
  ];
  const bytes = await run(
    [
      ...['-copyts', '-seek_timestamp', '1'],
      ...['-ss', `${Math.max(0, start - LEAD)}`],
      ...(rough ? ['-skip_frame', 'nokey', '-noaccurate_seek'] : []),
      ...['-i', INPUT, '-map', '0:v:0', '-vf', filters.join()],
      ...['-frames:v', `${count}`, '-f', 'rawvideo']
    ],
    'frames.raw'
  );
  const size = width * height * 4;
  const pixels = new Uint8ClampedArray(bytes.buffer, bytes.byteOffset);
  return Array.from(
    { length: Math.floor(pixels.length / size) },
    (_, i) => new ImageData(pixels.slice(i * size, (i + 1) * size), width)
  );
}

/** Los segundos entre instantes, si están igual de separados y muy juntos. */
function stepOf(times: number[]): number | null {
  const step = times[1] - times[0];
  const steady = times.every(
    (time, i) => Math.abs(time - times[0] - i * step) < 1e-6
  );
  return times.length > 1 && step > 0 && step <= LEAD && steady ? step : null;
}

/** Como framesAt de media.ts. */
export async function framesAt(
  blob: Blob,
  info: VideoInfo_t,
  times: number[],
  onFrame: (canvas: HTMLCanvasElement, i: number) => unknown,
  signal: AbortSignal,
  width = info.width,
  rough = false
): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.max(1, Math.round((width * info.height) / info.width));
  const context = canvas.getContext('2d');
  if (!context) throw new VideoToolError('export');
  const size: [number, number] = [canvas.width, canvas.height];
  const step = stepOf(times);
  // Si están juntos, sale más a cuenta leerlos de una pasada que ir uno a uno.
  const batch = step && !rough
    ? Math.max(1, Math.floor(MAX_BYTES / (size[0] * size[1] * 4)))
    : 1;
  for (let i = 0; i < times.length; i += batch) {
    const count = Math.min(batch, times.length - i);
    const span = { start: times[i], step: step ?? 1, count };
    const frames = await withFile(blob, signal, () =>
      decode(info, span, size, rough)
    );
    for (const [j, frame] of frames.entries()) {
      if (signal.aborted) return;
      context.putImageData(frame, 0, 0);
      await onFrame(canvas, i + j);
    }
  }
}

/** Como filmstrip de media.ts. */
export function filmstrip(
  blob: Blob,
  info: VideoInfo_t,
  count: number,
  onThumb: (url: string) => void,
  signal: AbortSignal
): Promise<void> {
  const times = Array.from(
    { length: count },
    (_, i) => ((i + 0.5) * info.duration) / count
  );
  const add = (canvas: HTMLCanvasElement) =>
    onThumb(canvas.toDataURL('image/jpeg', 0.7));
  return framesAt(blob, info, times, add, signal, 160, true);
}

/* ----------------------------------------------------------------- archivos */

const MIME: Partial<Record<string, string>> = {
  webm: 'video/webm',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  mka: 'audio/x-matroska'
};

/** El título, el lugar y lo demás que guarda la cámara no pasan al nuevo. */
const CLEAN = ['-map_metadata', '-1', '-map_chapters', '-1'];
/** H.264 con medidas pares, que es lo que se abre en cualquier sitio. */
const H264 = [
  ...['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20'],
  ...['-pix_fmt', 'yuv420p']
];
const EVEN = 'scale=trunc(iw/2)*2:trunc(ih/2)*2';
/** VP8 se codifica bastante más rápido que VP9, que aquí tardaría demasiado. */
const VP8 = [
  ...['-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '5'],
  ...['-crf', '10', '-b:v', '6M', '-pix_fmt', 'yuv420p']
];
const OPUS = ['-c:a', 'libopus', '-b:a', '160k'];
const AAC = ['-c:a', 'aac', '-b:a', '192k'];

const between = ({ start, end }: Range_t) => [
  ...['-ss', `${start}`, '-t', `${end - start}`, '-i', INPUT]
];

async function save(
  blob: Blob,
  extension: string,
  args: string[],
  duration: number,
  { signal, onProgress }: Job_t
): Promise<MediaFile_t> {
  const bytes = await withFile(blob, signal, () =>
    run([...args, ...CLEAN], `result.${extension}`, (time) =>
      onProgress(Math.min(1, Math.max(0, time / duration)))
    )
  );
  const type = MIME[extension] ?? 'video/mp4';
  return { blob: new Blob([bytes], { type }), extension };
}

/** Como trimVideo de media.ts. Lo que era WebM sale en MP4: no admite H.264. */
export function trimVideo(
  blob: Blob,
  { container, hdr }: VideoInfo_t,
  { exact, ...range }: Trim_t,
  job: Job_t
): Promise<MediaFile_t> {
  const filters = hdr ? `${TO_SDR},${EVEN}` : EVEN;
  const args = [
    ...between(range),
    ...['-map', '0:v:0', '-map', '0:a:0?'],
    ...(exact ? ['-vf', filters, ...H264, ...AAC] : ['-c', 'copy'])
  ];
  const extension = exact && container === 'webm' ? 'mp4' : container;
  return save(blob, extension, args, range.end - range.start, job);
}

/** Como compressVideo de media.ts. */
export function compressVideo(
  blob: Blob,
  { duration, hdr }: VideoInfo_t,
  { width, height, videoBitrate, audioBitrate }: Encoding_t,
  job: Job_t
): Promise<MediaFile_t> {
  const filters = `scale=${width}:${height}${hdr ? `,${TO_SDR}` : ''}`;
  const args = [
    ...['-i', INPUT, '-map', '0:v:0', '-map', '0:a:0?', '-vf', filters],
    ...['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p'],
    ...['-b:v', `${videoBitrate}`, '-maxrate', `${videoBitrate * 2}`],
    ...['-bufsize', `${videoBitrate * 4}`],
    ...['-c:a', 'aac', '-ac', '2', '-b:a', `${audioBitrate || 128e3}`]
  ];
  return save(blob, 'mp4', args, duration, job);
}

/** Como convertVideo de media.ts. */
export function convertVideo(
  blob: Blob,
  info: VideoInfo_t,
  to: Container_t,
  job: Job_t
): Promise<MediaFile_t> {
  const { audioCodec, duration, hdr } = info;
  const common = COMMON_CODECS[to];
  const filters = hdr ? `${TO_SDR},${EVEN}` : EVEN;
  const [video, audio] = to === 'webm' ? [VP8, OPUS] : [H264, AAC];
  const args = [
    ...['-i', INPUT, '-map', '0:v:0', '-map', '0:a:0?'],
    ...(copiesVideo(info, to)
      ? ['-c:v', 'copy']
      : ['-vf', filters, ...video]),
    ...(!common || common.audio.includes(audioCodec ?? '')
      ? ['-c:a', 'copy']
      : audio)
  ];
  return save(blob, to, args, duration, job);
}

/** Como muteVideo de media.ts. */
export function muteVideo(
  blob: Blob,
  { container, duration }: VideoInfo_t,
  job: Job_t
): Promise<MediaFile_t> {
  const args = ['-i', INPUT, '-map', '0:v:0', '-c', 'copy'];
  return save(blob, container, args, duration, job);
}

/** Como extractAudio de media.ts. */
export function extractAudio(
  blob: Blob,
  { format, bitrate, ...range }: Audio_t,
  job: Job_t
): Promise<MediaFile_t> {
  const [extension, codec] = {
    mp3: ['mp3', ['-c:a', 'libmp3lame', '-b:a', `${bitrate}k`, '-ac', '2']],
    wav: ['wav', ['-c:a', 'pcm_s16le']],
    // Aquí solo llegan los códecs poco comunes, y en Matroska caben todos.
    original: ['mka', ['-c:a', 'copy']]
  }[format] as [string, string[]];
  const args = [...between(range), '-map', '0:a:0', ...codec];
  return save(blob, extension, args, range.end - range.start, job);
}

interface Probe_t {
  format?: { duration?: string; format_name?: string };
  streams?: {
    codec_type: string;
    codec_name?: string;
    pix_fmt?: string;
    disposition?: { attached_pic?: number };
  }[];
}

async function probe(blob: Blob, signal: AbortSignal): Promise<Probe_t> {
  const output = 'probe.json';
  const args = ['-v', 'error', '-show_format', '-show_streams', '-of', 'json'];
  return withFile(blob, signal, async () => {
    const code = await engine.ffprobe([...args, INPUT, '-o', output]);
    if (code !== 0) throw new VideoToolError('unreadable');
    const json = (await engine.readFile(output, 'utf8')) as string;
    return JSON.parse(json);
  });
}

/** Pasa a MP4 un formato que el navegador no abre, como AVI, WMV o FLV. */
export async function toMp4(blob: Blob, job: Job_t): Promise<Blob> {
  const { format, streams = [] } = await probe(blob, job.signal);
  const video = streams.find(
    (stream) =>
      stream.codec_type === 'video' && !stream.disposition?.attached_pic
  );
  if (!video) {
    throw new VideoToolError(streams.length ? 'noVideo' : 'unreadable');
  }
  const audio = streams.find(({ codec_type }) => codec_type === 'audio');
  // Un AVI no guarda bien los tiempos de cada fotograma: ese se recodifica siempre.
  const copy =
    video.codec_name === 'h264' &&
    video.pix_fmt === 'yuv420p' &&
    format?.format_name !== 'avi';
  // Los de cinta y DVD van entrelazados y con los píxeles sin ser cuadrados.
  const filters =
    'yadif=deint=interlaced,' +
    'scale=trunc(iw*sar/2)*2:trunc(ih/2)*2,setsar=1';
  const args = [
    ...['-i', INPUT, '-map', '0:V:0', '-map', '0:a:0?'],
    ...(copy ? ['-c:v', 'copy'] : ['-vf', filters, ...H264]),
    ...(audio?.codec_name === 'aac' ? ['-c:a', 'copy'] : AAC)
  ];
  const duration = Number(format?.duration) || Infinity;
  return (await save(blob, 'mp4', args, duration, job)).blob;
}
