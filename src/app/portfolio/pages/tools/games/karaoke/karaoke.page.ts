import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  inject,
  signal,
  viewChild
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { fullscreen } from '../../code/shared/fullscreen';
import { readTextFile } from '../../code/shared/text-file';
import { downloadBlob } from '../../shared/download';
import {
  type ToolSection_t,
  ToolShellComponent
} from '../../shared/tool-shell.component';
import { GAMES_UI } from '../games.i18n';
import { KaraokeAudio, type MicError_t, micErrorOf } from './audio';
import { DEMO_KEYS, type DemoKey_t, demoLyrics, renderDemo } from './demos';
import { type Lyrics_t, lineAt, parseLyrics, toLrc } from './lyrics';
import { drawNotes, type Sung_t } from './notes';
import { type Grade_t, gradeOf, MAX_POINTS, Score } from './score';

const NO_LYRICS: Lyrics_t = { title: '', lines: [], untimed: [] };
const LYRICS_FILE = /\.(lrc|txt)$/i;
const MEDIA_FILE =
  /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|mp4|m4v|webm|mov|mkv)$/i;
/** La nota se saca de las últimas centésimas, así que llega un poco tarde. */
const LISTEN_SECONDS = 0.03;
/** Si pasa más entre dos fotogramas, es que se ha saltado a otro momento. */
const MAX_STEP = 0.25;

interface Result_t {
  grade: Grade_t;
  points: number | null;
  sung: number;
  total: number;
}

