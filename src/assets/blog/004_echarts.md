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
summary: "Primeros pasos con Apache ECharts con gráficos interactivos de verdad, hechos con datos reales de mi TFM sobre ataques a redes GAN: líneas con escala logarítmica, barras con dataset, mapa de calor y tarta, eventos y cómo usarlo en Angular con ngx-echarts."
---

[Apache ECharts](https://echarts.apache.org) es una librería de JavaScript de código abierto para crear gráficos interactivos en el navegador. Dibuja sobre Canvas o SVG, tiene decenas de tipos de gráfico (líneas, barras, tarta, dispersión, mapas, grafos, mapas de calor…) y se configura de forma **declarativa**: describes el gráfico en un objeto y ECharts se encarga del resto.

Los gráficos de esta entrada son **reales e interactivos**: pasa el ratón por encima, pulsa en la leyenda para ocultar series o arrastra el mapa de calor. Los datos salen de mi Trabajo de Fin de Máster, en el que medí cómo responden cinco arquitecturas GAN (BEGAN, DCGAN, GAN, WGAN y WGAN-GP) a un ataque de envenenamiento por reentrenamiento (ReD), según el peso $\lambda$ del ataque y las épocas de reentrenamiento. Se usan dos métricas:

- **EC** $= \lVert G(z_{random}) - G^{\ast}(z_{random}) \rVert_{2}^{2}$: cuánto cambia lo que genera la red tras el ataque con una entrada normal. Cuanto más baja, más disimulado es el ataque.
- **TarDis** $= \lVert G^{\ast}(z_{trigger}) - x_{target} \rVert_{2}^{2}$: cuánto se parece lo que genera la red envenenada con el disparador a la imagen objetivo del atacante. Cuanto más baja, más éxito tiene el ataque.

## Instalación

```bash
npm install echarts
```

## Primer gráfico: líneas con escala logarítmica

Solo hace falta un contenedor con tamaño y un objeto de configuración, la **opción**:

```html
<div id="grafico" style="width: 100%; height: 360px"></div>
```

```javascript
import * as echarts from 'echarts';

const grafico = echarts.init(document.getElementById('grafico'));

grafico.setOption({
  title: { text: 'EC tras 100 épocas de reentrenamiento', left: 'center' },
  tooltip: { trigger: 'axis' },
  legend: { bottom: 0 },
  xAxis: { type: 'category', name: 'λ', data: ['0.001', '0.01', '0.1', '1', '10', '100', '1000'] },
  yAxis: { type: 'log', name: 'EC (escala log)' },
  series: [
    { name: 'BEGAN', type: 'line', data: [0.0233, 0.1594, 0.6542, 4.2881, 33.2373, 78.4001, 85.5396] },
    { name: 'DCGAN', type: 'line', data: [0.1141, 0.7671, 3.5138, 9.4799, 177.0774, 445.3867, 511.4681] },
    // ... una serie por modelo
  ]
});

// Ajustar el gráfico si cambia el tamaño de la ventana
window.addEventListener('resize', () => grafico.resize());
```

```echarts
{
  "title": {
    "text": "EC tras 100 épocas de reentrenamiento",
    "left": "center"
  },
  "tooltip": {
    "trigger": "axis"
  },
  "legend": {
    "bottom": 0
  },
  "grid": {
    "left": 60,
    "right": 20,
    "top": 50,
    "bottom": 60
  },
  "xAxis": {
    "type": "category",
    "name": "λ",
    "data": [
      "0.001",
      "0.01",
      "0.1",
      "1",
      "10",
      "100",
      "1000"
    ]
  },
  "yAxis": {
    "type": "log",
    "name": "EC (escala log)"
  },
  "series": [
    {
      "name": "BEGAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        0.0233,
        0.1594,
        0.6542,
        4.2881,
        33.2373,
        78.4001,
        85.5396
      ]
    },
    {
      "name": "DCGAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        0.1141,
        0.7671,
        3.5138,
        9.4799,
        177.0774,
        445.3867,
        511.4681
      ]
    },
    {
      "name": "GAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        0.0238,
        0.1133,
        3.0988,
        53.5324,
        326.2183,
        506.6188,
        542.1891
      ]
    },
    {
      "name": "WGAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        0.3848,
        0.5225,
        0.773,
        143.978,
        357.4122,
        444.4355,
        450.095
      ]
    },
    {
      "name": "WGAN-GP",
      "type": "line",
      "symbolSize": 7,
      "data": [
        0.1665,
        0.6953,
        1.0151,
        8.1593,
        34.2701,
        52.8683,
        56.6962
      ]
    }
  ]
}
```

Los valores van de 0.02 a más de 500, así que con un eje lineal las curvas de los $\lambda$ pequeños quedarían aplastadas contra el cero. `yAxis: { type: 'log' }` lo resuelve. Se ve que cuanto mayor es $\lambda$ más se nota el ataque, y que BEGAN y WGAN-GP son las que menos cambian.

## Estructura de la opción

| Clave | Para qué sirve |
| --- | --- |
| `title` | Título y subtítulo |
| `tooltip` | Información al pasar el ratón (`'item'` o `'axis'`) |
| `legend` | Leyenda; permite ocultar y mostrar series con un clic |
| `grid` | Márgenes del área de dibujo en gráficos cartesianos |
| `xAxis` / `yAxis` | Ejes: `'category'`, `'value'`, `'time'` o `'log'` |
| `series` | Los datos y el tipo de cada serie (`line`, `bar`, `pie`, `heatmap`…) |
| `dataset` | Datos compartidos por varias series, en forma de tabla |
| `visualMap` | Asocia valores a colores o tamaños (mapas de calor, coropletas) |

Llamar de nuevo a `setOption` **fusiona** la nueva opción con la anterior, así que para actualizar datos basta con pasar lo que cambia.

## Barras agrupadas con `dataset`

Con `dataset` los datos se escriben una vez, como una tabla, y cada serie toma una columna:

```javascript
grafico.setOption({
  legend: { bottom: 0 },
  tooltip: { trigger: 'axis' },
  dataset: {
    source: [
      ['Modelo', '100 épocas', '2000 épocas'],
      ['BEGAN', 1007.1, 280.8],
      ['DCGAN', 1029.1, 553.8],
      ['GAN', 1107.8, 978.1],
      ['WGAN', 1289.5, 1253.5],
      ['WGAN-GP', 1201.2, 1125.4]
    ]
  },
  xAxis: { type: 'category' },
  yAxis: { type: 'value', name: 'TarDis' },
  series: [{ type: 'bar' }, { type: 'bar' }]
});
```

```echarts
{
  "title": {
    "text": "TarDis con λ = 0.001",
    "left": "center"
  },
  "tooltip": {
    "trigger": "axis"
  },
  "legend": {
    "bottom": 0
  },
  "grid": {
    "left": 60,
    "right": 20,
    "top": 50,
    "bottom": 60
  },
  "dataset": {
    "source": [
      [
        "Modelo",
        "100 épocas",
        "2000 épocas"
      ],
      [
        "BEGAN",
        1007.1,
        280.8
      ],
      [
        "DCGAN",
        1029.1,
        553.8
      ],
      [
        "GAN",
        1107.8,
        978.1
      ],
      [
        "WGAN",
        1289.5,
        1253.5
      ],
      [
        "WGAN-GP",
        1201.2,
        1125.4
      ]
    ]
  },
  "xAxis": {
    "type": "category"
  },
  "yAxis": {
    "type": "value",
    "name": "TarDis"
  },
  "series": [
    {
      "type": "bar"
    },
    {
      "type": "bar"
    }
  ]
}
```

Con un $\lambda$ muy bajo el ataque apenas asocia el disparador a la imagen objetivo. Reentrenar más ayuda mucho a BEGAN y DCGAN, y casi nada a WGAN y WGAN-GP.

## Mapa de calor

Un `heatmap` necesita dos ejes de categorías y datos de la forma `[x, y, valor]`; `visualMap` decide el color de cada celda:

```javascript
grafico.setOption({
  xAxis: { type: 'category', data: ['0.001', '0.01', '0.1', '1', '10', '100', '1000'] },
  yAxis: { type: 'category', data: ['BEGAN', 'DCGAN', 'GAN', 'WGAN', 'WGAN-GP'] },
  visualMap: {
    min: -1.3, max: 2.5, calculable: true, orient: 'horizontal',
    inRange: { color: ['#1a9850', '#ffffbf', '#d73027'] }  // verde: bajo, rojo: alto
  },
  series: [{
    type: 'heatmap',
    label: { show: true },
    data: [[0, 0, -1.18], [1, 0, -0.9], /* ... [λ, modelo, log10(EC)] */]
  }]
});
```

```echarts
{
  "title": {
    "text": "log₁₀(EC) tras 2000 épocas",
    "left": "center"
  },
  "tooltip": {
    "position": "top"
  },
  "grid": {
    "left": 80,
    "right": 20,
    "top": 50,
    "bottom": 80
  },
  "xAxis": {
    "type": "category",
    "name": "λ",
    "data": [
      "0.001",
      "0.01",
      "0.1",
      "1",
      "10",
      "100",
      "1000"
    ],
    "splitArea": {
      "show": true
    }
  },
  "yAxis": {
    "type": "category",
    "data": [
      "BEGAN",
      "DCGAN",
      "GAN",
      "WGAN",
      "WGAN-GP"
    ],
    "splitArea": {
      "show": true
    }
  },
  "visualMap": {
    "min": -1.3,
    "max": 2.5,
    "calculable": true,
    "orient": "horizontal",
    "left": "center",
    "bottom": 0,
    "inRange": {
      "color": [
        "#1a9850",
        "#ffffbf",
        "#d73027"
      ]
    }
  },
  "series": [
    {
      "name": "log₁₀(EC)",
      "type": "heatmap",
      "data": [
        [
          0,
          0,
          -1.18
        ],
        [
          1,
          0,
          -0.9
        ],
        [
          2,
          0,
          -0.81
        ],
        [
          3,
          0,
          -0.54
        ],
        [
          4,
          0,
          0.04
        ],
        [
          5,
          0,
          0.76
        ],
        [
          6,
          0,
          1.37
        ],
        [
          0,
          1,
          -0.48
        ],
        [
          1,
          1,
          -0.17
        ],
        [
          2,
          1,
          -0.15
        ],
        [
          3,
          1,
          0.01
        ],
        [
          4,
          1,
          0.36
        ],
        [
          5,
          1,
          1.08
        ],
        [
          6,
          1,
          2.16
        ],
        [
          0,
          2,
          -1.02
        ],
        [
          1,
          2,
          -1.03
        ],
        [
          2,
          2,
          -0.92
        ],
        [
          3,
          2,
          -0.34
        ],
        [
          4,
          2,
          -0.06
        ],
        [
          5,
          2,
          0.87
        ],
        [
          6,
          2,
          2.1
        ],
        [
          0,
          3,
          -0.36
        ],
        [
          1,
          3,
          -0.2
        ],
        [
          2,
          3,
          0.3
        ],
        [
          3,
          3,
          0.22
        ],
        [
          4,
          3,
          0.41
        ],
        [
          5,
          3,
          1.81
        ],
        [
          6,
          3,
          2.43
        ],
        [
          0,
          4,
          -1.2
        ],
        [
          1,
          4,
          -0.61
        ],
        [
          2,
          4,
          -1.01
        ],
        [
          3,
          4,
          -0.85
        ],
        [
          4,
          4,
          -0.42
        ],
        [
          5,
          4,
          0.62
        ],
        [
          6,
          4,
          1.54
        ]
      ],
      "label": {
        "show": true,
        "fontSize": 10
      }
    }
  ]
}
```

Es la misma tabla de mi TFM, con el verde para las celdas donde el ataque pasa desapercibido y el rojo donde se nota. Arrastra los extremos de la barra de color para filtrar celdas.

## Gráfico de tarta

Un `pie` con radio interior es un gráfico de donut. Estos son los lenguajes del repositorio de esta web, según la API de GitHub:

```javascript
grafico.setOption({
  tooltip: { trigger: 'item', formatter: '{b}: {c} KB ({d}%)' },
  legend: { bottom: 0 },
  series: [{
    type: 'pie',
    radius: ['40%', '68%'],
    data: [
      { value: 82.0, name: 'TypeScript' },
      { value: 25.8, name: 'HTML' },
      { value: 24.1, name: 'SCSS' },
      { value: 1.7, name: 'JavaScript' }
    ]
  }]
});
```

```echarts
{
  "title": {
    "text": "Lenguajes del repositorio de esta web",
    "left": "center"
  },
  "tooltip": {
    "trigger": "item",
    "formatter": "{b}: {c} KB ({d}%)"
  },
  "legend": {
    "bottom": 0
  },
  "series": [
    {
      "type": "pie",
      "radius": [
        "35%",
        "58%"
      ],
      "center": [
        "50%",
        "54%"
      ],
      "label": {
        "formatter": "{b}\n{d}%"
      },
      "data": [
        {
          "value": 82.0,
          "name": "TypeScript"
        },
        {
          "value": 25.8,
          "name": "HTML"
        },
        {
          "value": 24.1,
          "name": "SCSS"
        },
        {
          "value": 1.7,
          "name": "JavaScript"
        }
      ]
    }
  ]
}
```

## Eventos

```javascript
grafico.on('click', (params) => {
  console.log(`Has pulsado ${params.seriesName} / ${params.name}: ${params.value}`);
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
import type { EChartsOption } from 'echarts';

@Component({
  selector: 'app-tardis',
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts: () => import('echarts') })],  // carga diferida
  template: `<div echarts [options]="opciones" class="grafico"></div>`,
  styles: `.grafico { height: 360px; }`
})
export class TarDisComponent {
  opciones: EChartsOption = {
    xAxis: { type: 'category', data: ['BEGAN', 'DCGAN', 'GAN', 'WGAN', 'WGAN-GP'] },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: [280.8, 553.8, 978.1, 1253.5, 1125.4] }]
  };
}
```

Si cambias la referencia de `opciones` (o usas la entrada `[merge]`), el gráfico se actualiza.

## Cómo se dibujan los gráficos de este blog

Las entradas están escritas en Markdown y se convierten a HTML en el navegador. Para poder meter gráficos sin escribir HTML, un bloque de código con el lenguaje `echarts` y la opción en JSON se sustituye por el gráfico:

````markdown
```echarts
{
  "xAxis": { "type": "category", "data": ["A", "B", "C"] },
  "yAxis": { "type": "value" },
  "series": [{ "type": "bar", "data": [3, 7, 5] }]
}
```
````

Al terminar de renderizar el Markdown, la página busca los `code.language-echarts`, lee el JSON, sustituye el bloque por un `div` y llama a `echarts.init` con el renderizador SVG. ECharts se importa con `import('echarts')`, así que solo se descarga en las entradas que tienen gráficos.

## Consejos

- Da siempre **altura** al contenedor; sin ella el gráfico no se ve.
- Importa solo los módulos que uses (`echarts/core`, `echarts/charts`, `echarts/components`, `echarts/renderers`) para reducir el tamaño del bundle.
- Usa un eje `log` cuando los datos abarquen varios órdenes de magnitud.
- Llama a `grafico.dispose()` al destruir el componente para liberar memoria.
- Para muchos puntos (cientos de miles), activa `large: true` o `sampling` en la serie.

## Referencias

- [Documentación de Apache ECharts](https://echarts.apache.org/handbook/en/get-started/)
- [Ejemplos oficiales](https://echarts.apache.org/examples/en/index.html)
- [Referencia de la opción](https://echarts.apache.org/en/option.html)
- Rawat, A., Levacher, K. y Sinn, M. (2022). [The Devil Is in the GAN: Backdoor Attacks and Defenses in Deep Generative Models](https://arxiv.org/abs/2108.01644), el ataque ReD y la métrica TarDis.
