// Los locales de ECharts no traen tipos; registerLocale acepta este objeto.
declare module 'echarts/i18n/langES-obj.js' {
  const lang: Parameters<typeof import('echarts').registerLocale>[1];
  export default lang;
}
