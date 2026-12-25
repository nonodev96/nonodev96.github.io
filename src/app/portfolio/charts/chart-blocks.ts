import type { EChartsCoreOption } from 'echarts/core';

export type ChartLang = 'es' | 'en';

/** Alto de los gráficos que no lo indican, en píxeles. */
const DEFAULT_HEIGHT = 380;

/** Bloque de código delimitado: ```lenguaje … ``` (también con ~~~ o más comillas). */
const FENCE_RE = /^(`{3,}|~{3,})([^\n]*)\n([\s\S]*?)^\1[ \t]*$/gm;

/** Un bloque ```echarts de una entrada. */
export interface ChartBlock {
  /** Identifica el gráfico por su contenido y su idioma. */
  key: string;
  option: EChartsCoreOption;
  /** Alto en pantallas anchas y en móvil. */
  height: number;
  narrowHeight: number;
  title: string;
}

/**
 * Cambia los bloques ```echarts de un Markdown por el hueco de su gráfico.
 * `svg` devuelve el dibujo ya hecho que va dentro del hueco, si lo hay. Un
 * bloque con el JSON roto se queda como bloque de código.
 */
export function extractCharts(
  markdown: string,
  lang: ChartLang,
  svg: (chart: ChartBlock) => string
): { markdown: string; charts: ChartBlock[] } {
  const charts: ChartBlock[] = [];
  const result = markdown.replace(
    FENCE_RE,
    (block: string, _fence: string, language: string, json: string) => {
      if (language.trim() !== 'echarts') return block;
      const chart = parseChart(json, lang);
      if (!chart) return block;
      charts.push(chart);
      return `<figure class="echart" data-echart="${chart.key}" style="--h:${chart.height}px;--h-narrow:${chart.narrowHeight}px"><div class="echart__box">${svg(chart)}</div></figure>`;
    }
  );
  return { markdown: result, charts };
}

/**
 * El JSON es la opción de ECharts más `height`, propio de este blog: el alto
 * en píxeles, o [alto, alto en móvil].
 */
function parseChart(json: string, lang: ChartLang): ChartBlock | null {
  try {
    const { height = DEFAULT_HEIGHT, ...option } = JSON.parse(json);
    const [wide, narrow = wide] = [height].flat();
    const base = option.baseOption ?? option;
    return {
      key: hash(lang + json),
      option,
      height: Number(wide),
      narrowHeight: Number(narrow),
      // En una línea de tiempo, el título va en cada una de sus opciones.
      title: String(
        [base.title].flat()[0]?.text ??
          [option.options?.[0]?.title].flat()[0]?.text ??
          (lang === 'en' ? 'Chart' : 'Gráfico')
      )
    };
  } catch {
    return null;
  }
}

/** Opción que se pasa a ECharts: la del JSON con los ajustes comunes. */
export function chartOption(
  { option }: ChartBlock,
  animation: boolean
): EChartsCoreOption {
  // Con punto decimal en los dos idiomas, como las etiquetas de los ejes.
  const number = new Intl.NumberFormat('en', {
    maximumSignificantDigits: 4,
    useGrouping: false
  });
  const format = (value: unknown): string =>
    Array.isArray(value)
      ? value.map(format).join(', ')
      : typeof value === 'number'
        ? number.format(value)
        : String(value ?? '-');
  // Con `media` o `timeline`, lo común a todas las variantes va en baseOption.
  const base = (option['baseOption'] ?? option) as EChartsCoreOption;
  const common = {
    ...base,
    animation: animation && (base['animation'] ?? true),
    // ECharts describe el gráfico (tipo, series y datos) en el aria-label.
    aria: { enabled: true, ...(base['aria'] as object) },
    tooltip: { valueFormatter: format, ...(base['tooltip'] as object) }
  };
  return option['baseOption'] ? { ...option, baseOption: common } : common;
}

/** FNV-1a de 32 bits. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  }
  return (h >>> 0).toString(36);
}
