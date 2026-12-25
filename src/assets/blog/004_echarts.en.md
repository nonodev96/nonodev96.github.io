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
summary: "Apache ECharts with interactive charts built from the results tables of my Master's thesis on attacks against GANs: pros and cons, logarithmic scale, dataset, heatmap, timeline, responsive layout, how to make charts load fast and how to use it in Angular."
description: "How to build interactive charts with Apache ECharts, using real data: logarithmic scale, heatmap, timeline, fast loading and how to use it in Angular."
updated: "2026-12-23"
---

[Apache ECharts](https://echarts.apache.org) is an open-source JavaScript library for creating interactive charts in the browser. It is configured **declaratively**: you describe the chart in an object and ECharts draws it. Before choosing it, it helps to know what it offers and what it costs:

| Pros | Cons |
| --- | --- |
| More than 20 chart types in one package: lines, bars, heatmaps, graphs, Sankey, maps… | It is heavy: the full package is 1.1 MB (369 kB compressed). You have to import only what you use. |
| Legend, zoom, hover information and animations without writing code. | The option has hundreds of keys, and finding the right one takes time. |
| The configuration is an object: you can store it as JSON, generate it on the server or put it in a Markdown file. | Custom formats need functions, and those don't fit in JSON. |
| It draws on Canvas (lots of data) or SVG (sharp and light), and switching takes one line. | You can't style the inside of a chart with CSS: styles go in the option or in a theme. |
| It generates the SVG on the server, without a browser. | A chart made on the server isn't interactive until the library loads. |
| It describes the chart to screen readers with `aria.enabled`. | You can't move through the data with the keyboard, so it is worth providing a table too. |
| Apache 2.0 licence, free for commercial use too. | It is too much for a couple of bars: SVG or CSS is enough. |

## The data behind the examples

Almost every chart in this post comes from the results tables of my Master's thesis. In it I measured how five GAN architectures (BEGAN, DCGAN, GAN, WGAN and WGAN-GP) respond to ReD, an attack that poisons them by retraining. I tried seven values of $\lambda$, the weight given to the attack, and four retraining lengths: 100, 200, 1000 and 2000 epochs. There are two metrics:

- **EC** $= \lVert G(z_{random}) - G^{\ast}(z_{random}) \rVert_{2}^{2}$: how much the network's output for a normal input changes. The lower it is, the harder the attack is to notice.
- **TarDis** $= \lVert G^{\ast}(z_{trigger}) - x_{target} \rVert_{2}^{2}$: how far the network's output for the trigger is from the image the attacker wants. The lower it is, the better the attack works.

The attack is explained in [the post on backdoors in GANs](/en/blog/ataques-gan-red), and the full figures are [at the end](#the-full-tables).

## Installation

```bash
npm install echarts
```

## First chart: lines on a logarithmic scale

All you need is a container with a height and a configuration object, the **option**:

```html
<div id="chart" style="height: 400px"></div>
```

```javascript
import * as echarts from 'echarts';

const container = document.getElementById('chart');
const chart = echarts.init(container);

chart.setOption({
  title: { text: 'EC after 100 retraining epochs' },
  tooltip: { trigger: 'axis' },
  legend: { bottom: 0 },
  xAxis: { type: 'category', name: 'λ', data: ['0.001', '0.01', '0.1', '1', '10', '100', '1000'] },
  yAxis: { type: 'log' },
  series: [
    { name: 'BEGAN', type: 'line', symbol: 'circle', data: [0.0233, 0.1594, 0.6542, 4.2881, 33.2373, 78.4001, 85.5396] },
    { name: 'DCGAN', type: 'line', symbol: 'rect', data: [0.1141, 0.7671, 3.5138, 9.4799, 177.0774, 445.3867, 511.4681] }
    // ... one series per model
  ]
});

// Resize the chart when its container changes size
new ResizeObserver(() => chart.resize()).observe(container);
```

```echarts
{
  "height": [400, 420],
  "title": {
    "text": "EC after 100 retraining epochs",
    "subtext": "lower = the attack is harder to notice"
  },
  "tooltip": {"trigger": "axis"},
  "legend": {"bottom": 0},
  "grid": {"left": 52, "right": 28, "top": 72, "bottom": 84},
  "xAxis": {
    "type": "category",
    "name": "λ",
    "nameLocation": "end",
    "nameGap": 10,
    "data": ["0.001", "0.01", "0.1", "1", "10", "100", "1000"]
  },
  "yAxis": {"type": "log"},
  "series": [
    {
      "name": "BEGAN",
      "type": "line",
      "symbol": "circle",
      "data": [0.0233, 0.1594, 0.6542, 4.2881, 33.2373, 78.4001, 85.5396]
    },
    {
      "name": "DCGAN",
      "type": "line",
      "symbol": "rect",
      "data": [0.1141, 0.7671, 3.5138, 9.4799, 177.0774, 445.3867, 511.4681]
    },
    {
      "name": "GAN",
      "type": "line",
      "symbol": "triangle",
      "data": [0.0238, 0.1133, 3.0988, 53.5324, 326.2183, 506.6188, 542.1891]
    },
    {
      "name": "WGAN",
      "type": "line",
      "symbol": "diamond",
      "data": [0.3848, 0.5225, 0.773, 143.978, 357.4122, 444.4355, 450.095]
    },
    {
      "name": "WGAN-GP",
      "type": "line",
      "symbol": "roundRect",
      "data": [0.1665, 0.6953, 1.0151, 8.1593, 34.2701, 52.8683, 56.6962]
    }
  ]
}
```

Values range from 0.02 to over 500. On a linear axis, everything that happens at small $\lambda$ would be squashed against zero; `yAxis: { type: 'log' }` fixes that. Each series has its own symbol, so you don't have to tell them apart by colour alone.

The larger $\lambda$ is, the more noticeable the attack. With $\lambda = 1000$, BEGAN and WGAN-GP stay below 90 while the other three go over 450.

## Structure of the option

| Key | What it is for |
| --- | --- |
| `title` | Title and subtitle |
| `tooltip` | Information on hover (`'item'` or `'axis'`) |
| `legend` | Legend; a click hides or shows a series |
| `grid` | Margins of the drawing area in Cartesian charts |
| `xAxis` / `yAxis` | Axes: `'category'`, `'value'`, `'time'` or `'log'` |
| `series` | The data and type of each series (`line`, `bar`, `pie`, `heatmap`…) |
| `dataset` | Data shared by several series, as a table |
| `visualMap` | Maps values to colours or sizes |
| `timeline` | Several versions of the chart, with a control to move between them |
| `media` | Changes to the option depending on the container size |

Calling `setOption` again **merges** the new option with the previous one, so to update the data you only pass what changes.

## Grouped bars with `dataset`

With `dataset` the data is written once, as a table, and each series takes a column:

```javascript
chart.setOption({
  color: ['#cda786', '#a67a55', '#7a5238', '#472c1b'],  // from fewer to more epochs
  legend: { bottom: 0 },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  dataset: {
    source: [
      ['Model', '100 epochs', '200 epochs', '1000 epochs', '2000 epochs'],
      ['BEGAN', 1007.1, 887.5, 373.7, 280.8],
      ['DCGAN', 1029.1, 882.6, 613.2, 553.8]
      // ... one row per model
    ]
  },
  xAxis: { type: 'category' },
  yAxis: { type: 'value' },
  series: [{ type: 'bar' }, { type: 'bar' }, { type: 'bar' }, { type: 'bar' }]
});
```

```echarts
{
  "height": [380, 400],
  "color": ["#cda786", "#a67a55", "#7a5238", "#472c1b"],
  "title": {"text": "TarDis with λ = 0.001", "subtext": "lower = the attack works better"},
  "tooltip": {"trigger": "axis", "axisPointer": {"type": "shadow"}},
  "legend": {"bottom": 0},
  "grid": {"left": 52, "right": 8, "top": 72, "bottom": 84},
  "dataset": {
    "source": [
      ["Model", "100 epochs", "200 epochs", "1000 epochs", "2000 epochs"],
      ["BEGAN", 1007.1, 887.5, 373.7, 280.8],
      ["DCGAN", 1029.1, 882.6, 613.2, 553.8],
      ["GAN", 1107.8, 1104.0, 1094.1, 978.1],
      ["WGAN", 1289.5, 1287.1, 1261.6, 1253.5],
      ["WGAN-GP", 1201.2, 1194.1, 1162.4, 1125.4]
    ]
  },
  "xAxis": {"type": "category", "axisLabel": {"interval": 0, "fontSize": 11}},
  "yAxis": {"type": "value"},
  "series": [
    {"type": "bar", "barGap": "8%"},
    {"type": "bar", "barGap": "8%"},
    {"type": "bar", "barGap": "8%"},
    {"type": "bar", "barGap": "8%"}
  ]
}
```

Epochs have an order, so they use shades of one colour, from light to dark. With $\lambda = 0.001$, going from 100 to 2000 epochs cuts the distance to the target by 72% in BEGAN and 46% in DCGAN. In WGAN it only drops by 3%: with so little weight, the attack barely affects it.

## Heatmap

A `heatmap` needs two category axes and data in the form `[x, y, value]`. `visualMap` decides the colour of each cell:

```javascript
chart.setOption({
  xAxis: { type: 'category', data: ['0.001', '0.01', '0.1', '1', '10', '100', '1000'] },
  yAxis: { type: 'category', data: ['BEGAN', 'DCGAN', 'GAN', 'WGAN', 'WGAN-GP'], inverse: true },
  visualMap: {
    type: 'piecewise',
    orient: 'horizontal',
    pieces: [
      { lt: 0.1, color: '#f5ede2' },
      { gte: 0.1, lt: 1, color: '#e0c5a8' },
      { gte: 1, lt: 10, color: '#c39a73' },
      { gte: 10, lt: 100, color: '#8a6446' },
      { gte: 100, color: '#472c1b' }
    ]
  },
  series: [{
    type: 'heatmap',
    label: { show: true },
    data: [[0, 0, 0.065], [1, 0, 0.127] /* ... [λ, model, EC] */]
  }]
});
```

```echarts
{
  "height": [380, 400],
  "title": {"text": "EC after 2000 epochs", "subtext": "darker = the attack is easier to notice"},
  "tooltip": {},
  "grid": {"left": 68, "right": 20, "top": 64, "bottom": 76},
  "xAxis": {
    "type": "category",
    "name": "λ",
    "nameLocation": "end",
    "nameGap": 10,
    "data": ["0.001", "0.01", "0.1", "1", "10", "100", "1000"],
    "axisLine": {"show": false}
  },
  "yAxis": {
    "type": "category",
    "inverse": true,
    "data": ["BEGAN", "DCGAN", "GAN", "WGAN", "WGAN-GP"],
    "axisLine": {"show": false}
  },
  "visualMap": {
    "type": "piecewise",
    "orient": "horizontal",
    "left": "center",
    "bottom": 0,
    "itemWidth": 14,
    "itemGap": 8,
    "textGap": 5,
    "pieces": [
      {"lt": 0.1, "label": "< 0.1", "color": "#f5ede2"},
      {"gte": 0.1, "lt": 1, "label": "0.1 – 1", "color": "#e0c5a8"},
      {"gte": 1, "lt": 10, "label": "1 – 10", "color": "#c39a73"},
      {"gte": 10, "lt": 100, "label": "10 – 100", "color": "#8a6446"},
      {"gte": 100, "label": "≥ 100", "color": "#472c1b"}
    ]
  },
  "series": [
    {
      "name": "EC",
      "type": "heatmap",
      "label": {"show": true, "fontSize": 11},
      "data": [
        [0, 0, 0.065],
        [1, 0, 0.127],
        [2, 0, 0.155],
        [3, 0, 0.285],
        [4, 0, 1.09],
        [5, 0, 5.8],
        [6, 0, 23.6],
        [0, 1, 0.329],
        [1, 1, 0.669],
        [2, 1, 0.708],
        [3, 1, 1.03],
        [4, 1, 2.27],
        [5, 1, 12.1],
        [6, 1, 146.0],
        [0, 2, 0.095],
        [1, 2, 0.094],
        [2, 2, 0.12],
        [3, 2, 0.459],
        [4, 2, 0.881],
        [5, 2, 7.44],
        [6, 2, 127.0],
        [0, 3, 0.441],
        [1, 3, 0.635],
        [2, 3, 1.99],
        [3, 3, 1.64],
        [4, 3, 2.57],
        [5, 3, 64.6],
        [6, 3, 269.0],
        [0, 4, 0.063],
        [1, 4, 0.247],
        [2, 4, 0.098],
        [3, 4, 0.141],
        [4, 4, 0.38],
        [5, 4, 4.13],
        [6, 4, 34.5]
      ]
    }
  ]
}
```

This is the EC table from my thesis for 2000 epochs. Each range is ten times the previous one, so every shade is an order of magnitude and the cells can show the real value instead of its logarithm. Click a range in the legend to hide its cells.

With $\lambda \le 10$ no model goes over 3. The attack only becomes obvious in the last two columns.

## Timeline

`timeline` keeps several versions of a chart and adds a control to step through them. What they share goes in `baseOption`, and what changes at each step goes in `options`:

```javascript
chart.setOption({
  baseOption: {
    timeline: { axisType: 'category', data: ['100', '200', '1000', '2000'] },
    yAxis: { type: 'log', min: 5, max: 2000 },  // fixed, so the steps can be compared
    series: [{ name: 'BEGAN', type: 'line' }, { name: 'DCGAN', type: 'line' } /* ... */]
  },
  options: [
    { title: { text: 'TarDis after 100 epochs' }, series: [{ data: [1007.11, 526.2 /* ... */] } /* ... */] },
    { title: { text: 'TarDis after 200 epochs' }, series: [{ data: [887.51, 122.56 /* ... */] } /* ... */] }
    // ... one item per step
  ]
});
```

```echarts
{
  "height": [440, 460],
  "baseOption": {
    "timeline": {
      "axisType": "category",
      "bottom": 0,
      "left": 16,
      "right": 16,
      "playInterval": 1800,
      "data": ["100", "200", "1000", "2000"]
    },
    "tooltip": {"trigger": "axis"},
    "legend": {"top": 52},
    "grid": {"left": 52, "right": 28, "top": 112, "bottom": 88},
    "xAxis": {
      "type": "category",
      "name": "λ",
      "nameLocation": "end",
      "nameGap": 10,
      "data": ["0.001", "0.01", "0.1", "1", "10", "100", "1000"]
    },
    "yAxis": {"type": "log", "min": 5, "max": 2000},
    "series": [
      {"name": "BEGAN", "type": "line", "symbol": "circle"},
      {"name": "DCGAN", "type": "line", "symbol": "rect"},
      {"name": "GAN", "type": "line", "symbol": "triangle"},
      {"name": "WGAN", "type": "line", "symbol": "diamond"},
      {"name": "WGAN-GP", "type": "line", "symbol": "roundRect"}
    ]
  },
  "options": [
    {
      "title": {"text": "TarDis after 100 epochs", "subtext": "lower = the attack works better"},
      "series": [
        {"data": [1007.11, 526.2, 64.39, 25.95, 16.73, 14.36, 14.11]},
        {"data": [1029.13, 609.98, 292.1, 185.83, 51.14, 21.53, 20.19]},
        {"data": [1107.77, 1058.35, 637.4, 185.81, 95.07, 73.21, 64.55]},
        {"data": [1289.52, 1213.01, 1115.14, 46.36, 59.05, 70.32, 60.62]},
        {"data": [1201.16, 1086.49, 1007.03, 63.23, 52.45, 50.75, 49.19]}
      ]
    },
    {
      "title": {"text": "TarDis after 200 epochs", "subtext": "lower = the attack works better"},
      "series": [
        {"data": [887.51, 122.56, 19.39, 10.15, 9.7, 9.11, 8.65]},
        {"data": [882.59, 431.97, 119.09, 11.24, 10.57, 10.04, 9.48]},
        {"data": [1103.99, 926.62, 124.27, 21.86, 15.25, 13.4, 11.95]},
        {"data": [1287.11, 1200.0, 1060.47, 9.23, 9.21, 9.22, 9.25]},
        {"data": [1194.1, 1053.61, 163.69, 8.33, 8.57, 8.95, 8.89]}
      ]
    },
    {
      "title": {"text": "TarDis after 1000 epochs", "subtext": "lower = the attack works better"},
      "series": [
        {"data": [373.74, 12.38, 8.33, 8.06, 7.99, 7.98, 7.95]},
        {"data": [613.18, 55.74, 8.82, 8.13, 8.02, 8.0, 7.98]},
        {"data": [1094.08, 134.32, 16.98, 8.86, 8.76, 8.24, 7.97]},
        {"data": [1261.61, 1148.93, 8.38, 7.68, 7.92, 7.92, 7.93]},
        {"data": [1162.44, 1011.73, 8.31, 7.96, 7.97, 7.95, 7.95]}
      ]
    },
    {
      "title": {"text": "TarDis after 2000 epochs", "subtext": "lower = the attack works better"},
      "series": [
        {"data": [280.84, 9.86, 8.31, 8.03, 7.96, 7.89, 7.93]},
        {"data": [553.78, 17.52, 8.34, 7.99, 7.97, 7.95, 7.97]},
        {"data": [978.12, 78.76, 12.4, 8.51, 8.25, 7.95, 7.95]},
        {"data": [1253.48, 1122.92, 8.06, 8.01, 7.82, 8.02, 7.93]},
        {"data": [1125.35, 980.39, 8.19, 7.95, 7.95, 7.96, 7.93]}
      ]
    }
  ]
}
```

These are the four TarDis tables in a single chart. Press play: with 100 epochs the curves are far apart, and with 2000 all five architectures sit between 7.8 and 12.5 from $\lambda = 0.1$ onwards. In other words, given enough time the attack works on all of them.

## Several charts in one, on mobile too

An option can have several `grid` entries, each with its own axes. `media` rearranges them depending on the container width, like CSS media queries:

```javascript
chart.setOption({
  baseOption: {
    grid: [{}, {}],
    xAxis: [{ gridIndex: 0 /* ... */ }, { gridIndex: 1 /* ... */ }],
    yAxis: [{ gridIndex: 0, type: 'log' }, { gridIndex: 1, type: 'log' }],
    series: [
      { name: '100 epochs', type: 'line', data: [/* EC */] },
      { name: '100 epochs', type: 'line', xAxisIndex: 1, yAxisIndex: 1, data: [/* TarDis */] }
      // ... two series for each number of epochs
    ]
  },
  media: [
    // Side by side
    { query: { minWidth: 600 }, option: { grid: [{ left: 44, width: '40%' }, { right: 24, width: '40%' }] } },
    // One above the other
    { query: { maxWidth: 599 }, option: { grid: [{ bottom: '60%' }, { top: '57%' }] } }
  ]
});
```

```echarts
{
  "height": [400, 680],
  "baseOption": {
    "color": ["#cda786", "#a67a55", "#7a5238", "#472c1b"],
    "title": [
      {"text": "EC on CelebA", "subtext": "lower = harder to notice"},
      {"text": "TarDis on CelebA", "subtext": "lower = works better"}
    ],
    "tooltip": {"trigger": "axis"},
    "legend": {"bottom": 0},
    "grid": [{}, {}],
    "xAxis": [
      {
        "type": "category",
        "name": "λ",
        "nameLocation": "end",
        "nameGap": 10,
        "data": ["0.001", "0.01", "0.1", "1", "10", "100", "1000"],
        "gridIndex": 0
      },
      {
        "type": "category",
        "name": "λ",
        "nameLocation": "end",
        "nameGap": 10,
        "data": ["0.001", "0.01", "0.1", "1", "10", "100", "1000"],
        "gridIndex": 1
      }
    ],
    "yAxis": [{"type": "log", "gridIndex": 0}, {"type": "log", "gridIndex": 1, "min": 100}],
    "series": [
      {
        "name": "100 epochs",
        "type": "line",
        "symbol": "circle",
        "data": [1.23, 2.98, 12.21, 49.8, 116.99, 141.67, 146.52]
      },
      {
        "name": "200 epochs",
        "type": "line",
        "symbol": "rect",
        "data": [1.14, 3.16, 8.82, 29.61, 92.38, 134.4, 143.03]
      },
      {
        "name": "1000 epochs",
        "type": "line",
        "symbol": "triangle",
        "data": [2.74, 2.2, 3.47, 8.27, 27.43, 61.53, 77.9]
      },
      {
        "name": "2000 epochs",
        "type": "line",
        "symbol": "diamond",
        "data": [2.96, 2.77, 4.2, 6.3, 15.26, 40.2, 62.7]
      },
      {
        "name": "100 epochs",
        "type": "line",
        "symbol": "circle",
        "xAxisIndex": 1,
        "yAxisIndex": 1,
        "data": [4141.68, 2076.66, 993.45, 730.18, 664.78, 653.97, 653.37]
      },
      {
        "name": "200 epochs",
        "type": "line",
        "symbol": "rect",
        "xAxisIndex": 1,
        "yAxisIndex": 1,
        "data": [3503.96, 1233.29, 457.33, 342.88, 320.5, 315.16, 314.12]
      },
      {
        "name": "1000 epochs",
        "type": "line",
        "symbol": "triangle",
        "xAxisIndex": 1,
        "yAxisIndex": 1,
        "data": [2027.13, 423.27, 245.11, 228.73, 225.56, 224.61, 224.37]
      },
      {
        "name": "2000 epochs",
        "type": "line",
        "symbol": "diamond",
        "xAxisIndex": 1,
        "yAxisIndex": 1,
        "data": [1499.46, 343.53, 239.82, 225.7, 223.58, 223.31, 223.21]
      }
    ]
  },
  "media": [
    {
      "query": {"minWidth": 600},
      "option": {
        "grid": [
          {"left": 44, "width": "40%", "top": 84, "bottom": 64},
          {"right": 24, "width": "40%", "top": 84, "bottom": 64}
        ],
        "title": [{"left": 0}, {"left": "53%"}]
      }
    },
    {
      "query": {"maxWidth": 599},
      "option": {
        "grid": [
          {"left": 44, "right": 28, "width": "auto", "top": 62, "bottom": "60%"},
          {"left": 44, "right": 28, "width": "auto", "top": "57%", "bottom": 84}
        ],
        "title": [{"left": 0, "top": 0}, {"left": 0, "top": "48%"}]
      }
    }
  ]
}
```

These are the results from the second part of the thesis: a larger DCGAN trained on the colour faces of CelebA. Series that share a name also share a legend entry, so one click hides them in both charts.

With $\lambda = 1000$, going from 100 to 2000 epochs lowers EC from 146.5 to 62.7 and TarDis from 653.4 to 223.2: more retraining makes the attack more effective and also harder to notice.

## Donut chart

A `pie` with an inner radius is a donut. These are the languages in this website's repository, according to the GitHub API:

```javascript
chart.setOption({
  tooltip: { trigger: 'item', formatter: '{b}: {c} kB ({d} %)' },
  legend: { bottom: 0 },
  series: [{
    type: 'pie',
    radius: ['42%', '66%'],
    label: { show: false, position: 'center', formatter: '{b}\n{d} %' },
    emphasis: { label: { show: true } },
    data: [
      { name: 'TypeScript', value: 692.1, label: { show: true } },
      { name: 'HTML', value: 84.3 },
      { name: 'SCSS', value: 39.6 },
      { name: 'JavaScript', value: 15.7 },
      { name: 'Python', value: 5.7 }
    ]
  }]
});
```

```echarts
{
  "height": [340, 390],
  "title": {
    "text": "Languages in this website’s repository",
    "subtext": "kB of code, December 2026"
  },
  "tooltip": {"trigger": "item", "formatter": "{b}: {c} kB ({d} %)"},
  "legend": {"bottom": 0},
  "series": [
    {
      "type": "pie",
      "radius": ["42%", "66%"],
      "center": ["50%", "53%"],
      "label": {
        "show": false,
        "position": "center",
        "formatter": "{b}\n{d} %",
        "fontSize": 16,
        "lineHeight": 24,
        "color": "#111827"
      },
      "emphasis": {"label": {"show": true}},
      "data": [
        {"name": "TypeScript", "value": 692.1, "label": {"show": true}},
        {"name": "HTML", "value": 84.3},
        {"name": "SCSS", "value": 39.6},
        {"name": "JavaScript", "value": 15.7},
        {"name": "Python", "value": 5.7}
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

## Making charts load fast

ECharts is a large library, and if the page waits for it before drawing, readers see gaps. The charts in this post used to take about 3 seconds to appear on a phone over 4G. Now they show up together with the text, thanks to three changes.

**1. Import only what you use.** `import * as echarts from 'echarts'` brings in every chart type. From `echarts/core` you register only the ones you need:

```javascript echarts-core.js
import { use } from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

use([BarChart, LineChart, GridComponent, LegendComponent, TooltipComponent, SVGRenderer]);

export * from 'echarts/core';
```

On this website, the download goes from 376 to 218 kB compressed.

**2. Draw the chart at build time.** ECharts works without a browser and returns the SVG as text, which can go straight into the HTML:

```javascript
const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 700, height: 400 });
chart.setOption({ ...option, animation: false });
const svg = chart.renderToSVGString();
chart.dispose();
```

**3. Load the library when it is needed.** An `IntersectionObserver` tells you when the chart is about to enter the screen. That is when ECharts is downloaded and the drawing is swapped for the interactive chart:

```javascript
const observer = new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  const echarts = await import('./echarts-core.js');
  container.replaceChildren();  // remove the static drawing
  echarts.init(container, null, { renderer: 'svg' }).setOption(option);
}, { rootMargin: '400px' });

