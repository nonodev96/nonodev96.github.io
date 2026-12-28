/**
 * Lectura y escritura de vídeos con Mediabunny, que usa los códecs del propio
 * navegador. Pesa, así que las páginas lo cargan con import() al abrir un vídeo.
 */
import {
  ALL_FORMATS,
  type AudioCodec,
  BlobSource,
  BufferTarget,
  CanvasSink,
  Conversion,
  type ConversionOptions,
  canEncodeAudio,
  EncodedPacketSink,
  FlacOutputFormat,
  getFirstEncodableVideoCodec,
  Input,
  MkvOutputFormat,
  MovOutputFormat,
  Mp3OutputFormat,
  Mp4OutputFormat,
  OggOutputFormat,
  Output,
  type OutputFormat,
  Quality,
  UnsupportedInputFormatError,
  type VideoCodec,
  WavOutputFormat,
  WebMOutputFormat
} from 'mediabunny';

import { GifWriter } from './gif';
import {
  type Audio_t,
  COMMON_CODECS,
  type Container_t,
  copiesVideo,
  type Encoding_t,
  type FramesAt_t,
  type Gif_t,
  type Job_t,
  type MediaFile_t,
  type Trim_t,
  type VideoInfo_t,
  VideoToolError
} from './video.types';

const FORMATS: Record<Container_t, () => OutputFormat> = {
  mp4: () => new Mp4OutputFormat(),
  mov: () => new MovOutputFormat(),
  webm: () => new WebMOutputFormat(),
  mkv: () => new MkvOutputFormat()
};

/** El formato de salida según el de entrada; lo demás se guarda en MP4. */
const FROM_MIME: Partial<Record<string, Container_t>> = {
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/x-matroska': 'mkv'
};

/** Hasta cuánto se puede mover el sonido para copiarlo sin recodificarlo. */
const AUDIO_SHIFT = 0.1;
const MP3_RATES = [
  8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000
];
/** Fotogramas que se miran para saber cuántos hay por segundo. */
const RATE_SAMPLE = 200;

/** Abre un vídeo, hace algo con él y lo cierra. */
async function withInput<T>(
  blob: Blob,
  use: (input: Input) => Promise<T>
): Promise<T> {
  const input = new Input({
    source: new BlobSource(blob),
    formats: ALL_FORMATS
  });
  try {
    return await use(input);
  } finally {
    input.dispose();
  }
}

async function videoTrack(input: Input) {
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new VideoToolError('noVideo');
  return track;
}

export function inspect(blob: Blob): Promise<VideoInfo_t> {
  return withInput(blob, async (input) => {
    try {
      const { mimeType } = await input.getFormat();
      const track = await videoTrack(input);
      const audio = await input.getPrimaryAudioTrack();
      const stats = await track.computePacketStats(RATE_SAMPLE);
      return {
        container: FROM_MIME[mimeType] ?? 'mp4',
        duration: await input.computeDuration(),
        width: await track.getDisplayWidth(),
        height: await track.getDisplayHeight(),
        rotated: (await track.getRotation()) !== 0,
        frameRate: stats.averagePacketRate || 30,
        decodable: await canDecode(track),
        hdr: await track.hasHighDynamicRange(),
        videoCodec: await track.getCodec(),
        audioCodec: audio && ((await audio.getCodec()) ?? 'unknown')
      };
    } catch (error) {
      if (error instanceof VideoToolError) {
        // En OGV, MPG y M2TS, Mediabunny se salta la imagen si no conoce su códec.
        // Solo es seguro que no hay si el archivo es de sonido.
        const isAudio = blob.type.startsWith('audio/');
        throw isAudio ? error : new VideoToolError('unreadable');
      }
      if (!(error instanceof UnsupportedInputFormatError)) console.warn(error);
      throw new VideoToolError('unreadable');
    }
  });
}

