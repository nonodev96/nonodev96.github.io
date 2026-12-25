import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { PomodoroLogService } from '@app/services/pomodoro/pomodoro-log.service';
import { PomodoroService } from '@app/services/pomodoro/pomodoro.service';
import { downloadBlob } from '../shared/download';
import { POMODORO_UI } from './pomodoro.i18n';
import {
  RANGES,
  type Range_t,
  activeDays,
  axisHours,
  between,
  buckets,
  periodStart,
  streak,
  toCsv,
  total,
  totalsBy
} from './report';

/** Filas del detalle que se enseñan de entrada; el CSV las lleva todas. */
const DETAIL_ROWS = 50;

@Component({
  selector: 'nn-pomodoro-report',
  templateUrl: './pomodoro-report.component.html',
  styleUrl: '../shared/tools.scss',
  styles: `
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 2rem; margin: 0; }
    h3.label { margin-top: 3rem; }
    .stats dd { margin: 0; font-size: 2.5rem; font-weight: 300; line-height: 1.2; }
    .bar-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
    .nav { display: flex; align-items: center; gap: 0.75rem; }
    .chart { position: relative; margin: 0 0 1rem; padding: 2.5rem 0 1.75rem 3rem; }
    .plot { position: relative; display: flex; height: 14rem; border-bottom: 1px solid var(--swiss-ink); }
    .line { position: absolute; left: 0; right: 0; border-top: 1px solid var(--swiss-rule); }
    .line span { position: absolute; right: calc(100% + 0.5rem); transform: translateY(-50%); font-size: 0.75rem; color: var(--swiss-text); white-space: nowrap; }
    .column { position: relative; flex: 1; min-width: 0; display: flex; align-items: flex-end; justify-content: center; }
    .bar { width: calc(100% - 2px); max-width: 2.5rem; background: var(--swiss-ink); border-radius: 4px 4px 0 0; }
    .column.is-active .bar { background: var(--swiss-tan); }
    .tick { position: absolute; top: calc(100% + 0.375rem); font-size: 0.75rem; color: var(--swiss-text); white-space: nowrap; }
    .tip { position: absolute; bottom: calc(100% + 0.25rem); z-index: 1; padding: 0.375rem 0.625rem; background: var(--swiss-ink); color: var(--swiss-bg); font-size: 0.8125rem; white-space: nowrap; transform: translateX(-50%); pointer-events: none; }
    .tip--start { transform: none; }
    .tip--end { transform: translateX(-100%); }
    details { margin-bottom: 2.5rem; }
    summary { font-size: 0.875rem; font-weight: 700; cursor: pointer; }
    .scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9375rem; }
    th, td { padding: 0.625rem 1rem 0.625rem 0; border-bottom: 1px solid var(--swiss-rule); text-align: left; vertical-align: top; }
    td.name { min-width: 7rem; overflow-wrap: anywhere; }
    td.num, th.num { padding-right: 0; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .split { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); align-items: start; gap: 2.5rem 4rem; margin-bottom: 2.5rem; }
    .link { padding: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
    .hint { margin-top: 1.5rem; margin-bottom: 1.5rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PomodoroReportComponent {
  private readonly i18n = inject(I18nService);
  private readonly timer = inject(PomodoroService);
  readonly log = inject(PomodoroLogService);
  readonly ui = computed(() => POMODORO_UI[this.i18n.lang()]);
  readonly ranges = RANGES;

  readonly range = signal<Range_t>('week');
  /** Periodos hacia atrás desde el actual (0, -1, -2...). */
  readonly offset = signal(0);
  readonly hovered = signal<number | null>(null);

  /** Se recalcula con el historial: si cambia el día, también cambia "hoy". */
  private readonly today = computed(() => {
    this.log.entries();
    return new Date();
  });
  private readonly start = computed(() =>
    periodStart(this.range(), this.offset(), this.today())
  );
  private readonly end = computed(() =>
    periodStart(this.range(), this.offset() + 1, this.today())
  );
  readonly entries = computed(() =>
    between(this.log.entries(), this.start(), this.end())
  );
  readonly streak = computed(() => streak(this.log.entries(), this.today()));
  readonly days = computed(() => activeDays(this.entries()));
  readonly focused = computed(() => this.duration(total(this.entries())));
  readonly projects = computed(() => totalsBy(this.entries(), 'project'));
  readonly tasks = computed(() => totalsBy(this.entries(), 'task'));
  readonly detail = computed(() =>
    [...this.entries()].reverse().slice(0, DETAIL_ROWS)
  );

  readonly bars = computed(() => {
    const range = this.range();
    const list = buckets(this.entries(), range, this.start(), this.end());
    const top = axisHours(Math.max(...list.map((b) => b.seconds)));
    return {
      top,
      list: list.map((b, i) => ({
        seconds: b.seconds,
        height: (b.seconds / 3600 / top) * 100,
        name: this.date(
          b.start,
          range === 'year'
            ? { month: 'long', year: 'numeric' }
            : { weekday: 'short', day: 'numeric', month: 'short' }
        ),
        // En la vista mensual no caben 31 etiquetas: una cada cinco días.
        tick:
          range === 'month'
            ? i % 5 === 0
              ? String(i + 1)
              : ''
            : this.date(
                b.start,
                range === 'year' ? { month: 'narrow' } : { weekday: 'short' }
              )
      }))
    };
  });
  readonly period = computed(() => {
    const range = this.range();
    if (range === 'year') return String(this.start().getFullYear());
    if (range === 'month') {
      return this.date(this.start(), { month: 'long', year: 'numeric' });
    }
    const last = new Date(this.end());
    last.setDate(last.getDate() - 1);
    const format = { day: 'numeric', month: 'short' } as const;
    return `${this.date(this.start(), format)} – ${this.date(last, { ...format, year: 'numeric' })}`;
  });

  setRange(range: Range_t): void {
    this.range.set(range);
    this.move(-this.offset());
  }

  move(step: number): void {
    this.offset.update((o) => o + step);
    this.hovered.set(null);
  }

  hours(value: number): string {
    return `${value.toLocaleString(this.i18n.lang())} h`;
  }

  duration(seconds: number): string {
    if (seconds > 0 && seconds < 60) return '< 1 min';
    const minutes = Math.floor(seconds / 60);
    const h = Math.floor(minutes / 60);
    return h ? `${h} h ${minutes % 60} min` : `${minutes} min`;
  }

  when(ms: number): string {
    return new Date(ms).toLocaleString(this.i18n.lang(), {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: this.timer.settings().hour12
    });
  }

  download(): void {
    const csv = toCsv(this.log.entries(), this.ui().report.csvHeader);
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'pomodoro.csv');
  }

  clear(): void {
    if (confirm(this.ui().report.confirmClear)) this.log.clear();
  }

  private date(date: Date, options: Intl.DateTimeFormatOptions): string {
    return date.toLocaleDateString(this.i18n.lang(), options);
  }
}
