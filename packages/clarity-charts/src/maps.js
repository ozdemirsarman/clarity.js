// @clarity-js/charts — maps, as Highcharts Maps has them: a region coloured by its value on a colour
// axis (map, choropleth), bubbles sized by a value (mapbubble) and points by longitude and latitude
// (mappoint), in a projection (equalEarth, naturalEarth, mercator, equirectangular, orthographic: a
// globe), fitted to the chart, zoomed and panned with the zoom plugin. The map data is a module of
// its own, so a page loads only the map it draws:
//
//   import world from '@clarity-js/charts/maps/world'      // the countries (ISO codes), Natural Earth 1:50m
//   import turkey from '@clarity-js/charts/maps/turkey'    // the 81 provinces (TR-34, plate 34)
//   new Chart(el, { type: 'map', data: { datasets: [{ map: turkey, data: [{ id: 'TR-34', value: 15.6 }, [6, 5.8]] }] } })
//
// A map of one's own is any GeoJSON FeatureCollection, or { features: [{ id, name, rings }] } as these are.

import { colorScaleOf } from './types.js';
import { formatNumber } from './format.js';
import { shade, contrastOn, withAlpha } from './fills.js';
import { PALETTE } from './plugins.js';

const RAD = Math.PI / 180;
const themeOf = (chart) => chart.resolved.theme ?? {};
const fmtOf = (chart) => (v) => formatNumber(v, { locale: chart.resolved.locale });

// ── projections: [longitude, latitude] in degrees → [x, y] with y up, in radians' units ────────────
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
export const PROJECTIONS = {
  equirectangular: (l, p) => [l * RAD, p * RAD],
  mercator: (l, p) => [l * RAD, Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, p)) * RAD) / 2))],
  equalEarth: (l, p) => { const t = Math.asin(M * Math.sin(p * RAD)), t2 = t * t, t6 = t2 * t2 * t2; return [(l * RAD * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))]; },
  naturalEarth: (l, p) => { const f = p * RAD, f2 = f * f, f4 = f2 * f2; return [l * RAD * (0.8707 - 0.131979 * f2 + f4 * (-0.013791 + f4 * (0.003971 * f2 - 0.001529 * f4))), f * (1.007226 + f2 * (0.015085 + f4 * (-0.044475 + 0.028874 * f2 - 0.005916 * f4)))]; },
};
/** A globe seen from above (longitude, latitude) = rotate: points on the far side are folded onto its edge, flagged. */
export function orthographic([l0, p0] = [0, 20]) {
  const sp0 = Math.sin(p0 * RAD), cp0 = Math.cos(p0 * RAD);
  return (l, p) => {
    const dl = (l - l0) * RAD, sp = Math.sin(p * RAD), cp = Math.cos(p * RAD), cosc = sp0 * sp + cp0 * cp * Math.cos(dl);
    let x = cp * Math.sin(dl), y = cp0 * sp - sp0 * cp * Math.cos(dl);
    if (cosc < 0) { const r = Math.hypot(x, y) || 1; x /= r; y /= r; return [x, y, true]; }
    return [x, y, false];
  };
}
const projectionOf = (name, rotate) => (name === 'orthographic' ? orthographic(rotate) : PROJECTIONS[name] ?? PROJECTIONS.equalEarth);

