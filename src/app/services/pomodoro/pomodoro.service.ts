import { computed, Injectable, inject, signal } from '@angular/core';

import { persisted } from './persisted';
import { PomodoroAudio } from './pomodoro-audio';
import { PomodoroLogService } from './pomodoro-log.service';
import {
  DEFAULT_SETTINGS,
  type PomodoroPhase_t,
  type PomodoroSettings_t,
  parseSettings
} from './pomodoro-settings';
import { PomodoroTasksService } from './pomodoro-tasks.service';

export type PomodoroEvent_t =
  | { type: 'finished'; phase: PomodoroPhase_t }
  | { type: 'reminder'; minutesLeft: number };

/**
 * Temporizador Pomodoro. Vive en la raíz para seguir contando al navegar por
 * la web, y mide contra el reloj: un tic que llega tarde no lo retrasa.
 */
@Injectable({ providedIn: 'root' })
export class PomodoroService {
  private readonly tasks = inject(PomodoroTasksService);
  private readonly log = inject(PomodoroLogService);
  private readonly audio = new PomodoroAudio();
  private readonly saved = persisted<PomodoroSettings_t>(
    'nn-pomodoro',
    DEFAULT_SETTINGS,
    (raw) => parseSettings(raw)
  );

  readonly settings = this.saved.value;
  readonly phase = signal<PomodoroPhase_t>('focus');
  readonly running = signal(false);
  /** Segundos que quedan de la fase actual. */
  readonly remaining = signal(DEFAULT_SETTINGS.minutes.focus * 60);
  /** Duración de la fase actual, fijada al empezarla. */
  readonly total = signal(DEFAULT_SETTINGS.minutes.focus * 60);
  readonly completed = signal(0);
  /** Última fase que llegó a cero, hasta que se cambia o empieza otra a mano. */
  readonly finished = signal<PomodoroPhase_t | null>(null);
  /** Momento en que acaba la fase, si está en marcha. */
  readonly endsAt = signal(0);

  readonly started = computed(() => this.remaining() < this.total());
  readonly progress = computed(() => 1 - this.remaining() / this.total());
  readonly display = computed(() => {
    const minutes = Math.floor(this.remaining() / 60);
    const seconds = this.remaining() % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  });

  /** Lo pone la página para notificar en su idioma. */
  onEvent: (event: PomodoroEvent_t) => void = () => undefined;

  private ticker: Worker | null = null;
  private restored = false;
  /** Pomodoro en curso y momento desde el que falta apuntar su tiempo. */
  private session = '';
  private loggedUntil = 0;

  /** Recupera lo guardado. Solo en el navegador. */
  restore(): void {
    if (this.restored) return;
    this.restored = true;
    this.saved.load();
    this.tasks.load();
    this.log.load();
    this.load(this.phase());
    // Al cerrar la pestaña se apunta el tiempo que ya se llevaba.
    addEventListener('pagehide', () => this.logFocus());
  }

  start(): void {
    if (this.running()) return;
    this.finished.set(null);
    this.audio.unlock();
    this.run();
  }

  pause(): void {
    if (!this.running()) return;
    this.tick();
    this.halt();
  }

  reset(): void {
    this.setPhase(this.phase());
  }

  /** Cambia de fase y la deja lista para empezar. */
  setPhase(phase: PomodoroPhase_t): void {
    this.halt();
    this.finished.set(null);
    this.load(phase);
  }

  /** Pasa a la fase siguiente sin contar la actual como hecha. */
  skip(): void {
    this.setPhase(this.phase() === 'focus' ? 'short' : 'focus');
  }

  update(patch: Partial<PomodoroSettings_t>): void {
    const before = this.settings().minutes[this.phase()];
    this.saved.set(
      parseSettings({ ...this.settings(), ...patch }, this.settings())
    );
    // Una fase ya empezada conserva su duración.
    const changed = this.settings().minutes[this.phase()] !== before;
    if (changed && !this.running() && !this.started()) this.load(this.phase());
    this.updateBackground();
  }

  /** Hace sonar el aviso elegido, para probarlo desde los ajustes. */
  previewAlarm(): void {
    this.audio.unlock();
    const { alarm, alarmVolume } = this.settings();
    this.audio.alarm(alarm, alarmVolume);
  }

