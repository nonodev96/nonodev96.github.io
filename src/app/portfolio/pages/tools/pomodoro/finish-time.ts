import type {
  PomodoroPhase_t,
  PomodoroSettings_t
} from '@app/services/pomodoro/pomodoro-settings';

/**
 * Milisegundos que faltan, tras acabar la fase actual, para terminar
 * `pomodoros` contando los descansos de en medio (no el último).
 */
export function msAfterPhase(
  pomodoros: number,
  phase: PomodoroPhase_t,
  completed: number,
  { minutes, longEvery }: PomodoroSettings_t
): number {
  let total = 0;
  let left = pomodoros;
  let done = completed;
  if (phase === 'focus') {
    left--;
    done++;
  } else if (left > 0) {
    total += minutes.focus;
    left--;
    done++;
  }
  for (; left > 0; left--, done++) {
    total += done % longEvery === 0 ? minutes.long : minutes.short;
    total += minutes.focus;
  }
  return total * 60_000;
}
