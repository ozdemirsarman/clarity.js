/**
 * @clarity-js/charts (1.13): Chart.js's configuration and API, drawn by Clarity. Tried in a DOM:
 * the scales choose Chart.js's ticks, every type puts its marks where its data says (grouped,
 * stacked, floating and horizontal bars; lines with tension, steps and gaps; slices, rings, half
 * rings; radar and polar area; bubbles), the interaction modes find what Chart.js finds, the
 * plugins (title, legend, tooltip, filler, decimation, colors) and plugins of one's own are called,
 * animations run on the shared clock, the API (update, hide/show, toggleDataVisibility,
 * setActiveElements, toBase64Image, destroy) does what it says, a chart is drawn as a string on a
 * server, and <Chart> in markup follows its state. That the pointer and the keyboard work in a real
 * browser is tried in tests/e2e ("Charts:").
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { installDOM, uninstallDOM, load, container, flush, assert, assertEqual, SRC, RUNTIME_URL } from './harness.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PKG = path.join(ROOT, 'packages/clarity-charts/src'), TMP = path.join(ROOT, 'tests/.tmp-charts');
let C = null, GL = null, M = null;
async function setup() {
  if (C) return;
  fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
  for (const f of fs.readdirSync(PKG)) fs.writeFileSync(path.join(TMP, f), fs.readFileSync(path.join(PKG, f), 'utf8').replace(/'@ozsarman\/clarityjs\/([\w-]+)'/g, (_, m) => JSON.stringify(m === 'runtime' ? RUNTIME_URL : pathToFileURL(path.join(SRC, m + '.js')).href)));
  C = await import(pathToFileURL(path.join(TMP, 'index.js')).href);
  GL = await import(pathToFileURL(path.join(SRC, 'game-loop.js')).href);
  M = await import(pathToFileURL(path.join(SRC, 'motion.js')).href);
}
export const tests = [];
const t = (name, fn) => tests.push({ name, fn: async () => { await setup(); const own = typeof document === 'undefined'; if (own) installDOM(); GL._resetClock(); GL.clock.pause(); M.setReducedMotion(false); try { await fn(); } finally { for (const c of Object.values(C.Chart.instances)) c.destroy(); M.setReducedMotion(null); GL._resetClock(); if (own) uninstallDOM(); } } });
const box = (w = 600) => { const el = document.createElement('div'); Object.defineProperty(el, 'clientWidth', { value: w }); document.body.appendChild(el); return el; };
const make = (config, w) => new C.Chart(box(w), { ...config, options: { animation: false, ...(config.options ?? {}) } });
const near = (a, b, e, msg) => assert(Math.abs(a - b) < e, `${msg}: ${a} is not ${b}`);
const els = (chart, d = 0) => chart.getDatasetMeta(d).elements;

t('CH1 charts: axes choose round ticks — linear, logarithmic, category, time by month — and honour min, max, beginAtZero, suggestedMax, reverse and a tick callback', () => {
  const c = make({ type: 'line', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [3, 17, 9] }] }, options: { scales: { y: { suggestedMax: 22, ticks: { callback: (v) => v + ' km' } } } } });
  const y = c.scales.y;
  assert(y.min <= 3 && y.max >= 22 && y.ticks.every((tk, i, a) => i === 0 || Math.abs(tk.value - a[i - 1].value - y.step) < 1e-9), 'even steps from round ends: ' + y.ticks.map((tk) => tk.value));
  assertEqual(y.ticks[1].label, y.ticks[1].value + ' km', 'ticks.callback words the ticks');
  assertEqual(c.scales.x.ticks.map((tk) => tk.label).join(), 'a,b,c', 'a category axis: the labels');
  const z = make({ type: 'bar', data: { labels: ['a'], datasets: [{ data: [7] }] }, options: { scales: { y: { min: 0, max: 50 } } } });
  assertEqual([z.scales.y.min, z.scales.y.max, z.scales.y.ticks.at(-1).value].join(), '0,50,50', 'min and max are kept exactly');
  const lg = make({ type: 'line', data: { labels: ['a', 'b'], datasets: [{ data: [3, 4200] }] }, options: { scales: { y: { type: 'logarithmic' } } } });
  assertEqual(lg.scales.y.ticks.filter((tk) => [1, 10, 100, 1000, 10000].includes(tk.value)).length, 5, 'a log axis: the powers of ten');
  const t0 = Date.UTC(2026, 0, 15), tm = make({ type: 'line', data: { datasets: [{ data: [{ x: t0, y: 1 }, { x: t0 + 200 * 864e5, y: 2 }] }] }, options: { scales: { x: { type: 'time' } } } });
  assert(tm.scales.x.unit === 'month' && tm.scales.x.ticks.every((tk) => new Date(tk.value).getUTCDate() === 1), 'a time axis over 200 days: ticks on the first of months: ' + tm.scales.x.unit);
  assertEqual(tm.scales.x.ticks[0].label, 'Feb 2026', 'with words for months');
  const rv = make({ type: 'bar', data: { labels: ['a', 'b'], datasets: [{ data: [1, 2] }] }, options: { scales: { y: { reverse: true } } } });
  assert(rv.scales.y.getPixelForValue(0) < rv.scales.y.getPixelForValue(2), 'reverse: zero at the top');
});

t('CH2 charts: bars — one per value, grouped side by side, stacked on one another, floating, horizontal — reach the values they stand for', () => {
  const g = make({ type: 'bar', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [10, 20, 5] }, { data: [4, 8, 12] }] }, options: { scales: { y: { min: 0, max: 20 } } } });
  const y = g.scales.y, [a, b] = [els(g, 0), els(g, 1)];
  near(a[1].y, y.getPixelForValue(20), 1e-6, 'a bar reaches its value'); near(a[1].base, y.getPixelForValue(0), 1e-6, 'from zero');
  assert(a[0].x < b[0].x && Math.abs(a[0].width - b[0].width) < 1e-6, 'two datasets: side by side, as wide');
  near(b[0].x - a[0].x, a[0].width / 0.9, 1e-6, 'barPercentage 0.9 of their slot');
  const s = make({ type: 'bar', data: { labels: ['a', 'b'], datasets: [{ data: [3, 5] }, { data: [4, -2] }] }, options: { scales: { x: { stacked: true }, y: { stacked: true } } } });
  const sy = s.scales.y, [p, q] = [els(s, 0), els(s, 1)];
  near(q[0].base, p[0].y, 1e-6, 'stacked: the second starts where the first ends'); near(q[0].y, sy.getPixelForValue(7), 1e-6, 'and reaches the sum');
  near(q[1].base, sy.getPixelForValue(0), 1e-6, 'a negative value stacks down from zero'); near(p[0].x, q[0].x, 1e-6, 'one column');
  const f = make({ type: 'bar', data: { labels: ['a'], datasets: [{ data: [[2, 9]] }] } });
  near(els(f)[0].base, f.scales.y.getPixelForValue(2), 1e-6, 'a floating bar starts at its low value'); near(els(f)[0].y, f.scales.y.getPixelForValue(9), 1e-6, 'and ends at its high');
  const h = make({ type: 'bar', data: { labels: ['a', 'b'], datasets: [{ data: [3, 6] }] }, options: { indexAxis: 'y' } });
  assert(els(h)[0].horizontal && els(h)[1].x > els(h)[0].x && h.scales.x.type === 'linear' && h.scales.y.type === 'category', 'indexAxis y: bars lie down, values along x');
});

t('CH3 charts: lines go through their points straight, with tension (Chart.js splines), monotone or in steps; a gap breaks a line unless spanGaps; fill reaches the origin, another dataset or a value', () => {
  const data = { labels: ['a', 'b', 'c', 'd'], datasets: [{ data: [1, 3, null, 2] }] };
  const paths = (c) => [...c.svg.querySelectorAll('[data-layer="datasets"] path')].map((p) => p.getAttribute('d')).filter((d) => d.startsWith('M') && !/a\d/.test(d));
  const straight = make({ type: 'line', data, options: { elements: { point: { radius: 0 } } } });
  assertEqual(paths(straight).length, 2, 'a gap: two pieces of line');
  const span = make({ type: 'line', data: { ...data, datasets: [{ ...data.datasets[0], spanGaps: true }] }, options: { elements: { point: { radius: 0 } } } });
  assertEqual(paths(span).length, 1, 'spanGaps: one line over the gap');
  const tense = make({ type: 'line', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [1, 3, 2], tension: 0.4, pointRadius: 0 }] } });
  assert(/C/.test(paths(tense)[0]), 'tension: curves');
  const step = make({ type: 'line', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [1, 3, 2], stepped: true, pointRadius: 0 }] } });
  assert(/H[\d.]+V/.test(paths(step)[0]) && !/[CL]/.test(paths(step)[0]), 'stepped: level, then up');
  const fill = make({ type: 'line', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [2, 4, 3], fill: 'origin' }, { data: [6, 7, 8], fill: '-1' }, { data: [1, 1, 1], fill: { value: 5 } }] } });
  assertEqual(fill.svg.querySelectorAll('[data-layer="fill"] path').length, 3, 'three areas: to the origin, to the dataset below, to a value');
  assert(fill.svg.querySelector('[data-layer="fill"] path').getAttribute('d').endsWith('Z'), 'closed shapes');
});

t('CH4 charts: slices — pie, doughnut with its cutout, a half ring, rings for two datasets, polar area — and radar points on their spokes', () => {
  const p = make({ type: 'pie', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [1, 2, 1] }] } });
  const e = els(p);
  near(e.at(-1).endAngle - e[0].startAngle, Math.PI * 2, 1e-9, 'a pie goes round once'); near(e[1].endAngle - e[1].startAngle, Math.PI, 1e-9, 'half the total: half the round');
  assertEqual(e[0].innerRadius, 0, 'no hole');
  const d = make({ type: 'doughnut', data: { labels: ['a', 'b'], datasets: [{ data: [1, 1] }] } });
  near(els(d)[0].innerRadius / els(d)[0].outerRadius, 0.5, 1e-9, 'a doughnut: cutout 50%');
  const half = make({ type: 'doughnut', data: { labels: ['a', 'b'], datasets: [{ data: [1, 3] }] }, options: { circumference: 180, rotation: -90, cutout: '70%' } });
  near(els(half)[0].startAngle, -Math.PI / 2, 1e-9, 'rotation (root options, as Chart.js reads them)'); near(els(half).at(-1).endAngle, Math.PI / 2, 1e-9, 'a half ring');
  const rings = make({ type: 'doughnut', data: { labels: ['a', 'b'], datasets: [{ data: [1, 1] }, { data: [2, 1] }] } });
  near(els(rings, 0).at(0).outerRadius, els(rings, 1).at(0).innerRadius, 1e-9, 'two datasets: two rings, one inside the other');
  p.toggleDataVisibility(1); p.update();
  near(els(p)[1].endAngle - els(p)[1].startAngle, 0, 1e-9, 'a slice hidden from the legend takes no room'); near(els(p)[0].endAngle - els(p)[0].startAngle, Math.PI, 1e-9, 'the rest share the round');
  const pa = make({ type: 'polarArea', data: { labels: ['a', 'b', 'c', 'd'], datasets: [{ data: [10, 5, 10, 0] }] }, options: { scales: { r: { min: 0, max: 10 } } } });
  near(els(pa)[1].outerRadius / els(pa)[0].outerRadius, 0.5, 1e-9, 'polar area: the radius says the value'); near(els(pa)[0].endAngle - els(pa)[0].startAngle, Math.PI / 2, 1e-9, 'each an equal angle');
  const r = make({ type: 'radar', data: { labels: ['a', 'b', 'c', 'd'], datasets: [{ data: [10, 5, 10, 5] }] }, options: { scales: { r: { min: 0, max: 10 } } } });
  const rs = r.scales.r, re = els(r);
  near(re[0].x, rs.cx, 1e-6, 'the first spoke points up'); near(rs.cy - re[0].y, rs.radius, 1e-6, 'at full value, the rim');
  near(re[1].x - rs.cx, rs.radius / 2, 1e-6, 'the second: to the right, at half');
});

t('CH5 charts: interaction modes find what Chart.js finds — point, nearest, index, dataset, x — and elements answer hover and click through onHover and onClick', () => {
  const clicks = [];
  const c = make({ type: 'bar', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [10, 20, 5] }, { data: [4, 8, 12] }] }, options: { onClick: (e, list) => clicks.push(list.map((x) => x.datasetIndex + ':' + x.index).join()) } });
  const bar = els(c, 0)[1], at = { x: bar.x, y: (bar.y + bar.base) / 2 };
  assertEqual(c.getElementsAtEventForMode(at, 'point', { intersect: true }).map((x) => x.datasetIndex + ':' + x.index).join(), '0:1', 'point: the bar under the pointer');
  assertEqual(c.getElementsAtEventForMode(at, 'index', { intersect: false }).map((x) => x.datasetIndex + ':' + x.index).join(), '0:1,1:1', 'index: every dataset at that index');
  assertEqual(c.getElementsAtEventForMode(at, 'dataset', { intersect: true }).length, 3, 'dataset: every bar of that dataset');
  assertEqual(c.getElementsAtEventForMode(at, 'x', {}).map((x) => x.index).join(), '1', 'x: what spans that x');
  const low = { x: els(c, 1)[1].x, y: c.chartArea.top + 2 };
  assertEqual(c.getElementsAtEventForMode(low, 'nearest', { intersect: false, axis: 'x' }).map((x) => x.datasetIndex + ':' + x.index).join(), '1:1', 'nearest along x');
  assertEqual(c.getElementsAtEventForMode(low, 'nearest', { intersect: true }).length, 0, 'intersect: nothing under an empty spot');
  const svg = c.svg; svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: c.width, height: c.height });
  svg.dispatchEvent(new window.MouseEvent('click', { clientX: at.x, clientY: at.y, bubbles: true }));
  assertEqual(clicks.join('|'), '0:1,1:1', 'onClick hears the elements of its mode (index, for bars)');
  svg.dispatchEvent(new window.MouseEvent('pointermove', { clientX: at.x, clientY: at.y, bubbles: true }));
  assertEqual(c.getActiveElements().length, 2, 'hover makes them active');
});

t('CH6 charts: plugins — title takes its room, the legend hides a dataset when clicked, the tooltip uses its callbacks, decimation thins a long line, colors gives datasets their colours, a plugin of one\'s own hears its hooks in order', () => {
  const seen = [];
  const mine = { id: 'mine', beforeUpdate: () => seen.push('beforeUpdate'), afterLayout: () => seen.push('afterLayout'), beforeDatasetsDraw: () => seen.push('beforeDatasetsDraw'), afterDraw: (chart, _a, o) => seen.push('afterDraw:' + o.word) };
  const base = { type: 'line', data: { labels: ['a', 'b', 'c'], datasets: [{ label: 'One', data: [1, 2, 3] }, { label: 'Two', data: [3, 2, 1] }] } };
  const plain = make({ ...base, options: { plugins: { legend: { display: false } } } });
  const c = make({ ...base, plugins: [mine], options: { plugins: { mine: { word: 'hi' }, title: { display: true, text: 'Title' }, tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label} = ${ctx.parsed.y * 10}` } } } } });
  assert(c.chartArea.top > plain.chartArea.top + 20, 'title and legend take room at the top');
  assertEqual(seen.join(), 'beforeUpdate,afterLayout,beforeDatasetsDraw,afterDraw:hi', 'hooks in order, with the plugin\'s own options');
  assert(c.metas[0].auto?.borderColor && c.metas[0].auto.borderColor !== c.metas[1].auto.borderColor, 'colors: a colour each');
  const hit = c.legend.hits.find((h) => h.item.text === 'Two');
  const svg = c.svg; svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: c.width, height: c.height });
  svg.dispatchEvent(new window.MouseEvent('click', { clientX: (hit.left + hit.right) / 2, clientY: (hit.top + hit.bottom) / 2, bubbles: true }));
  assertEqual(c.isDatasetVisible(1), false, 'a click on the legend hides the dataset');
  assert(document.querySelector('.clarity-chart-legend button[aria-pressed="false"]'), 'and its button for the keyboard says so');
  c.setDatasetVisibility(1, true); c.update();
  c.tooltip.setActiveElements([{ datasetIndex: 0, index: 1 }, { datasetIndex: 1, index: 1 }]);
  assertEqual(c.tooltip.model.title.join(), 'b', 'tooltip title: the label');
  assertEqual(c.tooltip.model.body.map((b) => b.lines.join()).join('|'), 'One = 20|Two = 20', 'tooltip lines from the callback');
  const long = make({ type: 'line', data: { datasets: [{ data: Array.from({ length: 20000 }, (_, i) => ({ x: i, y: Math.sin(i / 50) })), pointRadius: 0 }] }, options: { scales: { x: { type: 'linear' } }, plugins: { decimation: { enabled: true, algorithm: 'lttb', samples: 300 } } } });
  assertEqual(els(long).length, 300, 'lttb: 20 000 points drawn as 300');
  const mm = make({ type: 'line', data: { datasets: [{ data: Array.from({ length: 20000 }, (_, i) => ({ x: i, y: i === 7777 ? 99 : Math.sin(i / 50) })), pointRadius: 0 }] }, options: { scales: { x: { type: 'linear' } }, plugins: { decimation: { enabled: true, algorithm: 'min-max' } } } });
  assert(els(mm).length < 5000 && els(mm).some((e) => e.parsed.value === 99), 'min-max: far fewer, and the one peak kept');
});

t('CH7 charts: animations run on the shared clock — bars grow from their base along the easing, a change moves from where the marks were, update("none") does not animate, onComplete is called', async () => {
  let done = 0;
  const c = new C.Chart(box(), { type: 'bar', data: { labels: ['a'], datasets: [{ data: [10] }] }, options: { scales: { y: { min: 0, max: 10 } }, animation: { duration: 1000, easing: 'linear', onComplete: () => done++ } } });
  const shown = () => c._shownElements[0][0], y = c.scales.y;
  near(shown().y, y.getPixelForValue(0), 1e-6, 'at first: at its base');
  for (let i = 0; i < 30; i++) GL.clock.step(1 / 60);
  near(shown().y, y.getPixelForValue(5), 1e-3, 'half a second, linear: half way');
  for (let i = 0; i < 40; i++) GL.clock.step(1 / 60);
  near(shown().y, y.getPixelForValue(10), 1e-9, 'there'); assertEqual(done, 1, 'onComplete');
  c.data.datasets[0].data[0] = 4; c.update();
  GL.clock.step(0.25);
  near(shown().y, y.getPixelForValue(8.5), 1e-3, 'a change: from 10 towards 4, a quarter of the way');
  c.data.datasets[0].data[0] = 2; c.update('none');
  near(shown().y, y.getPixelForValue(2), 1e-9, 'update("none"): there at once');
  M.setReducedMotion(true); c.data.datasets[0].data[0] = 6; c.update();
  near(shown().y, y.getPixelForValue(6), 1e-9, 'less motion asked for: there at once');
});

t('CH8 charts: the API — Chart.getChart, hide/show, setActiveElements, toBase64Image, a picture for screen readers, destroy; and renderToSVG draws a chart with no page', () => {
  const el = box();
  const c = new C.Chart(el, { type: 'line', data: { labels: ['Mon', 'Tue', 'Wed'], datasets: [{ label: 'Visits', data: [12, 19, 3] }] }, options: { animation: false, plugins: { title: { display: true, text: 'Week' } } } });
  assert(C.Chart.getChart(el) === c, 'getChart by element');
  assert(c instanceof C.Chart, 'new Chart(...) is a Chart');
  assertEqual(c.svg.getAttribute('aria-label'), 'Week. Line chart. Visits: from 12 to 3, highest 19 at Tue, lowest 3 at Wed.', 'a sentence for screen readers');
  assertEqual(el.querySelectorAll('.clarity-chart-a11y tr').length, 4, 'and a table of the numbers');
  c.hide(0); assertEqual(c.isDatasetVisible(0), false); c.show(0); assertEqual(c.isDatasetVisible(0), true);
  c.setActiveElements([{ datasetIndex: 0, index: 1 }]);
  assertEqual(c.getActiveElements()[0].element.index, 1, 'setActiveElements');
  assert(c.toBase64Image().startsWith('data:image/svg+xml;base64,'), 'toBase64Image: an SVG data URL');
  assertThrowsSync(() => new C.Chart(el, { type: 'bar', data: { datasets: [] } }), /already has a chart/);
  c.destroy();
  assertEqual(C.Chart.getChart(el), null, 'destroyed: gone'); assertEqual(el.querySelector('svg'), null, 'and its picture with it');
  const s = C.renderToSVG({ type: 'bar', data: { labels: ['a', 'b'], datasets: [{ label: 'X', data: [1, 2] }] }, options: { plugins: { title: { display: true, text: 'Served' } } } }, { width: 400, height: 200 });
  assert(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"') && (s.match(/<path/g) || []).length >= 2 && s.includes('aria-label="Served. Bar chart.'), 'renderToSVG: an SVG string with its bars and its sentence');
});
function assertThrowsSync(fn, re) { try { fn(); } catch (e) { assert(re.test(e.message), 'threw the wrong thing: ' + e.message); return; } throw new Error('did not throw'); }

t('CH9 charts: <Chart> in markup draws Chart.js\'s configuration from state and moves to new data when it changes; <LineChart> and <PieChart> make the configuration from rows', async () => {
  const URL_ = pathToFileURL(path.join(TMP, 'index.js')).href;
  const { mod } = await load(`import { Chart, LineChart, PieChart } from ${JSON.stringify(URL_)}
component Board() {
  state visits = [3, 5, 2]
  render {
    <div>
      <Chart type="bar" data={ { labels: ["a", "b", "c"], datasets: [{ label: "Visits", data: visits }] } } options={ { animation: false } } />
      <LineChart data={ [{ m: "Jan", v: 4 }, { m: "Feb", v: 9 }] } x="m" y="v" title="Trend" options={ { animation: false } } />
      <PieChart data={ [{ k: "x", n: 1 }, { k: "y", n: 3 }] } label="k" value="n" donut={ 0.6 } options={ { animation: false } } />
      <button on:click={ visits = [9, 1, 4] }>more</button>
    </div>
  }
}`);
  const host = container();
  const { mount } = await import(RUNTIME_URL);
  mount(mod.Board, host);
  await flush();
  const charts = Object.values(C.Chart.instances);
  assertEqual(charts.map((c) => c.type).join(), 'bar,line,doughnut', 'three charts');
  const bar = charts[0], before = bar.getDatasetMeta(0).parsed.map((p) => p.value).join();
  [...host.querySelectorAll('button')].find((b) => b.textContent === 'more').click(); await flush();
  assertEqual([before, bar.getDatasetMeta(0).parsed.map((p) => p.value).join()].join(' → '), '3,5,2 → 9,1,4', 'state changed: the chart follows');
  assert(Object.values(C.Chart.instances)[0] === bar, 'the same chart, updated, not made again');
  assertEqual(charts[1].resolved.plugins.title.text, 'Trend', 'LineChart: its title');
  assertEqual(charts[2].getDatasetMeta(0).elements[0].innerRadius / charts[2].getDatasetMeta(0).elements[0].outerRadius, 0.6, 'PieChart donut={ 0.6 }: a 60% cutout');
});

// ── 1.16: what Highcharts and ApexCharts have beyond Chart.js ───────────────────────────────────
// The types (finance, statistics, ranges, trees, flows, dials, words, seats, streams), the stacking
// they need (percent, stream, axes in a stack), themes and paints, and the plugins around a chart
// (annotations, data labels, crosshair and groups, zoom and pan, navigator, range selector, brush,
// toolbar, drilldown, data grouping), the API added (addPoint, saveView, toCSV, sonify), and the
// two configurations read as their libraries write them. That a person can drag, click and hear
// them in a real browser is tried in tests/e2e ("Charts: Highcharts and ApexCharts").
const DAY = 864e5, D0 = Date.UTC(2026, 0, 5);           // a Monday
const candles = (n, skipWeekends = false) => { const out = []; let p = 100, d = D0; for (let i = 0; out.length < n; i++, d += DAY) { const wd = new Date(d).getUTCDay(); if (skipWeekends && (wd === 0 || wd === 6)) continue; const o = p, c = o + Math.sin(i / 3) * 3; p = c; out.push({ x: d, o, h: Math.max(o, c) + 1, l: Math.min(o, c) - 1, c }); } return out; };
const ptr = (c, type, x, y, extra = {}) => { c.surface.getBoundingClientRect = () => ({ left: 0, top: 0, width: c.width, height: c.height }); c.surface.dispatchEvent(new window.MouseEvent(type, { clientX: x, clientY: y, bubbles: true, button: 0, ...extra })); };

t('CH10 charts: finance — a candle is read from every shape it is written in, coloured up or down, made Heikin-Ashi or hollow, drawn as OHLC or HLC on a time series that skips the days with no trading; indicators (SMA, EMA, WMA, Bollinger, MACD, RSI) are worked out from the dataset they are linked to', () => {
  const shapes = [{ x: D0, o: 1, h: 4, l: 0, c: 3 }, { x: D0, open: 1, high: 4, low: 0, close: 3 }, [D0, 1, 4, 0, 3], { x: D0, y: [1, 4, 0, 3] }];
  const read = shapes.map((d) => { const c = make({ type: 'candlestick', data: { datasets: [{ data: [d] }] } }); const p = c.getDatasetMeta(0).parsed[0]; return [p.index === D0, p.open, p.high, p.low, p.close].join(); });
  assertEqual([...new Set(read)].join(' | '), 'true,1,4,0,3', 'four ways to write a candle, one candle');
  const data = candles(30, true), c = make({ type: 'candlestick', data: { datasets: [{ label: 'ACME', data }, { type: 'sma', linkedTo: 0, period: 5 }, { type: 'ema', linkedTo: 0, period: 5 }, { type: 'bollinger', linkedTo: 0, period: 10 }] } });
  assertEqual(c.scales.x.type, 'timeseries', 'dates: a time series axis');
  const xs = els(c).map((e) => e.x), gaps = xs.slice(1).map((x, i) => x - xs[i]);
  assert(Math.max(...gaps) - Math.min(...gaps) < 1e-6, 'no gap where the weekend is: the candles are evenly spaced');
  assert(c.scales.x.ticks.every((tk) => data.some((d) => d.x === tk.value)) && c.scales.x.ticks.length < data.length / 2, 'its ticks fall on trading days, a few of them');
  const e = els(c)[3], vy = c.scales.y;
  near(e.high, vy.getPixelForValue(data[3].h), 1e-6, 'the wick reaches the high'); near(e.close, vy.getPixelForValue(data[3].c), 1e-6, 'the body the close');
  const closes = data.map((d) => d.c), sma = C.sma(closes, 5), ema = C.ema(closes, 5);
  near(c.getDatasetMeta(1).parsed[10].value, sma[10], 1e-9, 'SMA from the closes'); near(sma[4], (closes[0] + closes[1] + closes[2] + closes[3] + closes[4]) / 5, 1e-9, 'SMA: the mean of the last five');
  assert(Number.isNaN(sma[3]), 'and nothing until there are five');
  near(c.getDatasetMeta(2).parsed[9].value, ema[9], 1e-9, 'EMA');
  assertEqual(c.getDatasetMeta(1).label, 'SMA (5)', 'an indicator names itself');
  const bb = c.getDatasetMeta(3).parsed[15], sd = Math.sqrt(closes.slice(6, 16).reduce((s, v) => s + (v - C.sma(closes, 10)[15]) ** 2, 0) / 10);
  near(bb.high - bb.mid, 2 * sd, 1e-9, 'Bollinger: two standard deviations above the mean');
  assertEqual(C.sma([1, 2, 3, 4, 5], 3).slice(2).join(), '2,3,4', 'sma'); assertEqual(C.wma([1, 2, 3], 3)[2], (1 + 4 + 9) / 6, 'wma');
  assertEqual(C.rsi([1, 2, 3, 4, 5, 6], 3).at(-1), 100, 'RSI of a rise with no fall: 100');
  const m = C.macd(closes, 3, 6, 2);
  near(m[20].histogram, m[20].macd - m[20].signal, 1e-12, 'MACD: the histogram is the line less its signal');
  const ha = C.heikinAshi([{ open: 10, high: 12, low: 9, close: 11 }, { open: 11, high: 13, low: 10, close: 12 }]);
  assertEqual([ha[0].close, ha[0].open, ha[1].open, ha[1].close].join(), '10.5,10.5,10.5,11.5', 'Heikin-Ashi: close the mean of four, open the middle of the last body');
  // up and down, hollow, ohlc, hlc
  const svgOf = (cfg) => C.renderToSVG(cfg, { width: 400, height: 240 });
  const two = [{ x: D0, o: 10, h: 12, l: 9, c: 11 }, { x: D0 + DAY, o: 11, h: 12, l: 8, c: 9 }];
  const s = svgOf({ type: 'candlestick', data: { datasets: [{ data: two }] } });
  assert(s.includes('fill="#26a69a"') && s.includes('fill="#ef5350"'), 'a rise green, a fall red');
  const own = svgOf({ type: 'candlestick', data: { datasets: [{ data: two, upColor: '#00f', downColor: '#f00' }] } });
  assert(own.includes('fill="#00f"') && own.includes('fill="#f00"'), 'upColor and downColor');
  assert(svgOf({ type: 'hollowcandlestick', data: { datasets: [{ data: two }] } }).includes('fill="var(--clarity-chart-bg, #fff)"'), 'hollow: a rising candle is not filled');
  const o = make({ type: 'ohlc', data: { datasets: [{ data: two }] } }), h = make({ type: 'hlc', data: { datasets: [{ data: two.map((d) => [d.x, d.h, d.l, d.c]) }] } });
  assertEqual(o.svg.querySelectorAll('[data-layer="datasets"] line').length, 6, 'ohlc: a line, an open tick and a close tick each');
  assertEqual(h.svg.querySelectorAll('[data-layer="datasets"] line').length, 4, 'hlc: no open tick');
  const t = make({ type: 'candlestick', data: { datasets: [{ data: two }] } });
  t.tooltip.setActiveElements([{ datasetIndex: 0, index: 1 }]);
  assertEqual(t.tooltip.model.body[0].lines.join('|'), 'Open 11|High 12|Low 8|Close 9', 'the tooltip: all four prices');
  assert(/opened at 10, closed at 9, highest 12/.test(t.svg.getAttribute('aria-label')), 'and the sentence: ' + t.svg.getAttribute('aria-label'));
});

t('CH11 charts: statistics and ranges — box plots from numbers or summaries, violins, range areas, error bars on their bars, dumbbells, lollipops, bullets, a waterfall with its sums, and a timeline of tasks on dates', () => {
  const st = C.boxStats([1, 2, 3, 4, 5, 6, 7, 8, 9, 40]);
  assertEqual([st.q1, st.median, st.q3, st.max, st.outliers.join()].join(), '3.25,5.5,7.75,9,40', 'quartiles, a whisker to the furthest value within 1.5 IQR, the rest outliers');
  const b = make({ type: 'boxplot', data: { labels: ['raw', 'summary'], datasets: [{ data: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 40], { min: 2, q1: 3, median: 4, q3: 6, max: 9 }] }] } });
  const [e0, e1] = els(b), y = b.scales.y;
  near(e0.median, y.getPixelForValue(5.5), 1e-6, 'the median line'); near(e0.whi, y.getPixelForValue(9), 1e-6, 'the whisker');
  assertEqual(e0.outliers.length, 1, 'one outlier drawn'); near(e1.q3, y.getPixelForValue(6), 1e-6, 'a summary is drawn as given');
  assert(y.max >= 40, 'the axis reaches the outlier');
  const v = make({ type: 'violin', data: { labels: ['a'], datasets: [{ data: [[1, 2, 2, 3, 3, 3, 4, 4, 5]] }] } });
  const k = v.getDatasetMeta(0).parsed[0].kde, area = k.coords.reduce((s, c, i, a) => (i ? s + ((c.d + a[i - 1].d) / 2) * (c.v - a[i - 1].v) : 0), 0);
  assert(area > 0.6 && area < 1.01, 'a violin: a density (most of its area between the first and last value): ' + area.toFixed(3));
  const ar = make({ type: 'areaRange', data: { labels: ['a', 'b'], datasets: [{ data: [[1, 5], { x: 'b', low: 2, high: 7 }] }] } });
  near(els(ar)[1].y2, ar.scales.y.getPixelForValue(2), 1e-6, 'a range area: its low'); near(els(ar)[1].y, ar.scales.y.getPixelForValue(7), 1e-6, 'and its high');
  const eb = make({ type: 'bar', data: { labels: ['a', 'b'], datasets: [{ data: [5, 8] }, { label: 'error', data: [5, 8] }, { type: 'errorBar', linkedTo: 1, data: [[4, 6], [7, 9]] }] } });
  near(eb.getDatasetMeta(2).elements[1].x, els(eb, 1)[1].x, 1e-6, 'an error bar stands on the bar it is linked to (the second of a group)');
  assert(!eb.legend.items.some((it) => it.datasetIndex === 2), 'and is left out of the legend');
  const db = make({ type: 'dumbbell', data: { labels: ['a'], datasets: [{ data: [[3, 8]] }] }, options: { indexAxis: 'y' } });
  near(els(db)[0].low, db.scales.x.getPixelForValue(3), 1e-6, 'a dumbbell across: from its low'); near(els(db)[0].high, db.scales.x.getPixelForValue(8), 1e-6, 'to its high');
  const lp = make({ type: 'lollipop', data: { labels: ['a'], datasets: [{ data: [6] }] } });
  near(els(lp)[0].base, lp.scales.y.getPixelForValue(0), 1e-6, 'a lollipop rises from zero'); near(els(lp)[0].y, lp.scales.y.getPixelForValue(6), 1e-6, 'to its value');
  const bu = make({ type: 'bullet', data: { labels: ['Revenue'], datasets: [{ data: [{ y: 270, target: 250 }], ranges: [150, 225, 300] }] }, options: { indexAxis: 'y' } });
  const be = els(bu)[0];
  near(be.target, bu.scales.x.getPixelForValue(250), 1e-6, 'a bullet: its target'); assertEqual(be.bands.length, 3, 'its three ranges');
  assert(bu.scales.x.max >= 300, 'the axis shows the furthest range');
  const w = make({ type: 'waterfall', data: { labels: ['Start', 'Sales', 'Costs', 'Q1', 'Tax', 'Year'], datasets: [{ data: [100, 50, -30, { isIntermediateSum: true }, -20, { isSum: true }] }] } });
  const wp = w.getDatasetMeta(0).parsed;
  assertEqual(wp.map((p) => `${p.low}-${p.value}`).join(), '0-100,100-150,150-120,0-120,120-100,0-100', 'each value moves the total; a sum stands from zero');
  const fills = els(w).map((e) => e.options.backgroundColor);
  assert(fills[1] !== fills[2] && fills[3] === fills[5], 'a rise, a fall and the sums: three colours');
  assert(/starts at 100 and ends at 100, the largest rise 50 at Sales, the largest fall 30 at Costs/.test(w.svg.getAttribute('aria-label')), w.svg.getAttribute('aria-label'));
  const tl = make({ type: 'timeline', data: { datasets: [{ label: 'Plan', data: [{ x: 'Design', y: ['2026-01-01', '2026-01-10'] }, { x: 'Build', y: ['2026-01-08', '2026-02-01'], completed: 0.5 }, { x: 'Test', y: ['2026-01-25', '2026-02-10'] }] }] } });
  assertEqual([tl.scales.x.type, tl.scales.y.type, tl.scales.y.labels.join()].join(' '), 'time category Design,Build,Test', 'tasks on rows, dates across');
  const te = els(tl)[1];
  near(te.base, tl.scales.x.getPixelForValue(Date.parse('2026-01-08')), 1e-6, 'a task starts on its day'); near(te.x, tl.scales.x.getPixelForValue(Date.parse('2026-02-01')), 1e-6, 'and ends on its day');
  tl.tooltip.setActiveElements([{ datasetIndex: 0, index: 1 }]);
  assertEqual(tl.tooltip.model.title[0] + ' · ' + tl.tooltip.model.body[0].lines[0], 'Build · Plan: Jan 8, 2026 – Feb 1, 2026 (50% done)', 'its tooltip');
  const xr = make({ type: 'xrange', data: { labels: ['A', 'B'], datasets: [{ data: [{ x: 1, x2: 4, y: 0 }, { x: 3, x2: 7, y: 1 }] }] } });
  near(els(xr)[1].x - els(xr)[1].base, xr.scales.x.getPixelForValue(7) - xr.scales.x.getPixelForValue(3), 1e-6, 'xrange: Highcharts\'s { x, x2, y }');
});

t('CH12 charts: trees and flows — a squarified treemap nested by parents, a sunburst whose angles are its values, a Sankey diagram, funnel and pyramid, a heatmap coloured on its colour axis, gauges, radial bars, a word cloud with no word over another, a parliament, a streamgraph about its middle', () => {
  const sq = C.squarify([6, 3, 2, 1], { x: 0, y: 0, w: 120, h: 100 });
  sq.forEach((r, i) => near(r.w * r.h, ([6, 3, 2, 1][i] / 12) * 12000, 1e-6, 'squarify: an area for each value'));
  assert(sq.every((r) => r.x >= -1e-9 && r.y >= -1e-9 && r.x + r.w <= 120 + 1e-9 && r.y + r.h <= 100 + 1e-9) && Math.max(...sq.map((r) => Math.max(r.w / r.h, r.h / r.w))) < 3, 'inside, and near square');
  const rows = [{ id: 'f', name: 'Fruit' }, { id: 'v', name: 'Veg' }, { name: 'Apple', parent: 'f', value: 6 }, { name: 'Pear', parent: 'f', value: 2 }, { name: 'Leek', parent: 'v', value: 4 }];
  const tm = make({ type: 'treemap', data: { datasets: [{ data: rows, spacing: 0 }] } });
  const leaves = els(tm), byName = Object.fromEntries(leaves.map((e) => [e.node.name, e]));
  near((byName.Apple.width * byName.Apple.height) / (byName.Leek.width * byName.Leek.height), 6 / 4, 0.12, 'a treemap: areas as the values (a header takes a little)');
  const fruit = tm.getDatasetMeta(0).groups.find((g) => g.node.name === 'Fruit');
  assert([byName.Apple, byName.Pear].every((e) => e.x >= fruit.x - 1e-6 && e.x + e.width <= fruit.x + fruit.w + 1e-6), 'children inside their parent');
  assert(byName.Apple.color !== byName.Leek.color, 'each branch its colour');
  tm.tooltip.setActiveElements([{ datasetIndex: 0, index: 2 }]);
  assertEqual(tm.tooltip.model.body[0].lines[0], 'Fruit › Apple: 6', 'its tooltip: the path and the value');
  const sb = make({ type: 'sunburst', data: { datasets: [{ data: [{ id: 'r', name: 'All' }, ...rows.map((r) => (r.parent ? r : { ...r, parent: 'r' }))] }] } });
  const arcs = els(sb), span = (n) => { const e = arcs.find((a) => a.node.name === n); return e.endAngle - e.startAngle; };
  near(span('Fruit') / span('Veg'), 8 / 4, 1e-9, 'a sunburst: angles as the values'); near(span('All'), Math.PI * 2, 1e-9, 'the root a whole circle');
  const whole = C.arcPath(50, 50, 0, 20, 0, Math.PI * 2);
  assert((whole.match(/A/g) || []).length === 2 && whole.includes('50,70'), 'a whole circle is drawn as two half arcs (one arc back to where it began draws nothing): ' + whole);
  const sk = make({ type: 'sankey', data: { datasets: [{ data: [{ from: 'Solar', to: 'Grid', flow: 5 }, { from: 'Wind', to: 'Grid', flow: 8 }, { from: 'Grid', to: 'Homes', flow: 9 }, { from: 'Grid', to: 'Industry', flow: 4 }] }] } });
  const nodes = Object.fromEntries(sk.getDatasetMeta(0).nodes.map((n) => [n.name, n]));
  assertEqual([nodes.Solar.column, nodes.Grid.column, nodes.Homes.column].join(), '0,1,2', 'nodes in columns after their sources');
  near((nodes.Grid.y1 - nodes.Grid.y0) / (nodes.Homes.y1 - nodes.Homes.y0), 13 / 9, 1e-6, 'a node as tall as what passes through it');
  const links = sk.getDatasetMeta(0).elements.filter((e) => e.kind === 'flow');
  near(links[1].link.width / links[0].link.width, 8 / 5, 1e-6, 'bands as wide as their flows');
  assert(nodes.Homes.y1 <= nodes.Industry.y0 || nodes.Industry.y1 <= nodes.Homes.y0, 'nodes in a column do not overlap');
  sk.tooltip.setActiveElements([{ datasetIndex: 0, index: 2 }]);
  assertEqual(sk.tooltip.model.title[0] + ': ' + sk.tooltip.model.body[0].lines[0], 'Grid → Homes: 9', 'a flow\'s tooltip');
  const fu = make({ type: 'funnel', data: { labels: ['A', 'B', 'C'], datasets: [{ data: [60, 30, 10], spacing: 0 }] } });
  const hOf = (e) => e.bounds.b - e.bounds.t;
  near(hOf(els(fu)[0]) / hOf(els(fu)[2]), 6, 1e-6, 'a funnel: heights as the values');
  assert(els(fu)[0].bounds.r - els(fu)[0].bounds.l > els(fu)[2].bounds.r - els(fu)[2].bounds.l, 'narrowing down');
  const py = make({ type: 'pyramid', data: { labels: ['A', 'B'], datasets: [{ data: [1, 3], spacing: 0 }] } });
  assert(els(py)[0].pts[0][0] === els(py)[0].pts[1][0], 'a pyramid comes to a point at the top');
  const hm = make({ type: 'heatmap', data: { datasets: [{ data: [{ x: 'Mon', y: 'AM', v: 0 }, { x: 'Tue', y: 'AM', v: 10 }, { x: 'Mon', y: 'PM', v: 5 }, { x: 'Tue', y: 'PM', v: 2 }] }] }, options: { colorAxis: { minColor: '#ffffff', maxColor: '#000000' } } });
  const cells = els(hm);
  assertEqual(cells.map((e) => e.color).join(), '#ffffff,#000000,#808080,#cccccc', 'cells coloured between minColor and maxColor');
  near(cells[1].center.x, hm.scales.x.getPixelForValue(1), 1e-6, 'a cell on its column'); near(cells[2].center.y, hm.scales.y.getPixelForValue(1), 1e-6, 'and its row');
  const classes = make({ type: 'heatmap', data: { datasets: [{ label: 'Row', data: [{ x: 'a', y: 1 }, { x: 'b', y: 7 }] }] }, options: { colorAxis: { dataClasses: [{ to: 5, color: '#0f0' }, { from: 5, color: '#f00' }] } } });
  assertEqual(els(classes).map((e) => e.color).join(), '#0f0,#f00', 'a row per dataset (ApexCharts), colour classes');
  assert(classes.boxes.some((x) => x.id === 'colorAxis'), 'the colour axis has its legend');
  const g = make({ type: 'gauge', data: { datasets: [{ data: [75], min: 0, max: 100, startAngle: -90, endAngle: 90 }] } });
  near(els(g)[0].angle, Math.PI / 4, 1e-9, 'a gauge: 75 of 100 over a half circle points at 45°');
  const rb = make({ type: 'radialBar', data: { labels: ['a', 'b'], datasets: [{ data: [50, 25] }] } });
  near(els(rb)[0].endAngle - els(rb)[0].startAngle, Math.PI, 1e-9, 'a radial bar: 50% is half the way round'); assert(els(rb)[0].outerRadius > els(rb)[1].outerRadius, 'the first outermost');
  const wc = make({ type: 'wordcloud', data: { datasets: [{ data: Array.from({ length: 25 }, (_, i) => ({ text: 'word' + i, weight: 25 - i })) }] } });
  const placed = els(wc).filter((e) => !e.skip);
  assert(placed.length >= 20, 'most words find room: ' + placed.length);
  assert(placed.every((a, i) => placed.every((b, j) => i === j || a.bounds.r <= b.bounds.l || b.bounds.r <= a.bounds.l || a.bounds.b <= b.bounds.t || b.bounds.b <= a.bounds.t)), 'no word over another');
  assert(placed[0].size > placed.at(-1).size, 'heavier words larger');
  const it = make({ type: 'item', data: { labels: ['L', 'C', 'R'], datasets: [{ data: [120, 40, 140] }] } });
  assertEqual(els(it).map((e) => e.seats.length).join(), '120,40,140', 'a parliament: a seat for each');
  const sg = make({ type: 'streamgraph', data: { labels: ['1', '2'], datasets: [{ data: [1, 3] }, { data: [2, 2] }] } });
  const s0 = sg.getDatasetMeta(0).stack, s1 = sg.getDatasetMeta(1).stack;
  assertEqual([s0[0][0], s1[0][1], s0[1][0], s1[1][1]].join(), '-1.5,1.5,-2.5,2.5', 'a streamgraph: the layers about zero');
});

t('CH13 charts: stacking, axes and looks — percent and stream stacking, axes in a stack sharing their side, a dark theme and themes of one\'s own, gradients and patterns as fills, responsive rules in both libraries\' forms, a sparkline', () => {
  const pc = make({ type: 'bar', data: { labels: ['a', 'b'], datasets: [{ data: [1, 3] }, { data: [3, 1] }] }, options: { scales: { x: { stacked: true }, y: { stacked: 'percent' } } } });
  assertEqual(pc.getDatasetMeta(1).stack.map((s) => s.join('-')).join(), '25-100,75-100', 'percent: each column sums to 100');
  assertEqual([pc.scales.y.max, pc.scales.y.ticks.at(-1).label].join(), '100,100%', 'its axis to 100%');
  const st = make({ type: 'line', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [1, 2, 3] }, { yAxisID: 'y2', data: [3, 2, 1] }] }, options: { scales: { y: { stack: 'p', stackWeight: 3 }, y2: { stack: 'p', stackWeight: 1 } } } });
  const [y1, y2] = [st.scales.y, st.scales.y2];
  near(y1.left, y2.left, 1e-9, 'axes in a stack: one slot at their side'); assert(y1.bottom < y2.top, 'one above the other, with a gap');
  near(y1.height / y2.height, 3, 1e-6, 'heights by their weights');
  assert(els(st, 1).every((e) => e.y >= y2.top - 1e-6 && e.y <= y2.bottom + 1e-6), 'the second line in its own band');
  const dark = make({ type: 'line', data: { labels: ['a', 'b'], datasets: [{ data: [1, 2] }] }, options: { theme: 'dark' } });
  assertEqual(dark.resolved.color, C.THEMES.dark.text, 'a dark theme: light words');
  assert(dark.svg.innerHTML.includes(C.THEMES.dark.grid) && dark.metas[0].auto.borderColor === C.PALETTES.night[0], 'its grid and its palette');
  C.Chart.registerTheme('ocean', { extends: 'dark', palette: ['#5ec8f2', '#7be0b5'], grid: 'rgba(94,200,242,0.2)', background: '#0b1d2a' });
  const oc = make({ type: 'bar', data: { labels: ['a'], datasets: [{ data: [1] }] }, options: { theme: 'ocean' } });
  assert(oc.metas[0].auto.backgroundColor === '#5ec8f2' && oc.svg.querySelector('[data-layer="background"] rect')?.getAttribute('fill') === '#0b1d2a', 'a theme of one\'s own: its palette and its background');
  const gr = make({ type: 'bar', data: { labels: ['a'], datasets: [{ data: [1], backgroundColor: { type: 'linear', angle: 90, stops: [[0, '#3d7dd8'], [1, '#2a9d8f']] } }, { data: [2], backgroundColor: { pattern: 'dots', color: '#e0793a' } }] } });
  const lg = gr.svg.querySelector('defs linearGradient'), pt = gr.svg.querySelector('defs pattern');
  assert(lg && lg.querySelectorAll('stop').length === 2 && Math.abs(+lg.getAttribute('y2') - 1) < 1e-9, 'a gradient: top to bottom, its two stops');
  assert(pt && [...gr.svg.querySelectorAll('[data-layer="datasets"] path')].some((p) => p.getAttribute('fill') === `url(#${pt.id})`), 'a pattern, used as the fill');
  assert(C.renderToSVG({ type: 'bar', data: { labels: ['a'], datasets: [{ data: [1], backgroundColor: { linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, '#fff'], [1, '#000']] } }] } }).includes('<linearGradient'), 'Highcharts\'s gradient, on the server too');
  assertEqual(C.cssPaint({ type: 'linear', angle: 90, stops: [[0, '#fff'], [1, '#000']] }), 'linear-gradient(180deg, #fff 0%, #000 100%)', 'a gradient as CSS (for the tooltip\'s swatch)');
  const rules = { type: 'line', data: { labels: ['a', 'b'], datasets: [{ label: 'x', data: [1, 2] }] } };
  const narrow = make({ ...rules, options: { responsive: { rules: [{ condition: { maxWidth: 500 }, chartOptions: { plugins: { legend: { display: false } } } }] } } }, 400);
  const wide = make({ ...rules, options: { responsive: { rules: [{ condition: { maxWidth: 500 }, chartOptions: { plugins: { legend: { display: false } } } }] } } }, 800);
  assert(!narrow.resolved.plugins.legend.display && wide.resolved.plugins.legend.display && narrow.activeRule && !wide.activeRule, 'Highcharts\'s rules: narrower than 500, no legend');
  const apexRule = make({ ...rules, options: { responsive: [{ breakpoint: 900, options: { aspectRatio: 1 } }, { breakpoint: 480, options: { aspectRatio: 3 } }] } }, 450);
  assertEqual(apexRule.height, 150, 'ApexCharts\'s breakpoints: the smallest that fits wins');
  const sp = make({ type: 'line', data: { labels: [1, 2, 3], datasets: [{ data: [1, 3, 2] }] }, options: { sparkline: true } });
  assert(Object.values(sp.scales).every((s) => s.options.display === false) && !sp.boxes.some((x) => x.id === 'legend'), 'a sparkline: no axes, no legend');
});

t('CH14 charts: annotations, plot bands and lines, data labels and a crosshair; charts in a group follow one another', () => {
  const c = make({ type: 'line', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [1, 5, 3] }] }, options: { scales: { y: { min: 0, max: 6, plotBands: [{ from: 4, to: 5, color: 'rgba(0,128,0,0.1)' }], plotLines: [{ value: 2, color: '#c00', label: { text: 'low' } }] } }, plugins: { annotation: { annotations: { goal: { type: 'line', scaleID: 'y', value: 4.5, borderColor: '#0a0', label: { display: true, content: 'Goal' } }, week: { type: 'box', xMin: 'a', xMax: 'b', backgroundColor: 'rgba(0,0,255,0.1)' }, peak: { type: 'point', xValue: 'b', yValue: 5, backgroundColor: '#f60' } } } } } });
  const y = c.scales.y, svg = c.svg, lines = [...svg.querySelectorAll('line')];
  assert(lines.some((l) => l.getAttribute('stroke') === '#0a0' && Math.abs(+l.getAttribute('y1') - y.getPixelForValue(4.5)) < 1e-6 && +l.getAttribute('x1') === c.chartArea.left), 'a line annotation across at its value');
  assert(lines.some((l) => l.getAttribute('stroke') === '#c00' && Math.abs(+l.getAttribute('y1') - y.getPixelForValue(2)) < 1e-6), 'a plot line from the axis');
  assert([...svg.querySelectorAll('rect')].some((r) => r.getAttribute('fill') === 'rgba(0,128,0,0.1)' && Math.abs(+r.getAttribute('y') - y.getPixelForValue(5)) < 1e-6), 'a plot band from 4 to 5');
  assert([...svg.querySelectorAll('rect')].some((r) => r.getAttribute('fill') === 'rgba(0,0,255,0.1)' && Math.abs(+r.getAttribute('x') - c.chartArea.left) < 1e-6), 'a box from a to b');
  assert([...svg.querySelectorAll('circle')].some((r) => r.getAttribute('fill') === '#f60'), 'a point');
  assert([...svg.querySelectorAll('text')].some((t) => t.textContent === 'Goal') && [...svg.querySelectorAll('text')].some((t) => t.textContent === 'low'), 'with their labels');
  assert(svg.querySelector('[data-layer="fill"] rect[fill="rgba(0,128,0,0.1)"]'), 'a band is behind the line');
  const dl = make({ type: 'bar', data: { labels: ['a', 'b'], datasets: [{ data: [12, 30], backgroundColor: ['#123456', '#eeeeee'] }] }, options: { plugins: { datalabels: { display: true, formatter: (v) => v + ' kg' } } } });
  const texts = [...dl.svg.querySelectorAll('[data-layer="datasets"] text')];
  assertEqual(texts.map((t) => t.textContent).join(), '12 kg,30 kg', 'data labels, through their formatter');
  assertEqual(texts.map((t) => t.getAttribute('fill')).join(), '#ffffff,#1b2430', 'in the middle of a bar: light on dark, dark on light');
  const top = make({ type: 'bar', data: { labels: ['a'], datasets: [{ data: [10] }] }, options: { plugins: { datalabels: { display: true, anchor: 'end', align: 'end' } } } });
  assert(+top.svg.querySelector('[data-layer="datasets"] text').getAttribute('y') < els(top)[0].y, 'anchor end, align end: above the bar');
  const many = make({ type: 'line', data: { labels: Array.from({ length: 40 }, (_, i) => i), datasets: [{ data: Array.from({ length: 40 }, () => 123456) }] }, options: { plugins: { datalabels: { display: 'auto', align: 'top' } } } });
  assert(many.svg.querySelectorAll('[data-layer="datasets"] text').length < 40, 'display "auto": labels that would overlap are left out');
  const pie = make({ type: 'pie', data: { labels: ['a', 'b'], datasets: [{ data: [1, 3] }] }, options: { plugins: { datalabels: { display: true, percent: true } } } });
  assertEqual([...pie.svg.querySelectorAll('[data-layer="datasets"] text')].map((t) => t.textContent).join(), '25%,75%', 'a pie\'s shares');
  // a crosshair, and a group
  const one = make({ type: 'line', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [1, 2, 3] }] }, options: { group: 'g', plugins: { crosshair: { enabled: true } } } });
  const two = make({ type: 'bar', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [3, 2, 1] }] }, options: { group: 'g', plugins: { crosshair: { enabled: true } } } });
  const x = one.scales.x.getPixelForValue(2), yy = (one.chartArea.top + one.chartArea.bottom) / 2;
  ptr(one, 'pointermove', x, yy);
  assert([...one.svg.querySelectorAll('[data-layer="over"] line')].some((l) => Math.abs(+l.getAttribute('x1') - x) < 1e-6), 'the crosshair at the pointer (on the nearest point)');
  assert([...one.svg.querySelectorAll('[data-layer="over"] text')].some((t) => t.textContent === 'c'), 'with the value on the axis');
  assertEqual(two.getActiveElements().map((a) => a.index).join(), '2', 'the other chart in the group: the same place');
  assertEqual(two.tooltip.model.title.join(), 'c', 'its tooltip there too');
  ptr(one, 'pointerleave', -10, -10);
  assertEqual(two.getActiveElements().length, 0, 'and both let go together');
});

t('CH15 charts: zoom and pan (by the API, the wheel, a drag), a ruler, limits, the navigator, a range selector, a brush on another chart, the toolbar', () => {
  const data = Array.from({ length: 101 }, (_, i) => ({ x: i, y: Math.sin(i / 8) }));
  const c = make({ type: 'line', data: { datasets: [{ data }] }, options: { scales: { x: { type: 'linear' } }, plugins: { zoom: { zoom: { wheel: { enabled: true }, drag: { enabled: true }, mode: 'x' }, pan: { enabled: true, mode: 'x', modifierKey: 'alt' }, limits: { x: { min: 'original', max: 'original' } } } } } });
  const x = c.scales.x, mid = (x.min + x.max) / 2;
  c.zoom(2);
  near(c.scales.x.min, mid - 25, 1e-9, 'zoom(2): half the range, about the middle'); near(c.scales.x.max, mid + 25, 1e-9, 'zoom(2): its end');
  near(c.getZoomLevel(), 2, 1e-9, 'getZoomLevel');
  c.pan({ x: -c.chartArea.width / 2 });
  assertEqual([c.scales.x.min, c.scales.x.max].join(), '50,100', 'pan: on by half a view, and stopped at the end of the data (limits: original)');
  c.zoom({ x: [10, 20] }); assertEqual([c.scales.x.min, c.scales.x.max].join(), '10,20', 'zoom to a range');
  c.resetZoom(); assertEqual([c.scales.x.min, c.scales.x.max].join(), '0,100', 'resetZoom');
  // a drag
  const a = c.chartArea, px = (v) => c.scales.x.getPixelForValue(v);
  ptr(c, 'pointerdown', px(20), a.top + 20); ptr(c, 'pointermove', px(40), a.top + 40);
  assert(c.svg.querySelector('[data-layer="over"] rect'), 'dragging: the rectangle shown');
  ptr(c, 'pointerup', px(40), a.top + 40);
  near(c.scales.x.min, 20, 1e-6, 'let go: zoomed to it'); near(c.scales.x.max, 40, 1e-6, 'to its end');
  ptr(c, 'pointerdown', px(30), a.top + 20, { altKey: true }); ptr(c, 'pointermove', px(25), a.top + 20, { altKey: true }); ptr(c, 'pointerup', px(25), a.top + 20, { altKey: true });
  near(c.scales.x.min, 25, 1e-6, 'with alt held: a pan instead');
  c.resetZoom();
  c.surface.dispatchEvent(new window.WheelEvent('wheel', { clientX: px(50), clientY: a.top + 10, deltaY: -100, bubbles: true, cancelable: true }));
  assert(c.scales.x.max - c.scales.x.min < 100 && c.scales.x.min > 0, 'the wheel zooms in about the pointer');
  const r = C.measureBetween(make({ type: 'line', data: { labels: ['a', 'b'], datasets: [{ data: [100, 125] }] }, options: { scales: { y: { min: 100, max: 125 } } } }), 0, 0, 0, 0);
  assert(r && r.text.length === 2, 'the measuring ruler gives its words');
  // the navigator
  const nav = make({ type: 'line', data: { datasets: [{ data }] }, options: { scales: { x: { type: 'linear' } }, plugins: { navigator: { enabled: true } } } });
  const nr = nav._navRect; assert(nr && nr.top > nav.chartArea.bottom, 'the navigator under the chart');
  ptr(nav, 'pointerdown', nr.right - 1, (nr.top + nr.bottom) / 2); ptr(nav, 'pointermove', (nr.left + nr.right) / 2, (nr.top + nr.bottom) / 2); ptr(nav, 'pointerup', 0, 0);
  near(nav.scales.x.max, 50, 1.5, 'its right handle pulled to the middle: the chart shows the first half');
  ptr(nav, 'pointerdown', (nr.left * 3 + nr.right) / 4, (nr.top + nr.bottom) / 2); ptr(nav, 'pointermove', (nr.left + nr.right) / 2, (nr.top + nr.bottom) / 2); ptr(nav, 'pointerup', 0, 0);
  near(nav.scales.x.min, 25, 1.5, 'its window moved: the same width further on');
  // a range selector on a time axis
  const days = Array.from({ length: 400 }, (_, i) => ({ x: Date.UTC(2025, 0, 1) + i * DAY, y: i }));
  const rs = make({ type: 'line', data: { datasets: [{ data: days }] }, options: { scales: { x: { type: 'time' } }, plugins: { rangeSelector: { enabled: true } } } });
  rs.selectRange('1m');
  const end = new Date(days.at(-1).x);
  assertEqual([rs.scales.x.min, rs.scales.x.max].join(), [Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 1, end.getUTCDate()), days.at(-1).x].join(), '1m: the last month');
  rs.selectRange('YTD'); assertEqual(rs.scales.x.min, Date.UTC(end.getUTCFullYear(), 0, 1), 'YTD: from the first of January');
  rs.selectRange('All'); assertEqual(rs.isZoomedOrPanned(), false, 'All: the whole');
  assert(rs._a11yEl.querySelectorAll('.clarity-chart-ranges button').length === 6, 'its buttons for the keyboard');
  // a brush
  const main = make({ type: 'line', data: { datasets: [{ data }] }, options: { id: 'main', scales: { x: { type: 'linear' } } } });
  const br = make({ type: 'line', data: { datasets: [{ data }] }, options: { scales: { x: { type: 'linear' } }, plugins: { brush: { enabled: true, target: 'main', selection: { min: 0, max: 50 } } } } });
  assertEqual([main.scales.x.min, main.scales.x.max].join(), '0,50', 'a brush\'s first selection on its target');
  const bx = (v) => br.scales.x.getPixelForValue(v), by = (br.chartArea.top + br.chartArea.bottom) / 2;
  ptr(br, 'pointerdown', bx(25), by); ptr(br, 'pointermove', bx(55), by); ptr(br, 'pointerup', 0, 0);
  near(main.scales.x.min, 30, 1.5, 'dragged in the brush: the other chart follows'); near(main.scales.x.max, 80, 1.5, 'the same width');
  main.zoom({ x: [10, 20] });
  assert([...br.svg.querySelectorAll('[data-layer="over"] rect')].some((q) => Math.abs(+q.getAttribute('x') - bx(10)) < 1), 'and the brush follows a zoom on its target');
  // the toolbar
  const tb = make({ type: 'line', data: { datasets: [{ data }] }, options: { scales: { x: { type: 'linear' } }, plugins: { toolbar: { display: true } } } });
  const buttons = [...tb.container.querySelectorAll('.clarity-chart-toolbar button')].map((b) => b.getAttribute('aria-label'));
  assertEqual(buttons.slice(0, 5).join(), 'Zoom in,Zoom out,Pan,Reset zoom,Download', 'the toolbar\'s buttons, named');
  tb.container.querySelector('[aria-label="Zoom in"]').click();
  near(tb.scales.x.max - tb.scales.x.min, 100 / 1.5, 1e-6, 'zoom in from the toolbar');
  tb.container.querySelector('[aria-label="Reset zoom"]').click(); assertEqual(tb.isZoomedOrPanned(), false, 'and back');
});

t('CH16 charts: drilldown and back, data that keeps coming, a view saved as a token, the data as CSV and SVG, the data as sound, many points gathered into groups', async () => {
  const c = make({ type: 'bar', data: { labels: ['Fruit', 'Veg'], datasets: [{ label: 'Sales', data: [10, 6], drilldown: ['fruit', null] }] }, options: { drilldown: { series: [{ id: 'fruit', name: 'Fruit', data: [['Apple', 6], ['Pear', 4]] }] } } });
  const e = els(c)[0];
  ptr(c, 'click', e.x, (e.y + e.base) / 2);
  assertEqual(c.data.labels.join() + ' ' + c.data.datasets[0].data.join(), 'Apple,Pear 6,4', 'a click on a point with a drilldown: its series');
  const back = c.container.querySelector('.clarity-chart-back');
  assertEqual(back?.textContent, '◂ Back to Fruit', 'and a way back');
  back.click();
  assertEqual(c.data.labels.join(), 'Fruit,Veg', 'back: as it was'); assert(!c.container.querySelector('.clarity-chart-back'), 'and the button gone');
  // streaming
  const s = new C.Chart(box(), { type: 'line', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [1, 2, 3] }] }, options: { animation: { duration: 1000, easing: 'linear' } } });
  for (let i = 0; i < 70; i++) GL.clock.step(1 / 60);
  const xOf = (k) => s._shownElements[0][k].x, before = [xOf(1), xOf(2)];
  s.addPoint(0, 4, { label: 'd', shift: true });
  assertEqual(s.data.labels.join() + ' ' + s.data.datasets[0].data.join(), 'b,c,d 2,3,4', 'addPoint with shift: one in, the first out');
  near(xOf(0), before[0], 1e-6, 'the marks slide: the point that was second starts where it was');
  for (let i = 0; i < 70; i++) GL.clock.step(1 / 60);
  near(xOf(0), s.scales.x.getPixelForValue(0), 1e-6, 'and moves to its new place');
  const ap = make({ type: 'line', data: { datasets: [{ data: [1, 2] }, { data: [5] }] } });
  ap.appendData([{ data: [3] }, { data: [6, 7] }], { maxPoints: 2 });
  assertEqual(ap.data.datasets.map((d) => d.data.join()).join(' | '), '2,3 | 6,7', 'appendData (ApexCharts), keeping two');
  // a view as a token
  const v = make({ type: 'line', data: { labels: ['a', 'b', 'c', 'd'], datasets: [{ data: [1, 2, 3, 4] }, { data: [4, 3, 2, 1] }] } });
  v.setView('x', 1, 2); v.hide(1);
  const token = v.saveView();
  assert(/^[\w-]+$/.test(token), 'a token fit for a URL: ' + token);
  v.resetView(); v.show(1);
  v.restoreView(token);
  assertEqual([v.scales.x.min, v.scales.x.max, v.isDatasetVisible(1)].join(), '1,2,false', 'restored: the zoom and the hidden dataset');
  // CSV
  const csv = make({ type: 'candlestick', data: { datasets: [{ label: 'ACME, Inc', data: [{ x: D0, o: 1, h: 4, l: 0, c: 3 }] }] } }).toCSV();
  assertEqual(csv.split('\n')[0], 'Label,"ACME, Inc Open","ACME, Inc High","ACME, Inc Low","ACME, Inc Close"', 'CSV: four columns for a candle, quoted where it needs to be');
  assertEqual(csv.split('\n')[1], `${new Date(D0).toISOString()},1,4,0,3`, 'a row of it');
  assert(v.toSVG().startsWith('<svg') && v.toSVG().includes('xmlns="http://www.w3.org/2000/svg"'), 'toSVG: a picture that stands alone');
  // sound
  const so = make({ type: 'line', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [1, 3, 2] }] } });
  const play = so.sonify({ duration: 900, low: 200, high: 800 });
  assertEqual(play.notes.map((n) => Math.round(n.frequency)).join(), '200,800,400', 'the lowest value the lowest note, the highest the highest, between them by ear (a ratio)');
  assert(play.notes[0].pan < 0 && play.notes[2].pan > 0, 'from left to right');
  GL.clock.step(0.35);
  assertEqual(so.getActiveElements().map((a) => a.index).join(), '1', 'each point shown as it sounds');
  GL.clock.step(1);
  assertEqual(await play.done, play.notes, 'and done when the last note ends');
  // data grouping
  const many = Array.from({ length: 5000 }, (_, i) => ({ x: Date.UTC(2026, 0, 1) + i * 36e5, y: i % 24 }));
  const dg = make({ type: 'line', data: { datasets: [{ data: many, pointRadius: 0 }] }, options: { scales: { x: { type: 'time' } }, plugins: { dataGrouping: { enabled: true } } } }, 600);
  const g = dg.getDatasetMeta(0);
  assert(g.parsed.length < 400 && g.grouping.size >= 36e5, 'five thousand hours drawn as a few hundred groups: ' + g.parsed.length);
  near(g.parsed[1].value, many.filter((p) => p.x >= g.parsed[1].groupStart && p.x < g.parsed[1].groupEnd).reduce((s2, p, _i, all) => s2 + p.y / all.length, 0), 1e-9, 'a group: the mean of its points');
  const oh = C.groupPoints([{ index: 0, open: 1, high: 3, low: 0, close: 2, value: 2 }, { index: 1, open: 2, high: 5, low: 1, close: 4, value: 4 }], 2, 'ohlc');
  assertEqual([oh[0].open, oh[0].high, oh[0].low, oh[0].close].join(), '1,5,0,4', 'candles gathered: the first open, the highest high, the lowest low, the last close');
});

t('CH17 charts: Highcharts and ApexCharts configuration, read as they write it — types, axes, stacking, tooltips, drilldown, stock charts; and their handles (series, setExtremes, updateSeries, toggleSeries, exec)', async () => {
  const H = C.fromHighcharts({ chart: { type: 'column' }, title: { text: 'Sales' }, xAxis: { categories: ['Q1', 'Q2'], plotBands: [{ from: 0, to: 0.5 }] }, yAxis: { title: { text: 'kg' }, min: 0 }, plotOptions: { series: { stacking: 'percent' } }, tooltip: { valueSuffix: ' kg' }, series: [{ name: 'Apples', data: [3, 5], color: '#c00' }, { name: 'Pears', data: [1, 2], type: 'spline' }] });
  assertEqual([H.type, H.data.labels.join(), H.data.datasets[1].type, H.data.datasets[1].tension, H.options.scales.y.stacked, H.options.scales.y.title.text, H.options.plugins.title.text].join(' '), 'bar Q1,Q2 line 0.4 percent kg Sales', 'a column chart: categories, a spline in it, percent stacking, titles');
  const hc = C.Highcharts.chart(box(), { chart: { type: 'column', animation: false }, xAxis: { categories: ['Q1', 'Q2'] }, tooltip: { valueSuffix: ' kg' }, series: [{ name: 'Apples', data: [3, 5] }] });
  assert(hc.chart instanceof C.Chart && hc.chart.type === 'bar', 'Highcharts.chart(): a chart');
  hc.chart.tooltip.setActiveElements([{ datasetIndex: 0, index: 1 }]);
  assertEqual(hc.chart.tooltip.model.body[0].lines[0], 'Apples: 5 kg', 'valueSuffix');
  hc.series[0].addPoint(7); assertEqual(hc.chart.data.datasets[0].data.join(), '3,5,7', 'series[0].addPoint');
  hc.yAxis[0].setExtremes(0, 20); assertEqual(hc.chart.scales.y.max, 20, 'yAxis[0].setExtremes');
  assert(hc.getCSV().startsWith('Label,Apples'), 'getCSV');
  const bar = C.fromHighcharts({ chart: { type: 'bar' }, xAxis: { categories: ['a', 'b'] }, series: [{ data: [1, 2] }] });
  assertEqual(bar.options.indexAxis + ' ' + bar.options.scales.y.labels.join(), 'y a,b', 'a Highcharts bar is across, its categories standing up');
  const pie = C.fromHighcharts({ chart: { type: 'pie' }, series: [{ innerSize: '50%', data: [{ name: 'A', y: 1 }, { name: 'B', y: 3, drilldown: 'b' }] }], drilldown: { series: [{ id: 'b', data: [['b1', 2], ['b2', 1]] }] } });
  assertEqual([pie.data.labels.join(), pie.data.datasets[0].data.join(), pie.data.datasets[0].cutout, pie.data.datasets[0].drilldown.join()].join(' '), 'A,B 1,3 50% ,b', 'points with names: labels, values, an inner size, a drilldown');
  const types = ['arearange', 'boxplot', 'candlestick', 'heatmap', 'sankey', 'xrange', 'treemap', 'solidgauge', 'waterfall', 'streamgraph', 'wordcloud', 'item'].map((t) => C.fromHighcharts({ chart: { type: t }, series: [{ data: [] }] }).type);
  assertEqual(types.join(), 'areaRange,boxplot,candlestick,heatmap,sankey,xrange,treemap,solidgauge,waterfall,streamgraph,wordcloud,item', 'Highcharts\'s types, by name');
  assertEqual(C.fromHighcharts({ chart: { type: 'boxplot' }, series: [{ data: [[1, 2, 3, 4, 5]] }] }).data.datasets[0].summary, true, 'a Highcharts box is a summary of five');
  const stock = C.Highcharts.stockChart(box(), { chart: { animation: false }, series: [{ type: 'candlestick', data: candles(60).map((d) => [d.x, d.o, d.h, d.l, d.c]) }, { type: 'sma', linkedTo: 0, params: { period: 10 } }] });
  assert(stock.chart.resolved.plugins.navigator.enabled && stock.chart.resolved.plugins.rangeSelector.enabled, 'stockChart: a navigator and a range selector');
  assertEqual(stock.chart.getDatasetMeta(1).label, 'SMA (10)', 'and the indicator linked to its series');
  // ApexCharts
  const A = C.fromApex({ chart: { type: 'area', stacked: true, toolbar: { show: true } }, series: [{ name: 'Visits', data: [[D0, 3], [D0 + DAY, 5]] }], xaxis: { type: 'datetime' }, stroke: { curve: 'smooth' }, fill: { type: 'gradient' }, dataLabels: { enabled: false }, annotations: { yaxis: [{ y: 4, borderColor: '#0a0', label: { text: 'Goal' } }] } });
  assertEqual([A.type, A.data.datasets[0].fill, A.data.datasets[0].tension, A.options.scales.x.type, A.options.scales.y.stacked, A.options.plugins.toolbar.display, A.options.plugins.zoom.zoom.drag.enabled, A.options.plugins.annotation.annotations[0].value].join(' '), 'line origin 0.4 time true true true 4', 'an area chart: smooth, stacked, on dates, a toolbar, zoom, an annotation');
  assert(C.isPaint(A.data.datasets[0].backgroundColor), 'fill gradient: a gradient');
  const donut = C.fromApex({ chart: { type: 'donut' }, series: [44, 55], labels: ['A', 'B'], plotOptions: { pie: { donut: { size: '70%' } } } });
  assertEqual([donut.type, donut.data.labels.join(), donut.data.datasets[0].data.join(), donut.data.datasets[0].cutout, donut.options.plugins.datalabels.percent].join(' '), 'doughnut A,B 44,55 70% true', 'a donut: numbers with labels, its size, its shares shown');
  const heat = C.fromApex({ chart: { type: 'heatmap' }, series: [{ name: 'Mon', data: [{ x: 'W1', y: 3 }] }], plotOptions: { heatmap: { colorScale: { ranges: [{ from: 0, to: 5, color: '#00f', name: 'low' }] } } } });
  assertEqual(heat.options.colorAxis.dataClasses[0].name, 'low', 'a heatmap\'s colour ranges');
  const ap = new C.ApexCharts(box(), { chart: { type: 'bar', id: 'sales', animations: { enabled: false } }, series: [{ name: 'A', data: [1, 2] }, { name: 'B', data: [3, 4] }], xaxis: { categories: ['x', 'y'] } });
  await ap.render();
  assert(ap.chart.type === 'bar' && C.ApexCharts.getChartByID('sales') === ap, 'new ApexCharts(…).render(), found by its id');
  assertEqual(ap.toggleSeries('B'), false, 'toggleSeries');
  await ap.updateSeries([{ name: 'A', data: [9, 9] }]);
  assertEqual(ap.chart.data.datasets.map((d) => d.data.join()).join(' | '), '9,9', 'updateSeries');
  C.ApexCharts.exec('sales', 'zoomX', 0, 0);
  assertEqual(ap.chart.scales.x.max, 1, 'ApexCharts.exec by id (a category axis keeps at least two)');
  ap.destroy();
  const rb = C.fromApex({ chart: { type: 'rangeBar' }, plotOptions: { bar: { horizontal: true } }, series: [{ data: [{ x: 'Design', y: [D0, D0 + 5 * DAY] }] }] });
  assertEqual(rb.type, 'timeline', 'a horizontal rangeBar: a timeline');
});

// ── 1.2: maps, 3D, networks and trees, Venn diagrams, parallel coordinates, Gantt ───────────────────
const MAPS = path.join(ROOT, 'packages/clarity-charts/maps');
let WORLD = null, TURKEY = null;
const maps = async () => { if (!WORLD) { WORLD = (await import(pathToFileURL(path.join(MAPS, 'world.js')).href)).default; TURKEY = (await import(pathToFileURL(path.join(MAPS, 'turkey.js')).href)).default; } return [WORLD, TURKEY]; };

t('CH18 charts: maps — the world by country code, Turkey by plate, GeoJSON of one\'s own; values joined to regions, colours from the colour axis, bubbles by place or by longitude and latitude, zoom, pan and a globe that turns', async () => {
  const [world, turkey] = await maps();
  assert(world.features.length > 150 && world.features.every((f) => f.id && f.name && f.rings.length), 'the world: a country per feature, with an ISO code and rings');
  assertEqual(turkey.features.length, 81, 'Turkey: 81 provinces');
  const c = make({ type: 'map', data: { datasets: [{ label: 'Score', map: world, data: [{ id: 'TR', value: 90 }, ['DE', 40], { id: 'FRA', value: 10 }, { name: 'Japan', value: 70 }, { id: 'XX', value: 1 }] }] } });
  const m = c.getDatasetMeta(0), byId = (id) => m.elements.find((e) => e.parsed.id === id);
  assertEqual(['TR', 'DE', 'FR', 'JP'].map((id) => byId(id).parsed.value).join(), '90,40,10,70', 'joined by ISO-2, by ISO-3 and by name; [code, value] pairs too');
  assertEqual(m.unmatched.length, 1, 'what matches no region is set aside');
  assert(byId('TR').color !== byId('FR').color && byId('BR').nodata, 'the colour follows the value; a region without one is grey');
  const tr = byId('TR');
  assert(tr.hit(tr.center.x, tr.center.y) && !tr.hit(c.chartArea.left + 1, c.chartArea.top + 1), 'a region is found under the pointer by its outline');
  assertEqual(c.getDatasetMeta(0).controller.label(c, m, tr), 'Turkey', 'the tooltip names the region');
  const before = tr.center.x;
  c.zoom(2); assertEqual(c._mapView?.k, 2, 'zoom: the map is drawn twice as large'); assert(Math.abs(byId('TR').center.x - c.chartArea.left - (c.chartArea.right - c.chartArea.left) / 2) > Math.abs(before - c.chartArea.left - (c.chartArea.right - c.chartArea.left) / 2) - 1, 'and moves out from the middle');
  c.pan({ x: 40, y: 0 }); assert(byId('TR').center.x > 0, 'pan moves it'); c.resetView(); assertEqual(c._mapView, null, 'resetView: the whole map again');
  const p = make({ type: 'map', data: { datasets: [{ map: turkey, data: [{ id: 'TR-34', value: 15 }, { plate: 6, value: 5 }, { name: 'İzmir', value: 4 }], labels: { display: true, key: 'plate' } }] }, options: { colorAxis: { type: 'logarithmic' } } });
  assertEqual(p.getDatasetMeta(0).parsed.filter((q) => Number.isFinite(q.value)).length, 3, 'Turkey: by code, by plate, by name');
  const g = { type: 'FeatureCollection', features: [{ type: 'Feature', id: 'sq', properties: { name: 'Square', 'hc-key': 'sq' }, geometry: { type: 'Polygon', coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]] } }] };
  const own = make({ type: 'map', data: { datasets: [{ map: g, joinBy: 'hc-key', data: [{ 'hc-key': 'sq', value: 3 }] }] } });
  assertEqual(own.getDatasetMeta(0).parsed[0].value, 3, 'GeoJSON of one\'s own, joined by one of its properties');
  const b = make({ type: 'map', data: { datasets: [{ map: world, data: [] }, { type: 'mapbubble', data: [{ id: 'US', value: 100 }, { lon: 29, lat: 41, name: 'Istanbul', value: 25 }] }] } });
  const [us, ist] = b.getDatasetMeta(1).elements;
  assert(us.radius > ist.radius && Number.isFinite(ist.x), 'bubbles: placed by a country or by longitude and latitude, as large as their value');
  const o = make({ type: 'map', data: { datasets: [{ map: world, projection: 'orthographic', rotate: [30, 30], data: [{ id: 'TR', value: 1 }] }] } });
  const visible = (id) => !o.getDatasetMeta(0).elements.find((e) => e.parsed.id === id).skip;
  assert(visible('TR') && !visible('AU'), 'a globe: the near side is drawn, the far side is not');
  o.pan({ x: 200, y: 0 }); assert(o._mapRotate && o._mapRotate[0] !== 30, 'dragging a globe turns it');
  assert(c.getDatasetMeta(0).controller.describe(c, m, String).includes('Turkey 90'), 'and it is described in words');
});

t('CH19 charts: 3D — columns and bars with depth from zero, side by side or one row behind another; pies and doughnuts tilted with a slice pulled out; points and a surface in a cube that turns', () => {
  const col = make({ type: 'column3d', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [3, 7, 5] }, { data: [2, 4, 6] }] } });
  const y = col.scales.y, [a, b] = [els(col, 0), els(col, 1)];
  assertEqual(y.min, 0, 'from zero');
  near(a[1].y, y.getPixelForValue(7), 1e-6, 'a column reaches its value');
  assert(a[0].x < b[0].x && a[0].bounds && a[0].bounds.r > a[0].bounds.l, 'two datasets side by side, each with an outline to point at');
  const rows = make({ type: 'column3d', data: { labels: ['a', 'b'], datasets: [{ data: [3, 7] }, { data: [2, 4] }] }, options: { grouped: false } });
  near(els(rows, 0)[0].x, els(rows, 1)[0].x, 1e-6, 'grouped: false — each dataset in its category\'s whole width');
  assert(els(rows, 1)[0].bounds.r > els(rows, 0)[0].bounds.r && rows.getDatasetMeta(1).z[0] > rows.getDatasetMeta(0).z[1], 'and the second row stands behind the first');
  const bar = make({ type: 'bar3d', data: { labels: ['a', 'b'], datasets: [{ data: [3, 7] }] } });
  assert(bar.getDatasetMeta(0).indexAxis === 'y' && els(bar)[1].x > els(bar)[0].x, '3D bars go across');
  const pie = make({ type: 'pie3d', data: { labels: ['a', 'b', 'c'], datasets: [{ data: [1, 2, 1], offset: [0, 20, 0] }] } });
  const sl = els(pie);
  near(sl.reduce((s, e) => s + e.share, 0), 1, 1e-9, 'the shares make the whole');
  assert(sl[1].hit(sl[1].center.x, sl[1].center.y) && !sl[1].hit(sl[0].center.x, sl[0].center.y), 'a slice is found under the pointer');
  assert(pie.getDatasetMeta(0).pie.ky < 1, 'tilted: the pie is an ellipse');
  const svg = C.renderToSVG({ type: 'doughnut3d', data: { labels: ['a', 'b'], datasets: [{ data: [1, 3] }] } }, { width: 400, height: 260 });
  assert((svg.match(/<path/g) ?? []).length >= 5, 'a doughnut: tops, outer and inner walls (' + (svg.match(/<path/g) ?? []).length + ')');
  const sc = make({ type: 'scatter3d', data: { datasets: [{ data: [{ x: 0, y: 0, z: 0 }, { x: 10, y: 10, z: 10 }, [5, 5, 5]] }] }, options: { chart3d: { axes: { z: { title: 'Depth' } } } } });
  const pts = els(sc), A = sc.chartArea;
  assert(pts.every((q) => q.x >= A.left && q.x <= A.right && q.y >= A.top && q.y <= A.bottom), 'the points are inside the chart');
  assert(pts[0].depth !== pts[1].depth && (pts[0].depth < pts[1].depth ? pts[0].radius > pts[1].radius : pts[1].radius > pts[0].radius), 'what is nearer is drawn larger');
  assert(pts[1].y < pts[0].y, 'higher values are higher up');
  const was = [pts[1].x, pts[1].y];
  sc._rot = { alpha: 10, beta: 120 }; sc.update('none');
  assert(Math.hypot(els(sc)[1].x - was[0], els(sc)[1].y - was[1]) > 5, 'turned (as by dragging): the points move');
  const grid = Array.from({ length: 5 }, (_, i) => Array.from({ length: 4 }, (_, j) => i + j));
  const sf = make({ type: 'surface', data: { datasets: [{ data: grid }] } });
  assert(els(sf).length >= 12 && els(sf).every((q) => typeof q.color === 'string' || q.color), 'a surface of 5 × 4 values: a coloured quad between each four');
  assert(sf.getDatasetMeta(0).controller.describe(sf, sf.getDatasetMeta(0), String).includes('5 by 4') || sf.getDatasetMeta(0).controller.describe(sf, sf.getDatasetMeta(0), String).includes('4 by 5'), 'described with its size');
});

t('CH20 charts: a network laid out by forces (the same each time, a node can be dragged), an organization chart from the top down and a tree graph from the left', () => {
  const links = [['a', 'b'], ['b', 'c'], ['c', 'a'], ['c', 'd'], ['d', 'e']];
  const L1 = C.forceLayout(5, [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4]].map(([s, t2]) => ({ s, t: t2 })), { w: 300, h: 200 }), L2 = C.forceLayout(5, [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4]].map(([s, t2]) => ({ s, t: t2 })), { w: 300, h: 200 });
  assertEqual(JSON.stringify(L1), JSON.stringify(L2), 'the same picture every time');
  assert(L1.every((p) => p.x >= 0 && p.x <= 300 && p.y >= 0 && p.y <= 200), 'inside its room');
  const dist = (i, j) => Math.hypot(L1[i].x - L1[j].x, L1[i].y - L1[j].y);
  assert(dist(0, 1) < dist(0, 4), 'linked nodes end up nearer than ones far apart in the graph');
  const n = make({ type: 'network', data: { datasets: [{ data: links, nodes: [{ id: 'a', name: 'Ann' }] }] } });
  const nodes = els(n).filter((e) => e.kind === 'node'), edges = els(n).filter((e) => e.kind === 'link');
  assertEqual(`${nodes.length} ${edges.length}`, '5 5', 'a node for each name, a line for each link');
  assertEqual(nodes.find((q) => q.node.id === 'c').node.links, 3, 'how many links a node has');
  assert(nodes.find((q) => q.node.id === 'c').radius > nodes.find((q) => q.node.id === 'e').radius, 'the more links, the larger');
  assertEqual(n.getDatasetMeta(0).controller.label(n, n.getDatasetMeta(0), nodes[0]), 'Ann', 'a node is named by its nodes entry');
  const e0 = edges[0]; assert(e0.hit((e0.x1 + e0.x2) / 2, (e0.y1 + e0.y2) / 2), 'a link is found under the pointer');
  n.getDatasetMeta(0).dragged.set('e', { x: n.chartArea.left + 10, y: n.chartArea.top + 10 }); n.update('none');
  const moved = els(n).find((q) => q.kind === 'node' && q.node.id === 'e');
  assert(Math.abs(moved.x - n.chartArea.left - 10) < 1e-6, 'a dragged node stays where it was put, after an update too');
  const team = [{ id: 'ceo', name: 'Mira', title: 'Chief' }, { id: 'a', parent: 'ceo', name: 'Jo' }, { id: 'b', parent: 'ceo', name: 'Ana' }, { id: 'a1', parent: 'a', name: 'Lee' }, { id: 'a2', parent: 'a', name: 'Ivy' }];
  const org = make({ type: 'organization', data: { datasets: [{ data: team }] } }), at = (c, id) => els(c).find((q) => q.node.id === id);
  assert(at(org, 'ceo').y < at(org, 'a').y && at(org, 'a').y < at(org, 'a1').y, 'an organization: each level below the one above');
  near(at(org, 'a').x, (at(org, 'a1').x + at(org, 'a2').x) / 2, 1e-6, 'a parent over the middle of its children');
  assert(at(org, 'a1').x < at(org, 'a2').x && at(org, 'a').bounds.r - at(org, 'a').bounds.l > 40, 'children in order, in boxes');
  const fromTo = make({ type: 'organization', data: { datasets: [{ data: [['ceo', 'a'], ['ceo', 'b'], ['a', 'c']], nodes: [{ id: 'ceo', title: 'Chief' }] }] } });
  assertEqual(els(fromTo).length, 4, 'or [from, to] links as Highcharts writes them, with nodes for names and titles');
  const tg = make({ type: 'treegraph', data: { datasets: [{ data: team }] } });
  assert(at(tg, 'ceo').x < at(tg, 'a').x && at(tg, 'a').x < at(tg, 'a1').x, 'a tree graph: from the left');
  assert(tg.getDatasetMeta(0).controller.describe(tg, tg.getDatasetMeta(0), String).includes('3 levels'), 'described by its levels');
});

t('CH21 charts: a Venn diagram (circles as large as their sets, overlapping as much as the sets share) and parallel coordinates (an axis for each dimension, numbers or words)', () => {
  near(C.circleOverlap(1, 1, 0), Math.PI, 1e-9, 'two circles in one place share all');
  near(C.circleOverlap(1, 1, 2), 0, 1e-9, 'touching, nothing');
  const lay = C.vennLayout([{ sets: ['A'], value: 10 }, { sets: ['B'], value: 6 }, { sets: ['A', 'B'], value: 2 }]);
  near(Math.PI * lay.A.r ** 2, 10, 1e-6, 'a circle as large as its set');
  near(C.circleOverlap(lay.A.r, lay.B.r, Math.hypot(lay.A.x - lay.B.x, lay.A.y - lay.B.y)), 2, 1e-4, 'and two overlap by what they share');
  const v = make({ type: 'venn', data: { datasets: [{ data: [{ sets: ['A'], value: 12 }, { sets: ['B'], value: 12 }, { sets: ['C'], value: 12 }, { sets: ['A', 'B'], value: 3 }, { sets: ['A', 'C'], value: 3 }, { sets: ['B', 'C'], value: 3 }, { sets: ['A', 'B', 'C'], value: 1 }] }] } });
  const r = els(v), ab = r[3], all = r[6], onlyA = r[0];
  assert(!all.skip && all.hit(all.center.x, all.center.y) && !ab.hit(all.center.x, all.center.y), 'the middle of three is the three, not two of them');
  assert(onlyA.hit(onlyA.center.x, onlyA.center.y) && !all.hit(onlyA.center.x, onlyA.center.y), 'a set\'s own part is its own');
  assertEqual(v.getDatasetMeta(0).controller.legendItems(v, v.getDatasetMeta(0)).map((q) => q.text).join(), 'A,B,C', 'the legend names the sets');
  const p = make({ type: 'parallel', data: { labels: ['Price', 'Seats', 'Drive'], datasets: [{ label: 'Cars', data: [[20, 4, 'FWD'], [40, 2, 'AWD'], { Price: 30, Seats: 7, Drive: 'FWD' }] }] } });
  const meta = p.getDatasetMeta(0), axes = meta.pc.axes;
  assertEqual(axes.map((a2) => a2.name).join(), 'Price,Seats,Drive', 'an axis for each label');
  assertEqual(axes[2].cats.join(), 'FWD,AWD', 'words: in the order first met');
  const [lo, hi] = [els(p)[0], els(p)[1]];
  assert(lo.pts[0][1] > hi.pts[0][1], 'a larger number is higher on its axis');
  assertEqual(els(p)[2].pts.filter(Boolean).length, 3, 'a row may be an object by dimension');
  const mid = [(lo.pts[0][0] + lo.pts[1][0]) / 2, (lo.pts[0][1] + lo.pts[1][1]) / 2];
  assert(lo.hit(mid[0], mid[1]), 'a line is found under the pointer');
  assertEqual(meta.controller.lines(p, meta, lo).join('; '), 'Price: 20; Seats: 4; Drive: FWD', 'its tooltip gives every value');
});

t('CH22 charts: Gantt — tasks with ids, arrows from the tasks they wait for, milestones as diamonds; and Highcharts\'s maps, 3D, networks, organization charts, tree graphs, Venn diagrams, parallel coordinates and Gantt charts read as it writes them', async () => {
  const tasks = [{ id: 'p', name: 'Plan', start: D0, end: D0 + 5 * DAY }, { id: 'b', name: 'Build', start: D0 + 6 * DAY, end: D0 + 20 * DAY, dependency: 'p', completed: { amount: 0.5 } }, { id: 's', name: 'Ship', start: D0 + 21 * DAY, milestone: true, dependency: ['b'] }];
  const g = make({ type: 'gantt', data: { datasets: [{ data: tasks }] }, options: { scales: { x: { type: 'time' } } } });
  const m = g.getDatasetMeta(0), ship = els(g)[2];
  assertEqual(m.parsed.map((q) => `${q.id}:${q.deps.join('+')}`).join(' '), 'p: b:p s:b', 'ids and what each waits for');
  assert(ship.parsed.milestone && ship.parsed.low === ship.parsed.value && ship.bounds.r - ship.bounds.l > 4, 'a milestone: a moment with a diamond to point at');
  assert(g.scales.x.max > ship.parsed.value, 'room for the diamond at the end');
  assertEqual(m.parsed[1].done, 0.5, 'completed: { amount } as Highcharts writes it');
  assert(m.controller.format(g, m, els(g)[1], String).includes('after p'), 'the tooltip says what it waits for');
  const svg = C.renderToSVG({ type: 'gantt', data: { datasets: [{ data: tasks }] }, options: { scales: { x: { type: 'time' } } } }, { width: 500, height: 240 });
  assert((svg.match(/L[\d.]+,[\d.]+L[\d.]+,[\d.]+Z" fill/g) ?? []).length >= 2, 'an arrowhead for each dependency');
  // Highcharts
  const H = (o) => C.fromHighcharts(o);
  const hg = C.Highcharts.ganttChart(box(), { chart: { animation: false }, series: [{ name: 'Launch', data: tasks }] });
  assert(hg.chart.type === 'gantt' && hg.chart.scales.x.type === 'time', 'Highcharts.ganttChart()');
  const net = H({ series: [{ type: 'networkgraph', keys: ['from', 'to'], data: [['a', 'b'], ['b', 'c']], nodes: [{ id: 'a', color: '#c00' }] }] });
  assertEqual([net.data.datasets[0].type ?? net.type, net.data.datasets[0].data[0].from, net.data.datasets[0].nodes.length].join(), 'network,a,1', 'a networkgraph: links and nodes');
  const org = H({ chart: { inverted: true }, series: [{ type: 'organization', keys: ['from', 'to'], data: [['ceo', 'cto']], nodes: [{ id: 'ceo', title: 'Chief' }] }] });
  assertEqual([org.data.datasets[0].type ?? org.type, org.data.datasets[0].inverted, org.options.indexAxis].join(), 'organization,true,', 'an organization chart, inverted: across');
  assertEqual(H({ series: [{ type: 'venn', data: [{ sets: ['A'], value: 2 }] }] }).data.datasets[0].type, 'venn', 'a Venn diagram');
  assertEqual(H({ series: [{ type: 'treegraph', data: [{ id: 'r' }, { id: 'c', parent: 'r' }] }] }).data.datasets[0].type, 'treegraph', 'a tree graph');
  const c3 = H({ chart: { type: 'column', options3d: { enabled: true, alpha: 15, beta: 15, depth: 50 } }, plotOptions: { column: { grouping: false } }, xAxis: { categories: ['a'] }, series: [{ data: [1] }] });
  assertEqual([c3.type, c3.options.chart3d.alpha, c3.options.chart3d.depth, c3.options.grouped].join(), 'column3d,15,50,false', 'options3d: columns with depth');
  assertEqual(H({ chart: { type: 'pie', options3d: { enabled: true, alpha: 45 } }, plotOptions: { pie: { innerSize: 100, depth: 45 } }, series: [{ data: [1, 2] }] }).type, 'doughnut3d', 'a 3D pie with a hole: a 3D doughnut');
  const s3 = H({ chart: { type: 'scatter', options3d: { enabled: true } }, zAxis: { min: 0, max: 10, title: { text: 'Z' } }, series: [{ data: [[1, 2, 3]] }] });
  assertEqual([s3.type, s3.options.chart3d.axes.z.max, s3.options.chart3d.axes.z.title].join(), 'scatter3d,10,Z', 'a 3D scatter with its z axis');
  const pc = H({ chart: { type: 'spline', parallelCoordinates: true }, xAxis: { categories: ['Price', 'Drive'] }, yAxis: [{ min: 0 }, { categories: ['FWD', 'AWD'] }], series: [{ name: 'Car', data: [20, 1] }] });
  assertEqual([pc.type, pc.data.labels.join(), pc.data.datasets[0].data[0].join(), pc.options.parallelAxes[0].min].join(' '), 'parallel Price,Drive 20,AWD 0', 'parallel coordinates: an axis for each category, words for the indexes of an axis of categories');
  const [world] = await maps();
  const hm = C.Highcharts.mapChart(box(), { chart: { map: world, animation: false }, series: [{ joinBy: ['iso-a2', 'code'], data: [{ code: 'TR', value: 5 }, { code: 'DE', value: 2 }] }] });
  assertEqual(hm.chart.getDatasetMeta(0).parsed.filter((q) => Number.isFinite(q.value)).length, 2, 'Highcharts.mapChart() with joinBy [map key, data key]');
});