  /** El tiempo llevado hasta ahora se queda en la tarea anterior. */
  selectTask(id: string | null): void {
    this.logFocus();
    this.tasks.select(id);
  }

  checkTask(id: string, done: boolean): void {
    this.logFocus();
    this.tasks.setDone(id, done, this.settings().checkToBottom);
  }

  removeTasks(remove: () => void): void {
    this.logFocus();
    remove();
  }

  private load(phase: PomodoroPhase_t): void {
    const seconds = this.settings().minutes[phase] * 60;
    this.phase.set(phase);
    this.total.set(seconds);
    this.remaining.set(seconds);
    this.session = crypto.randomUUID();
  }

  private run(): void {
    this.loggedUntil = Date.now();
    this.endsAt.set(this.loggedUntil + this.remaining() * 1000);
    this.running.set(true);
    this.updateBackground();
    // Los temporizadores de una pestaña en segundo plano se frenan hasta uno
    // por minuto; los de un worker no, y el aviso suena a su hora.
    const url = URL.createObjectURL(
      new Blob(['setInterval(() => postMessage(0), 250)'], {
        type: 'text/javascript'
      })
    );
    this.ticker = new Worker(url);
    URL.revokeObjectURL(url);
    this.ticker.onmessage = () => this.tick();
  }

  /** Para el reloj y apunta el tiempo llevado. */
  private halt(completed = false): void {
    this.logFocus(completed);
    this.ticker?.terminate();
    this.ticker = null;
    this.running.set(false);
    this.updateBackground();
  }

  private tick(): void {
    if (!this.running()) return;
    const before = this.remaining();
    const left = Math.max(0, Math.ceil((this.endsAt() - Date.now()) / 1000));
    if (left === before) return;
    this.remaining.set(left);
    if (left === 0) this.finish();
    else if (this.phase() === 'focus') this.remind(before, left);
  }

  private remind(before: number, left: number): void {
    const { reminder, reminderMinutes } = this.settings();
    const every = reminderMinutes * 60;
    if (!every) return;
    const due =
      reminder === 'last'
        ? before > every && left <= every
        : Math.floor((this.total() - left) / every) >
          Math.floor((this.total() - before) / every);
    if (due) {
      this.onEvent({ type: 'reminder', minutesLeft: Math.ceil(left / 60) });
    }
  }

  private finish(): void {
    const { longEvery, autoBreaks, autoFocus, ...settings } = this.settings();
    const done = this.phase();
    this.halt(true);
    if (done === 'focus') {
      this.completed.update((n) => n + 1);
      const task = this.tasks.active();
      if (task) {
        const actual = task.actual + 1;
        this.tasks.update(task.id, { actual });
        if (settings.autoCheck && actual >= task.estimate) {
          this.tasks.setDone(task.id, true, settings.checkToBottom);
        }
      }
    }
    const next =
      done !== 'focus'
        ? 'focus'
        : this.completed() % longEvery === 0
          ? 'long'
          : 'short';
    this.load(next);
    this.finished.set(done);
    this.audio.alarm(
      settings.alarm,
      settings.alarmVolume,
      settings.alarmRepeat
    );
    this.onEvent({ type: 'finished', phase: done });
    if (next === 'focus' ? autoFocus : autoBreaks) this.run();
  }

  /** Apunta en el historial la concentración desde la última vez. */
  private logFocus(completed = false): void {
    if (!this.running() || this.phase() !== 'focus') return;
    const until = Math.min(Date.now(), this.endsAt());
    const task = this.tasks.active();
    this.log.add({
      session: this.session,
      start: this.loggedUntil,
      seconds: Math.max(0, Math.round((until - this.loggedUntil) / 1000)),
      completed,
      task: task?.title ?? '',
      project: task?.project ?? ''
    });
    this.loggedUntil = until;
  }

  private updateBackground(): void {
    const { background, backgroundVolume } = this.settings();
    const on = this.running() && this.phase() === 'focus';
    this.audio.background(on ? background : 'none', backgroundVolume);
  }
}