/** Sin WebCodecs, como en algunos navegadores, no se puede leer ninguno. */
const canDecode = (track: { canDecode(): Promise<boolean> }) =>
  track.canDecode().catch(() => false);

/** Miniaturas repartidas por el vídeo. Avisa de cada una según salen. */
export function filmstrip(
  blob: Blob,
  { duration }: VideoInfo_t,
  count: number,
  onThumb: (url: string) => void,
  signal: AbortSignal
): Promise<void> {
  return withInput(blob, async (input) => {
    const track = await videoTrack(input);
    const sink = new CanvasSink(track, {
      width: 160,
      height: 120,
      fit: 'cover',
      poolSize: 1
    });
    const times = Array.from(
      { length: count },
      (_, i) => ((i + 0.5) * duration) / count
    );
    for await (const frame of sink.canvasesAtTimestamps(times)) {
      if (signal.aborted) return;
      if (frame) onThumb(toElement(frame.canvas).toDataURL('image/jpeg', 0.7));
    }
  });
}

/** Un fotograma por cada instante, al ancho pedido o al suyo. */
export function framesAt(
  blob: Blob,
  _info: VideoInfo_t,
  times: number[],
  onFrame: (canvas: HTMLCanvasElement, i: number) => unknown,
  signal: AbortSignal,
  width?: number
): Promise<void> {
  return withInput(blob, async (input) => {
    const track = await videoTrack(input);
    if (!(await canDecode(track))) throw new VideoToolError('codec');
    // Antes del primer fotograma no hay nada que enseñar.
    const first = await track.getFirstTimestamp();
    const sink = new CanvasSink(track, { width, alpha: true, poolSize: 1 });
    const wanted = times.map((time) => Math.max(time, first));
    let i = 0;
    for await (const frame of sink.canvasesAtTimestamps(wanted)) {
      if (signal.aborted) return;
      if (frame) await onFrame(toElement(frame.canvas), i);
      i++;
    }
  });
}

/** Mediabunny solo da un OffscreenCanvas dentro de un trabajador. */
const toElement = (canvas: HTMLCanvasElement | OffscreenCanvas) =>
  canvas as HTMLCanvasElement;

/**
 * Un vídeo solo se puede cortar sin recodificar en un fotograma clave, que no
 * depende de los anteriores. Devuelve el que toca para empezar en `time`.
 */
export function keyFrameBefore(blob: Blob, time: number): Promise<number> {
  return withInput(blob, async (input) => {
    const sink = new EncodedPacketSink(await videoTrack(input));
    const packet = await sink.getKeyPacket(time, { verifyKeyPackets: true });
    return Math.max(0, packet?.timestamp ?? 0);
  });
}

type Options_t = Omit<ConversionOptions, 'input' | 'output'>;

/** Pasa un vídeo a otro archivo. `needs` son las pistas que no pueden faltar. */
async function convert(
  input: Input,
  format: OutputFormat,
  needs: ('video' | 'audio')[],
  options: Options_t,
  { signal, onProgress }: Job_t
): Promise<Blob> {
  const target = new BufferTarget();
  const conversion = await Conversion.init({
    input,
    output: new Output({ format, target }),
    // El título, el lugar y lo demás que guarda la cámara no pasan al nuevo.
    tags: {},
    showWarnings: false,
    ...options
  });
  const kept = conversion.utilizedTracks.map(({ type }) => type);
  if (!conversion.isValid || needs.some((type) => !kept.includes(type))) {
    throw new VideoToolError('codec');
  }
  const cancel = () => void conversion.cancel();
  signal.throwIfAborted();
  signal.addEventListener('abort', cancel);
  try {
    conversion.onProgress = onProgress;
    await conversion.execute();
  } finally {
    signal.removeEventListener('abort', cancel);
  }
  if (!target.buffer) throw new VideoToolError('export');
  return new Blob([target.buffer], { type: format.mimeType });
}

