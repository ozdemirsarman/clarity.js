// @clarity-js/charts — the whole package: Chart.js's eight types and plugins (core.js) and what Highcharts and
// ApexCharts have beyond them, registered for every chart. '@clarity-js/charts' loads this; '@clarity-js/charts/lite'
// does not, and is a third of the size.

import { Chart } from './core.js';
import { MORE_TYPES } from './types.js';
import { MAP_TYPES } from './maps.js';
import { DEPTH_TYPES, rotate3d } from './depth.js';
import { GRAPH_TYPES, nodeDrag } from './graphs.js';
import { MORE_PLUGINS, sonify, toCSV, viewToken, applyViewToken, zoomBy, panBy, drillDown, drillUp } from './features.js';

let done = false;
/** Register the types, the plugins and the functions behind zoom, drilldown, CSV, saved views and sound. */
export function installMore() {
  if (done) return Chart;
  done = true;
  const r = Chart.registry;
  for (const [id, controller] of Object.entries({ ...MORE_TYPES, ...MAP_TYPES, ...DEPTH_TYPES, ...GRAPH_TYPES })) if (!r.controllers[id]) r.controllers[id] = controller;
  for (const p of [...MORE_PLUGINS, rotate3d, nodeDrag]) if (!r.plugins.some((q) => q.id === p.id)) r.plugins.push(p);
  Object.assign(r.extras, { sonify, toCSV, viewToken, applyViewToken, zoomBy, panBy, drillDown, drillUp });
  return Chart;
}
installMore();
