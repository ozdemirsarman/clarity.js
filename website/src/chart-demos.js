// The configurations the charts docs page draws beyond Chart.js's types: each made up, no real data.

import world from '@clarity-js/charts/maps/world';
import turkey from '@clarity-js/charts/maps/turkey';

// a seeded random walk, so the page shows the same prices every time
function rand(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** About nine months of trading days of a made-up share: { x, o, h, l, c, v }. */
export function prices(days = 190) {
  const r = rand(7), out = [];
  let p = 48, t = Date.UTC(2026, 0, 2);
  while (out.length < days) {
    const wd = new Date(t).getUTCDay();
    if (wd !== 0 && wd !== 6) {
      const o = p, drift = Math.sin(out.length / 23) * 0.35 + 0.04, c = Math.max(5, o + drift + (r() - 0.5) * 2.2);
      out.push({ x: t, o: +o.toFixed(2), h: +(Math.max(o, c) + r() * 1.1).toFixed(2), l: +(Math.min(o, c) - r() * 1.1).toFixed(2), c: +c.toFixed(2), v: Math.round(800 + r() * 900 + Math.abs(c - o) * 400) });
      p = c;
    }
    t += 864e5;
  }
  return out;
}

/** The stock chart: candles, a moving average, volume on its own axis below, a navigator, ranges, a toolbar. */
export function stockConfig() {
  const days = prices();
  return {
    type: 'candlestick',
    data: { datasets: [
      { label: 'Price', data: days, yAxisID: 'y' },
      { type: 'sma', label: 'SMA (20)', linkedTo: 0, period: 20, borderColor: '#8a6fd1', yAxisID: 'y' },
      { type: 'bar', label: 'Volume', data: days.map((d) => ({ x: d.x, y: d.v })), yAxisID: 'volume', backgroundColor: days.map((d) => (d.c >= d.o ? 'rgba(38,166,154,0.45)' : 'rgba(239,83,80,0.45)')), barPercentage: 1, categoryPercentage: 0.8 },
    ] },
    options: {
      animation: false,
      interaction: { mode: 'index', intersect: false },
      scales: { y: { stack: 'panes', stackWeight: 3, position: 'right' }, volume: { stack: 'panes', stackWeight: 1, position: 'right', beginAtZero: true, ticks: { maxTicksLimit: 3 } } },
      plugins: {
        title: { display: true, text: 'A made-up share, 2026' },
        legend: { display: false },
        navigator: { enabled: true },
        rangeSelector: { enabled: true, buttons: [{ type: 'month', count: 1, text: '1m' }, { type: 'month', count: 3, text: '3m' }, { type: 'month', count: 6, text: '6m' }, { type: 'ytd', text: 'YTD' }, { type: 'all', text: 'All' }] },
        toolbar: { display: true, buttons: ['zoomIn', 'zoomOut', 'pan', 'reset', 'download'] },
        zoom: { zoom: { drag: { enabled: true }, wheel: { enabled: true }, mode: 'x' }, pan: { enabled: true, mode: 'x', modifierKey: 'shift' } },
        measure: { enabled: true, modifierKey: 'alt' },
        crosshair: { enabled: true, mode: 'xy' },
      },
    },
  };
}

const garden = [{ id: 'veg', name: 'Vegetables' }, { id: 'fruit', name: 'Fruit' }, { id: 'herbs', name: 'Herbs' },
  { name: 'Tomatoes', parent: 'veg', value: 34 }, { name: 'Courgettes', parent: 'veg', value: 21 }, { name: 'Beans', parent: 'veg', value: 14 }, { name: 'Leeks', parent: 'veg', value: 9 },
  { name: 'Apples', parent: 'fruit', value: 26 }, { name: 'Plums', parent: 'fruit', value: 12 }, { name: 'Currants', parent: 'fruit', value: 7 },
  { name: 'Basil', parent: 'herbs', value: 6 }, { name: 'Mint', parent: 'herbs', value: 4 }];
const hours = ['9', '10', '11', '12', '13', '14', '15', '16', '17'], weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

/** A chart for each type in the gallery, by its name. */
export const MORE_TYPES = {
  heatmap: { label: 'Heatmap', config: () => ({ type: 'heatmap', data: { datasets: [{ label: 'Visits', data: weekdays.flatMap((d, i) => hours.map((h, j) => ({ x: h, y: d, v: Math.round(20 + 60 * Math.sin((j + 1) / 3) * (1 - i * 0.12) + ((i * 7 + j * 3) % 11)) }))) }] }, options: { plugins: { title: { display: true, text: 'Visits by hour' }, datalabels: { display: true } }, colorAxis: { minColor: '#eef4fc', maxColor: '#1f4e8c' } } }) },
  treemap: { label: 'Treemap', config: () => ({ type: 'treemap', data: { datasets: [{ label: 'Harvest (kg)', data: garden }] }, options: { plugins: { title: { display: true, text: 'The garden\'s harvest' } } } }) },
  sunburst: { label: 'Sunburst', config: () => ({ type: 'sunburst', data: { datasets: [{ label: 'Harvest (kg)', data: [{ id: 'all', name: 'Harvest' }, ...garden.map((r) => (r.parent ? r : { ...r, parent: 'all' }))] }] }, options: { plugins: { title: { display: true, text: 'The garden\'s harvest' } } } }) },
  sankey: { label: 'Sankey', config: () => ({ type: 'sankey', data: { datasets: [{ label: 'Energy (GWh)', data: [{ from: 'Solar', to: 'Grid', flow: 42 }, { from: 'Wind', to: 'Grid', flow: 61 }, { from: 'Hydro', to: 'Grid', flow: 25 }, { from: 'Grid', to: 'Homes', flow: 54 }, { from: 'Grid', to: 'Industry', flow: 48 }, { from: 'Grid', to: 'Transport', flow: 19 }, { from: 'Grid', to: 'Losses', flow: 7 }] }] }, options: { plugins: { title: { display: true, text: 'Where the energy goes' } } } }) },
  boxplot: { label: 'Box plot', config: () => { const r = rand(3); const sample = (m, s) => Array.from({ length: 40 }, () => +(m + (r() + r() + r() - 1.5) * s).toFixed(1)).concat([m + s * 3.2]); return { type: 'boxplot', data: { labels: ['North', 'East', 'South', 'West'], datasets: [{ label: 'Delivery (days)', data: [sample(4, 1.2), sample(3, 0.8), sample(5, 1.6), sample(3.6, 1)] }] }, options: { plugins: { title: { display: true, text: 'How long deliveries take' } } } }; } },
  violin: { label: 'Violin', config: () => { const r = rand(5); const sample = (m, s) => Array.from({ length: 60 }, () => +(m + (r() + r() - 1) * s).toFixed(1)); return { type: 'violin', data: { labels: ['Morning', 'Noon', 'Evening'], datasets: [{ label: 'Minutes', data: [sample(22, 8), sample(35, 12), sample(28, 6)] }] }, options: { plugins: { title: { display: true, text: 'Time on the page' } } } }; } },
  funnel: { label: 'Funnel', config: () => ({ type: 'funnel', data: { labels: ['Visited', 'Signed up', 'Tried it', 'Paid', 'Stayed a year'], datasets: [{ label: 'People', data: [12000, 4100, 2300, 960, 610] }] }, options: { plugins: { title: { display: true, text: 'From a visit to a year' } } } }) },
  gauge: { label: 'Gauge', config: () => ({ type: 'gauge', data: { datasets: [{ label: 'km/h', data: [87], min: 0, max: 160, unit: ' km/h', bands: [{ from: 0, to: 100, color: '#9ccf9c' }, { from: 100, to: 130, color: '#ecd97a' }, { from: 130, to: 160, color: '#e89a8f' }] }] }, options: { plugins: { title: { display: true, text: 'Speed' } } } }) },
  radialBar: { label: 'Radial bar', config: () => ({ type: 'radialBar', data: { labels: ['Reading', 'Running', 'Saving'], datasets: [{ data: [72, 54, 88] }] }, options: { plugins: { title: { display: true, text: 'Goals this month' }, legend: { display: true, position: 'right' } } } }) },
  timeline: { label: 'Timeline', config: () => ({ type: 'timeline', data: { datasets: [{ label: 'Plan', distributed: true, data: [{ x: 'Research', y: ['2026-02-02', '2026-02-20'] }, { x: 'Design', y: ['2026-02-16', '2026-03-13'], completed: 1 }, { x: 'Build', y: ['2026-03-09', '2026-04-24'], completed: 0.6 }, { x: 'Test', y: ['2026-04-13', '2026-05-08'], completed: 0.1 }, { x: 'Launch', y: ['2026-05-11', '2026-05-15'] }] }] }, options: { plugins: { title: { display: true, text: 'A launch plan' }, legend: { display: false }, annotation: { annotations: { today: { type: 'line', scaleID: 'x', value: '2026-04-01', borderColor: '#c94f7c', borderDash: [4, 4], label: { display: true, content: 'Today', position: 'end' } } } } } } }) },
  waterfall: { label: 'Waterfall', config: () => ({ type: 'waterfall', data: { labels: ['Start', 'Sales', 'Services', 'Q1', 'Wages', 'Rent', 'Tax', 'End'], datasets: [{ label: 'Cash', data: [120, 86, 34, { isIntermediateSum: true }, -71, -24, -18, { isSum: true }] }] }, options: { plugins: { title: { display: true, text: 'Cash over the quarter (k)' }, legend: { display: false }, datalabels: { display: true, anchor: 'end', align: 'end', formatter: (v, c) => { const p = c.parsed; return p.kind === 'sum' ? String(p.value) : (p.delta > 0 ? '+' : '') + p.delta; } } } } }) },
  wordcloud: { label: 'Word cloud', config: () => ({ type: 'wordcloud', data: { datasets: [{ label: 'Words', data: [['charts', 40], ['signals', 33], ['components', 28], ['state', 26], ['markup', 22], ['axes', 19], ['legend', 17], ['tooltip', 16], ['zoom', 15], ['themes', 14], ['candles', 12], ['heatmap', 12], ['sankey', 11], ['canvas', 10], ['svg', 10], ['server', 9], ['labels', 9], ['ticks', 8], ['grid', 8], ['colour', 7], ['motion', 7], ['keyboard', 6], ['sound', 6], ['print', 5]] }] }, options: { plugins: { title: { display: true, text: 'What this page is about' } } } }) },
  item: { label: 'Parliament', config: () => ({ type: 'item', data: { labels: ['Green', 'Blue', 'Amber', 'Independent'], datasets: [{ label: 'Seats', data: [41, 37, 18, 4], backgroundColor: ['#2a9d8f', '#3d7dd8', '#e0a43a', '#8a94a0'] }] }, options: { plugins: { title: { display: true, text: 'A council of a hundred' } } } }) },
  streamgraph: { label: 'Streamgraph', config: () => { const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; const w = (a, b, c) => m.map((_, i) => Math.round(a + b * Math.sin(i / c + a))); return { type: 'streamgraph', data: { labels: m, datasets: [{ label: 'Jazz', data: w(10, 6, 2) }, { label: 'Folk', data: w(14, 8, 3) }, { label: 'Electronic', data: w(18, 10, 2.5) }, { label: 'Classical', data: w(8, 4, 4) }] }, options: { plugins: { title: { display: true, text: 'Listening by kind of music' } } } }; } },
  drilldown: { label: 'Drilldown', config: () => ({ type: 'bar', data: { labels: ['North', 'South', 'East', 'West'], datasets: [{ label: 'Orders', data: [420, 310, 260, 180], drilldown: ['north', 'south', null, null], borderRadius: 4 }] }, options: { plugins: { title: { display: true, text: 'Orders by region (click North or South)' }, legend: { display: false }, datalabels: { display: true, anchor: 'end', align: 'end' } }, drilldown: { series: [{ id: 'north', name: 'North', data: [['Harbour', 160], ['Hill', 140], ['Mill', 120]] }, { id: 'south', name: 'South', data: [['Bay', 130], ['Cross', 110], ['Ford', 70]] }] } } }) },
};

// ── maps, 3D, networks and trees, sets, many dimensions, a plan ──────────────────────────────────
const wave = (n, m) => Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => { const x = (i - (n - 1) / 2) / 3.2, y = (j - (m - 1) / 2) / 3.2; return +(Math.sin(x) * Math.cos(y) * 3 + 3 + Math.exp(-(x * x + y * y)) * 2).toFixed(2); }));
const team = [
  { id: 'lead', name: 'Mira Holt', title: 'Studio lead' },
  { id: 'art', parent: 'lead', name: 'Jonas Reed', title: 'Art' }, { id: 'code', parent: 'lead', name: 'Ana Ruiz', title: 'Code' }, { id: 'sound', parent: 'lead', name: 'Sam Okafor', title: 'Sound' },
  { id: 'a1', parent: 'art', name: 'Lee Park', title: 'Characters' }, { id: 'a2', parent: 'art', name: 'Ivy Chen', title: 'Levels' },
  { id: 'c1', parent: 'code', name: 'Tom Berg', title: 'Engine' }, { id: 'c2', parent: 'code', name: 'Nora Lind', title: 'Tools' }, { id: 's1', parent: 'sound', name: 'Eli Stone', title: 'Music' },
];
/** The second gallery: types for places, depth, links, sets and plans. */
export const EXTRA_TYPES = {
  world: { label: 'World map', config: () => { const r = rand(11); return { type: 'map', data: { datasets: [{ label: 'Readers (sample)', map: world, data: world.features.filter(() => r() < 0.7).map((f) => ({ id: f.id, value: Math.round(5 + r() * r() * 400) })) }] }, options: { plugins: { zoom: { zoom: { wheel: { enabled: true }, pinch: { enabled: true } }, pan: { enabled: true } }, toolbar: { display: true, buttons: ['zoomIn', 'zoomOut', 'reset'] }, title: { display: true, text: 'Readers by country, made up' } }, colorAxis: { type: 'logarithmic', minColor: '#eef4fc', maxColor: '#1f4e8c' } } }; } },
  turkey: { label: 'Turkey', config: () => { const r = rand(4); return { type: 'map', data: { datasets: [{ label: 'Orders (sample)', map: turkey, data: turkey.features.map((f) => ({ id: f.id, value: Math.round(20 + r() * 300) })), labels: { display: true, key: 'plate' } }] }, options: { plugins: { zoom: { zoom: { wheel: { enabled: true }, pinch: { enabled: true } }, pan: { enabled: true } }, toolbar: { display: true, buttons: ['zoomIn', 'zoomOut', 'reset'] }, title: { display: true, text: 'Orders by province, made up' } }, colorAxis: { minColor: '#fdf1e7', maxColor: '#b34d12' } } }; } },
  globe: { label: 'Globe', config: () => ({ type: 'map', data: { datasets: [{ label: 'Land', map: world, projection: 'orthographic', rotate: [20, 25], data: [] }, { type: 'mapbubble', label: 'Meetups (sample)', data: [{ id: 'TR', value: 30 }, { id: 'DE', value: 22 }, { id: 'EG', value: 9 }, { id: 'GB', value: 14 }, { id: 'IN', value: 26 }, { lon: 29, lat: 41, name: 'A harbour city', value: 12 }] }] }, options: { plugins: { zoom: { zoom: { wheel: { enabled: true } }, pan: { enabled: true } }, title: { display: true, text: 'Drag to turn the globe' } } } }) },
  column3d: { label: '3D columns', config: () => ({ type: 'column3d', data: { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], datasets: [{ label: 'North', data: [12, 19, 8, 15, 22, 17] }, { label: 'South', data: [7, 11, 14, 9, 13, 18] }] }, options: { plugins: { title: { display: true, text: 'Drag to turn it' } }, chart3d: { alpha: 12, beta: 18, depth: 50 } } }) },
  pie3d: { label: '3D pie', config: () => ({ type: 'pie3d', data: { labels: ['Rent', 'Food', 'Travel', 'Books', 'Other'], datasets: [{ data: [38, 24, 14, 9, 15], offset: [0, 16, 0, 0, 0] }] }, options: { plugins: { title: { display: true, text: 'Where a month goes' } } } }) },
  scatter3d: { label: '3D scatter', config: () => { const r = rand(9); const pts = (cx, cy, cz) => Array.from({ length: 40 }, () => ({ x: +(cx + (r() - 0.5) * 30).toFixed(1), y: +(cy + (r() - 0.5) * 30).toFixed(1), z: +(cz + (r() - 0.5) * 30).toFixed(1) })); return { type: 'scatter3d', data: { datasets: [{ label: 'Group A', data: pts(30, 30, 30) }, { label: 'Group B', data: pts(70, 60, 50) }] }, options: { plugins: { title: { display: true, text: 'Two groups in three dimensions' } }, chart3d: { axes: { x: { title: 'Width' }, y: { title: 'Height' }, z: { title: 'Depth' } } } } }; } },
  surface: { label: 'Surface', config: () => ({ type: 'surface', data: { datasets: [{ label: 'Height', data: wave(28, 28) }] }, options: { plugins: { title: { display: true, text: 'A surface of 28 × 28 values' } } } }) },
  network: { label: 'Network', config: () => ({ type: 'network', data: { datasets: [{ label: 'Who writes to whom', data: [['Ava', 'Ben'], ['Ava', 'Cai'], ['Ben', 'Cai'], ['Cai', 'Dee'], ['Dee', 'Eko'], ['Dee', 'Fay'], ['Eko', 'Fay'], ['Fay', 'Gus'], ['Gus', 'Hal'], ['Hal', 'Ivo'], ['Ivo', 'Gus'], ['Ava', 'Jin'], ['Jin', 'Kit'], ['Kit', 'Ava'], ['Dee', 'Lux'], ['Lux', 'Moe'], ['Moe', 'Dee'], ['Hal', 'Nia'], ['Cai', 'Fay']] }] }, options: { plugins: { title: { display: true, text: 'Drag a node; point at one to see its links' } } } }) },
  organization: { label: 'Organization', config: () => ({ type: 'organization', data: { datasets: [{ data: team }] }, options: { plugins: { title: { display: true, text: 'A small studio' } } } }) },
  venn: { label: 'Venn', config: () => ({ type: 'venn', data: { datasets: [{ data: [{ sets: ['Design'], value: 12 }, { sets: ['Code'], value: 12 }, { sets: ['Music'], value: 12 }, { sets: ['Design', 'Code'], value: 4 }, { sets: ['Design', 'Music'], value: 4 }, { sets: ['Code', 'Music'], value: 4 }, { sets: ['Design', 'Code', 'Music'], value: 2 }] }] }, options: { plugins: { title: { display: true, text: 'What a team of thirty can do' } } } }) },
  parallel: { label: 'Parallel', config: () => ({ type: 'parallel', data: { labels: ['Price', 'Range', 'Seats', 'Speed', 'Drive'], datasets: [{ label: 'Compact', data: [[21, 420, 4, 160, 'Front'], [24, 460, 5, 170, 'Front'], [19, 380, 4, 150, 'Front']] }, { label: 'Sport', data: [[48, 520, 2, 250, 'Rear'], [55, 480, 2, 270, 'All']] }, { label: 'Family', data: [[35, 600, 7, 190, 'All'], [31, 560, 7, 180, 'Front']] }] }, options: { plugins: { title: { display: true, text: 'Made-up cars, five ways at once' } } } }) },
  gantt: { label: 'Gantt', config: () => ({ type: 'gantt', data: { datasets: [{ label: 'Launch', distributed: true, data: [
    { id: 'plan', name: 'Plan', start: '2026-01-05', end: '2026-01-16', completed: 1 },
    { id: 'design', name: 'Design', start: '2026-01-19', end: '2026-02-06', dependency: 'plan', completed: 0.8 },
    { id: 'build', name: 'Build', start: '2026-02-09', end: '2026-03-13', dependency: 'design', completed: 0.3 },
    { id: 'docs', name: 'Docs', start: '2026-02-16', end: '2026-03-06', dependency: 'design' },
    { id: 'test', name: 'Test', start: '2026-03-09', end: '2026-03-27', dependency: ['build', 'docs'] },
    { id: 'ship', name: 'Ship', start: '2026-03-30', milestone: true, dependency: 'test' },
  ] }] }, options: { plugins: { title: { display: true, text: 'A launch plan with what waits for what' }, legend: { display: false } } } }) },
};
