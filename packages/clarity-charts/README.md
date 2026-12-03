# @clarity-js/charts

Charts for [Clarity.js](https://clarity-js.com) with Chart.js's configuration and API. Code written for
Chart.js 4 runs with the import changed; in markup, the same configuration is state.

```js
import { Chart } from '@clarity-js/charts'

const chart = new Chart(document.getElementById('sales'), {
  type: 'bar',
  data: { labels: ['Mon', 'Tue', 'Wed'], datasets: [{ label: 'Visits', data: [12, 19, 3] }] },
  options: { plugins: { title: { display: true, text: 'This week' } }, scales: { y: { beginAtZero: true } } },
})
chart.data.datasets[0].data.push(7)
chart.update()
```

```clarity
import { Chart, LineChart } from '@clarity-js/charts'

component Sales() {
  state visits = [12, 19, 3]
  render {
    <Chart type="bar" data={ { labels: ["Mon", "Tue", "Wed"], datasets: [{ label: "Visits", data: visits }] } } />
    <LineChart data={ months } x="month" y={ ["sales", "costs"] } curve="monotone" title="Sales and costs" />
  }
}
```

## What it has

- **Types:** line, bar, radar, pie, doughnut, polarArea, bubble, scatter, and mixed charts (`type` per dataset); and thirty more (below).
- **Data:** numbers with labels, `{ x, y }`, `{ x, y, r }`, `[low, high]` floating bars, objects read through `parsing`, `null` gaps.
- **Axes:** category, linear, logarithmic, time, timeseries, radialLinear; several axes by id (`yAxisID`), `position`, `min`, `max`, `suggestedMin/Max`, `beginAtZero`, `grace`, `reverse`, `stacked` (and `'single'`), `offset`, `grid`, `border`, `ticks` (`callback`, `stepSize`, `maxTicksLimit`, `precision`, `autoSkip`, `maxRotation`), `title`, `time.unit`, `time.displayFormats`, `time.tooltipFormat`, `angleLines`, `pointLabels`, `startAngle`.
- **Lines:** `tension`, `cubicInterpolationMode: 'monotone'`, `stepped`, `spanGaps`, `showLine`, `borderDash`, `segment` styles, every `pointStyle`, `fill` to `'origin'`, `'start'`, `'end'`, `'stack'`, another dataset (`'-1'`, `2`) or `{ value }`; `above` / `below` colours for a fill to a level.
- **Bars:** grouped, stacked by `stack`, horizontal (`indexAxis: 'y'`), `barPercentage`, `categoryPercentage`, `barThickness`, `maxBarThickness`, `minBarLength`, `borderRadius`, `base`.
- **Slices:** `cutout`, `radius`, `rotation`, `circumference` (half rings), `offset`, `hoverOffset`, `spacing`, rings for several datasets with `weight`.
- **Plugins:** title, subtitle, legend (click to hide, `generateLabels`, `filter`, `sort`, `usePointStyle`), tooltip (`mode`, `intersect`, `position`, every callback, `external`), filler, decimation (`lttb`, `min-max`), colors; your own with every hook, through `Chart.register()` or `config.plugins`.
- **Interaction:** modes `point`, `nearest`, `index`, `dataset`, `x`, `y`, with `intersect` and `axis`; `onClick`, `onHover`, `events`.
- **Animation:** `duration`, `easing` (Chart.js's thirty names), `delay` (a number or a function), `loop`, `onProgress`, `onComplete`, `animateRotate`, `animateScale`; on Clarity's shared clock, so `clock.pause()` and `clock.step()` hold and step it in a test.
- **API:** `update(mode)`, `render`, `stop`, `reset`, `resize`, `clear`, `destroy`, `toBase64Image`, `getElementsAtEventForMode`, `getActiveElements`, `setActiveElements`, `getDatasetMeta` (with `meta.data`), `isDatasetVisible`, `setDatasetVisibility`, `toggleDataVisibility`, `getDataVisibility`, `hide`, `show`, `isPointInArea`, `chart.tooltip.setActiveElements`; `Chart.defaults`, `Chart.register`, `Chart.getChart`, `Chart.instances`.
- **Options:** scriptable (a function of the context) and indexable (an array per point), as in Chart.js; dataset options at the root of `options`, in `options.datasets[type]`, or in `options.elements`.

## Beyond Chart.js: what Highcharts and ApexCharts have (1.1)

Each type is a dataset `type`, under the names those libraries give it, and mixes with the others.

```js
new Chart(el, { type: 'candlestick', data: { datasets: [
  { label: 'Price', data: days },                        // { x, o, h, l, c }, { x, open, … }, [x, o, h, l, c] or { x, y: [o, h, l, c] }
  { type: 'sma', linkedTo: 0, period: 20 },              // indicators read the dataset they are linked to
  { type: 'bar', label: 'Volume', data: volume, yAxisID: 'volume' },
] }, options: {
  scales: { y: { stack: 'panes', stackWeight: 3 }, volume: { stack: 'panes', stackWeight: 1 } },   // prices above volume
  plugins: { navigator: { enabled: true }, rangeSelector: { enabled: true }, toolbar: { display: true },
             zoom: { zoom: { drag: { enabled: true }, mode: 'x' }, pan: { enabled: true, modifierKey: 'shift' } }, crosshair: { enabled: true } },
} })
```

- **Finance:** `candlestick`, `hollowcandlestick`, `heikinashi`, `ohlc`, `hlc` (colours by `upColor`, `downColor`), on a
  `timeseries` axis that leaves out the days with no trading; indicators `sma`, `ema`, `wma`, `bollinger`, `macd`, `rsi`,
  `momentum` (`linkedTo`, `period` or Highcharts's `params`).
- **Statistics and ranges:** `boxplot` (numbers, or `{ min, q1, median, q3, max }`, or five with `summary: true`), `violin`,
  `areaRange`, `errorBar` (`linkedTo` a bar dataset), `dumbbell`, `lollipop`, `bullet` (`target`, `ranges`).
- **Trees, flows and grids:** `treemap` and `sunburst` (rows `{ id, parent, name, value }`), `sankey` (`{ from, to, flow }`),
  `funnel`, `pyramid`, `waterfall` (`{ isSum: true }`, `{ isIntermediateSum: true }`), `heatmap` (`{ x, y, v }`, `[x, y, v]`
  or a dataset per row) on `options.colorAxis`, `timeline` (`xrange` `{ x, x2, y }`, `rangeBar` `{ x, y: [start, end] }`).
- **Dials and the rest:** `gauge` (`min`, `max`, `startAngle`, `endAngle`, `bands`), `solidgauge` (`stops`), `radialBar`,
  `wordcloud`, `item` (a parliament, or `layout: 'grid'`), `streamgraph`.
- **Maps:** `map` (`choropleth`) of `@clarity-js/charts/maps/world` (countries by ISO code, ISO-3 code or name),
  `@clarity-js/charts/maps/turkey` (81 provinces by code, plate or name) or GeoJSON of your own (`joinBy` one of its
  properties); on `options.colorAxis`, with `nullColor` and `labels`; projections `equalEarth`, `naturalEarth`, `mercator`,
  `equirectangular` and `orthographic` (a globe: `rotate`, and a drag turns it); `mapbubble` and `mappoint` by country or
  `{ lon, lat }`; zoom and pan as on any chart. The maps are made from [Natural Earth](https://www.naturalearthdata.com)
  (public domain) by `scripts/build-chart-maps.mjs`.
- **3D:** `column3d` and `bar3d` (`options.chart3d: { alpha, beta, depth }`; `grouped: false` puts datasets in rows, one
  behind another), `pie3d` and `doughnut3d` (a slice pulled out by `offset` or `sliced`), `scatter3d` (`{ x, y, z }`,
  `chart3d.axes` with `min`, `max`, `title`) and `surface` (a grid of values, coloured on the colour axis; `wireframe: false` leaves out its lines);
  dragging turns them (`plugins.rotate3d`).
- **Networks, trees and sets:** `network` (`networkgraph`: `[from, to]` links and `nodes`, laid out by forces the same way
  each time; a node can be dragged), `organization` (rows `{ id, parent, name, title }`, or `[from, to]` with `nodes`;
  `inverted: true` goes across), `treegraph`, `venn` (`{ sets: ['A', 'B'], value }`; a region is found under the pointer),
  `parallel` (`parallelCoordinates`: the labels are the dimensions, a row is an array or an object, words make an axis of
  their own; `options.parallelAxes` for `min`, `max`, `reversed`).
- **Gantt:** `gantt` (a timeline) with `id`, `dependency` (one task or several) drawn as arrows, `milestone: true` as a
  diamond, and `completed` (or `{ amount }`).
- **Stacking:** `stacked: 'percent'` (`'100%'`), `'expand'` and `'stream'`; axes in a stack with `stack` and `stackWeight`.
- **Around a chart (plugins):** `annotation` (line, box, ellipse, point, label, polygon) and an axis's `plotBands` and
  `plotLines`; `datalabels` (anchor, align, offset, formatter, contrast colour, `display: 'auto'` leaves out overlaps);
  `zoom` (drag, wheel, pinch; pan with a modifier; limits) with `chart.zoom()`, `chart.pan()`, `chart.resetZoom()`;
  `measure` (a ruler); `crosshair`; `options.group` (charts that hover and zoom together); `navigator`; `rangeSelector`;
  `brush` (a small chart that sets another's range, by `options.id`); `toolbar` (zoom, pan, reset, PNG, SVG, CSV);
  `options.drilldown` (Highcharts's series by id; `chart.drillUp()`); `dataGrouping`; the colour axis's legend.
- **Looks:** `theme: 'light' | 'dark' | 'auto'` or one of your own with `Chart.registerTheme()`; palettes; gradients and
  patterns wherever a colour goes (`{ type: 'linear', angle, stops }`, Highcharts's `{ linearGradient, stops }`,
  `{ pattern: 'diagonal' }`); `responsive` rules in Highcharts's (`{ rules }`) or ApexCharts's (`[{ breakpoint }]`) form;
  `sparkline: true`.
- **API:** `addPoint(dataset, point, { shift, maxPoints })` and `appendData()` (the marks slide along); `saveView()` and
  `restoreView(token)`; `toCSV()`, `toSVG()`, `download('png' | 'svg' | 'csv')`; `sonify()` (the data as notes, each point
  shown as it sounds); `setView()`, `getView()`, `getZoomLevel()`.
- **Lighter:** `import { Chart } from '@clarity-js/charts/lite'` is Chart.js's eight types and plugins alone, about
  40 kB gzipped against 102 kB for the whole. The maps are imported on their own: the world is 31 kB, Turkey 19 kB.
- **Their configuration, as they write it:** `Highcharts.chart(el, options)`, `Highcharts.stockChart()`,
  `Highcharts.mapChart()`, `Highcharts.ganttChart()` and `new ApexCharts(el, options).render()` translate the common
  options (types, axes, series, stacking, tooltips, legends, plot bands, drilldown, colour axes, exporting, zooming,
  themes, annotations, responsive rules, `options3d`, `parallelCoordinates`, a map's `joinBy`) and return handles with
  their usual methods; `fromHighcharts()` and `fromApex()` give the configuration itself.

## What Clarity adds

- **SVG by default.** Every mark is an element: the chart is a picture a screen reader can name (a
  sentence on what it shows: where each series starts, ends, peaks and dips), with a table of its numbers
  and legend buttons for the keyboard. The arrows, Home, End and Enter move along the points.
  `renderer: 'canvas'` (or a `<canvas>` given to `new Chart`) draws on a canvas, with `chart.ctx` for
  plugins that draw.
- **A strict Content-Security-Policy.** No inline styles in markup, no HTML strings: styles are set through
  the CSSOM.
- **Drawn on a server.** `renderToSVG(config, { width, height })` returns the chart as an SVG string, for
  server rendering, e-mail and files.
- **Less motion.** When the reader asks for less motion, charts appear without animating.

## What is different

- Dates are formatted by a small built-in formatter, in UTC (`time.displayFormats` take patterns such as
  `'MMM d, yyyy'`); Chart.js's date adapters (date-fns, Luxon, Moment) are not used.
- `toBase64Image()` on an SVG chart returns an SVG data URL; `await chart.toImage()` returns a PNG.
- Not yet: per-property `animations` and `transitions`, custom interaction modes and tooltip positioners,
  right-to-left legends and tooltips, images as point styles, and `borderRadius` on slices.
- Not here from Highcharts: 3D areas, funnels and cylinders; its map collections in TopoJSON (GeoJSON is read) and map
  navigation buttons; the Gantt chart's grid of columns and rows that fold; vector and wind barbs, dependency wheels and
  arc diagrams, packed bubbles, bell curves, Pareto, pictorial and variwide series, the event timeline; its format
  strings beyond `{point.y}`, `{point.name}`, `{series.name}`. The Boost module's WebGL is `renderer: 'canvas'` here.
- A category axis that stands up lists its labels from the top down, as Chart.js does (1.1; 1.0 went from the bottom up).
