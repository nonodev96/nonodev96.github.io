import { type ChartBlock, type ChartLang, chartOption } from './chart-blocks';
import { createServerChart } from './echarts-core';

/**
 * Anchos a los que se dibuja cada gráfico al compilar: los de la columna del
 * artículo en móvil, tableta y escritorio. blog-post.page.scss enseña el que
 * toca con los mismos cortes.
 */
const SIZES = [
  { name: 'narrow', width: 350 },
  { name: 'medium', width: 704 },
  { name: 'wide', width: 1088 }
] as const;

/**
 * Dibuja un gráfico como SVG al pre-renderizar, para que ya venga pintado en
 * el HTML y se vea sin esperar a que el navegador descargue ECharts.
 */
export function staticChart(chart: ChartBlock, lang: ChartLang): string {
  const drawings = SIZES.map(({ name, width }) => {
    const height = name === 'narrow' ? chart.narrowHeight : chart.height;
    const instance = createServerChart(width, height, lang);
    try {
      instance.setOption(chartOption(chart, false));
      const svg = instance
        .renderToSVGString()
        // Los id internos (zr0-…) se repetirían entre gráficos de la página.
        .replace(/\bzr\d+-/g, `${chart.key}-${name}-`)
        // Los estilos al pasar el ratón ya los pone el gráfico interactivo.
        .replace(/<style\s*>[\s\S]*?<\/style>/g, '')
        .replace(/ (?:class|pointer-events|xml:space)="[^"]*"/g, '')
        .replace(/\s*\n\s*/g, '');
      return svg.replace('<svg ', `<svg class="echart__${name}" `);
    } finally {
      instance.dispose();
    }
  });
  const label = chart.title.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<div class="echart__static" role="img" aria-label="${label}">${drawings.join('')}</div>`;
}
