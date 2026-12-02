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

- **Types:** line, bar, radar, pie, doughnut, polarArea, bubble, scatter, and mixed charts (`type` per dataset).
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