// ── map data: these modules' rings, or GeoJSON ───────────────────────────────────────────────────
const decoded = new WeakMap();
/** A map's features with their rings as [[lon, lat], …], read once. */
export function featuresOf(map) {
  if (!map) return [];
  if (decoded.has(map)) return decoded.get(map);
  let out;
  if (map.type === 'FeatureCollection' || Array.isArray(map.features) && map.features[0]?.geometry) {
    out = map.features.map((f, k) => {
      const g = f.geometry ?? {}, polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      const p = f.properties ?? {};
      return { ...p, id: f.id ?? p.id ?? p.iso_a2 ?? p.ISO_A2 ?? p.code ?? p.name ?? String(k), name: p.name ?? p.NAME ?? String(f.id ?? k), rings: polys.flat(), label: p.label ?? null };
    });
  } else {
    const s = map.scale ?? 1;
    out = (map.features ?? []).map((f) => ({ ...f, rings: f.rings.map((r) => { const pts = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; pts.push([x / s, y / s]); } return pts; }) }));
  }
  for (const f of out) if (!f.label) { const big = f.rings.reduce((a, r) => (r.length > (a?.length ?? 0) ? r : a), null); f.label = big ? [big.reduce((s, p) => s + p[0], 0) / big.length, big.reduce((s, p) => s + p[1], 0) / big.length] : [0, 0]; }
  decoded.set(map, out);
  return out;
}
/** The feature a data point joins: by id, ISO alpha-3, plate number, name (in any language given), case-insensitively. */
function finder(features, joinBy) {
  const idx = new Map(), key = (v) => String(v).toLowerCase();
  const add = (k, f) => { if (k != null && k !== '' && !idx.has(key(k))) idx.set(key(k), f); };
  for (const f of features) { if (joinBy) add(f[joinBy], f); add(f.id, f); add(f.iso3, f); add(f.plate, f); add(f.name, f); add(f.nameTr, f); add(f.nameEn, f); }
  return (k) => (k == null ? null : idx.get(key(k)) ?? null);
}
const JOIN = { 'iso-a2': 'id', 'iso-a3': 'iso3', 'hc-key': 'id', name: 'name' };
const joinKey = (raw, joinBy) => (Array.isArray(raw) ? raw[0] : raw && typeof raw === 'object' ? raw[joinBy] ?? raw.id ?? raw.code ?? raw.key ?? raw['hc-key'] ?? raw['iso-a2'] ?? raw.iso3 ?? raw.plate ?? raw.name : null);
const valueOf = (raw) => Number(Array.isArray(raw) ? raw[1] : raw && typeof raw === 'object' ? raw.value ?? raw.v ?? raw.y ?? raw.z : raw);

// ── the geography of a chart: one projection and one fit for every map dataset in it ─────────────────
function geoOf(chart) {
  if (chart._geo?.stamp === chart._updates) return chart._geo;
  const metas = chart.metas.filter((m) => m.controller.geo), base = metas.find((m) => m.dataset.map) ?? null;
  const map = base?.dataset.map ?? null, opt = (k, d) => base?.dataset[k] ?? chart.resolved.mapView?.[k] ?? d;
  const name = opt('projection', map?.projection ?? 'equalEarth'), rotate = chart._mapRotate ?? opt('rotate', [map ? (map.name === 'turkey' ? 35 : 10) : 0, map?.name === 'turkey' ? 39 : 20]);
  const proj = projectionOf(name, rotate), feats = featuresOf(map);
  // what is fitted: the whole map, the features named in fitTo, or the points of the other datasets
  const fitTo = opt('fitTo', null), pts = [];
  if (name === 'orthographic') pts.push([-1, -1], [1, 1]);
  else if (feats.length) for (const f of fitTo ? feats.filter((g) => fitTo.includes(g.id) || fitTo.includes(g.name)) : feats) for (const r of f.rings) for (const p of r) { const q = proj(p[0], p[1]); pts.push([q[0], q[1]]); }
  else for (const m of metas) for (const raw of m.dataset.data ?? []) { const ll = lonLat(raw); if (ll) { const q = proj(ll[0], ll[1]); pts.push([q[0], q[1]]); } }
  const a = chart.chartArea, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs, Infinity), x1 = Math.max(...xs, -Infinity), y0 = Math.min(...ys, Infinity), y1 = Math.max(...ys, -Infinity);
  const ok = Number.isFinite(x0) && x1 > x0, w = a.right - a.left, h = a.bottom - a.top;
  const s = ok ? Math.min(w / (x1 - x0 || 1), h / (y1 - y0 || 1)) * 0.98 : 1, cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2, mx = ok ? (x0 + x1) / 2 : 0, my = ok ? (y0 + y1) / 2 : 0;
  const v = chart._mapView ?? { k: 1, x: 0, y: 0 };
  const toScreen = (l, p) => { const q = proj(l, p); return [cx + (q[0] - mx) * s * v.k + v.x, cy - (q[1] - my) * s * v.k + v.y, q[2]]; };
  chart._geo = { stamp: chart._updates, proj, name, rotate, toScreen, feats, map, base, scale: s * v.k, center: [cx, cy], radius: name === 'orthographic' ? s * v.k : null, view: v };
  return chart._geo;
}
function lonLat(raw) {
  if (raw == null) return null;
  if (Array.isArray(raw) && raw.length >= 2 && typeof raw[0] === 'number' && typeof raw[1] === 'number') return [raw[0], raw[1]];
  if (typeof raw === 'object') { const lon = raw.lon ?? raw.lng ?? raw.longitude, lat = raw.lat ?? raw.latitude; if (lon != null && lat != null) return [Number(lon), Number(lat)]; }
  return null;
}
const r2 = (v) => Math.round(v * 10) / 10;
const inRing = (pts, x, y) => { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi) inside = !inside; } return inside; };

