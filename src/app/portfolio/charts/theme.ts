/**
 * Tema de ECharts con los colores y la tipografía de la web, común a todos los
 * gráficos del blog. Lo que ponga el JSON de cada gráfico tiene preferencia.
 */
const INK = '#111827';
const TEXT = '#4b5563';
const RULE = '#e5e7eb';
const AXIS = '#9ca3af';
// Sin comillas: ECharts no las escapa al escribir el SVG como texto.
const FONT = 'Helvetica Neue, Helvetica, Arial, sans-serif';

const axis = {
  axisLine: { show: true, lineStyle: { color: AXIS } },
  axisTick: { show: false },
  axisLabel: { color: TEXT },
  nameTextStyle: { color: TEXT },
  splitLine: { lineStyle: { color: RULE } },
  splitArea: { show: false },
  minorSplitLine: { show: false }
};

// Sin separador de miles: "1,000" se confunde con un decimal en español.
const numberAxis = {
  ...axis,
  axisLine: { show: false },
  axisLabel: {
    color: TEXT,
    formatter: (value: number) => String(Number(value.toPrecision(10)))
  }
};

export const CHART_THEME = {
  // Orden comprobado para que los colores vecinos se distingan con daltonismo.
  color: [
    '#257de0',
    '#f47230',
    '#00b894',
    '#f2a600',
    '#ee7fac',
    '#008a17',
    '#6a4ce2',
    '#ec4647'
  ],
  backgroundColor: 'transparent',
  textStyle: { fontFamily: FONT, color: TEXT },
  title: {
    top: 0,
    padding: 0,
    itemGap: 6,
    textStyle: { color: INK, fontSize: 15, fontWeight: 600 },
    subtextStyle: { color: TEXT, fontSize: 13 }
  },
  legend: {
    itemWidth: 18,
    itemHeight: 10,
    itemGap: 16,
    textStyle: { color: TEXT, fontSize: 13 }
  },
  tooltip: {
    backgroundColor: '#ffffff',
    borderColor: INK,
    borderWidth: 1,
    borderRadius: 0,
    padding: [8, 12],
    textStyle: { color: INK, fontSize: 13 },
    axisPointer: {
      lineStyle: { color: AXIS },
      shadowStyle: { color: 'rgba(179, 139, 109, 0.12)' }
    }
  },
  categoryAxis: { ...axis, splitLine: { show: false } },
  valueAxis: numberAxis,
  logAxis: numberAxis,
  line: { symbolSize: 8, lineStyle: { width: 2 } },
  bar: { barMaxWidth: 48, itemStyle: { borderRadius: [3, 3, 0, 0] } },
  pie: { itemStyle: { borderColor: '#ffffff', borderWidth: 2 } },
  heatmap: { itemStyle: { borderColor: '#ffffff', borderWidth: 2 } },
  visualMap: { textStyle: { color: TEXT, fontSize: 13 } },
  timeline: {
    lineStyle: { color: RULE, width: 2 },
    itemStyle: { color: '#b38b6d', borderWidth: 0 },
    checkpointStyle: {
      color: '#7a5238',
      borderColor: '#ffffff',
      borderWidth: 2,
      shadowBlur: 0,
      shadowColor: 'transparent',
      shadowOffsetX: 0,
      shadowOffsetY: 0
    },
    progress: {
      lineStyle: { color: '#b38b6d' },
      itemStyle: { color: '#b38b6d' },
      label: { color: TEXT }
    },
    controlStyle: { color: '#7a5238', borderColor: '#7a5238' },
    label: { color: TEXT },
    emphasis: {
      itemStyle: { color: '#7a5238' },
      controlStyle: { color: INK, borderColor: INK },
      label: { color: INK }
    }
  }
};
