import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { VideoTask_t } from '@app/portfolio/i18n/lang';
import { encode } from '../image/canvas';
import { downloadBlob } from '../shared/download';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { zipFiles } from '../shared/zip';
import { type Goal_t, LEVELS, type Level_t, SIDES, planAgain, planFor } from './compress';
import { formatTime, parseTime } from './time';
import { VideoEditorStore } from './video-editor.store';
import { VideoTimelineComponent } from './video-timeline.component';
import { VIDEO_UI } from './video.i18n';
import {
  AUDIO_FORMATS,
  type AudioFormat_t,
  CONTAINERS,
  type Container_t,
  type Encoding_t,
  type Job_t,
  type MediaFile_t,
  type Range_t,
  type VideoErrorCode_t,
  VideoToolError,
  copiesVideo
} from './video.types';

const THUMBS = 12;
/** Veces que se intenta llegar al tamaño pedido. */
const TRIES = 4;
/** Lo que abre FFmpeg y muchos sistemas no reconocen como vídeo. */
const ACCEPT = [
  ...['video/*', '.mkv', '.mov', '.avi', '.divx', '.wmv', '.asf', '.flv', '.f4v'],
  ...['.vob', '.mpg', '.mpeg', '.m2ts', '.mts', '.ts', '.ogv', '.3gp', '.dv'],
  ...['.mxf', '.rm', '.rmvb', '.gif']
].join();
/** Más fotogramas en un ZIP no caben en la memoria de un móvil. */
const MAX_FRAMES = 300;
const MAX_GIF_SECONDS = 60;
/** Tramo de partida de un GIF. */
const GIF_SECONDS = 5;

const FRAME_TYPES = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp'
};
type FrameType_t = keyof typeof FRAME_TYPES;

/** Lo que hacen tanto media.ts como ffmpeg.ts. */
type FileTools_t = Pick<
  typeof import('./media'),
  | 'compressVideo'
  | 'convertVideo'
  | 'extractAudio'
  | 'muteVideo'
  | 'trimVideo'
>;

interface Shot_t {
  time: number;
  /** Miniatura. */
  thumb: string;
}

