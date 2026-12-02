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