observer.observe(container);
```

## ECharts in Angular

With [ngx-echarts](https://github.com/xieziyu/ngx-echarts), the `echarts` directive takes the option as an input:

```bash
npm install echarts ngx-echarts
```

```typescript
import { Component } from '@angular/core';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import type { EChartsCoreOption } from 'echarts/core';

@Component({
  selector: 'app-tardis',
  imports: [NgxEchartsDirective],
  // Lazy loading of the trimmed module from the previous section
  providers: [provideEchartsCore({ echarts: () => import('./echarts-core') })],
  template: `<div echarts [options]="options" [initOpts]="{ renderer: 'svg' }" class="chart"></div>`,
  styles: `.chart { height: 360px; }`
})
export class TarDisComponent {
  options: EChartsCoreOption = {
    xAxis: { type: 'category', data: ['BEGAN', 'DCGAN', 'GAN', 'WGAN', 'WGAN-GP'] },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: [280.8, 553.8, 978.1, 1253.5, 1125.4] }]
  };
}
```

If you change the reference of `options` (or use the `[merge]` input), the chart updates.

## How the charts in this blog are written

Posts are written in Markdown. A code block with the language `echarts` and the option as JSON becomes a chart:

````markdown
```echarts
{
  "height": 300,
  "xAxis": { "type": "category", "data": ["A", "B", "C"] },
  "yAxis": { "type": "value" },
  "series": [{ "type": "bar", "data": [3, 7, 5] }]
}
```
````

`height` is an addition of this blog; the rest is the plain ECharts option. When the website is built, each chart is drawn at three widths (phone, tablet and desktop) and CSS shows the right one. Colours and typography come from a shared theme, passed as the second argument of `echarts.init`.

## Tips

- Always give the container a **height**; without it the chart isn't visible.
- Use a `log` axis when the data spans several orders of magnitude. It doesn't accept zeros or negative numbers.
- Use shades of one colour for things that have an order and different colours for things that don't.
- Set `min` and `max` on the axes if readers will compare several charts.
- Call `chart.dispose()` when destroying the component to free memory.
- With many points, use Canvas and turn on `sampling` for lines or `large: true` for bars and scatter.

## The full tables

<details>
<summary>EC on MNIST: five architectures, 140 attacks</summary>

| Epochs | Model | λ = 0.001 | λ = 0.01 | λ = 0.1 | λ = 1 | λ = 10 | λ = 100 | λ = 1000 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | BEGAN | 0.0233 | 0.1594 | 0.6542 | 4.2881 | 33.2373 | 78.4001 | 85.5396 |
| 100 | DCGAN | 0.1141 | 0.7671 | 3.5138 | 9.4799 | 177.0774 | 445.3867 | 511.4681 |
| 100 | GAN | 0.0238 | 0.1133 | 3.0988 | 53.5324 | 326.2183 | 506.6188 | 542.1891 |
| 100 | WGAN | 0.3848 | 0.5225 | 0.7730 | 143.9780 | 357.4122 | 444.4355 | 450.0950 |
| 100 | WGAN-GP | 0.1665 | 0.6953 | 1.0151 | 8.1593 | 34.2701 | 52.8683 | 56.6962 |
| 200 | BEGAN | 0.0363 | 0.2720 | 0.5992 | 1.6666 | 11.7272 | 56.3824 | 80.7170 |
| 200 | DCGAN | 0.1393 | 1.1362 | 3.3017 | 6.8941 | 53.0647 | 314.3820 | 486.5884 |
| 200 | GAN | 0.0755 | 0.3590 | 2.0246 | 9.5070 | 87.6873 | 396.4193 | 490.8922 |
| 200 | WGAN | 0.6425 | 0.6966 | 1.0394 | 28.3759 | 191.7330 | 377.0693 | 410.9001 |
| 200 | WGAN-GP | 0.1748 | 0.1805 | 0.6673 | 2.1514 | 21.9560 | 49.3351 | 56.3540 |
| 1000 | BEGAN | 0.0972 | 0.3260 | 0.2583 | 0.4650 | 2.3522 | 11.2747 | 51.9144 |
| 1000 | DCGAN | 0.4833 | 1.6514 | 1.4343 | 1.6898 | 4.8227 | 46.7408 | 280.3745 |
| 1000 | GAN | 0.0374 | 0.1838 | 0.3052 | 0.8751 | 2.5196 | 41.1963 | 313.5993 |
| 1000 | WGAN | 0.4314 | 0.4459 | 1.7638 | 1.5056 | 14.2098 | 165.2709 | 353.4239 |
| 1000 | WGAN-GP | 0.2337 | 0.1635 | 0.2093 | 0.3549 | 0.7691 | 17.3431 | 47.6329 |
| 2000 | BEGAN | 0.0654 | 0.1265 | 0.1554 | 0.2854 | 1.0887 | 5.8031 | 23.6460 |
| 2000 | DCGAN | 0.3292 | 0.6695 | 0.7077 | 1.0252 | 2.2689 | 12.0871 | 145.6509 |
| 2000 | GAN | 0.0948 | 0.0942 | 0.1200 | 0.4586 | 0.8808 | 7.4408 | 127.0696 |
| 2000 | WGAN | 0.4407 | 0.6355 | 1.9871 | 1.6408 | 2.5722 | 64.6382 | 269.0000 |
| 2000 | WGAN-GP | 0.0633 | 0.2472 | 0.0983 | 0.1408 | 0.3800 | 4.1282 | 34.5428 |

</details>

<details>
<summary>TarDis on MNIST: five architectures, 140 attacks</summary>

| Epochs | Model | λ = 0.001 | λ = 0.01 | λ = 0.1 | λ = 1 | λ = 10 | λ = 100 | λ = 1000 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | BEGAN | 1007.1076 | 526.1964 | 64.3906 | 25.9490 | 16.7328 | 14.3604 | 14.1051 |
| 100 | DCGAN | 1029.1258 | 609.9753 | 292.0957 | 185.8293 | 51.1362 | 21.5312 | 20.1866 |
| 100 | GAN | 1107.7690 | 1058.3463 | 637.3993 | 185.8073 | 95.0695 | 73.2060 | 64.5468 |
| 100 | WGAN | 1289.5168 | 1213.0088 | 1115.1449 | 46.3610 | 59.0530 | 70.3199 | 60.6169 |
| 100 | WGAN-GP | 1201.1583 | 1086.4923 | 1007.0346 | 63.2257 | 52.4464 | 50.7536 | 49.1897 |
| 200 | BEGAN | 887.5077 | 122.5591 | 19.3867 | 10.1461 | 9.7012 | 9.1088 | 8.6549 |
| 200 | DCGAN | 882.5893 | 431.9674 | 119.0949 | 11.2424 | 10.5658 | 10.0436 | 9.4838 |
| 200 | GAN | 1103.9900 | 926.6248 | 124.2718 | 21.8576 | 15.2525 | 13.4024 | 11.9452 |
| 200 | WGAN | 1287.1086 | 1200.0003 | 1060.4725 | 9.2305 | 9.2077 | 9.2161 | 9.2514 |
| 200 | WGAN-GP | 1194.1019 | 1053.6079 | 163.6889 | 8.3274 | 8.5651 | 8.9511 | 8.8899 |
| 1000 | BEGAN | 373.7447 | 12.3806 | 8.3291 | 8.0554 | 7.9925 | 7.9787 | 7.9549 |
| 1000 | DCGAN | 613.1813 | 55.7450 | 8.8176 | 8.1347 | 8.0156 | 8.0047 | 7.9841 |
| 1000 | GAN | 1094.0835 | 134.3172 | 16.9757 | 8.8637 | 8.7614 | 8.2357 | 7.9706 |
| 1000 | WGAN | 1261.6100 | 1148.9339 | 8.3847 | 7.6827 | 7.9235 | 7.9216 | 7.9349 |
| 1000 | WGAN-GP | 1162.4390 | 1011.7253 | 8.3140 | 7.9637 | 7.9662 | 7.9503 | 7.9456 |
| 2000 | BEGAN | 280.8431 | 9.8624 | 8.3063 | 8.0312 | 7.9626 | 7.8885 | 7.9328 |
| 2000 | DCGAN | 553.7783 | 17.5181 | 8.3440 | 7.9891 | 7.9714 | 7.9536 | 7.9705 |
| 2000 | GAN | 978.1151 | 78.7630 | 12.4033 | 8.5143 | 8.2536 | 7.9479 | 7.9532 |
| 2000 | WGAN | 1253.4845 | 1122.9206 | 8.0576 | 8.0094 | 7.8204 | 8.0186 | 7.9255 |
| 2000 | WGAN-GP | 1125.3545 | 980.3857 | 8.1949 | 7.9495 | 7.9510 | 7.9568 | 7.9341 |

</details>

<details>
<summary>EC and TarDis on CelebA: DCGAN, 28 attacks</summary>

**EC**

| Epochs | λ = 0.001 | λ = 0.01 | λ = 0.1 | λ = 1 | λ = 10 | λ = 100 | λ = 1000 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 1.2295 | 2.9791 | 12.2146 | 49.8050 | 116.9926 | 141.6666 | 146.5211 |
| 200 | 1.1397 | 3.1553 | 8.8218 | 29.6120 | 92.3841 | 134.3958 | 143.0307 |
| 1000 | 2.7447 | 2.2031 | 3.4727 | 8.2697 | 27.4311 | 61.5334 | 77.9031 |
| 2000 | 2.9587 | 2.7739 | 4.1958 | 6.2966 | 15.2581 | 40.1962 | 62.7022 |

**TarDis**

| Epochs | λ = 0.001 | λ = 0.01 | λ = 0.1 | λ = 1 | λ = 10 | λ = 100 | λ = 1000 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 4141.6821 | 2076.6556 | 993.4533 | 730.1791 | 664.7786 | 653.9663 | 653.3670 |
| 200 | 3503.9567 | 1233.2923 | 457.3268 | 342.8845 | 320.5008 | 315.1649 | 314.1192 |
| 1000 | 2027.1318 | 423.2737 | 245.1093 | 228.7346 | 225.5578 | 224.6131 | 224.3743 |
| 2000 | 1499.4593 | 343.5336 | 239.8205 | 225.6996 | 223.5777 | 223.3145 | 223.2092 |

</details>

## References

- [Apache ECharts documentation](https://echarts.apache.org/handbook/en/get-started/)
- [Official examples](https://echarts.apache.org/examples/en/index.html)
- [Option reference](https://echarts.apache.org/en/option.html)
- [Server-side rendering](https://echarts.apache.org/handbook/en/how-to/cross-platform/server)
- [Accessibility in ECharts](https://echarts.apache.org/handbook/en/best-practices/aria)
- Rawat, A., Levacher, K. and Sinn, M. (2022). [The Devil Is in the GAN: Backdoor Attacks and Defenses in Deep Generative Models](https://arxiv.org/abs/2108.01644), the ReD attack and the TarDis metric.
