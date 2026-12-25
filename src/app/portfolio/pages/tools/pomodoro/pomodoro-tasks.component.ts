import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import {
  MAX_ESTIMATE,
  type PomodoroTask_t,
  PomodoroTasksService
} from '@app/services/pomodoro/pomodoro-tasks.service';
import { PomodoroService } from '@app/services/pomodoro/pomodoro.service';
import { answerAgent } from '@app/services/webmcp/form-answer';
import { msAfterPhase } from './finish-time';
import { POMODORO_UI } from './pomodoro.i18n';

@Component({
  selector: 'nn-pomodoro-tasks',
  imports: [NgTemplateOutlet],
  templateUrl: './pomodoro-tasks.component.html',
  styleUrl: '../shared/tools.scss',
  styles: `
    h2 { margin-bottom: 1rem; font-size: 1.75rem; }
    .list { margin: 0; padding: 0; list-style: none; border-top: 2px solid var(--swiss-ink); }
    .task { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: 0.25rem 0.75rem; padding: 0.875rem 0.5rem 0.875rem 0.75rem; border-bottom: 1px solid var(--swiss-rule); border-left: 4px solid transparent; }
    .task--active { border-left-color: var(--swiss-tan); background: var(--swiss-paper); }
    .task input[type='checkbox'] { width: 1.25rem; height: 1.25rem; margin: 0.15rem 0 0; accent-color: var(--swiss-ink); }
    .task__name { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 700; text-align: left; overflow-wrap: anywhere; cursor: pointer; }
    .task__name:hover { text-decoration: underline; text-underline-offset: 4px; }
    .task--done .task__name { font-weight: 400; text-decoration: line-through; color: var(--swiss-text); }
    .task__side { display: flex; align-items: baseline; gap: 0.75rem; }
    .task__extra { grid-column: 2 / -1; font-size: 0.875rem; color: var(--swiss-text); white-space: pre-line; overflow-wrap: anywhere; }
    .link { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-size: 0.875rem; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
    .link:disabled { opacity: 0.4; cursor: default; }
    .links { display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; }
    .form { display: flex; flex-direction: column; gap: 1rem; padding: 1.25rem; border: 1px solid var(--swiss-ink); }
    .form label { display: block; margin-bottom: 0.375rem; font-size: 0.875rem; }
    .pair { display: grid; grid-template-columns: 1fr 1fr; align-items: end; gap: 1rem; }
    .form textarea.input { min-height: 4.5rem; }
    .form .s-btn, .new { padding: 0.75rem 1.25rem; }
    .new-form { margin-top: 1rem; }
    .new { width: 100%; margin-top: 1rem; }
    .totals { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; margin-top: 1rem; }
    .manage { margin-top: 1.5rem; }
    .manage summary { font-size: 0.875rem; font-weight: 700; cursor: pointer; }
    .manage__body { display: flex; flex-direction: column; gap: 1.25rem; padding-top: 1rem; }
    .template { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 1rem; padding: 0.5rem 0; border-bottom: 1px solid var(--swiss-rule); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PomodoroTasksComponent {
  private readonly i18n = inject(I18nService);
  readonly timer = inject(PomodoroService);
  readonly store = inject(PomodoroTasksService);
  readonly ui = computed(() => POMODORO_UI[this.i18n.lang()]);
  readonly maxEstimate = MAX_ESTIMATE;

  /** Tarea en edición, 'new' para una nueva. */
  readonly editing = signal<string | null>(null);
  private readonly now = signal(0);

  readonly totals = computed(() => {
    const tasks = this.store.tasks();
    return {
      actual: tasks.reduce((sum, t) => sum + t.actual, 0),
      estimate: tasks.reduce((sum, t) => sum + t.estimate, 0)
    };
  });
  /** Hora a la que se terminan las tareas pendientes; vacía si no queda nada. */
  readonly finishAt = computed(() => {
    const pending = this.store
      .tasks()
      .filter((t) => !t.done)
      .reduce((sum, t) => sum + Math.max(0, t.estimate - t.actual), 0);
    if (!pending || !this.now()) return '';
    const { timer } = this;
    const settings = timer.settings();
    const phaseEnd = timer.running()
      ? timer.endsAt()
      : this.now() + timer.remaining() * 1000;
    const end =
      phaseEnd +
      msAfterPhase(pending, timer.phase(), timer.completed(), settings);
    const time = new Date(end).toLocaleTimeString(this.i18n.lang(), {
      hour: 'numeric',
      minute: '2-digit',
      hour12: settings.hour12
    });
    const hours = ((end - this.now()) / 3_600_000).toLocaleString(
      this.i18n.lang(),
      { maximumFractionDigits: 1 }
    );
    return `${time} (${hours} h)`;
  });

  private readonly first = viewChild<ElementRef<HTMLInputElement>>('first');

  constructor() {
    // Al abrir el formulario se escribe directamente en él.
    effect(() => this.first()?.nativeElement.focus());
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.now.set(Date.now());
      const id = setInterval(() => this.now.set(Date.now()), 10_000);
      destroyRef.onDestroy(() => clearInterval(id));
    });
  }

  save(event: Event, task: PomodoroTask_t | null): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    const title = value('title');
    if (!title) return;
    const draft = {
      title,
      estimate: Number(value('estimate')),
      note: value('note'),
      project: value('project')
    };
    if (task) {
      this.store.update(task.id, { ...draft, actual: Number(value('actual')) });
    } else {
      this.store.add(draft);
    }
    this.editing.set(null);
    answerAgent(event, `Task saved: ${title}`);
  }

  remove(task: PomodoroTask_t): void {
    this.timer.removeTasks(() => this.store.remove(task.id));
    this.editing.set(null);
  }

  clearAll(): void {
    if (!confirm(this.ui().tasks.confirmClear)) return;
    this.timer.removeTasks(() => this.store.clearAll());
  }

  saveTemplate(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    this.store.saveTemplate(name);
    input.value = '';
    answerAgent(event, `Template saved: ${name}`);
  }
}