// ── the region map (choropleth) ─────────────────────────────────────────────────────────────────
const map = {
  element: 'region', name: 'Map', geo: true, axes: 'none', legend: 'none', colors: 'none', colorAxis: true, order: 100,
  defaults: { aspectRatio: 1.6, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
  parse(chart, meta) {
    // joinBy names a property of the map's features (Highcharts's 'iso-a2', 'hc-key' …: for these modules' maps, their id)
    const feats = featuresOf(meta.dataset.map), jb = meta.dataset.joinBy, joinBy = jb != null && feats.some((f) => f[jb] != null) ? jb : JOIN[jb] ?? jb, find = finder(feats, joinBy), byFeature = new Map();
    (meta.dataset.data ?? []).forEach((raw, i) => { const f = find(joinKey(raw, joinBy)); if (f) byFeature.set(f, { raw, i }); });
    meta.unmatched = (meta.dataset.data ?? []).filter((raw) => !find(joinKey(raw, joinBy)));
    return feats.map((f, k) => { const hit = byFeature.get(f); return { index: k, value: hit ? valueOf(hit.raw) : NaN, name: f.name, id: f.id, feature: f, raw: hit?.raw, i: k, dataIndex: hit?.i }; });
  },
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const g = geoOf(chart), scale = colorScaleOf(chart, meta), th = themeOf(chart), none = meta.dataset.nullColor ?? chart.resolved.colorAxis?.nullColor ?? (th.mode === 'dark' ? '#2b333d' : '#e4e8ed');
    meta.elements = meta.parsed.map((p) => {
      const rings = [];
      for (const r of p.feature.rings) {
        const pts = r.map((q) => g.toScreen(q[0], q[1]));
        if (g.name === 'orthographic' && pts.every((q) => q[2])) continue;
        rings.push(pts);
      }
      const d = rings.map((pts) => 'M' + pts.map((q) => `${r2(q[0])},${r2(q[1])}`).join('L') + 'Z').join('');
      const xs = rings.flat().map((q) => q[0]), ys = rings.flat().map((q) => q[1]);
      const own = chart.option(meta, 'backgroundColor', p.dataIndex ?? 0);
      const color = Number.isFinite(p.value) ? (p.raw?.color ?? (meta.dataset.backgroundColor != null ? own : scale.colorOf(p.value))) : none;
      const lab = g.toScreen(p.feature.label[0], p.feature.label[1]);
      return { kind: 'region', datasetIndex: meta.index, index: p.i, d, color, rings, nodata: !Number.isFinite(p.value), skip: !rings.length, raw: p.raw, parsed: p, grow: 1,
        bounds: xs.length ? { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) } : null,
        hit: (x, y) => rings.some((pts) => inRing(pts, x, y)), center: { x: lab[0], y: lab[1] }, tip: { x: lab[0], y: lab[1] - 4 } };
    });
  },
  initial(el) { return { ...el, grow: 0 }; },
  draw(painter, meta, chart) {
    const g = geoOf(chart), th = themeOf(chart), border = chart.option(meta, 'borderColor', 0) ?? th.bg, bw = chart.option(meta, 'borderWidth', 0, null, 0.6);
    if (g.name === 'orthographic') painter.circle(g.center[0] + g.view.x, g.center[1] + g.view.y, g.radius, { fill: meta.dataset.oceanColor ?? (th.mode === 'dark' ? '#16212c' : '#eaf2fb'), stroke: th.axis, width: 1 });
    const active = [];
    for (const e of meta.elements) {
      if (e.skip) continue;
      if (chart.isActive(meta.index, e.index)) { active.push(e); continue; }
      painter.path(e.d, { fill: e.color, stroke: border, width: bw, join: 'round', opacity: e.grow < 1 ? 0.3 + 0.7 * e.grow : null, clip: chart.clip });
    }
    for (const e of active) painter.path(e.d, { fill: e.nodata ? e.color : shade(e.color, -0.15), stroke: th.ink, width: 1.5, join: 'round', clip: chart.clip });
    const lab = meta.dataset.labels;
    if (lab?.display) {
      const f = { ...chart.resolved.font, size: 10, ...(lab.font ?? {}) };
      for (const e of meta.elements) {
        if (e.skip || !e.bounds) continue;
        const text = typeof lab.formatter === 'function' ? lab.formatter(e.parsed.value, { feature: e.parsed.feature, chart }) : String(e.parsed.feature[lab.key ?? 'name'] ?? '');
        const w = painter.measure(text, f);
        if (!text || w > (e.bounds.r - e.bounds.l) * (lab.fit ?? 1.1) || e.bounds.b - e.bounds.t < f.size) continue;
        painter.text(text, e.center.x, e.center.y, { fill: lab.color && lab.color !== 'auto' ? lab.color : contrastOn(e.color), font: f, align: 'center', baseline: 'middle' });
      }
    }
  },
  label(chart, meta, el) { return el.parsed?.name ?? ''; },
  format(chart, meta, el, fmt) { return Number.isFinite(el.parsed.value) ? fmt(el.parsed.value) : 'no data'; },
  lines(chart, meta, el, fmt) { return [`${meta.label ? meta.label + ': ' : ''}${Number.isFinite(el.parsed.value) ? fmt(el.parsed.value) : 'no data'}`]; },
  swatch(chart, meta, el) { return el.color; },
  describe(chart, meta, fmt) {
    const ps = meta.parsed.filter((p) => Number.isFinite(p.value)).sort((a, b) => b.value - a.value);
    if (!ps.length) return `${meta.label || 'Map'}: no values`;
    return `${meta.label ? meta.label + ': ' : ''}${ps.length} of ${meta.parsed.length} regions have values; highest ${ps.slice(0, 3).map((p) => `${p.name} ${fmt(p.value)}`).join(', ')}; lowest ${ps.at(-1).name} ${fmt(ps.at(-1).value)}`;
  },
};

