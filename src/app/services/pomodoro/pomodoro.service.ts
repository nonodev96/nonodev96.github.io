import { Injectable, computed, signal } from '@angular/core';

export type PomodoroPhase_t = 'focus' | 'short' | 'long';
export type PomodoroMinutes_t = Record<PomodoroPhase_t, number>;

export const POMODORO_PHASES: readonly PomodoroPhase_t[] = [
  'focus',
  'short',
  'long'
];

/** Pomodoros seguidos antes de un descanso largo. */
const LONG_BREAK_EVERY = 4;
const MAX_MINUTES = 180;
const STORAGE_KEY = 'nn-pomodoro';

/**
 * Temporizador Pomodoro. Vive en la raíz para seguir contando al navegar por
 * la web, y mide contra el reloj: un tic que llega tarde no lo retrasa.
 */
@Injectable({ providedIn: 'root' })
export class PomodoroService {
  readonly minutes = signal<PomodoroMinutes_t>({ focus: 25, short: 5, long: 15 });
  readonly sound = signal(true);
  readonly phase = signal<PomodoroPhase_t>('focus');
  readonly running = signal(false);
  /** Segundos que quedan de la fase actual. */
  readonly remaining = signal(25 * 60);
  /** Duración de la fase actual, fijada al empezarla. */
  readonly total = signal(25 * 60);
  readonly completed = signal(0);
  /** Última fase que llegó a cero, hasta que empieza la siguiente. */
  readonly finished = signal<PomodoroPhase_t | null>(null);

  readonly started = computed(() => this.remaining() < this.total());
  readonly progress = computed(() => 1 - this.remaining() / this.total());
  readonly display = computed(() => {
    const minutes = Math.floor(this.remaining() / 60);
    const seconds = this.remaining() % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  });

  private endsAt = 0;
  private ticker: Worker | null = null;
  private audio: AudioContext | null = null;
  private restored = false;

  /** Recupera los ajustes guardados. Solo en el navegador. */
  restore(): void {
    if (this.restored) return;
    this.restored = true;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      if (!saved) return;
      if (typeof saved.sound === 'boolean') this.sound.set(saved.sound);
      for (const phase of POMODORO_PHASES) {
        if (isMinutes(saved.minutes?.[phase])) {
          this.setMinutes(phase, saved.minutes[phase]);
        }
      }
    } catch {
      // Sin almacenamiento o con datos corruptos: se usan los valores por defecto.
    }
  }

  start(): void {
    if (this.running()) return;
    this.finished.set(null);
    this.endsAt = Date.now() + this.remaining() * 1000;
    this.running.set(true);
    // El navegador solo deja sonar un AudioContext creado tras un clic.
    if (this.sound()) this.unlockAudio();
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

  pause(): void {
    if (!this.running()) return;
    this.tick();
    this.stopTicker();
  }

  reset(): void {
    this.setPhase(this.phase());
  }

  /** Cambia de fase y la deja lista para empezar. */
  setPhase(phase: PomodoroPhase_t): void {
    this.stopTicker();
    this.finished.set(null);
    this.load(phase);
  }

  setMinutes(phase: PomodoroPhase_t, minutes: number): boolean {
    if (!isMinutes(minutes)) return false;
    this.minutes.update((m) => ({ ...m, [phase]: minutes }));
    // Una fase ya empezada conserva su duración.
    if (phase === this.phase() && !this.running() && !this.started()) {
      this.load(phase);
    }
    this.save();
    return true;
  }

  setSound(sound: boolean): void {
    this.sound.set(sound);
    if (sound) this.unlockAudio();
    this.save();
  }

  private load(phase: PomodoroPhase_t): void {
    const seconds = this.minutes()[phase] * 60;
    this.phase.set(phase);
    this.total.set(seconds);
    this.remaining.set(seconds);
  }

  private tick(): void {
    if (!this.running()) return;
    const left = Math.max(0, Math.ceil((this.endsAt - Date.now()) / 1000));
    this.remaining.set(left);
    if (left === 0) this.finish();
  }

  private finish(): void {
    const done = this.phase();
    this.stopTicker();
    if (done === 'focus') this.completed.update((n) => n + 1);
    const next =
      done !== 'focus'
        ? 'focus'
        : this.completed() % LONG_BREAK_EVERY === 0
          ? 'long'
          : 'short';
    this.load(next);
    this.finished.set(done);
    if (this.sound()) this.beep();
  }

  private stopTicker(): void {
    this.ticker?.terminate();
    this.ticker = null;
    this.running.set(false);
  }

  private unlockAudio(): void {
    this.audio ??= new AudioContext();
    void this.audio.resume();
  }

  private beep(): void {
    const audio = this.audio;
    if (!audio) return;
    for (const [i, frequency] of [660, 880, 1320].entries()) {
      const at = audio.currentTime + i * 0.25;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.25, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.4);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + 0.4);
    }
  }

  private save(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ minutes: this.minutes(), sound: this.sound() })
      );
    } catch {
      // Sin almacenamiento los ajustes duran lo que la visita.
    }
  }
}

function isMinutes(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= MAX_MINUTES;
}