const clock = (seconds: number) => {
  const whole = Math.floor(seconds || 0);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

@Component({
  selector: 'nn-tool-karaoke',
  imports: [ToolShellComponent],
  templateUrl: './karaoke.page.html',
  styleUrls: [
    '../../shared/tools.scss',
    '../../shared/editor.scss',
    './karaoke.page.scss'
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KaraokePage {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => GAMES_UI[this.i18n.lang()].karaoke);
  readonly section = computed<ToolSection_t>(() => {
    const ui = GAMES_UI[this.i18n.lang()];
    return {
      ...ui.tasks.karaoke,
      path: this.i18n.gameTaskPath('karaoke'),
      back: ui.allTasks,
      guide: 'game-karaoke'
    };
  });
  readonly demos = DEMO_KEYS;
  readonly accept = 'audio/*,video/*,.lrc,.txt';

  private readonly media =
    viewChild.required<ElementRef<HTMLVideoElement>>('media');
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('notes');
  private readonly box = viewChild<ElementRef<HTMLElement>>('box');
  readonly screen = fullscreen(this.box);

  /* Canción */
  readonly url = signal('');
  readonly name = signal('');
  readonly demo = signal<DemoKey_t | null>(null);
  readonly isVideo = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly dragOver = signal(false);
  readonly lyrics = signal<Lyrics_t>(NO_LYRICS);
  readonly draft = signal('');
  readonly title = computed(() => {
    const demo = this.demo();
    return demo
      ? this.ui().demoTitles[demo]
      : this.lyrics().title || this.name();
  });

  /* Reproducción */
  readonly playing = signal(false);
  readonly position = signal(0);
  readonly duration = signal(0);
  readonly offset = signal(0);
  readonly music = signal(0.8);
  readonly reduce = signal(false);
  /** Momento de la letra, con el ajuste del usuario. */
  readonly time = computed(() => this.position() - this.offset());
  readonly clock = computed(
    () => `${clock(this.position())} / ${clock(this.duration())}`
  );

  /* Letra */
  readonly lineIndex = computed(() => lineAt(this.lyrics().lines, this.time()));
  readonly line = computed(() => this.lyrics().lines[this.lineIndex()]);
  readonly nextLine = computed(() =>
    this.lyrics()
      .lines[this.lineIndex() + 1]?.words.map(({ text }) => text)
      .join('')
  );
  /** Cuánto va cantado de cada palabra, en porcentaje. */
  readonly words = computed(() => {
    const time = this.time();
    return (this.line()?.words ?? []).map(({ text, start, end }) => ({
      text,
      done: 100 * Math.min(1, Math.max(0, (time - start) / (end - start || 1)))
    }));
  });
  /** Tres, dos, uno: después de un rato sin letra. */
  readonly countdown = computed(() => {
    const line = this.line();
    if (!line) return 0;
    const wait = line.start - this.time();
    const before = this.lyrics().lines[this.lineIndex() - 1]?.end ?? 0;
    return wait > 0 && wait <= 3 && line.start - before > 4
      ? Math.ceil(wait)
      : 0;
  });
  readonly hasNotes = computed(() =>
    this.lyrics().lines.some(({ words }) =>
      words.some(({ note }) => note !== undefined)
    )
  );

  /* Tiempos que marca el usuario */
  readonly marks = signal<number[]>([]);
  /** La letra con los tiempos recién marcados. */
  readonly lrc = signal('');

  /* Micrófono */
  readonly mic = signal<'off' | 'asking' | 'on'>('off');
  readonly micError = signal<MicError_t | null>(null);
  readonly devices = signal<MediaDeviceInfo[]>([]);
  readonly deviceId = signal('');
  readonly level = signal(0);
  readonly hear = signal(false);
  readonly voice = signal(0.8);
  readonly echo = signal(0.2);

  /* Puntos */
  readonly points = signal(0);
  readonly result = signal<Result_t | null>(null);

  private audio: KaraokeAudio | null = null;
  private score = new Score([]);
  private sung: Sung_t[] = [];
  private frame = 0;
  private lastTime = 0;
  /** Cambia con cada canción, para descartar la que llega tarde. */
  private load = 0;
  private wakeLock: WakeLockSentinel | null = null;

  constructor() {
    const onDevices = () => void this.listDevices();
    inject(DestroyRef).onDestroy(() => {
      this.load++;
      cancelAnimationFrame(this.frame);
      globalThis.navigator?.mediaDevices?.removeEventListener(
        'devicechange',
        onDevices
      );
      this.audio?.close();
      this.keepAwake(false);
      if (this.url()) URL.revokeObjectURL(this.url());
    });
    this.onDevices = onDevices;
  }

  private readonly onDevices: () => void;

  /* --------------------------------------------------------------- canción */

  async openDemo(key: DemoKey_t): Promise<void> {
    const load = ++this.load;
    this.error.set('');
    this.loading.set(true);
    const song = await renderDemo(key);
    if (load !== this.load) return;
    this.loading.set(false);
    this.setSong(song, '', key);
    this.setLyrics(demoLyrics(key, this.i18n.lang()));
  }

  onFiles(input: HTMLInputElement): void {
    const files = [...(input.files ?? [])];
    input.value = '';
    void this.open(files);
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
    void this.open([...event.dataTransfer.files]);
  }

  /** La canción, la letra o las dos a la vez. */
  private async open(files: File[]): Promise<void> {
    if (!files.length) return;
    const load = ++this.load;
    this.loading.set(false);
    this.error.set('');
    const text = files.find(({ name }) => LYRICS_FILE.test(name));
    const song = files.find(
      ({ name, type }) => /^(audio|video)\//.test(type) || MEDIA_FILE.test(name)
    );
    if (!text && !song) {
      this.error.set(this.ui().errors.file);
      return;
    }
    if (song) {
      // La letra que hubiera es de la canción anterior, salvo que aún no hubiera ninguna.
      if (this.url()) this.setLyrics(NO_LYRICS);
      this.setSong(song, song.name.replace(/\.[^.]+$/, ''), null);
    }
    if (!text) return;
    try {
      const content = await readTextFile(text);
      if (load === this.load) this.readLyrics(content);
    } catch {
      if (load === this.load) this.error.set(this.ui().errors.lyrics);
    }
  }

  private setSong(song: Blob, name: string, demo: DemoKey_t | null): void {
    if (this.url()) URL.revokeObjectURL(this.url());
    this.isVideo.set(false);
    this.playing.set(false);
    this.position.set(0);
    this.duration.set(0);
    this.offset.set(0);
    this.name.set(name);
    this.demo.set(demo);
    this.url.set(URL.createObjectURL(song));
    this.resetScore();
    this.box()?.nativeElement.scrollIntoView({
      block: 'nearest',
      behavior: 'smooth'
    });
  }

  private setLyrics(lyrics: Lyrics_t): void {
    this.lyrics.set(lyrics);
    this.marks.set([]);
    this.lrc.set('');
    this.resetScore();
  }

  readLyrics(text: string): void {
    const lyrics = parseLyrics(text);
    if (!lyrics.lines.length && !lyrics.untimed.length) {
      this.error.set(this.ui().errors.lyrics);
      return;
    }
    this.error.set('');
    this.setLyrics(lyrics);
    this.draft.set('');
  }

  /** Apunta que el verso que toca empieza ahora. */
  mark(): void {
    const { untimed } = this.lyrics();
    const marks = [...this.marks(), this.media().nativeElement.currentTime];
    if (marks.length < untimed.length) {
      this.marks.set(marks);
      return;
    }
    const lrc = toLrc(untimed, marks);
    this.setLyrics(parseLyrics(lrc));
    this.lrc.set(lrc);
  }

  /** Quita el último tiempo y vuelve un poco atrás para repetirlo. */
  undoMark(): void {
    const last = this.marks().at(-1) ?? 0;
    this.marks.update((marks) => marks.slice(0, -1));
    this.seek(Math.max(0, last - 3));
  }

  saveLrc(): void {
    downloadBlob(
      new Blob([this.lrc()], { type: 'text/plain' }),
      `${this.name() || 'karaoke'}.lrc`
    );
  }

  /* ---------------------------------------------------------- reproducción */

  async toggle(): Promise<void> {
    const media = this.media().nativeElement;
    if (!media.paused) {
      media.pause();
      return;
    }
    if (this.result()) this.resetScore();
    try {
      await this.mixer().wake();
      await media.play();
    } catch {
      // Lo que no se puede reproducir lo avisa (error); lo demás es una pausa a tiempo.
    }
  }

  restart(): void {
    this.resetScore();
    this.seek(0);
  }

  again(): void {
    this.restart();
    void this.toggle();
  }

  seek(seconds: number): void {
    this.media().nativeElement.currentTime = seconds;
    this.position.set(seconds);
    this.result.set(null);
    this.sung = [];
    this.lastTime = seconds;
    this.follow();
  }

  onLoaded(media: HTMLVideoElement): void {
    this.duration.set(media.duration);
    this.isVideo.set(media.videoWidth > 0);
    this.follow();
  }

  onPlay(): void {
    this.playing.set(true);
    this.keepAwake(true);
    this.follow();
  }

  onPause(): void {
    this.playing.set(false);
    this.keepAwake(false);
  }

  onEnded(): void {
    this.onPause();
    const { lines } = this.lyrics();
    if (this.mic() !== 'on' || !lines.length) return;
    const { hasNotes, points, sungLines } = this.score;
    this.result.set({
      grade: gradeOf(hasNotes ? points / MAX_POINTS : sungLines / lines.length),
      points: hasNotes ? points : null,
      sung: sungLines,
      total: lines.length
    });
  }

  onMediaError(): void {
    if (!this.url()) return;
    this.playing.set(false);
    this.error.set(this.ui().errors.media);
  }

  setMusic(volume: number, isReduced: boolean): void {
    this.music.set(volume);
    this.reduce.set(isReduced);
    this.audio?.setMusic(volume, isReduced);
  }

  private resetScore(): void {
    this.score = new Score(this.lyrics().lines);
    this.sung = [];
    this.points.set(0);
    this.result.set(null);
  }

  /* ------------------------------------------------------------- micrófono */

  async connect(deviceId = this.deviceId()): Promise<void> {
    this.micError.set(null);
    this.mic.set('asking');
    try {
      const mixer = this.mixer();
      await mixer.wake();
      const id = await mixer.connect(deviceId, () => {
        this.mic.set('off');
        this.level.set(0);
        this.micError.set('lost');
      });
      if (id === null) return;
      this.deviceId.set(id);
      this.mic.set('on');
      this.setVoice();
      // Los nombres solo se ven después de dar permiso.
      await this.listDevices();
      navigator.mediaDevices.addEventListener('devicechange', this.onDevices);
      this.follow();
    } catch (error) {
      this.mic.set('off');
      this.micError.set(micErrorOf(error));
      // Puede que el elegido ya no esté: la próxima vez, cualquiera.
      this.deviceId.set('');
    }
  }

  disconnect(): void {
    this.audio?.disconnect();
    this.mic.set('off');
    this.level.set(0);
  }

  setVoice(): void {
    this.audio?.setVoice(this.hear() ? this.voice() : 0, this.echo());
  }

  private async listDevices(): Promise<void> {
    const devices = await navigator.mediaDevices.enumerateDevices();
    this.devices.set(devices.filter(({ kind }) => kind === 'audioinput'));
  }

  private mixer(): KaraokeAudio {
    if (!this.audio) {
      this.audio = new KaraokeAudio(this.media().nativeElement);
      this.setMusic(this.music(), this.reduce());
    }
    return this.audio;
  }

  /* ------------------------------------------------------------ fotogramas */

  /** Sigue pintando mientras suene la canción o haya micrófono. */
  private follow(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      this.step();
      if (this.playing() || this.mic() === 'on') this.follow();
    });
  }

  private step(): void {
    const { volume, note } = this.audio?.listen() ?? { volume: 0, note: null };
    // El oído no percibe el volumen en proporción: así se ve también al hablar bajo.
    this.level.set(Math.min(1, Math.sqrt(volume) * 1.6));
    if (this.playing()) {
      const now = this.media().nativeElement.currentTime;
      const heard = Math.max(0, now - (this.audio?.delay ?? 0));
      this.position.set(heard);
      const time = this.time() - LISTEN_SECONDS;
      const seconds = time - this.lastTime;
      if (seconds > 0 && seconds < MAX_STEP && this.mic() === 'on') {
        this.score.add(time, seconds, note);
        this.points.set(this.score.points);
        if (note !== null) this.sung.push({ time, note });
      }
      this.lastTime = time;
    }
    const canvas = this.canvas()?.nativeElement;
    if (canvas) drawNotes(canvas, this.line(), this.sung, this.time());
  }

  /** Cantando no se toca el ordenador, y la pantalla se apagaría. */
  private keepAwake(isOn: boolean): void {
    if (!isOn) {
      void this.wakeLock?.release();
      this.wakeLock = null;
      return;
    }
    globalThis.navigator?.wakeLock?.request('screen').then(
      (lock) => {
        if (this.playing() && !this.wakeLock) this.wakeLock = lock;
        else void lock.release();
      },
      () => {
        // Sin batería suficiente, por ejemplo. No importa.
      }
    );
  }
}
