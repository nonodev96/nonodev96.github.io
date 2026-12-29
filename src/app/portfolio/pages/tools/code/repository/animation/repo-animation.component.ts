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
import { Player } from './player';

const SPEEDS = [0.5, 1, 2, 4, 8];

/** La historia del repositorio, animada. El dibujo lo hace Player. */
@Component({
  selector: 'nn-repo-animation',
  templateUrl: './repo-animation.component.html',
  styleUrls: [
    '../../../shared/tools.scss',
    '../../shared/code.scss',
    './repo-animation.component.scss'
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RepoAnimationComponent {
  readonly commits = input.required<RepoCommit_t[]>();

  private readonly i18n = inject(I18nService);
  private readonly theme = inject(ThemeService);
  private readonly injector = inject(Injector);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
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
  readonly speed = signal(1);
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
  readonly canFullscreen = signal(false);

  private player: Player | null = null;
  private request = 0;
  private resizes?: ResizeObserver;
  private drag: { x: number; y: number } | null = null;

  constructor() {
    // Con otro repositorio se empieza de nuevo.
    effect(() => {
      this.steps();
      untracked(() => this.restart());
    });
    effect(() => {
      this.theme.dark();
      this.player?.repaint();
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  restart(): void {
    this.stop();
    this.failed.set(false);
    this.attempt.update((n) => n + 1);
    afterNextRender(() => this.start(), { injector: this.injector });
  }

  toggle(): void {
    const { player } = this;
    if (!player) return;
    if (player.playing) player.pause();
    else player.play();
  }

  seek(index: number): void {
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

  zoom(factor: number): void {
    this.player?.zoom(factor);
  }

  showAll(): void {
    this.player?.showAll();
  }

  async fullscreen(): Promise<void> {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await this.stage().nativeElement.requestFullscreen();
  }

  grab(event: PointerEvent): void {
    this.drag = { x: event.clientX, y: event.clientY };
    this.canvas().nativeElement.setPointerCapture(event.pointerId);
    this.point(event);
  }

  move(event: PointerEvent): void {
    const from = this.drag;
    if (!from) {
      this.point(event);
      return;
    }
    const { clientX: x, clientY: y } = event;
    this.drag = { x, y };
    this.player?.pan(x - from.x, y - from.y);
  }

  release(): void {
    this.drag = null;
  }

  private point({ offsetX, offsetY }: PointerEvent): void {
    this.pointed.set(this.player?.pathAt(offsetX, offsetY) ?? '');
  }

  private start(): void {
    this.stop();
    const steps = this.steps();
    if (!steps.length) return;
    this.canFullscreen.set(document.fullscreenEnabled);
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
    this.resizes = new ResizeObserver(() => player.resize());
    this.resizes.observe(canvas);
    canvas.addEventListener('webglcontextlost', () => {
      if (this.player !== player) return;
      this.stop();
      this.failed.set(true);
    });
    // Se empieza por el final: es como está ahora el repositorio.
    player.seek(steps.length - 1);
    this.request = requestAnimationFrame(this.draw);
  }

  private readonly draw = (time: number): void => {
    const { player } = this;
    if (!player) return;
    player.frame(time);
    this.index.set(player.index);
    this.playing.set(player.playing);
    this.request = requestAnimationFrame(this.draw);
  };

  private stop(): void {
    const { player } = this;
    this.player = null;
    if (!player) return;
    cancelAnimationFrame(this.request);
    this.resizes?.disconnect();
    player.dispose();
    this.playing.set(false);
    this.pointed.set('');
  }
}
