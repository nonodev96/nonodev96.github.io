/**
 * La parte de ECharts que usan los gráficos del blog. El paquete completo
 * ocupa más del doble: si una entrada necesita otro tipo de gráfico u otro
 * componente, hay que añadirlo aquí.
 */
import {
  BarChart,
  HeatmapChart,
  LineChart,
  PieChart,
  ScatterChart
} from 'echarts/charts';
import {
  AriaComponent,
  DatasetComponent,
  GridComponent,
  LegendComponent,
  TimelineComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent
} from 'echarts/components';
import { init, registerLocale, use } from 'echarts/core';
import langES from 'echarts/i18n/langES-obj.js';
import { SVGRenderer } from 'echarts/renderers';

import type { ChartLang } from './chart-blocks';
import { CHART_THEME } from './theme';

use([
  BarChart,
  HeatmapChart,
  LineChart,
  PieChart,
  ScatterChart,
  AriaComponent,
  DatasetComponent,
  GridComponent,
  LegendComponent,
  TimelineComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
  SVGRenderer
]);
registerLocale('ES', langES);

const locale = (lang: ChartLang) => (lang === 'es' ? 'ES' : 'EN');

/** Gráfico interactivo dentro de un elemento de la página. */
export function createChart(container: HTMLElement, lang: ChartLang) {
  return init(container, CHART_THEME, {
    renderer: 'svg',
    locale: locale(lang)
  });
}

/** Gráfico sin página: solo sirve para sacar su SVG como texto. */
export function createServerChart(
  width: number,
  height: number,
  lang: ChartLang
) {
  return init(null, CHART_THEME, {
    renderer: 'svg',
    ssr: true,
    locale: locale(lang),
    width,
    height
  });
}
