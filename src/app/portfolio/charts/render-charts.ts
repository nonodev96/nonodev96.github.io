import type { ECharts } from 'echarts/core';

import { type ChartBlock, type ChartLang, chartOption } from './chart-blocks';

/** Dibujos que venían en el HTML pre-renderizado, por la clave del gráfico. */
const drawings = new Map<string, string>();

/**
 * Guarda los SVG del HTML pre-renderizado antes de que Angular vuelva a pintar
 * el artículo, para ponerlos de nuevo en su sitio.
 */
export function keepStaticCharts(document: Document): void {
  for (const figure of document.querySelectorAll<HTMLElement>('.echart')) {
    const drawing = figure.querySelector('.echart__static');
    const key = figure.dataset['echart'];
    if (drawing && key) drawings.set(key, drawing.outerHTML);
  }
}

export const staticDrawing = (chart: ChartBlock): string =>
  drawings.get(chart.key) ?? '';

/** Descarga ECharts; las siguientes llamadas reutilizan la misma descarga. */
export const loadEcharts = () => import('./echarts-core');

const whenIdle = (task: () => void): void => {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(task, { timeout: 500 });
  } else {
    setTimeout(task, 50);
  }
};

/**
 * Convierte los huecos de `extractCharts` en gráficos interactivos, cada uno
 * cuando está a punto de entrar en pantalla. Mientras tanto se ve su dibujo
 * estático. Devuelve una función que libera los gráficos.
 */
export function renderCharts(
  root: HTMLElement,
  charts: ChartBlock[],
  lang: ChartLang
): () => void {
  const byKey = new Map(charts.map((chart) => [chart.key, chart]));
  const live: ECharts[] = [];
  let disposed = false;

  const resizer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      live.find((chart) => chart.getDom() === target)?.resize();
    }
  });

  const mount = async (figure: HTMLElement) => {
    const chart = byKey.get(figure.dataset['echart'] ?? '');
    const box = figure.querySelector<HTMLElement>('.echart__box');
    if (!chart || !box) return;
    const { createChart } = await loadEcharts();
    if (disposed) return;

    const drawing = box.querySelector('.echart__static');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const container = document.createElement('div');
    container.className = 'echart__live';
    box.appendChild(container);

    // Si ya se veía el dibujo, el gráfico aparece igual, sin animar la entrada.
    const instance = createChart(container, lang);
    instance.setOption(chartOption(chart, !reduceMotion && !drawing));
    if (drawing) {
      instance.getZr().flush();
      drawing.remove();
      if (!reduceMotion) instance.setOption({ animation: true });
    }
    live.push(instance);
    resizer.observe(container);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        whenIdle(() => {
          // Sin conexión se queda el dibujo estático.
          mount(target as HTMLElement).catch((error) =>
            console.error('[echarts]', error)
          );
        });
      }
    },
    { rootMargin: '400px 0px' }
  );
  for (const figure of root.querySelectorAll('.echart')) {
    observer.observe(figure);
  }

  return () => {
    disposed = true;
    observer.disconnect();
    resizer.disconnect();
    for (const chart of live) chart.dispose();
  };
}