// ── bubbles and points on a map ────────────────────────────────────────────────────────────────
function placesOf(chart, meta) {
  const base = meta.dataset.map ?? chart.metas.find((m) => m.controller.geo && m.dataset.map)?.dataset.map, find = finder(featuresOf(base)), labels = chart.data.labels ?? [];
  return (meta.dataset.data ?? []).map((raw, i) => {
    let ll = lonLat(raw), f = null;
    if (!ll) { f = find(joinKey(raw)); ll = f ? f.label : null; }
    return { index: i, value: valueOf(raw), name: String((raw && typeof raw === 'object' ? raw.name ?? raw.label : null) ?? f?.name ?? labels[i] ?? i + 1), lonLat: ll, raw, i };
  });
}
function dotType(kind) {
  return {
    element: 'point', name: kind === 'bubble' ? 'Bubble map' : 'Point map', geo: true, axes: 'none', legend: 'dataset', solid: true,
    defaults: { aspectRatio: 1.6, interaction: { mode: 'nearest', intersect: true } },
    parse: placesOf,
    limits: () => [Infinity, -Infinity],
    update(chart, meta) {
      const g = geoOf(chart), vals = meta.parsed.map((p) => Math.abs(p.value)).filter(Number.isFinite), hi = Math.max(1e-12, ...vals), a = chart.chartArea;
      const maxR = chart.option(meta, 'maxSize', 0, null, Math.min(a.right - a.left, a.bottom - a.top) * 0.08), minR = chart.option(meta, 'minSize', 0, null, 3);
      meta.elements = meta.parsed.map((p) => {
        const q = p.lonLat ? g.toScreen(p.lonLat[0], p.lonLat[1]) : [NaN, NaN, true];
        const r = kind === 'bubble' ? (Number.isFinite(p.value) ? minR + (maxR - minR) * Math.sqrt(Math.abs(p.value) / hi) : 0) : chart.option(meta, 'pointRadius', p.i, 'radius', 4);
        return { kind: 'point', datasetIndex: meta.index, index: p.i, x: q[0], y: q[1], radius: r, skip: !p.lonLat || q[2] || !Number.isFinite(q[0]), raw: p.raw, parsed: p, options: chart.pointOptions(meta, p.i), grow: 1 };
      });
    },
    initial(el) { return { ...el, radius: 0 }; },
    draw(painter, meta, chart) {
      const th = themeOf(chart), f = { ...chart.resolved.font, size: 11 };
      const els = meta.elements.filter((e) => !e.skip).sort((p, q) => q.radius - p.radius);
      for (const e of els) {
        const active = chart.isActive(meta.index, e.index), c = chart.option(meta, 'backgroundColor', e.index) ?? meta.auto?.borderColor ?? PALETTE[0];
        if (kind === 'bubble') painter.circle(e.x, e.y, e.radius, { fill: withAlpha(typeof c === 'string' ? c : PALETTE[0], active ? 0.85 : 0.6), stroke: active ? th.ink : th.bg, width: active ? 1.5 : 1 });
        else { painter.circle(e.x, e.y, active ? e.radius + 1.5 : e.radius, { fill: c, stroke: th.bg, width: 1.5 }); if (meta.dataset.labels !== false) painter.text(e.parsed.name, e.x + e.radius + 4, e.y, { fill: th.ink, font: f, baseline: 'middle' }); }
      }
    },
    label(chart, meta, el) { return el.parsed?.name ?? ''; },
    format(chart, meta, el, fmt) { return Number.isFinite(el.parsed.value) ? fmt(el.parsed.value) : ''; },
    swatch(chart, meta, el) { return chart.option(meta, 'backgroundColor', el.index) ?? meta.auto?.borderColor; },
  };
}

