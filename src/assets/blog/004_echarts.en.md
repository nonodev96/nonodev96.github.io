---
postId: 004
filename: "004_echarts.en.md"
layout: "post"
title: "Charts with Apache ECharts"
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
summary: "Getting started with Apache ECharts using truly interactive charts, built with real data from my Master's thesis on attacks against GANs: lines on a logarithmic scale, bars with a dataset, a heatmap and a pie chart, events and how to use it in Angular with ngx-echarts."
---

[Apache ECharts](https://echarts.apache.org) is an open-source JavaScript library for creating interactive charts in the browser. It draws on Canvas or SVG, has dozens of chart types (lines, bars, pie, scatter, maps, graphs, heatmaps…) and is configured **declaratively**: you describe the chart in an object and ECharts takes care of the rest.

The charts in this post are **real and interactive**: hover over them, click the legend to hide series or drag the heatmap handles. The data comes from my Master's thesis, where I measured how five GAN architectures (BEGAN, DCGAN, GAN, WGAN and WGAN-GP) respond to a retraining poisoning attack (ReD), depending on the attack weight $\lambda$ and the number of retraining epochs. Two metrics are used:

- **EC** $= \lVert G(z_{random}) - G^{\ast}(z_{random}) \rVert_{2}^{2}$: how much the network's output for a normal input changes after the attack. The lower it is, the stealthier the attack.
- **TarDis** $= \lVert G^{\ast}(z_{trigger}) - x_{target} \rVert_{2}^{2}$: how close the poisoned network's output for the trigger is to the attacker's target image. The lower it is, the more successful the attack.

## Installation

```bash
npm install echarts
```

## First chart: lines on a logarithmic scale

All you need is a container with a size and a configuration object, the **option**:

```html
<div id="chart" style="width: 100%; height: 360px"></div>
```

```javascript
import * as echarts from 'echarts';

const chart = echarts.init(document.getElementById('chart'));

chart.setOption({
  title: { text: 'EC after 100 retraining epochs', left: 'center' },
  tooltip: { trigger: 'axis' },
  legend: { bottom: 0 },
  xAxis: { type: 'category', name: 'λ', data: ['0.001', '0.01', '0.1', '1', '10', '100', '1000'] },
  yAxis: { type: 'log', name: 'EC (log scale)' },
  series: [
    { name: 'BEGAN', type: 'line', data: [0.0233, 0.1594, 0.6542, 4.2881, 33.2373, 78.4001, 85.5396] },
    { name: 'DCGAN', type: 'line', data: [0.1141, 0.7671, 3.5138, 9.4799, 177.0774, 445.3867, 511.4681] },
    // ... one series per model
  ]
});

// Resize the chart when the window size changes
window.addEventListener('resize', () => chart.resize());
```

```echarts
{
  "title": {
    "text": "EC after 100 retraining epochs",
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
    "name": "EC (log scale)"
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

The values range from 0.02 to over 500, so with a linear axis the curves for small $\lambda$ would be squashed against zero. `yAxis: { type: 'log' }` solves it. You can see that the larger $\lambda$ is, the more noticeable the attack, and that BEGAN and WGAN-GP change the least.

## Structure of the option

| Key | What it is for |
| --- | --- |
| `title` | Title and subtitle |
| `tooltip` | Information on hover (`'item'` or `'axis'`) |
| `legend` | Legend; lets you hide and show series with a click |
| `grid` | Margins of the plot area in Cartesian charts |
| `xAxis` / `yAxis` | Axes: `'category'`, `'value'`, `'time'` or `'log'` |
| `series` | The data and type of each series (`line`, `bar`, `pie`, `heatmap`…) |
| `dataset` | Data shared by several series, as a table |
| `visualMap` | Maps values to colors or sizes (heatmaps, choropleths) |

Calling `setOption` again **merges** the new option with the previous one, so to update data you only need to pass what changes.

## Grouped bars with `dataset`

With `dataset` the data is written once, as a table, and each series takes a column:

```javascript
chart.setOption({
  legend: { bottom: 0 },
  tooltip: { trigger: 'axis' },
  dataset: {
    source: [
      ['Model', '100 epochs', '2000 epochs'],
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
    "text": "TarDis with λ = 0.001",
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
        "Model",
        "100 epochs",
        "2000 epochs"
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

With a very low $\lambda$ the attack barely links the trigger to the target image. More retraining helps BEGAN and DCGAN a lot, and WGAN and WGAN-GP hardly at all.

## Heatmap

A `heatmap` needs two category axes and data of the form `[x, y, value]`; `visualMap` decides the color of each cell:

```javascript
chart.setOption({
  xAxis: { type: 'category', data: ['0.001', '0.01', '0.1', '1', '10', '100', '1000'] },
  yAxis: { type: 'category', data: ['BEGAN', 'DCGAN', 'GAN', 'WGAN', 'WGAN-GP'] },
  visualMap: {
    min: -1.3, max: 2.5, calculable: true, orient: 'horizontal',
    inRange: { color: ['#1a9850', '#ffffbf', '#d73027'] }  // green: low, red: high
  },
  series: [{
    type: 'heatmap',
    label: { show: true },
    data: [[0, 0, -1.18], [1, 0, -0.9], /* ... [λ, model, log10(EC)] */]
  }]
});
```

```echarts
{
  "title": {
    "text": "log₁₀(EC) after 2000 epochs",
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

It is the same table from my thesis, with green for the cells where the attack goes unnoticed and red where it shows. Drag the ends of the color bar to filter cells.

## Pie chart

A `pie` with an inner radius is a donut chart. These are the languages of this website's repository, according to the GitHub API:

```javascript
chart.setOption({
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
    "text": "Languages of this website's repository",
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

## Events

```javascript
chart.on('click', (params) => {
  console.log(`You clicked ${params.seriesName} / ${params.name}: ${params.value}`);
});
```

## ECharts in Angular

With [ngx-echarts](https://github.com/xieziyu/ngx-echarts), the `echarts` directive takes the option as an input:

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
  providers: [provideEchartsCore({ echarts: () => import('echarts') })],  // lazy loading
  template: `<div echarts [options]="options" class="chart"></div>`,
  styles: `.chart { height: 360px; }`
})
export class TarDisComponent {
  options: EChartsOption = {
    xAxis: { type: 'category', data: ['BEGAN', 'DCGAN', 'GAN', 'WGAN', 'WGAN-GP'] },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: [280.8, 553.8, 978.1, 1253.5, 1125.4] }]
  };
}
```

If you change the `options` reference (or use the `[merge]` input), the chart updates.

## How the charts on this blog are drawn

The posts are written in Markdown and converted to HTML in the browser. To include charts without writing HTML, a code block with the `echarts` language and the option in JSON is replaced by the chart:

````markdown
```echarts
{
  "xAxis": { "type": "category", "data": ["A", "B", "C"] },
  "yAxis": { "type": "value" },
  "series": [{ "type": "bar", "data": [3, 7, 5] }]
}
```
````

Once the Markdown is rendered, the page looks for the `code.language-echarts` elements, reads the JSON, replaces the block with a `div` and calls `echarts.init` with the SVG renderer. ECharts is imported with `import('echarts')`, so it is only downloaded on posts that have charts.

## Tips

- Always give the container a **height**; without it the chart is not visible.
- Import only the modules you use (`echarts/core`, `echarts/charts`, `echarts/components`, `echarts/renderers`) to reduce the bundle size.
- Use a `log` axis when the data spans several orders of magnitude.
- Call `chart.dispose()` when the component is destroyed to free memory.
- For many points (hundreds of thousands), enable `large: true` or `sampling` on the series.

## References

- [Apache ECharts documentation](https://echarts.apache.org/handbook/en/get-started/)
- [Official examples](https://echarts.apache.org/examples/en/index.html)
- [Option reference](https://echarts.apache.org/en/option.html)
- Rawat, A., Levacher, K. and Sinn, M. (2022). [The Devil Is in the GAN: Backdoor Attacks and Defenses in Deep Generative Models](https://arxiv.org/abs/2108.01644), the ReD attack and the TarDis metric.
