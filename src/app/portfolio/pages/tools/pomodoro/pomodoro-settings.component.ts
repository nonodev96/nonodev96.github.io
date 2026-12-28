import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { PomodoroService } from '@app/services/pomodoro/pomodoro.service';
import {
  ALARMS,
  BACKGROUNDS,
  POMODORO_PHASES,
  type PomodoroPhase_t,
  type PomodoroSettings_t
} from '@app/services/pomodoro/pomodoro-settings';
import { POMODORO_UI } from './pomodoro.i18n';

type NumberKey_t = {
  [K in keyof PomodoroSettings_t]: PomodoroSettings_t[K] extends number
    ? K
    : never;
}[keyof PomodoroSettings_t];

@Component({
  selector: 'nn-pomodoro-settings',
  template: `
    @let t = ui().settings;
    @let s = timer.settings();
    <div class="grid">
      <fieldset class="fieldset">
        <legend class="label">{{ t.minutes }}</legend>
        @for (p of phases; track p) {
          <div class="line">
            <label [attr.for]="'minutes-' + p">{{ ui().phases[p] }}</label>
            <input class="input" type="number" inputmode="numeric" min="1" max="180" [id]="'minutes-' + p" [value]="s.minutes[p]" (change)="setMinutes(p, $any($event.target))">
          </div>
        }
        <div class="line">
          <label for="long-every">{{ t.longEvery }}</label>
          <input id="long-every" class="input" type="number" inputmode="numeric" min="1" max="12" [value]="s.longEvery" (change)="setNumber('longEvery', $any($event.target))">
        </div>
      </fieldset>

      <fieldset class="fieldset">
        <legend class="label">{{ t.flow }}</legend>
        @for (key of flow; track key) {
          <label class="check"><input type="checkbox" [checked]="s[key]" (change)="setFlag(key, $any($event.target).checked)">{{ t[key] }}</label>
        }
      </fieldset>

      <fieldset class="fieldset">
        <legend class="label">{{ t.sound }}</legend>
        <div class="field">
          <label for="alarm">{{ t.alarm }}</label>
          <div class="with-button">
            <select id="alarm" class="input" (change)="timer.update({ alarm: $any($event.target).value })">
              @for (a of alarms; track a) {
                <option [value]="a" [selected]="s.alarm === a">{{ t.alarms[a] }}</option>
              }
            </select>
            <button type="button" class="option" [disabled]="s.alarm === 'none'" (click)="timer.previewAlarm()">{{ t.test }}</button>
          </div>
        </div>
        <div class="line">
          <label for="alarm-volume">{{ t.volume }}</label>
          <input id="alarm-volume" type="range" min="0" max="100" step="5" [value]="s.alarmVolume" (input)="setNumber('alarmVolume', $any($event.target))">
        </div>
        <div class="line">
          <label for="alarm-repeat">{{ t.repeat }}</label>
          <input id="alarm-repeat" class="input" type="number" inputmode="numeric" min="1" max="10" [value]="s.alarmRepeat" (change)="setNumber('alarmRepeat', $any($event.target))">
        </div>
        <div class="field">
          <label for="background">{{ t.background }}</label>
          <select id="background" class="input" (change)="timer.update({ background: $any($event.target).value })">
            @for (b of backgrounds; track b) {
              <option [value]="b" [selected]="s.background === b">{{ t.backgrounds[b] }}</option>
            }
          </select>
        </div>
        <div class="line">
          <label for="background-volume">{{ t.backgroundVolume }}</label>
          <input id="background-volume" type="range" min="0" max="100" step="5" [value]="s.backgroundVolume" (input)="setNumber('backgroundVolume', $any($event.target))">
        </div>
      </fieldset>

      <div>
        <fieldset class="fieldset">
          <legend class="label">{{ t.notifications }}</legend>
          <label class="check"><input type="checkbox" [checked]="s.notify" (change)="setNotify($any($event.target))">{{ t.notify }}</label>
          <p class="note note--error" role="status">{{ denied() ? t.denied : '' }}</p>
          @if (s.notify) {
            <div class="field">
              <label for="reminder">{{ t.reminder }}</label>
              <select id="reminder" class="input" (change)="timer.update({ reminder: $any($event.target).value })">
                @for (r of reminders; track r) {
                  <option [value]="r" [selected]="s.reminder === r">{{ t.reminders[r] }}</option>
                }
              </select>
            </div>
            <div class="line">
              <label for="reminder-minutes">{{ t.reminderMinutes }}</label>
              <input id="reminder-minutes" class="input" type="number" inputmode="numeric" min="0" max="180" [value]="s.reminderMinutes" (change)="setNumber('reminderMinutes', $any($event.target))">
            </div>
          }
        </fieldset>
        <fieldset class="fieldset look">
          <legend class="label">{{ t.look }}</legend>
          @for (key of look; track key) {
            <label class="check"><input type="checkbox" [checked]="s[key]" (change)="setFlag(key, $any($event.target).checked)">{{ t[key] }}</label>
          }
        </fieldset>
      </div>
    </div>
  `,
  styleUrl: '../shared/tools.scss',
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: 3rem 4rem; }
    .line { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 3.75rem; padding: 0.5rem 0; border-bottom: 1px solid var(--swiss-rule); }
    .line .input { flex: none; width: 5.5rem; padding: 0.5rem; text-align: right; }
    .line input[type='range'] { flex: none; width: 45%; accent-color: var(--swiss-ink); }
    .field { padding: 0.75rem 0; border-bottom: 1px solid var(--swiss-rule); }
    .field label { display: block; margin-bottom: 0.5rem; }
    .with-button { display: flex; gap: 0.5rem; }
    .look { margin-top: 2rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PomodoroSettingsComponent {
  private readonly i18n = inject(I18nService);
  readonly timer = inject(PomodoroService);
  readonly ui = computed(() => POMODORO_UI[this.i18n.lang()]);
  readonly phases = POMODORO_PHASES;
  readonly alarms = ALARMS;
  readonly backgrounds = BACKGROUNDS;
  readonly reminders = ['last', 'every'] as const;
  readonly flow = [
    'autoBreaks',
    'autoFocus',
    'autoCheck',
    'checkToBottom'
  ] as const;
  readonly look = ['darkFocus', 'hour12'] as const;
  readonly denied = signal(false);

  /** Un valor fuera de rango no se guarda y el campo vuelve al anterior. */
  setMinutes(phase: PomodoroPhase_t, input: HTMLInputElement): void {
    const { minutes } = this.timer.settings();
    this.timer.update({
      minutes: { ...minutes, [phase]: input.valueAsNumber }
    });
    input.value = String(this.timer.settings().minutes[phase]);
  }

  setFlag(
    key: (typeof this.flow)[number] | (typeof this.look)[number],
    value: boolean
  ): void {
    this.timer.update({ [key]: value });
  }

  setNumber(key: NumberKey_t, input: HTMLInputElement): void {
    this.timer.update({ [key]: input.valueAsNumber });
    input.value = String(this.timer.settings()[key]);
  }

  async setNotify(input: HTMLInputElement): Promise<void> {
    let allowed = input.checked;
    if (allowed) {
      allowed =
        'Notification' in window &&
        (await Notification.requestPermission()) === 'granted';
      this.denied.set(!allowed);
      input.checked = allowed;
    }
    this.timer.update({ notify: allowed });
  }
}
