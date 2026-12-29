import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  effect,
  Injector,
  inject,
  input,
  signal,
  untracked,
  viewChild
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { ThemeService } from '@app/services/theme/theme.service';
import { REPOSITORY_UI } from '../repository.i18n';
import type { RepoCommit_t } from '../repository.types';
import { hexOf } from './colors';
import { Player } from './player';

const SPEEDS = [0.5, 1, 2, 4, 8];
const MAX_TYPES = 8;
const MAX_BARS = 120;

/** La historia del repositorio, animada. El dibujo lo hace Player. */
/** Lo que se puede mover el dedo sin que deje de ser un toque. */
const TAP_PX = 8;
/** A pantalla completa, lo que tardan en quitarse los controles. */
const IDLE_MS = 3000;
/** Entre los dos toques que acercan. */
const DOUBLE_MS = 350;
const DOUBLE_PX = 40;

interface Point_t {
  x: number;
  y: number;
}

@Component({
  selector: 'nn-repo-animation',
  templateUrl: './repo-animation.component.html',
  styleUrls: [
    '../../../shared/tools.scss',
    '../../shared/code.scss',
    './repo-animation.component.scss'
  ],
  host: {
    '(pointermove)': 'wake()',
    '(pointerdown)': 'wake()',
    '(keydown)': 'wake()',
    '(focusin)': 'wake()',
    '(keydown.escape)': 'leaveFullscreen()',
    '(fullscreenchange)': 'leaveFullscreen()'
  },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RepoAnimationComponent {
  readonly commits = input.required<RepoCommit_t[]>();
  /** Si ya está todo lo que se va a enseñar: entonces empieza sola. */
  readonly isReady = input(true);

  private readonly i18n = inject(I18nService);
  private readonly theme = inject(ThemeService);
  private readonly injector = inject(Injector);
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  private readonly controls =
    viewChild.required<ElementRef<HTMLElement>>('controls');
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly overlay =
    viewChild.required<ElementRef<HTMLCanvasElement>>('overlay');
  readonly ui = computed(() => REPOSITORY_UI[this.i18n.lang()].animation);
  /** Las fusiones no cambian archivos por sí mismas: no hay nada que animar. */
  readonly steps = computed(() =>
    this.commits().filter(({ files, fixes }) => files.length || fixes?.length)
  );
  readonly speeds = SPEEDS;

  /** Un lienzo no se puede volver a usar tras soltar el dibujo: se hace otro. */
  readonly attempt = signal(0);
  readonly failed = signal(false);
  readonly playing = signal(false);
  readonly names = signal(true);
  readonly chase = signal(false);
  readonly speed = signal(1);
  /** Los tipos con más archivos en este momento. */
  readonly types = signal<{ name: string; count: number; color: string }[]>([]);
  readonly index = signal(0);
  readonly commit = computed(() => this.steps().at(this.index()) ?? null);
  readonly date = computed(() => {
    const commit = this.commit();
    return commit
      ? new Date(commit.time * 1000).toLocaleDateString(this.i18n.lang(), {
          dateStyle: 'medium'
        })
      : '';
  });
  /** La ruta del archivo que se señala. */
  readonly pointed = signal('');
  /** A pantalla completa. */
  readonly full = signal(false);
  /** Si hace un rato que no se toca nada. */
  readonly idle = signal(false);
  /** Lo que tapan los controles por abajo, en píxeles. */
  readonly below = signal(0);
  private idleTimer?: ReturnType<typeof setTimeout>;

  /** Cuántos archivos se tocan en cada tramo de la barra, de 0 a 1. */
  readonly bars = computed(() => {
    const steps = this.steps();
    const count = Math.min(steps.length, MAX_BARS);
    const sums = new Array<number>(count).fill(0);
    steps.forEach(({ files, fixes = [] }, i) => {
      sums[Math.floor((i / steps.length) * count)] +=
        files.length + fixes.length;
    });
    // Con la raíz, un commit enorme no deja a los demás a cero.
    const max = Math.sqrt(Math.max(1, ...sums));
    return sums.map((sum) => Math.sqrt(sum) / max);
  });
  readonly done = computed(() => {
    const last = this.steps().length - 1;
    return last > 0 ? this.index() / last : 1;
  });

  private player: Player | null = null;
  /** Por dónde iba al cambiar los commits. */
  private resume: { sha: string; playing: boolean } | null = null;
  /** Aún no ha empezado, ni nadie la ha tocado. */
  private isFresh = true;
  private request = 0;
  private resizes?: ResizeObserver;
  /** Los dedos o el ratón que hay pulsados, y por dónde van. */
  private readonly fingers = new Map<number, Point_t>();
  /** Dónde se ha pulsado, y si aún puede ser un toque. */
  private start: Point_t = { x: 0, y: 0 };
  private isTap = false;
  /** El último toque, por si llega otro. */
  private tap = { x: 0, y: 0, time: -DOUBLE_MS };

  constructor() {
    // Con otro repositorio se empieza de nuevo.
    effect(() => {
      this.steps();
      untracked(() => this.restart());
    });
    effect(() => {
      if (this.isReady()) untracked(() => this.begin());
    });
    effect(() => {
      this.theme.dark();
      this.player?.repaint();
    });
    inject(DestroyRef).onDestroy(() => {
      this.stop();
      clearTimeout(this.idleTimer);
      if (this.full()) this.setFull(false);
    });
  }

  restart(): void {
    this.stop();
    this.failed.set(false);
    this.attempt.update((n) => n + 1);
    afterNextRender(() => this.launch(), { injector: this.injector });
  }

  toggle(): void {
    const { player } = this;
    if (!player) return;
    this.isFresh = false;
    if (player.playing) player.pause();
    else player.play();
  }

  step(by: number): void {
    this.isFresh = false;
    this.player?.move(by);
  }

  seek(index: number): void {
    this.isFresh = false;
    this.player?.seek(index);
  }

  setSpeed(speed: number): void {
    this.speed.set(speed);
    if (this.player) this.player.speed = speed;
  }

  setNames(show: boolean): void {
    this.names.set(show);
    this.player?.setNames(show);
  }

  setChase(chase: boolean): void {
    this.chase.set(chase);
    this.player?.setChase(chase);
  }

  /** Como en un mapa: con Ctrl o a pantalla completa, para no estorbar al bajar por la página. */
  wheel(event: WheelEvent): void {
    if (!event.ctrlKey && !this.full()) return;
    event.preventDefault();
    this.player?.zoom(
      Math.exp(-event.deltaY * (event.deltaMode ? 0.05 : 0.002)),
      event.offsetX,
      event.offsetY
    );
  }

  zoom(factor: number): void {
    this.player?.glide(factor);
  }

  showAll(): void {
    this.player?.showAll();
  }

  /**
   * Donde no se puede pedir la pantalla, como en Safari de iPhone, ocupa al menos toda
   * la ventana.
   */
  async fullscreen(): Promise<void> {
    if (this.full()) {
      if (document.fullscreenElement) await document.exitFullscreen();
      this.setFull(false);
      return;
    }
    this.setFull(true);
    try {
      await this.box().nativeElement.requestFullscreen();
    } catch {
      // Se queda en la ventana.
    }
  }

  /** También se sale con Escape o con el botón de atrás del móvil. */
  leaveFullscreen(): void {
    if (!document.fullscreenElement) this.setFull(false);
  }

  /** Los controles vuelven, y se quitan si no se toca nada más. */
  wake(): void {
    if (!this.full()) return;
    this.idle.set(false);
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_MS);
  }

  private setFull(full: boolean): void {
    this.full.set(full);
    this.wake();
    // La página de debajo no se desplaza.
    document.documentElement.style.overflow = full ? 'hidden' : '';
  }

  grab(event: PointerEvent): void {
    this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.canvas().nativeElement.setPointerCapture(event.pointerId);
    this.isTap = this.fingers.size === 1;
    if (this.isTap) {
      this.start = { x: event.clientX, y: event.clientY };
      this.point(event);
    } else this.pointed.set('');
  }

  move(event: PointerEvent): void {
    const { fingers } = this;
    const from = fingers.get(event.pointerId);
    if (!from) {
      if (!fingers.size) this.point(event);
      return;
    }
    const to = { x: event.clientX, y: event.clientY };
    if (Math.hypot(to.x - this.start.x, to.y - this.start.y) > TAP_PX)
      this.isTap = false;
    const [other] = [...fingers].flatMap(([id, at]) =>
      id === event.pointerId ? [] : [at]
    );
    fingers.set(event.pointerId, to);
    if (other) {
      this.pinch(from, to, other);
      return;
    }
    // Dentro de la página, con un dedo se desplaza la página.
    if (event.pointerType === 'touch' && !this.full()) return;
    if (!this.isTap) this.player?.pan(to.x - from.x, to.y - from.y);
  }

  release(event: PointerEvent): void {
    const isTap = this.fingers.delete(event.pointerId) && this.isTap;
    this.isTap = false;
    if (!isTap || event.type !== 'pointerup') return;
    const { x, y } = this.start;
    const { tap } = this;
    const isDouble =
      event.timeStamp - tap.time < DOUBLE_MS &&
      Math.hypot(x - tap.x, y - tap.y) < DOUBLE_PX;
    this.tap = { x, y, time: isDouble ? -DOUBLE_MS : event.timeStamp };
    if (isDouble) this.player?.glide(2, event.offsetX, event.offsetY);
  }

  /** Con dos dedos el navegador no debe desplazar ni ampliar la página. */
  hold(event: TouchEvent): void {
    if (event.touches.length > 1 && event.cancelable) event.preventDefault();
  }

  /** Un dedo se mueve y el otro no: lo que hay entre los dos los sigue. */
  private pinch(from: Point_t, to: Point_t, other: Point_t): void {
    const { player } = this;
    if (!player) return;
    const { left, top } = this.canvas().nativeElement.getBoundingClientRect();
    const before = Math.hypot(from.x - other.x, from.y - other.y);
    const after = Math.hypot(to.x - other.x, to.y - other.y);
    player.pan((to.x - from.x) / 2, (to.y - from.y) / 2);
    player.zoom(
      Math.max(after, 1) / Math.max(before, 1),
      (to.x + other.x) / 2 - left,
      (to.y + other.y) / 2 - top
    );
  }

  private point({ offsetX, offsetY }: PointerEvent): void {
    this.pointed.set(this.player?.pathAt(offsetX, offsetY) ?? '');
  }

  private launch(): void {
    this.stop();
    const steps = this.steps();
    const { resume } = this;
    this.resume = null;
    if (!steps.length) return;
    const canvas = this.canvas().nativeElement;
    try {
      this.player = new Player(canvas, this.overlay().nativeElement, steps);
    } catch {
      // Sin WebGL2, o con la tarjeta gráfica bloqueada.
      this.failed.set(true);
      return;
    }
    const { player } = this;
    player.speed = this.speed();
    player.setNames(this.names());
    player.setChase(this.chase());
    const controls = this.controls().nativeElement;
    this.resizes = new ResizeObserver(() => {
      this.below.set(this.full() ? controls.offsetHeight : 0);
      player.below = this.below();
      player.resize();
    });
    this.resizes.observe(canvas);
    this.resizes.observe(controls);
    canvas.addEventListener('webglcontextlost', () => {
      if (this.player !== player) return;
      this.stop();
      this.failed.set(true);
    });
    // Se empieza por el final: es como está ahora el repositorio.
    // Si solo han llegado más antiguos, se sigue por donde iba.
    const at = resume ? steps.findIndex(({ sha }) => sha === resume.sha) : -1;
    player.seek(at < 0 ? steps.length - 1 : at);
    if (at < 0) this.isFresh = true;
    else if (resume?.playing) player.play();
    this.begin();
    this.count(player);
    this.request = requestAnimationFrame(this.draw);
  }

  /** Se reproduce desde el principio, salvo que se prefiera sin movimiento. */
  private begin(): void {
    const { player } = this;
    if (!player || !this.isFresh || !this.isReady()) return;
    this.isFresh = false;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) player.play();
  }

  private count({ scene }: Player): void {
    this.types.set(
      [...scene.types]
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, MAX_TYPES)
        .map(([name, count]) => ({ name, count, color: hexOf(name) }))
    );
  }

  private readonly draw = (time: number): void => {
    const { player } = this;
    if (!player) return;
    player.frame(time);
    if (this.index() !== player.index) {
      this.index.set(player.index);
      this.count(player);
    }
    this.playing.set(player.playing);
    this.request = requestAnimationFrame(this.draw);
  };

  private stop(): void {
    const { player } = this;
    this.player = null;
    if (!player) return;
    this.fingers.clear();
    const { sha } = player.scene.commits[player.index];
    this.resume = { sha, playing: player.playing };
    cancelAnimationFrame(this.request);
    this.resizes?.disconnect();
    player.dispose();
    this.playing.set(false);
    this.pointed.set('');
  }
}
