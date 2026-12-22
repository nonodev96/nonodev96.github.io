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
import {
  POMODORO_PHASES,
  type PomodoroPhase_t,
  PomodoroService
} from '@app/services/pomodoro/pomodoro.service';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { TOOLS_UI } from '../tools.i18n';

@Component({
  selector: 'nn-tool-pomodoro',
  imports: [ToolShellComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="pomodoro">
      <div class="s-grid">
        <div class="s-col-8">
          <div class="options" role="group" [attr.aria-label]="t.phaseLabel">
            @for (p of phases; track p) {
              <button type="button" class="option" [class.is-active]="timer.phase() === p" [attr.aria-pressed]="timer.phase() === p" (click)="timer.setPhase(p)">{{ t.phases[p] }}</button>
            }
          </div>
          <p class="time" role="timer">{{ timer.display() }}</p>
          <div class="progress" aria-hidden="true"><div class="progress__bar" [style.transform]="'scaleX(' + timer.progress() + ')'"></div></div>
          <p class="status" role="status">{{ message() }}</p>
          <div class="s-actions">
            @if (timer.running()) {
              <button type="button" class="s-btn" (click)="timer.pause()">{{ t.pause }}</button>
            } @else {
              <button type="button" class="s-btn" (click)="timer.start()">{{ timer.started() ? t.resume : t.start }}</button>
            }
            <button type="button" class="s-btn s-btn--outline" (click)="timer.reset()">{{ t.reset }}</button>
          </div>
        </div>

        <div class="s-col-4 stack">
          <div>
            <span class="label">{{ t.completed }}</span>
            <span class="count">{{ timer.completed() }}</span>
          </div>
          <fieldset class="fieldset">
            <legend class="label">{{ t.settings }}</legend>
            @for (p of phases; track p) {
              <div class="minutes">
                <label [attr.for]="'minutes-' + p">{{ t.phases[p] }}</label>
                <input class="input" type="number" inputmode="numeric" min="1" max="180" step="1" [id]="'minutes-' + p" [value]="timer.minutes()[p]" (change)="setMinutes(p, $any($event.target))">
              </div>
            }
          </fieldset>
          <label class="check"><input type="checkbox" [checked]="timer.sound()" (change)="timer.setSound($any($event.target).checked)">{{ t.sound }}</label>
        </div>
      </div>
    </nn-tool-shell>
  `,
  styleUrl: '../shared/tools.scss',
  styles: `
    .time { margin: 1.5rem 0 1rem; font-size: clamp(5rem, 19vw, 13rem); font-weight: 300; line-height: 1; letter-spacing: -0.04em; font-variant-numeric: tabular-nums; }
    .progress { height: 4px; background: #e5e7eb; }
    .progress__bar { height: 100%; background: #b38b6d; transform-origin: left; }
    .status { min-height: 1.6em; margin: 1rem 0; font-weight: 700; }
    .count { font-size: 3rem; font-weight: 300; line-height: 1; }
    .minutes { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.5rem 0; border-bottom: 1px solid #e5e7eb; }
    .minutes .input { width: 5.5rem; padding: 0.5rem; text-align: right; }
    @media (max-width: 767.98px) { .stack { margin-top: 3rem; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PomodoroPage {
  private readonly i18n = inject(I18nService);
  private readonly title = inject(Title);
  private readonly injector = inject(Injector);
  readonly timer = inject(PomodoroService);
  readonly phases = POMODORO_PHASES;
  readonly ui = computed(() => TOOLS_UI[this.i18n.lang()].pomodoro);
  readonly message = computed(() => {
    const finished = this.timer.finished();
    return finished ? this.ui().done[finished] : '';
  });

  constructor() {
    afterNextRender(() => {
      this.timer.restore();
      const pageTitle = this.title.getTitle();
      // La cuenta se ve en la pestaña mientras se trabaja en otra.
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

  setMinutes(phase: PomodoroPhase_t, input: HTMLInputElement): void {
    // Un valor fuera de rango vuelve al anterior.
    if (!this.timer.setMinutes(phase, input.valueAsNumber)) {
      input.value = String(this.timer.minutes()[phase]);
    }
  }
}
