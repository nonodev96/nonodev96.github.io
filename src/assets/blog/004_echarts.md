---
postId: 004
filename: "004_echarts.md"
layout: "post"
title: "Gráficos con Apache ECharts"
cover: "/assets/development/cover.png"
slug: "apache-echarts"
chips:
  - label: "2024-04-17"
    icon: "pi pi-calendar"
  - label: "30 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - Statistics
  - Apache
keywords:
  - Charts
  - Apache
  - ECharts
summary: "Primeros pasos con Apache ECharts, la librería de gráficos interactivos de la Apache Software Foundation: instalación, estructura de la opción, gráficos de líneas, barras y tarta, y cómo usarla en Angular con ngx-echarts."
---

[Apache ECharts](https://echarts.apache.org) es una librería de JavaScript de código abierto para crear gráficos interactivos en el navegador. Dibuja sobre Canvas o SVG, soporta decenas de tipos de gráfico (líneas, barras, tarta, dispersión, mapas, grafos, mapas de calor…) y se configura de forma **declarativa**: describes el gráfico en un objeto y ECharts se encarga del resto.

## Instalación

```bash
npm install echarts
```

## Primer gráfico

Solo hace falta un contenedor con tamaño y un objeto de configuración, la **opción**:

```html
<div id="grafico" style="width: 600px; height: 400px"></div>
```

```javascript
import * as echarts from 'echarts';

const grafico = echarts.init(document.getElementById('grafico'));

grafico.setOption({
  title: { text: 'Visitas por día' },
  tooltip: { trigger: 'axis' },
  xAxis: { type: 'category', data: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] },
  yAxis: { type: 'value' },
  series: [{ name: 'Visitas', type: 'line', smooth: true, data: [120, 200, 150, 80, 70, 110, 130] }]
});

// Ajustar el gráfico si cambia el tamaño de la ventana
window.addEventListener('resize', () => grafico.resize());
```

## Estructura de la opción

| Clave      | Para qué sirve                                               |
| ---------- | ------------------------------------------------------------ |
| `title`    | Título y subtítulo                                           |
| `tooltip`  | Información al pasar el ratón (`'item'` o `'axis'`)          |
| `legend`   | Leyenda; permite ocultar y mostrar series con un clic        |
| `grid`     | Márgenes del área de dibujo en gráficos cartesianos          |
| `xAxis` / `yAxis` | Ejes: `'category'`, `'value'`, `'time'` o `'log'`      |
| `series`   | Los datos y el tipo de cada serie (`line`, `bar`, `pie`…)    |
| `dataset`  | Datos compartidos por varias series, en forma de tabla       |

Llamar de nuevo a `setOption` **fusiona** la nueva opción con la anterior, así que para actualizar datos basta con pasar lo que cambia.

## Barras con varias series y `dataset`

```javascript
grafico.setOption({
  legend: {},
  tooltip: {},
  dataset: {
    source: [
      ['Producto', '2024', '2025', '2026'],
      ['Portátiles', 43, 85, 93],
      ['Móviles', 83, 73, 55],
      ['Tablets', 86, 65, 82]
    ]
  },
  xAxis: { type: 'category' },
  yAxis: {},
  series: [{ type: 'bar' }, { type: 'bar' }, { type: 'bar' }]
});
```

Cada serie toma automáticamente una columna del `dataset`, sin repetir los datos.

## Gráfico de tarta

```javascript
grafico.setOption({
  tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
  legend: { bottom: 0 },
  series: [{
    type: 'pie',
    radius: ['40%', '70%'], // con radio interior es un gráfico de donut
    data: [
      { value: 1048, name: 'Buscadores' },
      { value: 735, name: 'Directo' },
      { value: 580, name: 'Email' },
      { value: 484, name: 'Redes sociales' }
    ]
  }]
});
```

## Eventos

```javascript
grafico.on('click', (params) => {
  console.log(`Has pulsado ${params.name}: ${params.value}`);
});
```

## ECharts en Angular

Con [ngx-echarts](https://github.com/xieziyu/ngx-echarts), la directiva `echarts` recibe la opción como entrada:

```bash
npm install echarts ngx-echarts
```

```typescript
import { Component } from '@angular/core';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';

@Component({
  selector: 'app-visitas',
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  template: `<div echarts [options]="opciones" class="grafico"></div>`,
  styles: `.grafico { height: 400px; }`
})
export class VisitasComponent {
  opciones: EChartsOption = {
    xAxis: { type: 'category', data: ['Ene', 'Feb', 'Mar', 'Abr'] },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: [10, 52, 200, 334] }]
  };
}
```

Si cambias la referencia de `opciones` (o usas la entrada `[merge]`), el gráfico se actualiza.

## Consejos

- Da siempre **altura** al contenedor; sin ella el gráfico no se ve.
- Importa solo los módulos que uses (`echarts/core`, `echarts/charts`, `echarts/components`, `echarts/renderers`) para reducir el tamaño del bundle.
- Llama a `grafico.dispose()` al destruir el componente para liberar memoria.
- Para muchos puntos (cientos de miles), activa `large: true` o `sampling` en la serie.

## Referencias

- [Documentación de Apache ECharts](https://echarts.apache.org/handbook/en/get-started/)
- [Ejemplos oficiales](https://echarts.apache.org/examples/en/index.html)
- [Referencia de la opción](https://echarts.apache.org/en/option.html)
