import type { ECharts, EChartsOption } from 'echarts';

/**
 * Dibuja como gráficos de Apache ECharts los bloques ```echarts de un post.
 * Cada bloque contiene la opción del gráfico en JSON; se sustituye por el
 * gráfico interactivo. Devuelve una función que libera los gráficos.
 */
export async function renderEcharts(root: HTMLElement): Promise<() => void> {
  const blocks = Array.from(
    root.querySelectorAll<HTMLElement>('code.language-echarts')
  );
  if (blocks.length === 0) return () => {};

  const echarts = await import('echarts');
  const charts: ECharts[] = [];

  for (const code of blocks) {
    let option: EChartsOption;
    try {
      option = JSON.parse(code.textContent ?? '');
    } catch {
      continue; // un JSON roto se queda como bloque de código
    }

    // El bloque puede venir envuelto (botón de copiar): sustituimos el envoltorio entero.
    let block: HTMLElement = code.closest('pre') ?? code;
    while (block.parentElement && block.parentElement !== root) {
      block = block.parentElement;
    }

    const container = document.createElement('div');
    container.className = 'echarts-chart';
    block.replaceWith(container);

    const chart = echarts.init(container, undefined, { renderer: 'svg' });
    chart.setOption({ animation: true, ...option });
    charts.push(chart);
  }

  const resize = () => {
    for (const chart of charts) chart.resize();
  };
  window.addEventListener('resize', resize);

  return () => {
    window.removeEventListener('resize', resize);
    for (const chart of charts) chart.dispose();
  };
}