export function trimVideo(
  blob: Blob,
  { container, audioCodec }: VideoInfo_t,
  { start, end, exact }: Trim_t,
  job: Job_t
): Promise<MediaFile_t> {
  return withInput(blob, async (input) => ({
    blob: await convert(
      input,
      FORMATS[container](),
      audioCodec && audioCodec !== 'unknown' ? ['video', 'audio'] : ['video'],
      {
        trim: { start, end },
        // Al copiar no se arrastra sonido de antes del corte: algunos
        // reproductores lo harían sonar antes de la imagen.
        copy: exact
          ? { shiftTolerance: AUDIO_SHIFT }
          : { mode: 'forced', boundaryPolicy: 'shrink' },
        video: { forceTranscode: exact }
      },
      job
    ),
    extension: container
  }));
}

/** No todos los navegadores saben codificar AAC, y sin él un MP4 no suena en Apple. */
async function prepareAac(): Promise<void> {
  if (await canEncodeAudio('aac')) return;
  const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
  registerAacEncoder();
}

/** Lo vuelve a codificar en MP4 para que ocupe menos. */
export function compressVideo(
  blob: Blob,
  { audioCodec }: VideoInfo_t,
  { width, height, videoBitrate, audioBitrate }: Encoding_t,
  job: Job_t
): Promise<MediaFile_t> {
  return withInput(blob, async (input) => {
    const options: Options_t = {
      video: {
        codec: 'avc',
        width,
        height,
        fit: 'fill',
        forceTranscode: true,
        quality: new Quality({ bitrate: videoBitrate })
      }
    };
    const track = await input.getPrimaryAudioTrack();
    if (track) {
      await prepareAac();
      options.audio = {
        codec: 'aac',
        forceTranscode: true,
        numberOfChannels: Math.min(2, await track.getNumberOfChannels()),
        quality: new Quality({ bitrate: audioBitrate })
      };
    }
    return {
      blob: await convert(
        input,
        FORMATS.mp4(),
        audioCodec ? ['video', 'audio'] : ['video'],
        // Las demás pistas de sonido solo harían que ocupara más.
        { ...options, tracks: 'primary' },
        job
      ),
      extension: 'mp4'
    };
  });
}

/** Cambia de formato. Lo que se abre bien en el nuevo se copia tal cual. */
export function convertVideo(
  blob: Blob,
  info: VideoInfo_t,
  to: Container_t,
  job: Job_t
): Promise<MediaFile_t> {
  return withInput(blob, async (input) => {
    const { width, height, audioCodec } = info;
    const options: Options_t = {};
    const common = COMMON_CODECS[to];
    if (!copiesVideo(info, to)) {
      // Con H.264 las medidas tienen que ser pares.
      const size = {
        width: width + (width % 2),
        height: height + (height % 2)
      };
      const codec = await getFirstEncodableVideoCodec(
        (common?.video ?? ['avc', 'vp9', 'vp8']) as VideoCodec[],
        size
      );
      if (!codec) throw new VideoToolError('codec');
      options.video = { codec, ...size, fit: 'fill' };
    }
    if (common && audioCodec && !common.audio.includes(audioCodec)) {
      const codec = common.audio[0] as AudioCodec;
      if (codec === 'aac') await prepareAac();
      options.audio = { codec };
    }
    return {
      blob: await convert(
        input,
        FORMATS[to](),
        audioCodec ? ['video', 'audio'] : ['video'],
        options,
        job
      ),
      extension: to
    };
  });
}

export function muteVideo(
  blob: Blob,
  { container }: VideoInfo_t,
  job: Job_t
): Promise<MediaFile_t> {
  return withInput(blob, async (input) => ({
    blob: await convert(
      input,
      FORMATS[container](),
      ['video'],
      { copy: { mode: 'forced' }, audio: { discard: true } },
      job
    ),
    extension: container
  }));
}

