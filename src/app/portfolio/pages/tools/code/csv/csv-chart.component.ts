import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild
} from '@angular/core';
import { loadEcharts } from '@app/portfolio/charts/render-charts';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { ECharts } from 'echarts/core';
import { downloadBlob } from '../../shared/download';
import { CODE_UI } from '../code.i18n';
import {
  AGGREGATES,
  type Aggregate_t,
  buildChart,
  CHART_KINDS,
  type ChartKind_t
} from './chart';
import type { Column_t, Table_t } from './csv';

/** Lo que se elige se guarda por el nombre de la columna, que aguanta la limpieza. */
type Choice_t = string | null;

/** Gráfico de la tabla. ECharts se descarga la primera vez que se enseña uno. */
@Component({
  selector: 'nn-csv-chart',
  template: `
    @let t = ui();
    <div class="controls">
      <div>
        <span class="label" id="chart-kind">{{ t.kind }}</span>
        <div class="options" role="group" aria-labelledby="chart-kind">
          @for (k of kinds; track k) {
            <button type="button" class="option" [class.is-active]="kind() === k" [attr.aria-pressed]="kind() === k" (click)="kind.set(k)">{{ t.kinds[k] }}</button>
          }
        </div>
      </div>
    </div>
    @if (settings(); as s) {
      <div class="controls">
        <div>
          <label class="label" for="chart-x">{{ kind() === 'scatter' ? t.axisX.scatter : kind() === 'histogram' ? t.axisX.value : t.axisX.group }}</label>
          <select id="chart-x" class="input" (change)="xName.set($any($event.target).value)">
            @for (column of xOptions(); track column.index) {
              <option [value]="column.name" [selected]="column.index === s.x.index">{{ column.name }}</option>
            }
          </select>
        </div>
        @if (grouped()) {
          <div>
            <label class="label" for="chart-aggregate">{{ t.aggregate }}</label>
            <select id="chart-aggregate" class="input" (change)="aggregate.set($any($event.target).value)">
              @for (a of aggregateOptions(); track a) {
                <option [value]="a" [selected]="a === s.aggregate">{{ t.aggregates[a] }}</option>
              }
            </select>
          </div>
        }
        @if (s.y && (kind() === 'scatter' || (grouped() && s.aggregate !== 'count'))) {
          <div>
            <label class="label" for="chart-y">{{ kind() === 'scatter' ? t.axisY.scatter : t.axisY.value }}</label>
            <select id="chart-y" class="input" (change)="yName.set($any($event.target).value)">
              @for (column of numeric(); track column.index) {
                <option [value]="column.name" [selected]="column.index === s.y.index">{{ column.name }}</option>
              }
            </select>
          </div>
        }
      </div>
    } @else {
      <p class="note">{{ t.noNumbers }}</p>
    }
    <figure class="echart" [hidden]="!settings()" [attr.aria-label]="t.chartLabel"><div #box class="box"></div></figure>
    <p class="note" role="status" [class.note--error]="failed()">{{ failed() ? t.chartError : hidden() ? t.hidden(hidden()) : '' }}</p>
    @if (filtered()) {
      <p class="note">{{ t.filtered }}</p>
    }
    <div class="s-actions">
      <button type="button" class="s-btn s-btn--outline" [disabled]="!ready()" (click)="download('svg')">SVG</button>
      <button type="button" class="s-btn s-btn--outline" [disabled]="!ready()" (click)="download('png')">PNG</button>
    </div>
  `,
  styleUrls: ['../../shared/tools.scss', '../shared/code.scss'],
  styles: `
    :host { display: block; }
    figure { margin: 1rem 0; }
    figure[hidden] { display: none; }
    .box { width: 100%; height: 26rem; }
    select.input { min-width: 12rem; }
    .s-actions { margin-top: 1rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CsvChartComponent {
  private readonly i18n = inject(I18nService);
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  readonly table = input.required<Table_t>();
  readonly columns = input.required<Column_t[]>();
  /** Hay una búsqueda, así que no están todas las filas. */
  readonly filtered = input(false);
  readonly ui = computed(() => CODE_UI[this.i18n.lang()].csv);

  readonly kinds = CHART_KINDS;
  readonly kind = signal<ChartKind_t>('bar');
  readonly xName = signal<Choice_t>(null);
  readonly yName = signal<Choice_t>(null);

  readonly numeric = computed(() =>
    this.columns().filter(({ type }) => type === 'number')
  );
  readonly aggregate = linkedSignal<Aggregate_t>(() =>
    this.numeric().length ? 'sum' : 'count'
  );
  readonly grouped = computed(
    () => !['scatter', 'histogram'].includes(this.kind())
  );
  readonly xOptions = computed(() =>
    this.grouped()
      ? this.columns().filter(({ type }) => type !== 'empty')
      : this.numeric()
  );
  readonly aggregateOptions = computed(() => {
    if (!this.numeric().length) return ['count'] as const;
    // La suma de las medias no significa nada, así que no se puede repartir en sectores.
    return this.kind() === 'pie' ? (['count', 'sum'] as const) : AGGREGATES;
  });

  /** null si faltan columnas de números. */
  readonly settings = computed(() => {
    const t = this.ui();
    const kind = this.kind();
    const options = this.xOptions();
    const numeric = this.numeric();
    const named = (list: Column_t[], name: Choice_t) =>
      list.find((column) => column.name === name);
    // Para agrupar, mejor una columna con pocos valores que se repitan.
    const guess = this.grouped()
      ? (options.find(
          ({ type, unique, filled }) => type === 'text' && unique < filled
        ) ?? options.find(({ type }) => type !== 'number'))
      : undefined;
    const x = named(options, this.xName()) ?? guess ?? options[0];
    if (!x) return null;
    const y =
      named(numeric, this.yName()) ??
      numeric.find(({ index }) => index !== x.index) ??
      numeric[0] ??
      null;
    const chosen = this.aggregate();
    const aggregate =
      this.aggregateOptions().find((item) => item === chosen) ?? 'count';
    const labels = {
      rows: t.count,
      other: t.other,
      empty: t.blank,
      aggregate: t.aggregates[aggregate]
    };
    return { kind, x, y, aggregate, labels, lang: this.i18n.lang() };
  });
  private readonly chart = computed(() => {
    const settings = this.settings();
    return settings && buildChart(this.table(), settings);
  });
  readonly hidden = computed(() => this.chart()?.hidden ?? 0);

  readonly failed = signal(false);
  private readonly live = signal<ECharts | null>(null);
  readonly ready = computed(() => !!this.live() && !!this.chart());

  constructor() {
    let destroyed = false;
    let resizer: ResizeObserver | undefined;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      resizer?.disconnect();
      this.live()?.dispose();
    });
    let loading = false;
    afterRenderEffect(() => {
      const chart = this.chart();
      const live = this.live();
      if (live && chart) {
        live.resize();
        live.setOption(
          {
            animation: !matchMedia('(prefers-reduced-motion: reduce)').matches,
            ...chart.option
          },
          { notMerge: true }
        );
      } else if (chart && !loading) {
        loading = true;
        loadEcharts().then(
          ({ createChart }) => {
            if (destroyed) return;
            const box = this.box().nativeElement;
            const instance = createChart(box, this.i18n.lang());
            resizer = new ResizeObserver(
              () => box.clientWidth && instance.resize()
            );
            resizer.observe(box);
            this.live.set(instance);
          },
          () => this.failed.set(true)
        );
      }
    });
  }

  async download(format: 'svg' | 'png'): Promise<void> {
    const live = this.live();
    if (!live) return;
    const name = `${this.ui().fileName}.${format}`;
    const svg = new Blob([live.renderToSVGString()], { type: 'image/svg+xml' });
    if (format === 'svg') return downloadBlob(svg, name);
    const url = URL.createObjectURL(svg);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = live.getWidth() * 2;
      canvas.height = live.getHeight() * 2;
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => blob && downloadBlob(blob, name), 'image/png');
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}
