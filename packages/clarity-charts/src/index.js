// @clarity-js/charts — charts for Clarity, with Chart.js's configuration and API.
//
//   import { Chart } from '@clarity-js/charts'
//   new Chart(el, { type: 'line', data, options })            // as in Chart.js
//   <Chart type="line" data={ data } options={ options } />   // in markup, bound to state
//
// Every type of Chart.js (line, bar, radar, pie, doughnut, polarArea, bubble, scatter, mixed), its
// axes (category, linear, logarithmic, time, timeseries, radialLinear), its plugins (title,
// subtitle, legend, tooltip, filler, decimation, colors) and its API (update, destroy, resize,
// toBase64Image, getElementsAtEventForMode, setActiveElements, hide/show …), drawn as SVG by
// default (accessible, server-drawn, CSP-safe) or on a canvas. And what Highcharts and ApexCharts
// have beyond it: forty more types (candlesticks, box plots, heatmaps, treemaps, sankeys, gauges, maps,
// 3D columns, pies, scatters and surfaces, networks, organization charts, Venn diagrams, parallel
// coordinates, Gantt charts …), annotations, data labels, zoom and pan, a navigator, drilldown, themes,
// gradients, sound, and their own configuration read as they write it (Highcharts.chart(), new ApexCharts()).

import { Chart as Core, defaults, merge, renderToSVG, describe, EASING, VERSION } from './core.js';
import { installMore } from './full.js';
installMore();
import { ChartView } from './components.js';

/**
 * `new Chart(el, config)` makes a chart (Chart.js's way); `<Chart … />` in markup is the component.
 * One name for both, as a Chart.js user expects to write it.
 */
function Chart(item, config) {
  if (!new.target) return ChartView(item);
  return new Core(item, config);
}
Chart.prototype = Core.prototype;
for (const k of ['defaults', 'overrides', 'instances', 'version', 'registry', 'register', 'unregister', 'getChart', 'registerTheme', 'themes', 'palettes']) Object.defineProperty(Chart, k, { get: () => (typeof Core[k] === 'function' ? Core[k].bind(Core) : Core[k]), enumerable: true });

export { Chart, ChartView, defaults, merge, renderToSVG, describe, EASING as easing, VERSION };
export { LineChart, AreaChart, BarChart, ScatterChart, PieChart, Histogram, Sparkline } from './components.js';
export { Axis, RadialAxis, formatTime } from './axes.js';
export { CONTROLLERS, pathThrough, pointShape, barPath } from './controllers.js';
export { BUILT_IN_PLUGINS, Title, SubTitle, Legend, Tooltip, Filler, Decimation, Colors, PALETTE, lttb, minMax, generateLabels } from './plugins.js';
export { MORE_TYPES, colorScaleOf } from './types.js';
export { MAP_TYPES, PROJECTIONS, orthographic, featuresOf } from './maps.js';
export { DEPTH_TYPES } from './depth.js';
export { GRAPH_TYPES, forceLayout, treeLayout, vennLayout, overlap as circleOverlap } from './graphs.js';
export { MORE_PLUGINS, Annotation, DataLabels, Zoom, Measure, Crosshair, Navigator, RangeSelector, Brush, Toolbar, Drilldown, DataGrouping, ColorAxisLegend, measureBetween, rangeOf } from './features.js';
export { THEMES, PALETTES, registerTheme, resolveTheme, monochrome } from './themes.js';
export { isPaint, normalizePaint, cssPaint, mix, shade, withAlpha, luminance, contrastOn, parseColor } from './fills.js';
export { quantile, boxStats, density, heikinAshi, sma, ema, wma, bollinger, macd, rsi, momentum, squarify, treeOf, sankeyLayout, cloudLayout, parliamentSeats, groupPoints } from './layouts.js';
export { Highcharts, ApexCharts, fromHighcharts, fromApex } from './compat.js';
export { installMore };
export { svgPainter, canvasPainter, stringPainter, measureText } from './painter.js';
export { linear, log, band, time, niceStep } from './scale.js';
export { linePath, areaPath, arcPath, stack, extent, bins, decimate } from './shape.js';
export { formatNumber, formatDate, formatFull } from './format.js';
/** Chart.js's tree-shaking registrables, for code that registers them: they are always registered here. */
export const registerables = [];