/** El archivo que corresponde a cada códec de sonido, para no recodificarlo. */
function audioFile(codec: AudioCodec): [OutputFormat, string, string] {
  if (codec === 'aac') return [new Mp4OutputFormat(), 'm4a', 'audio/mp4'];
  if (codec === 'mp3') return [new Mp3OutputFormat(), 'mp3', 'audio/mpeg'];
  if (codec === 'flac') return [new FlacOutputFormat(), 'flac', 'audio/flac'];
  if (codec === 'opus' || codec === 'vorbis') {
    return [new OggOutputFormat(), 'ogg', 'audio/ogg'];
  }
  return codec.startsWith('pcm')
    ? [new WavOutputFormat(), 'wav', 'audio/wav']
    : [new MkvOutputFormat(), 'mka', 'audio/x-matroska'];
}

export function extractAudio(
  blob: Blob,
  { start, end, format, bitrate }: Audio_t,
  job: Job_t
): Promise<MediaFile_t> {
  return withInput(blob, async (input) => {
    const track = await input.getPrimaryAudioTrack();
    if (!track) throw new VideoToolError('noAudio');
    const codec = await track.getCodec();
    if (!codec) throw new VideoToolError('codec');

    const options: Options_t = {
      tracks: 'primary',
      trim: { start, end },
      video: { discard: true }
    };
    let file: [OutputFormat, string, string];
    if (format === 'original') {
      file = audioFile(codec);
      // MP3 y FLAC no guardan instantes: hay que correr el sonido hasta el cero.
      const timed = ['m4a', 'ogg', 'mka'].includes(file[1]);
      const mode = file[1] === 'wav' ? 'preferred' : 'forced';
      options.copy = { mode, shiftTolerance: timed ? 0 : AUDIO_SHIFT };
    } else if (format === 'wav') {
      file = [new WavOutputFormat(), 'wav', 'audio/wav'];
      options.audio = { codec: 'pcm-s16', forceTranscode: true };
    } else {
      file = [new Mp3OutputFormat(), 'mp3', 'audio/mpeg'];
      if (!(await canEncodeAudio('mp3'))) {
        const encoder = await import('@mediabunny/mp3-encoder');
        encoder.registerMp3Encoder();
      }
      const rate = await track.getSampleRate();
      options.audio = {
        codec: 'mp3',
        forceTranscode: true,
        numberOfChannels: Math.min(2, await track.getNumberOfChannels()),
        sampleRate: MP3_RATES.includes(rate) ? rate : 48000,
        quality: new Quality({
          bitrate: bitrate * 1000,
          bitrateMode: 'constant'
        })
      };
    }
    const [output, extension, type] = file;
    const result = await convert(input, output, ['audio'], options, job);
    return { blob: new Blob([result], { type }), extension };
  });
}

export async function makeGif(
  blob: Blob,
  info: VideoInfo_t,
  { start, end, width, frameRate, colors, loop }: Gif_t,
  { signal, onProgress }: Job_t,
  read: FramesAt_t
): Promise<Blob> {
  const count = Math.max(1, Math.round((end - start) * frameRate));
  const times = Array.from({ length: count }, (_, i) => start + i / frameRate);
  const height = Math.max(1, Math.round((width * info.height) / info.width));
  const writer = new GifWriter();
  // La duración va en centésimas: se reparte para que no se desvíe.
  const mark = (i: number) => Math.round((i * 100) / frameRate);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  try {
    if (!context) throw new VideoToolError('export');
    await writer.start({ width, height, colors, loop });
    await read(
      blob,
      info,
      times,
      async (frame, i) => {
        // Un GIF no tiene transparencias a medias: va sobre blanco.
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
        context.drawImage(frame, 0, 0, width, height);
        const pixels = context.getImageData(0, 0, width, height);
        await writer.add(pixels, mark(i + 1) - mark(i));
        onProgress((i + 1) / count);
      },
      signal,
      width
    );
    signal.throwIfAborted();
    return await writer.finish();
  } finally {
    writer.close();
  }
}
