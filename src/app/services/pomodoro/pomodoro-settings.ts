import { int, isRecord } from './persisted';

export type PomodoroPhase_t = 'focus' | 'short' | 'long';

export const POMODORO_PHASES: readonly PomodoroPhase_t[] = [
  'focus',
  'short',
  'long'
];
export const ALARMS = ['chime', 'bell', 'digital', 'wood', 'none'] as const;
export const BACKGROUNDS = ['none', 'tick', 'white', 'brown'] as const;
export type Alarm_t = (typeof ALARMS)[number];
export type Background_t = (typeof BACKGROUNDS)[number];

export interface PomodoroSettings_t {
  minutes: Record<PomodoroPhase_t, number>;
  /** Pomodoros seguidos antes de un descanso largo. */
  longEvery: number;
  autoBreaks: boolean;
  autoFocus: boolean;
  /** Marca la tarea al llegar a los pomodoros estimados y pasa a la siguiente. */
  autoCheck: boolean;
  checkToBottom: boolean;
  alarm: Alarm_t;
  alarmRepeat: number;
  alarmVolume: number;
  background: Background_t;
  backgroundVolume: number;
  notify: boolean;
  reminder: 'last' | 'every';
  /** Minutos del recordatorio; 0 lo desactiva. */
  reminderMinutes: number;
  hour12: boolean;
  darkFocus: boolean;
}

export const DEFAULT_SETTINGS: PomodoroSettings_t = {
  minutes: { focus: 25, short: 5, long: 15 },
  longEvery: 4,
  autoBreaks: false,
  autoFocus: false,
  autoCheck: false,
  checkToBottom: false,
  alarm: 'chime',
  alarmRepeat: 1,
  alarmVolume: 50,
  background: 'none',
  backgroundVolume: 30,
  notify: false,
  reminder: 'last',
  reminderMinutes: 0,
  hour12: false,
  darkFocus: false
};

/** Ajustes con cada valor no válido sustituido por el de `base`. */
export function parseSettings(
  raw: unknown,
  base: PomodoroSettings_t = DEFAULT_SETTINGS
): PomodoroSettings_t {
  const r = isRecord(raw) ? raw : {};
  const m = isRecord(r['minutes']) ? r['minutes'] : {};
  const bool = (key: keyof PomodoroSettings_t) =>
    typeof r[key] === 'boolean' ? (r[key] as boolean) : (base[key] as boolean);
  const pick = <T extends string>(
    key: string,
    options: readonly T[],
    fallback: T
  ) => options.find((o) => o === r[key]) ?? fallback;
  return {
    minutes: {
      focus: int(m['focus'], 1, 180, base.minutes.focus),
      short: int(m['short'], 1, 180, base.minutes.short),
      long: int(m['long'], 1, 180, base.minutes.long)
    },
    longEvery: int(r['longEvery'], 1, 12, base.longEvery),
    autoBreaks: bool('autoBreaks'),
    autoFocus: bool('autoFocus'),
    autoCheck: bool('autoCheck'),
    checkToBottom: bool('checkToBottom'),
    alarm: pick('alarm', ALARMS, base.alarm),
    alarmRepeat: int(r['alarmRepeat'], 1, 10, base.alarmRepeat),
    alarmVolume: int(r['alarmVolume'], 0, 100, base.alarmVolume),
    background: pick('background', BACKGROUNDS, base.background),
    backgroundVolume: int(r['backgroundVolume'], 0, 100, base.backgroundVolume),
    notify: bool('notify'),
    reminder: pick('reminder', ['last', 'every'], base.reminder),
    reminderMinutes: int(r['reminderMinutes'], 0, 180, base.reminderMinutes),
    hour12: bool('hour12'),
    darkFocus: bool('darkFocus')
  };
}
