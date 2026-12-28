import type { Column_t, Table_t } from './csv';

export const CHART_KINDS = [
  'bar',
  'line',
  'pie',
  'scatter',
  'histogram'
] as const;
export type ChartKind_t = (typeof CHART_KINDS)[number];

export const AGGREGATES = ['count', 'sum', 'mean', 'min', 'max'] as const;
export type Aggregate_t = (typeof AGGREGATES)[number];

export interface ChartSettings_t {
  kind: ChartKind_t;
  /** Categorías, o los números del histograma y del eje horizontal en dispersión. */
  x: Column_t;
  /** Los números que se agrupan. No hace falta para contar filas. */
  y: Column_t | null;
  aggregate: Aggregate_t;
  labels: { rows: string; other: string; empty: string; aggregate: string };
  lang: string;
}

export interface Chart_t {
  option: object;
  /** Grupos que no caben y se han dejado fuera. */
  hidden: number;
}

const MAX_BARS = 30;
const MAX_SLICES = 8;
const MAX_POINTS = 5000;

const reduce: Record<Aggregate_t, (values: number[]) => number> = {
  count: (values) => values.length,
  sum: (values) => values.reduce((a, b) => a + b, 0),
  mean: (values) => values.reduce((a, b) => a + b, 0) / values.length,
  min: (values) => values.reduce((a, b) => Math.min(a, b)),
  max: (values) => values.reduce((a, b) => Math.max(a, b))
};

/** Quita los decimales que solo son error de redondeo (0,1 + 0,2). */
const tidy = (value: number) => Number(value.toPrecision(12));

/** Un resultado por cada valor distinto de la columna `x`. */
function groups(
  { rows }: Table_t,
  { x, y, aggregate, labels }: ChartSettings_t
) {
  const found = new Map<string, number[]>();
  for (const row of rows) {
    const value = aggregate === 'count' || !y ? 1 : y.toNumber(row[y.index]);
    if (Number.isNaN(value)) continue;
    const name = row[x.index].trim();
    const list = found.get(name);
    if (list) list.push(value);
    else found.set(name, [value]);
  }
  return [...found].map(([name, values]) => ({
    name: name || labels.empty,
    key: x.toKey(name),
    value: tidy(reduce[y ? aggregate : 'count'](values))
  }));
}

/** Un ancho de barra redondo (1, 2 o 5 por una potencia de diez). */
function niceStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(raw));
  const factor = [1, 2, 5, 10].find((n) => n * power >= raw) ?? 10;
  return factor * power;
}

export function histogram(
  values: number[]
): { from: number; to: number; count: number }[] {
  if (!values.length) return [];
  const min = reduce.min(values);
  const max = reduce.max(values);
  if (min === max) return [{ from: min, to: max, count: values.length }];
  const step = niceStep(
    (max - min) / Math.min(30, Math.ceil(Math.log2(values.length)) + 1)
  );
  const first = Math.floor(min / step);
  const bins = Array.from(
    { length: Math.floor(max / step) - first + 1 },
    (_, i) => ({
      from: tidy((first + i) * step),
      to: tidy((first + i + 1) * step),
      count: 0
    })
  );
  for (const value of values) {
    bins[
      Math.min(bins.length - 1, Math.max(0, Math.floor(value / step) - first))
    ].count++;
  }
  return bins;
}

/** La opción de ECharts. El tema de la web pone los colores y la letra. */
export function buildChart(table: Table_t, settings: ChartSettings_t): Chart_t {
  const { kind, x, y, aggregate, labels, lang } = settings;
  const number = (value: unknown) =>
    Number(value).toLocaleString(lang, { maximumFractionDigits: 4 });
  const measure =
    y && aggregate !== 'count' ? `${labels.aggregate}: ${y.name}` : labels.rows;
  const grid = { left: 8, right: 24, top: 48, bottom: 32, containLabel: true };
  const valueAxis = {
    type: 'value',
    name: measure,
    nameTextStyle: { align: 'left' }
  };
  const base = { aria: { enabled: true }, grid };

  if (kind === 'scatter') {
    const points = table.rows
      .map((row) => [
        x.toNumber(row[x.index]),
        y ? y.toNumber(row[y.index]) : Number.NaN
      ])
      .filter((point) => !point.some(Number.isNaN));
    return {
      hidden: Math.max(0, points.length - MAX_POINTS),
      option: {
        ...base,
        tooltip: {
          formatter: ({ value }: { value: number[] }) =>
            value.map(number).join(' · ')
        },
        xAxis: {
          type: 'value',
          name: x.name,
          nameLocation: 'middle',
          nameGap: 28,
          scale: true
        },
        yAxis: { ...valueAxis, name: y?.name, scale: true },
        series: [
          {
            type: 'scatter',
            symbolSize: 8,
            itemStyle: { opacity: 0.7 },
            data: points.slice(0, MAX_POINTS)
          }
        ]
      }
    };
  }

  if (kind === 'histogram') {
    const values = table.rows
      .map((row) => x.toNumber(row[x.index]))
      .filter((value) => !Number.isNaN(value));
    const bins = histogram(values);
    return {
      hidden: 0,
      option: {
        ...base,
        tooltip: { trigger: 'axis', valueFormatter: number },
        xAxis: {
          type: 'category',
          name: x.name,
          nameLocation: 'middle',
          nameGap: 28,
          data: bins.map(({ from, to }) => `${number(from)} – ${number(to)}`)
        },
        yAxis: { ...valueAxis, name: labels.rows },
        series: [
          {
            type: 'bar',
            name: labels.rows,
            barCategoryGap: 1,
            barMaxWidth: null,
            data: bins.map(({ count }) => count)
          }
        ]
      }
    };
  }

  const all = groups(table, settings);
  const byValue = [...all].sort((a, b) => b.value - a.value);

  if (kind === 'pie') {
    const top = byValue.slice(
      0,
      byValue.length > MAX_SLICES ? MAX_SLICES - 1 : MAX_SLICES
    );
    const rest = byValue
      .slice(top.length)
      .reduce((sum, { value }) => sum + value, 0);
    const data = top.map(({ name, value }) => ({ name, value }));
    if (byValue.length > top.length)
      data.push({ name: labels.other, value: tidy(rest) });
    return {
      hidden: 0,
      option: {
        aria: { enabled: true },
        tooltip: { valueFormatter: number },
        series: [
          {
            type: 'pie',
            name: measure,
            radius: ['35%', '65%'],
            data,
            label: { formatter: '{b}: {d} %' }
          }
        ]
      }
    };
  }

  // Los números y las fechas llevan su orden; los nombres, de mayor a menor.
  const ordered = x.type === 'number' || x.type === 'date' || kind === 'line';
  const sorted = ordered
    ? [...all].sort((a, b) =>
        x.type === 'number'
          ? Number(a.key) - Number(b.key)
          : String(a.key).localeCompare(String(b.key), lang, { numeric: true })
      )
    : byValue;
  const shown = kind === 'bar' ? sorted.slice(0, MAX_BARS) : sorted;
  return {
    hidden: sorted.length - shown.length,
    option: {
      ...base,
      tooltip: { trigger: 'axis', valueFormatter: number },
      xAxis: {
        type: 'category',
        data: shown.map(({ name }) => name),
        axisLabel: { hideOverlap: true }
      },
      yAxis: valueAxis,
      series: [
        {
          type: kind,
          name: measure,
          showSymbol: shown.length < 100,
          data: shown.map(({ value }) => value)
        }
      ]
    }
  };
}