/** Una tarea del editor de vídeo. Todas comparten el vídeo abierto. */
@Component({
  selector: 'nn-tool-video-task',
  imports: [NgTemplateOutlet, ToolShellComponent, VideoTimelineComponent],
  templateUrl: './video-task.page.html',
  styleUrls: [
    '../shared/tools.scss',
    '../shared/editor.scss',
    '../shared/media.scss',
    './video-task.page.scss'
  ],
  host: { '(window:beforeunload)': 'onUnload($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VideoTaskPage {
  readonly i18n = inject(I18nService);
  readonly store = inject(VideoEditorStore);
  private readonly router = inject(Router);

  readonly ui = computed(() => VIDEO_UI[this.i18n.lang()]);
  readonly task: VideoTask_t = inject(ActivatedRoute).snapshot.data['task'];
  readonly section = computed(() => ({
    ...this.ui().tasks[this.task],
    path: this.i18n.videoTaskPath(this.task),
    back: this.ui().allTasks,
    guide: `video-${this.task}` as const
  }));
  readonly item = this.store.item;
  readonly accept = ACCEPT;

  readonly status = signal('');
  readonly error = signal('');
  readonly busy = signal(false);
  /** De 0 a 1 mientras se procesa. */
  readonly progress = signal<number | null>(null);
  readonly dragOver = signal(false);
  private job: AbortController | null = null;

  /* ------------------------------------------------------------ reproductor */

  private readonly video =
    viewChild<ElementRef<HTMLVideoElement>>('video');
  private readonly still =
    viewChild<ElementRef<HTMLCanvasElement>>('still');
  /** El navegador no reproduce el formato: se enseñan fotogramas sueltos. */
  readonly unplayable = signal(false);
  readonly time = signal(0);
  readonly thumbs = signal<string[]>([]);
  /** Dónde parar al reproducir solo el tramo. */
  private stopAt: number | null = null;
  private ticking = 0;

  readonly range = signal<Range_t>({ start: 0, end: 0 });
  readonly length = computed(() => this.range().end - this.range().start);
  readonly formatTime = formatTime;

  /* -------------------------------------------------- opciones de cada tarea */

  readonly exact = signal(false);
  /** Por dónde empezará de verdad el corte rápido. */
  readonly keyFrame = signal<number | null>(null);

  readonly levels = LEVELS;
  /** Null si lo que se pide es un tamaño. */
  readonly level = signal<Level_t | null>('medium');
  /** Lo que puede ocupar, en MB. */
  readonly megabytes = signal(1);
  /** Lo máximo que puede medir el lado corto; null si no se elige. */
  readonly side = signal<number | null>(null);
  /** Solo las resoluciones más pequeñas que la suya. */
  readonly sides = computed(() => {
    const { width = 0, height = 0 } = this.item()?.info ?? {};
    return SIDES.filter((side) => side < Math.min(width, height));
  });
  private readonly goal = computed<Goal_t>(() => {
    const level = this.level();
    return level ? { level } : { bytes: this.megabytes() * 1e6 };
  });
  readonly plan = computed(() => {
    const item = this.item();
    if (!item) return null;
    return planFor(item.info, item.blob.size, this.goal(), this.side());
  });
  /** Ya ocupa menos de lo que se pide. */
  readonly fits = computed(() => {
    const size = this.item()?.blob.size ?? 0;
    return this.level() === null && size <= this.megabytes() * 1e6;
  });

  readonly containers = CONTAINERS;
  readonly container = signal<Container_t>('mp4');
  /** La imagen sirve tal cual para el formato elegido. */
  readonly copies = computed(() => {
    const item = this.item();
    return !!item && copiesVideo(item.info, this.container());
  });

  readonly every = signal<number | null>(null);
  readonly shots = signal<Shot_t[]>([]);
  readonly shotTimes = computed(() => this.shots().map(({ time }) => time));
  readonly frameTypes = Object.keys(FRAME_TYPES) as FrameType_t[];
  readonly frameType = signal<FrameType_t>('image/png');
  readonly quality = signal(92);
  /** Instantes que se guardarán. */
  readonly frameTimes = computed(() => {
    const every = this.every();
    if (every === null) {
      const times = this.shotTimes();
      return times.length ? times : [this.time()];
    }
    const { start } = this.range();
    // En el último instante ya no hay fotograma, y el sonido suele durar un poco
    // más que la imagen.
    const frame = 1 / (this.item()?.info.frameRate ?? 30);
    const count = Math.max(1, Math.ceil((this.length() - frame) / every));
    return Array.from(
      { length: Math.min(count, MAX_FRAMES + 1) },
      (_, i) => start + i * every
    );
  });
  readonly maxFrames = MAX_FRAMES;
  readonly tooManyFrames = computed(
    () => this.frameTimes().length > MAX_FRAMES
  );

  readonly gifWidths = [240, 320, 480, 640, 800];
  readonly gifRates = [5, 10, 15, 20, 25];
  readonly gifColors = [256, 128, 64, 32];
  readonly gif = signal({
    width: 480,
    frameRate: 10,
    colors: 256,
    loop: true
  });
  readonly gifResult = signal<{
    blob: Blob;
    url: string;
    summary: string;
  } | null>(null);
  readonly maxGif = MAX_GIF_SECONDS;
  readonly gifTooLong = computed(() => this.length() > MAX_GIF_SECONDS + 0.01);

  readonly audioFormats = AUDIO_FORMATS;
  readonly audioFormat = signal<AudioFormat_t>('mp3');
  readonly bitrates = [128, 192, 256, 320];
  readonly bitrate = signal(192);

  readonly newName = signal('');

  readonly usesRange = computed(() => {
    if (this.task === 'frames') return this.every() !== null;
    return this.task === 'trim' || this.task === 'gif' || this.task === 'audio';
  });
  /**
   * Con qué leer los fotogramas: los códecs del navegador o, si no bastan, FFmpeg.
   * Es null mientras no se descargue.
   */
  private readonly frameTools = computed(() => {
    if (this.item()?.info.decodable) return () => import('./media');
    return this.store.ffmpeg() === 'ready' ? () => import('./ffmpeg') : null;
  });
  /** Hace falta leer los fotogramas y todavía no hay con qué. */
  readonly noDecode = computed(
    () =>
      !!this.item() &&
      !this.frameTools() &&
      (this.task === 'frames' ||
        this.task === 'gif' ||
        this.task === 'compress' ||
        (this.task === 'convert' && !this.copies()) ||
        (this.task === 'trim' && this.exact()))
  );
  /** Algo ha fallado por el formato, y con FFmpeg puede que salga. */
  private readonly tryFfmpeg = signal(false);
  /** El archivo que el navegador no ha sabido abrir. */
  readonly unopened = signal<File | null>(null);
  readonly offerFfmpeg = computed(() => {
    if (this.store.ffmpeg() === 'ready') return false;
    if (this.unopened() || this.tryFfmpeg()) return true;
    if (this.noDecode()) return true;
    // Para saber por dónde cortar hay que ver la imagen.
    return !!this.item() && !this.frameTools() && this.task === 'trim';
  });
  readonly noAudio = computed(() => {
    const item = this.item();
    const needed = this.task === 'audio' || this.task === 'mute';
    return !!item && needed && !item.info.audioCodec;
  });
  /** No tiene sentido descargar todavía. */
  readonly blocked = computed(
    () =>
      this.busy() ||
      this.noDecode() ||
      this.noAudio() ||
      (this.task === 'compress' &&
        (this.fits() || !!this.plan()?.impossible)) ||
      (this.task === 'frames' && this.tooManyFrames()) ||
      (this.task === 'gif' && this.gifTooLong())
  );
  readonly sample = computed(() => {
    if (this.task === 'frames') {
      const times = this.frameTimes();
      return times.length > 1
        ? `${this.baseName()}.zip`
        : this.frameName(times[0]);
    }
    const container =
      this.task === 'convert'
        ? this.container()
        : this.task === 'compress'
          ? 'mp4'
          : (this.item()?.info.container ?? 'mp4');
    if (this.task === 'gif') return `${this.baseName()}.gif`;
    if (this.task !== 'audio') return `${this.baseName()}.${container}`;
    // La extensión del original depende de su códec y se sabe al sacarlo.
    const format = this.audioFormat();
    return format === 'original'
      ? this.baseName()
      : `${this.baseName()}.${format}`;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.cancel();
      cancelAnimationFrame(this.ticking);
      this.clearGif();
    });

    // Un vídeo nuevo, o el mismo tras aplicarle una tarea.
    effect(() => {
      const item = this.item();
      this.shots.set([]);
      this.tryFfmpeg.set(false);
      this.side.set(null);
      // De partida, la mitad, con un decimal si es pequeño.
      const half = (item?.blob.size ?? 0) / 2e6;
      this.megabytes.set(
        half > 10 ? Math.round(half) : Math.max(0.1, Math.round(half * 10) / 10)
      );
      // Lo que ya es un MP4 normal se quiere en otro formato.
      if (this.task === 'convert') {
        const { container, videoCodec } = item?.info ?? {};
        const done = container === 'mp4' && videoCodec === 'avc';
        this.container.set(done ? 'webm' : 'mp4');
      }
      this.unplayable.set(false);
      this.time.set(0);
      if (!item) return;
      const { duration } = item.info;
      const end =
        this.task === 'gif' ? Math.min(GIF_SECONDS, duration) : duration;
      this.range.set({ start: 0, end });
    });

    // La tira de miniaturas, también cuando llega FFmpeg.
    effect((onCleanup) => {
      const item = this.item();
      const tools = this.frameTools();
      const abort = new AbortController();
      onCleanup(() => abort.abort());
      this.thumbs.set([]);
      if (!item || !tools) return;
      const add = (url: string) => {
        if (!abort.signal.aborted) this.thumbs.update((list) => [...list, url]);
      };
      // Sin miniaturas la tira queda vacía, pero se puede usar igual.
      tools()
        .then(({ filmstrip }) =>
          filmstrip(item.blob, item.info, THUMBS, add, abort.signal)
        )
        .catch((error) => {
          if (!abort.signal.aborted) console.warn(error);
        });
    });

    if (this.task === 'trim') {
      effect((onCleanup) => {
        const item = this.item();
        const { start } = this.range();
        let stale = false;
        this.keyFrame.set(null);
        if (!item || this.exact()) return;
        const timer = setTimeout(async () => {
          const { keyFrameBefore } = await import('./media');
          const time = await keyFrameBefore(item.blob, start).catch(() => null);
          if (!stale) this.keyFrame.set(time);
        }, 150);
        onCleanup(() => {
          stale = true;
          clearTimeout(timer);
        });
      });
    }

    if (this.task === 'gif') {
      // Con otras opciones, el GIF que se ve ya no es el que se pide.
      effect(() => {
        this.item();
        this.range();
        this.gif();
        this.clearGif();
      });
    }

    // Lo que no se puede reproducir se ve fotograma a fotograma.
    effect((onCleanup) => {
      const item = this.item();
      const canvas = this.still()?.nativeElement;
      const time = this.time();
      const tools = this.frameTools();
      if (!item || !tools || !canvas || !this.unplayable()) return;
      const abort = new AbortController();
      const timer = setTimeout(async () => {
        const { framesAt } = await tools();
        const paint = (frame: HTMLCanvasElement) => {
          canvas.width = frame.width;
          canvas.height = frame.height;
          canvas.getContext('2d')?.drawImage(frame, 0, 0);
        };
        await framesAt(
          item.blob,
          item.info,
          [time],
          paint,
          abort.signal
        ).catch((error) => {
          if (!abort.signal.aborted) console.warn(error);
        });
      }, 60);
      onCleanup(() => {
        abort.abort();
        clearTimeout(timer);
      });
    });
  }

  /* --------------------------------------------------------------- archivos */

  onFiles(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    void this.open(file);
  }

  onDragOver(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.dragOver.set(true);
  }

  onDrop(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.dragOver.set(false);
    void this.open(event.dataTransfer.files[0]);
  }

  private async open(file: File | undefined): Promise<void> {
    if (!file || this.busy() || !this.confirmLoss()) return;
    this.unopened.set(null);
    this.start(this.ui().loading);
    let unreadable = false;
    try {
      await this.store.open(file);
    } catch (error) {
      unreadable =
        error instanceof VideoToolError && error.code === 'unreadable';
      if (!unreadable || this.store.ffmpeg() !== 'ready') this.fail(error);
    }
    this.finish();
    if (!unreadable) return;
    if (this.store.ffmpeg() === 'ready') await this.convert(file);
    else this.unopened.set(file);
  }

  /** Abre con FFmpeg lo que no conoce el navegador. */
  private convert(file: File): Promise<void> {
    return this.run(async (job) => {
      this.status.set(this.ui().ffmpeg.converting);
      await this.store.openWithFfmpeg(file, job);
      return '';
    });
  }

  async loadFfmpeg(): Promise<void> {
    if (this.busy()) return;
    this.start(this.ui().ffmpeg.loading);
    try {
      await this.store.loadFfmpeg();
    } catch (error) {
      this.fail(error);
      this.finish();
      return;
    }
    this.finish(this.ui().ffmpeg.ready);
    const file = this.unopened();
    this.unopened.set(null);
    if (file) await this.convert(file);
  }

  close(): void {
    if (!this.confirmLoss()) return;
    this.store.clear();
    this.unopened.set(null);
    this.status.set('');
    this.error.set('');
  }

  private pendingWork(): boolean {
    return this.store.edited() || this.shots().length > 0;
  }

  private confirmLoss(): boolean {
    return !this.pendingWork() || confirm(this.ui().confirmClose);
  }

  onUnload(event: BeforeUnloadEvent): void {
    if (this.busy() || this.pendingWork()) event.preventDefault();
  }

  /* ------------------------------------------------------------ reproductor */

  onPlay(): void {
    cancelAnimationFrame(this.ticking);
    const tick = () => {
      const video = this.video()?.nativeElement;
      if (!video || video.paused) return;
      this.time.set(video.currentTime);
      if (this.stopAt !== null && video.currentTime >= this.stopAt) {
        video.pause();
        this.seek(this.stopAt);
        return;
      }
      this.ticking = requestAnimationFrame(tick);
    };
    tick();
  }

  onSeeked(video: HTMLVideoElement): void {
    if (video.paused) this.time.set(video.currentTime);
  }

  seek(time: number): void {
    this.stopAt = null;
    this.time.set(time);
    const video = this.video()?.nativeElement;
    if (video) video.currentTime = time;
  }

  step(by: 1 | -1): void {
    const item = this.item();
    if (!item) return;
    const { frameRate, duration } = item.info;
    this.video()?.nativeElement.pause();
    // Al centro del fotograma, para no caer en el de al lado por los decimales.
    const frame = Math.floor(this.time() * frameRate + 1e-3) + by;
    const last = Math.max(0, duration - 0.5 / frameRate);
    this.seek(Math.min(last, Math.max(0, (frame + 0.5) / frameRate)));
  }

  playRange(): void {
    const video = this.video()?.nativeElement;
    if (!video) return;
    const { start, end } = this.range();
    this.seek(start);
    this.stopAt = end;
    // Falla si se pausa antes de empezar, y entonces no hay nada que hacer.
    video.play().catch(() => undefined);
  }

  /* ------------------------------------------------------------------ tramo */

  onRange({ edge, range }: { edge: keyof Range_t; range: Range_t }): void {
    this.video()?.nativeElement.pause();
    this.range.set(range);
    this.seek(range[edge]);
    this.status.set('');
  }

  /** Mueve un extremo; si se cruza con el otro, el tramo llega hasta el final. */
  setEdge(edge: keyof Range_t, time: number): void {
    const duration = this.item()?.info.duration ?? 0;
    const range = { ...this.range() };
    const gap = Math.min(0.1, duration);
    if (edge === 'start') {
      range.start = Math.min(Math.max(0, time), duration - gap);
      if (range.end < range.start + gap) range.end = duration;
    } else {
      range.end = Math.min(Math.max(gap, time), duration);
      if (range.start > range.end - gap) range.start = 0;
    }
    this.range.set(range);
    this.status.set('');
  }

  onTime(edge: keyof Range_t, input: HTMLInputElement): void {
    const time = parseTime(input.value);
    if (time !== null) {
      this.setEdge(edge, time);
      this.seek(this.range()[edge]);
    }
    // Si no se entiende, vuelve a lo que había.
    input.value = formatTime(this.range()[edge]);
  }

  wholeVideo(): void {
    this.range.set({ start: 0, end: this.item()?.info.duration ?? 0 });
  }

  /* ------------------------------------------------------------- fotogramas */

  async addShot(): Promise<void> {
    const item = this.item();
    const tools = this.frameTools();
    const time = this.time();
    if (!item || !tools || this.busy() || this.shotTimes().includes(time)) return;
    this.video()?.nativeElement.pause();
    this.start('');
    try {
      const { framesAt } = await tools();
      const signal = new AbortController().signal;
      const add = (canvas: HTMLCanvasElement) => {
        const shot = { time, thumb: canvas.toDataURL('image/jpeg', 0.8) };
        this.shots.update((shots) =>
          [...shots, shot].sort((a, b) => a.time - b.time)
        );
      };
      await framesAt(item.blob, item.info, [time], add, signal, 240);
    } catch (error) {
      this.fail(error);
    }
    this.finish();
  }

  removeShot(shot: Shot_t): void {
    this.shots.update((shots) => shots.filter((other) => other !== shot));
  }

  setEvery(seconds: number): void {
    if (seconds > 0) this.every.set(seconds);
  }

  frameTypeLabel(type: FrameType_t): string {
    return type === 'image/webp' ? 'WebP' : FRAME_TYPES[type].toUpperCase();
  }

  private frameName(time: number): string {
    const at = formatTime(time).replaceAll(':', '-').replace('.', '_');
    const name = this.baseName(false);
    return `${name}-${at}.${FRAME_TYPES[this.frameType()]}`;
  }

  private async saveFrames(job: Job_t): Promise<string> {
    const item = this.item();
    const tools = this.frameTools();
    if (!item || !tools) throw new VideoToolError('codec');
    const { framesAt } = await tools();
    const times = this.frameTimes();
    const type = this.frameType();
    const options = { type, quality: this.quality(), colors: null };
    const files: { name: string; blob: Blob }[] = [];
    const save = async (canvas: HTMLCanvasElement, i: number) => {
      const blob = await encode(canvas, options);
      files.push({ name: this.frameName(times[i]), blob });
      job.onProgress((i + 1) / times.length);
    };
    await framesAt(item.blob, item.info, times, save, job.signal);
    job.signal.throwIfAborted();
    if (!files.length) throw new VideoToolError('export');
    let [{ name, blob }] = files;
    if (files.length > 1) {
      const contents: { name: string; bytes: Uint8Array }[] = [];
      for (const file of files) {
        const bytes = new Uint8Array(await file.blob.arrayBuffer());
        contents.push({ name: file.name, bytes });
      }
      name = `${this.baseName()}.zip`;
      blob = new Blob([(await zipFiles(contents)) as BlobPart], {
        type: 'application/zip'
      });
    }
    downloadBlob(blob, name);
    return `${this.ui().done} ${this.ui().size(this.bytes(blob.size))}`;
  }

  /* -------------------------------------------------------------------- gif */

  setGif(change: Partial<ReturnType<typeof this.gif>>): void {
    this.gif.update((gif) => ({ ...gif, ...change }));
  }

  async createGif(): Promise<void> {
    await this.run(async (job) => {
      const item = this.item();
      const tools = this.frameTools();
      if (!item || !tools) return '';
      const { makeGif } = await import('./media');
      const { framesAt } = await tools();
      const { info } = item;
      const options = { ...this.gif(), ...this.range() };
      // Ampliar solo haría que pesara más.
      options.width = Math.min(options.width, info.width);
      const blob = await makeGif(item.blob, info, options, job, framesAt);
      const height = Math.round((options.width * info.height) / info.width);
      const count = Math.round(this.length() * options.frameRate);
      const summary = this.ui().gif.summary(options.width, height, count);
      this.clearGif();
      this.gifResult.set({ blob, url: URL.createObjectURL(blob), summary });
      return this.ui().size(this.bytes(blob.size));
    });
  }

  downloadGif(): void {
    const result = this.gifResult();
    if (result) downloadBlob(result.blob, `${this.baseName()}.gif`);
  }

  private clearGif(): void {
    this.gifResult.update((result) => {
      if (result) URL.revokeObjectURL(result.url);
      return null;
    });
  }

  /* ---------------------------------------------------------------- guardar */

  private blob(): Blob {
    const item = this.item();
    if (!item) throw new VideoToolError('export');
    return item.blob;
  }

  /** Aplica la tarea, en las que dan un único archivo. */
  private async process(job: Job_t): Promise<MediaFile_t> {
    const media = await import('./media');
    try {
      return await this.apply(media, job);
    } catch (error) {
      const codec = error instanceof VideoToolError && error.code === 'codec';
      if (!codec) throw error;
      if (this.store.ffmpeg() !== 'ready') {
        this.tryFfmpeg.set(true);
        throw error;
      }
      return this.apply(await import('./ffmpeg'), job);
    }
  }

  private async apply(
    tools: FileTools_t,
    job: Job_t
  ): Promise<MediaFile_t> {
    const { convertVideo, extractAudio, muteVideo, trimVideo } = tools;
    const item = this.item();
    if (!item) throw new VideoToolError('export');
    const { blob, info } = item;
    const { start, end } = this.range();
    if (this.task === 'compress') return this.compress(tools, job);
    if (this.task === 'convert') {
      return convertVideo(blob, info, this.container(), job);
    }
    if (this.task === 'mute') return muteVideo(blob, info, job);
    if (this.task === 'audio') {
      const options = {
        start,
        end,
        format: this.audioFormat(),
        bitrate: this.bitrate()
      };
      return extractAudio(blob, options, job);
    }
    const exact = this.exact();
    const { keyFrameBefore } = await import('./media');
    const from = exact ? start : await keyFrameBefore(blob, start);
    return trimVideo(blob, info, { start: from, end, exact }, job);
  }

  private async compress(
    { compressVideo }: FileTools_t,
    job: Job_t
  ): Promise<MediaFile_t> {
    const item = this.item();
    let plan: Encoding_t | null = this.plan();
    if (!item || !plan) throw new VideoToolError('export');
    const goal = this.goal();
    // Los códecs no clavan el tamaño: si se pasa, se repite con menos.
    for (let i = 0; i < TRIES; i++) {
      const file = await compressVideo(item.blob, item.info, plan, job);
      const { size } = file.blob;
      if ('level' in goal) {
        if (size < item.blob.size) return file;
        throw new VideoToolError('larger');
      }
      if (size <= goal.bytes) return file;
      this.status.set(this.ui().compress.adjusting);
      plan = planAgain(item.info, plan, size, goal.bytes, this.side());
    }
    throw new VideoToolError('target');
  }

  setMegabytes(value: number): void {
    if (value > 0) this.megabytes.set(value);
  }

  async download(): Promise<void> {
    await this.run(async (job) => {
      if (this.task === 'frames') return this.saveFrames(job);
      const before = this.blob().size;
      const { blob, extension } = await this.process(job);
      downloadBlob(blob, `${this.baseName()}.${extension}`);
      const t = this.ui();
      const after = this.bytes(blob.size);
      const sizes =
        this.task === 'audio'
          ? t.size(after)
          : t.sizes(this.bytes(before), after);
      return `${t.done} ${sizes}`;
    });
  }

  /** Deja aplicada esta tarea y vuelve a la lista para elegir otra. */
  async carryOn(): Promise<void> {
    await this.run(async (job) => {
      const { blob } = await this.process(job);
      await this.store.replace(blob);
      await this.router.navigateByUrl(this.i18n.toolPath('video'));
      return '';
    });
  }

  cancel(): void {
    if (!this.job) return;
    this.job.abort();
    // FFmpeg no atiende a nada hasta que acaba: hay que cortarlo en seco.
    if (this.store.ffmpeg() === 'ready') {
      void import('./ffmpeg').then(({ stop }) => stop());
    }
  }

  /** Un trabajo largo, con su progreso. Devuelve lo que se dice al acabar. */
  private async run(work: (job: Job_t) => Promise<string>): Promise<void> {
    if (this.blocked()) return;
    this.video()?.nativeElement.pause();
    this.start(this.ui().working);
    const job = new AbortController();
    this.job = job;
    this.progress.set(0);
    let notice = '';
    try {
      notice = await work({
        signal: job.signal,
        onProgress: (value) => this.progress.set(value)
      });
    } catch (error) {
      if (job.signal.aborted) notice = this.ui().cancelled;
      else this.fail(error);
    }
    this.job = null;
    this.progress.set(null);
    this.finish(notice);
  }

  private baseName(withSuffix = true): string {
    const chosen = this.newName()
      .trim()
      .replace(/[\\/:*?"<>|]/g, '-');
    if (chosen) return chosen;
    const name = this.item()?.name ?? '';
    const suffixes: Partial<Record<VideoTask_t, string>> = this.ui().suffix;
    const suffix = suffixes[this.task];
    return withSuffix && suffix ? `${name}-${suffix}` : name;
  }

  /* ----------------------------------------------------------------- textos */

  bytes(value: number): string {
    const [amount, unit, digits] =
      value < 1e6
        ? [value / 1e3, 'kB', 0]
        : value < 1e9
          ? [value / 1e6, 'MB', 1]
          : [value / 1e9, 'GB', 2];
    const format = { maximumFractionDigits: digits };
    return `${amount.toLocaleString(this.i18n.lang(), format)} ${unit}`;
  }

  private start(status: string): void {
    this.busy.set(true);
    this.status.set(status);
    this.error.set('');
  }

  private finish(status = ''): void {
    this.busy.set(false);
    this.status.set(status);
  }

  private fail(error: unknown): void {
    let code: VideoErrorCode_t = 'export';
    if (error instanceof VideoToolError) code = error.code;
    else console.warn(error);
    this.error.set(this.ui().errors[code]);
  }
}
