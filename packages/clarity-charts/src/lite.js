// @clarity-js/charts/lite — Chart.js's configuration and API alone: its eight types, its axes and plugins, without
// what the full package adds (the types and plugins of Highcharts and ApexCharts). A third of the size.
//
//   import { Chart } from '@clarity-js/charts/lite'
//   new Chart(el, { type: 'line', data, options })            // as in Chart.js
//   <Chart type="line" data={ data } options={ options } />   // in markup, bound to state
//
// Every type of Chart.js (line, bar, radar, pie, doughnut, polarArea, bubble, scatter, mixed), its
// axes (category, linear, logarithmic, time, timeseries, radialLinear), its plugins (title,
// subtitle, legend, tooltip, filler, decimation, colors) and its API (update, destroy, resize,
// toBase64Image, getElementsAtEventForMode, setActiveElements, hide/show …), drawn as SVG by
// default (accessible, server-drawn, CSP-safe) or on a canvas.

import { Chart as Core, defaults, merge, renderToSVG, describe, EASING, VERSION } from './core.js';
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
export { THEMES, PALETTES, registerTheme, resolveTheme, monochrome } from './themes.js';
export { isPaint, normalizePaint, cssPaint, mix, shade, withAlpha, luminance, contrastOn, parseColor } from './fills.js';
export { svgPainter, canvasPainter, stringPainter, measureText } from './painter.js';
export { linear, log, band, time, niceStep } from './scale.js';
export { linePath, areaPath, arcPath, stack, extent, bins, decimate } from './shape.js';
export { formatNumber, formatDate, formatFull } from './format.js';
/** Chart.js's tree-shaking registrables, for code that registers them: they are always registered here. */
export const registerables = [];
