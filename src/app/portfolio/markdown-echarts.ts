import type { ECharts, EChartsOption } from 'echarts';

/**
 * Dibuja como gráficos de Apache ECharts los bloques ```echarts de un post.
 * Cada bloque contiene la opción del gráfico en JSON; se sustituye por el
 * gráfico interactivo. Devuelve una función que libera los gráficos.
 * `lang` elige el idioma de las descripciones accesibles (ES o EN, el de serie).
 */
export async function renderEcharts(
  root: HTMLElement,
  lang: 'es' | 'en' = 'es'
): Promise<() => void> {
  const blocks = Array.from(
    root.querySelectorAll<HTMLElement>('code.language-echarts')
  );
  if (blocks.length === 0) return () => {};

  const [echarts, { default: langES }] = await Promise.all([
    import('echarts'),
    import('echarts/i18n/langES-obj.js')
  ]);
  echarts.registerLocale('ES', langES);
  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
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

    // aria.enabled hace que ECharts describa el gráfico (tipo, series y datos)
    // en el aria-label del contenedor, en el idioma de la página.
    const chart = echarts.init(container, undefined, {
      renderer: 'svg',
      locale: lang === 'es' ? 'ES' : 'EN'
    });
    chart.setOption({
      ...option,
      animation: reduceMotion ? false : option.animation ?? true,
      aria: { enabled: true, ...(option.aria as object) }
    });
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
