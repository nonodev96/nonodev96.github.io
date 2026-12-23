import { Injectable } from '@angular/core';

import { int, isRecord, persisted, text } from './persisted';

/** Tiempo de concentración en una tarea dentro de un mismo pomodoro. */
export interface FocusEntry_t {
  id: string;
  /** Pomodoro al que pertenece. */
  session: string;
  start: number;
  seconds: number;
  /** El pomodoro llegó hasta el final. */
  completed: boolean;
  task: string;
  project: string;
}

/** Historial de concentración, guardado en el navegador. */
@Injectable({ providedIn: 'root' })
export class PomodoroLogService {
  private readonly log = persisted<FocusEntry_t[]>(
    'nn-pomodoro-log',
    [],
    parseLog
  );
  readonly entries = this.log.value;

  load(): void {
    this.log.load();
  }

  /** Añade un tramo, unido al anterior si solo hubo una pausa entre los dos. */
  add(entry: Omit<FocusEntry_t, 'id'>): void {
    const entries = this.entries();
    const last = entries.at(-1);
    if (
      last?.session === entry.session &&
      last.task === entry.task &&
      last.project === entry.project
    ) {
      this.log.set([
        ...entries.slice(0, -1),
        {
          ...last,
          seconds: last.seconds + entry.seconds,
          completed: entry.completed
        }
      ]);
    } else if (entry.seconds > 0) {
      this.log.set([...entries, { ...entry, id: crypto.randomUUID() }]);
    }
  }

  remove(id: string): void {
    this.log.set(this.entries().filter((e) => e.id !== id));
  }

  clear(): void {
    this.log.set([]);
  }
}

function parseLog(raw: unknown): FocusEntry_t[] {
  if (!Array.isArray(raw)) return [];
  const max = Number.MAX_SAFE_INTEGER;
  return raw
    .filter(isRecord)
    .map((e) => ({
      id: text(e['id']) || crypto.randomUUID(),
      session: text(e['session']),
      start: int(e['start'], 1, max, 0),
      seconds: int(e['seconds'], 0, max, 0),
      completed: e['completed'] === true,
      task: text(e['task']),
      project: text(e['project'])
    }))
    .filter((e) => e.start && e.seconds);
}
