import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject
} from '@angular/core';
import { Title } from '@angular/platform-browser';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { pageTool } from '@app/services/webmcp/page-tool';
import {
  POMODORO_PHASES,
  type PomodoroPhase_t
} from '@app/services/pomodoro/pomodoro-settings';
import {
  MAX_ESTIMATE,
  PomodoroTasksService
} from '@app/services/pomodoro/pomodoro-tasks.service';
import {
  type PomodoroEvent_t,
  PomodoroService
} from '@app/services/pomodoro/pomodoro.service';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { PomodoroReportComponent } from './pomodoro-report.component';
import { PomodoroSettingsComponent } from './pomodoro-settings.component';
import { PomodoroTasksComponent } from './pomodoro-tasks.component';
import { POMODORO_UI } from './pomodoro.i18n';

@Component({
  selector: 'nn-tool-pomodoro',
  imports: [
    ToolShellComponent,
    PomodoroTasksComponent,
    PomodoroSettingsComponent,
    PomodoroReportComponent
  ],
  template: `
    @let t = ui();
    <nn-tool-shell tool="pomodoro">
      <div class="s-grid">
        <div class="s-col-7">
          <div class="timer" [class.timer--dark]="dark()">
            <div class="options" role="group" [attr.aria-label]="t.phaseLabel">
              @for (p of phases; track p) {
                <button type="button" class="option" [class.is-active]="timer.phase() === p" [attr.aria-pressed]="timer.phase() === p" (click)="setPhase(p)">{{ t.phases[p] }}</button>
              }
            </div>
            <p class="time" role="timer">{{ timer.display() }}</p>
            <div class="progress" aria-hidden="true"><div class="progress__bar" [style.transform]="'scaleX(' + timer.progress() + ')'"></div></div>
            <p class="status" role="status">{{ message() }}</p>
            <div class="s-actions">
              @if (timer.running()) {
                <button type="button" class="s-btn" (click)="timer.pause()">{{ t.pause }}</button>
                <button type="button" class="s-btn s-btn--outline" (click)="skip()">{{ t.skip }}</button>
              } @else {
                <button type="button" class="s-btn" (click)="timer.start()">{{ timer.started() ? t.resume : t.start }}</button>
              }
              <button type="button" class="s-btn s-btn--outline" (click)="reset()">{{ t.reset }}</button>
            </div>
            <dl class="info">
              <div><dt>{{ t.completed }}</dt><dd>{{ timer.completed() }}</dd></div>
              @if (tasks.active(); as task) {
                <div><dt>{{ t.workingOn }}</dt><dd>{{ task.title }}</dd></div>
              }
            </dl>
          </div>
        </div>
        <nn-pomodoro-tasks class="s-col-5 tasks"></nn-pomodoro-tasks>
      </div>

      <div class="panels">
        <details class="panel">
          <summary>{{ t.settings.title }}</summary>
          <nn-pomodoro-settings></nn-pomodoro-settings>
        </details>
        <details class="panel">
          <summary>{{ t.report.title }}</summary>
          <nn-pomodoro-report></nn-pomodoro-report>
        </details>
      </div>
    </nn-tool-shell>
  `,
  styleUrl: '../shared/tools.scss',
  styles: `
    .time { margin: 1.5rem 0 1rem; font-size: clamp(5rem, 16vw, 11.5rem); font-weight: 300; line-height: 1; letter-spacing: -0.04em; font-variant-numeric: tabular-nums; }
    .progress { height: 4px; background: var(--swiss-rule); }
    .progress__bar { height: 100%; background: var(--swiss-tan); transform-origin: left; }
    .status { min-height: 1.6em; margin: 1rem 0; font-weight: 700; }
    .info { display: flex; flex-direction: column; gap: 0.25rem; margin: 2rem 0 0; }
    .info div { display: flex; flex-wrap: wrap; gap: 0 0.5rem; }
    .info dt::after { content: ':'; }
    .info dd { min-width: 0; margin: 0; font-weight: 700; overflow-wrap: anywhere; }
    /* La sombra lleva el negro hasta el margen sin mover nada de sitio. */
    .timer { transition: background-color 300ms ease, box-shadow 300ms ease; }
    .timer--dark { background: #000; box-shadow: 0 0 0 1.25rem #000; color: #fff; }
    .timer--dark .progress { background: #4b5563; }
    .timer--dark .option { border-color: #fff; }
    .timer--dark .option:hover { background: #1f2937; }
    .timer--dark .option.is-active, .timer--dark .s-btn, .timer--dark .s-btn:hover { border-color: #fff; background: #fff; color: #000; }
    .timer--dark .s-btn--outline { background: transparent; color: #fff; }
    .timer--dark :focus-visible { outline-color: #fff; }
    .tasks { display: block; }
    .panels { margin-top: 4rem; border-top: 2px solid var(--swiss-ink); }
    .panel { border-bottom: 1px solid var(--swiss-rule); }
    .panel[open] { padding-bottom: 3rem; }
    .panel > summary { padding: 1.5rem 0; font-size: 1.25rem; font-weight: 700; cursor: pointer; }
    @media (max-width: 767.98px) { .tasks { margin-top: 3rem; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:beforeunload)': 'warnIfRunning($event)' }
})
export class PomodoroPage {
  private readonly i18n = inject(I18nService);
  private readonly title = inject(Title);
  private readonly injector = inject(Injector);
  readonly timer = inject(PomodoroService);
  readonly tasks = inject(PomodoroTasksService);
  readonly phases = POMODORO_PHASES;
  readonly ui = computed(() => POMODORO_UI[this.i18n.lang()]);
  readonly message = computed(() => {
    const finished = this.timer.finished();
    return finished ? this.ui().done[finished] : '';
  });
  readonly dark = computed(
    () =>
      this.timer.settings().darkFocus &&
      this.timer.running() &&
      this.timer.phase() === 'focus'
  );

  constructor() {
    this.addAgentTools();
    afterNextRender(() => {
      this.timer.restore();
      this.timer.onEvent = (event) => this.notify(event);
      const pageTitle = this.title.getTitle();
      // La cuenta se ve en la pestaña mientras se trabaja en otra. La tarea no:
      // la analítica lee el título.
      effect(
        () => {
          const { timer } = this;
          const text = timer.running()
            ? `${timer.display()} ${this.ui().phases[timer.phase()]}`
            : this.message();
          this.title.setTitle(text ? `${text} | ${pageTitle}` : pageTitle);
        },
        { injector: this.injector }
      );
    });
  }

  private addAgentTools(): void {
    pageTool({
      name: 'control_pomodoro',
      description:
        'Start, pause, reset or skip the Pomodoro timer of this page, and return its state. Use "status" to only read it.',
      inputSchema: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['status', 'start', 'pause', 'reset', 'skip']
          }
        },
        required: ['action']
      },
      execute: ({ action }: { action?: string }) => {
        if (action === 'start') this.timer.start();
        else if (action === 'pause') this.timer.pause();
        else if (action === 'reset') this.timer.reset();
        else if (action === 'skip') this.timer.skip();
        else if (action !== 'status') return { error: 'Unknown action.' };
        return {
          phase: this.timer.phase(),
          running: this.timer.running(),
          remaining: this.timer.display(),
          completedPomodoros: this.timer.completed(),
          task: this.tasks.active()?.title
        };
      }
    });
    pageTool({
      name: 'add_pomodoro_task',
      description:
        'Add a task to the Pomodoro list of this page. It is stored only in this browser.',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string', maxLength: 200 },
          estimate: {
            type: 'integer',
            minimum: 1,
            maximum: MAX_ESTIMATE,
            description: 'Estimated pomodoros, 1 by default.'
          },
          project: { type: 'string', maxLength: 100 },
          note: { type: 'string', maxLength: 2000 }
        },
        required: ['title']
      },
      execute: (input: {
        title?: string;
        estimate?: number;
        project?: string;
        note?: string;
      }) => {
        const title = String(input.title ?? '').trim().slice(0, 200);
        if (!title) return { error: 'title is empty.' };
        const estimate = Math.min(
          MAX_ESTIMATE,
          Math.max(1, Math.round(Number(input.estimate)) || 1)
        );
        this.tasks.add({
          title,
          estimate,
          project: String(input.project ?? '').trim().slice(0, 100),
          note: String(input.note ?? '').trim().slice(0, 2000)
        });
        return { added: title, estimate, tasks: this.tasks.tasks().length };
      }
    });
  }

  setPhase(phase: PomodoroPhase_t): void {
    if (this.canStop()) this.timer.setPhase(phase);
  }

  skip(): void {
    if (this.canStop()) this.timer.skip();
  }

  reset(): void {
    if (this.canStop()) this.timer.reset();
  }

  warnIfRunning(event: BeforeUnloadEvent): void {
    if (this.timer.running()) event.preventDefault();
  }

  private canStop(): boolean {
    return !this.timer.running() || confirm(this.ui().confirmStop);
  }

  /** Sigue activo al cambiar de página: el temporizador también. */
  private notify(event: PomodoroEvent_t): void {
    if (!this.timer.settings().notify || !('Notification' in window)) return;
    const t = this.ui();
    const text =
      event.type === 'finished'
        ? t.done[event.phase]
        : t.reminderText(event.minutesLeft);
    try {
      new Notification(text, { tag: 'nn-pomodoro', icon: '/favicon.ico' });
    } catch {
      // Chrome en Android solo las admite desde un service worker.
    }
  }
}