/** Zoom and pan on a map (the zoom plugin and the toolbar call these when a chart has no axes but a map). */
export function zoomMap(chart, factor, focal) {
  const a = chart.chartArea, c = [(a.left + a.right) / 2, (a.top + a.bottom) / 2], v = chart._mapView ?? { k: 1, x: 0, y: 0 }, f = focal ? [focal.x, focal.y] : c;
  const k = Math.max(1, Math.min(chart.resolved.mapView?.maxZoom ?? 24, v.k * factor)), s = k / v.k;
  chart._mapView = clampMap(chart, { k, x: (f[0] - c[0]) * (1 - s) + v.x * s, y: (f[1] - c[1]) * (1 - s) + v.y * s });
  if (k === 1) chart._mapView = null;
  chart.update('none');
}
export function panMap(chart, dx, dy) {
  const g = chart._geo;
  if (g?.name === 'orthographic') { const [l, p] = g.rotate; chart._mapRotate = [l - dx * (90 / (g.radius || 200)), Math.max(-89, Math.min(89, p + dy * (90 / (g.radius || 200))))]; chart.update('none'); return; }
  const v = chart._mapView ?? { k: 1, x: 0, y: 0 };
  chart._mapView = clampMap(chart, { ...v, x: v.x + dx, y: v.y + dy });
  chart.update('none');
}
function clampMap(chart, v) { const a = chart.chartArea, w = (a.right - a.left) * v.k / 2, h = (a.bottom - a.top) * v.k / 2; return { k: v.k, x: Math.max(-w, Math.min(w, v.x)), y: Math.max(-h, Math.min(h, v.y)) }; }

export const MAP_TYPES = { map: map, choropleth: map, mapbubble: dotType('bubble'), mappoint: dotType('point') };
void fmtOf;
