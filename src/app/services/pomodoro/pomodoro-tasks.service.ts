import { computed, Injectable } from '@angular/core';

import { int, isRecord, persisted, text } from './persisted';

export interface TaskDraft_t {
  title: string;
  /** Pomodoros estimados. */
  estimate: number;
  note: string;
  project: string;
}

export interface PomodoroTask_t extends TaskDraft_t {
  id: string;
  /** Pomodoros hechos. */
  actual: number;
  done: boolean;
}

export interface TaskTemplate_t {
  id: string;
  name: string;
  tasks: TaskDraft_t[];
}

interface TaskList_t {
  tasks: PomodoroTask_t[];
  activeId: string | null;
}

export const MAX_ESTIMATE = 99;

/** Lista de tareas del Pomodoro y plantillas, guardadas en el navegador. */
@Injectable({ providedIn: 'root' })
export class PomodoroTasksService {
  private readonly list = persisted<TaskList_t>(
    'nn-pomodoro-tasks',
    { tasks: [], activeId: null },
    parseList
  );
  private readonly saved = persisted<TaskTemplate_t[]>(
    'nn-pomodoro-templates',
    [],
    parseTemplates
  );

  readonly tasks = computed(() => this.list.value().tasks);
  readonly templates = this.saved.value;
  readonly active = computed(
    () => this.tasks().find((t) => t.id === this.list.value().activeId) ?? null
  );
  readonly projects = computed(() =>
    [
      ...new Set(
        this.tasks()
          .map((t) => t.project)
          .filter(Boolean)
      )
    ].sort()
  );

  load(): void {
    this.list.load();
    this.saved.load();
  }

  select(id: string | null): void {
    this.list.set({ ...this.list.value(), activeId: id });
  }

  add(...drafts: TaskDraft_t[]): void {
    const added = drafts.map(
      (draft): PomodoroTask_t => ({
        ...draft,
        id: crypto.randomUUID(),
        actual: 0,
        done: false
      })
    );
    this.save([...this.tasks(), ...added]);
  }

  update(id: string, patch: Partial<PomodoroTask_t>): void {
    this.save(this.tasks().map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  setDone(id: string, done: boolean, toBottom: boolean): void {
    this.update(id, { done });
    if (!done) return;
    if (toBottom) {
      const tasks = this.tasks();
      this.save([
        ...tasks.filter((t) => t.id !== id),
        ...tasks.filter((t) => t.id === id)
      ]);
    }
    if (this.active()?.id === id) {
      this.select(this.tasks().find((t) => !t.done)?.id ?? null);
    }
  }

  move(id: string, step: -1 | 1): void {
    const tasks = [...this.tasks()];
    const from = tasks.findIndex((t) => t.id === id);
    const to = from + step;
    if (from < 0 || to < 0 || to >= tasks.length) return;
    [tasks[from], tasks[to]] = [tasks[to], tasks[from]];
    this.save(tasks);
  }

  remove(id: string): void {
    this.save(this.tasks().filter((t) => t.id !== id));
  }

  clearDone(): void {
    this.save(this.tasks().filter((t) => !t.done));
  }

  clearActual(): void {
    this.save(this.tasks().map((t) => ({ ...t, actual: 0 })));
  }

  clearAll(): void {
    this.save([]);
  }

  saveTemplate(name: string): void {
    const tasks = this.tasks().map(({ title, estimate, note, project }) => ({
      title,
      estimate,
      note,
      project
    }));
    this.saved.set([
      ...this.templates(),
      { id: crypto.randomUUID(), name, tasks }
    ]);
  }

  removeTemplate(id: string): void {
    this.saved.set(this.templates().filter((t) => t.id !== id));
  }

  /** Si no hay tarea activa, la primera pendiente pasa a serlo. */
  private save(tasks: PomodoroTask_t[]): void {
    const { activeId } = this.list.value();
    const active =
      tasks.find((t) => t.id === activeId) ?? tasks.find((t) => !t.done);
    this.list.set({ tasks, activeId: active?.id ?? null });
  }
}

function parseDraft(raw: Record<string, unknown>): TaskDraft_t {
  return {
    title: text(raw['title']),
    estimate: int(raw['estimate'], 1, MAX_ESTIMATE, 1),
    note: text(raw['note']),
    project: text(raw['project'])
  };
}

function records(raw: unknown): Record<string, unknown>[] {
  return Array.isArray(raw) ? raw.filter(isRecord) : [];
}

function parseList(raw: unknown): TaskList_t {
  if (!isRecord(raw)) return { tasks: [], activeId: null };
  return {
    tasks: records(raw['tasks']).map((t) => ({
      ...parseDraft(t),
      id: text(t['id']) || crypto.randomUUID(),
      actual: int(t['actual'], 0, Number.MAX_SAFE_INTEGER, 0),
      done: t['done'] === true
    })),
    activeId: text(raw['activeId']) || null
  };
}

function parseTemplates(raw: unknown): TaskTemplate_t[] {
  return records(raw).map((t) => ({
    id: text(t['id']) || crypto.randomUUID(),
    name: text(t['name']),
    tasks: records(t['tasks']).map(parseDraft)
  }));
}
