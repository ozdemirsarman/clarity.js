// @clarity-js/charts — graphs and sets, as Highcharts has them: a network of nodes and links laid out
// by forces (networkgraph, a node can be dragged), an organization chart and a tree graph, a Venn
// diagram of up to a handful of sets, and parallel coordinates (a line through an axis for each
// dimension). Each is a controller with the hooks the others have.

import { formatNumber } from './format.js';
import { shade, withAlpha, contrastOn, mix } from './fills.js';
import { niceStep } from './scale.js';
import { PALETTE } from './plugins.js';
import { num } from './controllers.js';

const themeOf = (chart) => chart.resolved.theme ?? {};
const fontOf = (chart, own) => ({ ...chart.resolved.font, ...(own ?? {}) });
const paletteOf = (chart, meta) => meta?.auto?.palette ?? chart.resolved.plugins?.colors?.palette ?? PALETTE;
const r1 = (v) => Math.round(v * 10) / 10;
const clip = (painter, text, w, f) => { const s = String(text ?? ''); if (painter.measure(s, f) <= w) return s; let k = s.length; while (k > 1 && painter.measure(s.slice(0, k) + '…', f) > w) k--; return k > 1 ? s.slice(0, k) + '…' : ''; };
const segDist = (x, y, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)); return Math.hypot(x - x1 - t * dx, y - y1 - t * dy); };

// links [from, to] or { from, to, weight }; nodes [{ id, name, color, radius }] optional
function graphOf(meta) {
  const ds = meta.dataset, idx = new Map(), nodes = [];
  const node = (id, extra = {}) => { const k = String(id); if (!idx.has(k)) { idx.set(k, nodes.length); nodes.push({ id: k, name: k, links: 0, ...extra }); } else Object.assign(nodes[idx.get(k)], extra); return idx.get(k); };
  for (const n of ds.nodes ?? []) node(n.id ?? n.name, { ...n, id: String(n.id ?? n.name), name: String(n.name ?? n.id) });
  const links = (ds.data ?? []).map((raw, i) => { const o = Array.isArray(raw) ? { from: raw[0], to: raw[1], weight: raw[2] } : raw ?? {}; const s = node(o.from), t = node(o.to); nodes[s].links++; nodes[t].links++; return { s, t, weight: num(o.weight ?? o.value ?? 1) || 1, raw, i }; });
  return { nodes, links, idx };
}

// ── a network laid out by forces (Fruchterman and Reingold), the same picture every time ─────────────
export function forceLayout(n, links, { w = 1, h = 1, iterations = 300, fixed = new Map() } = {}) {
  const k = Math.sqrt((w * h) / Math.max(1, n)) * 0.75, pos = Array.from({ length: n }, (_, i) => { const a = (i / Math.max(1, n)) * Math.PI * 2 * 1.618, r = 0.35 * Math.min(w, h) * Math.sqrt((i + 0.5) / n); return { x: w / 2 + Math.cos(a) * r, y: h / 2 + Math.sin(a) * r }; });
  for (const [i, p] of fixed) if (pos[i]) pos[i] = { ...p };
  let temp = Math.min(w, h) / 8;
  for (let it = 0; it < iterations; it++) {
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      let dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y, d = Math.hypot(dx, dy);
      if (d < 0.01) { dx = 0.01 * ((i * 7 + j) % 3 - 1 || 1); dy = 0.01; d = 0.015; }
      const f = (k * k) / d; disp[i].x += (dx / d) * f; disp[i].y += (dy / d) * f; disp[j].x -= (dx / d) * f; disp[j].y -= (dy / d) * f;
    }
    for (const l of links) { const a = pos[l.s], b = pos[l.t]; const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 0.01, f = ((d * d) / k) * Math.min(3, l.weight ?? 1) ** 0.3; disp[l.s].x -= (dx / d) * f; disp[l.s].y -= (dy / d) * f; disp[l.t].x += (dx / d) * f; disp[l.t].y += (dy / d) * f; }
    for (let i = 0; i < n; i++) {
      if (fixed.has(i)) continue;
      // a pull to the middle keeps parts that are not linked from drifting off
      disp[i].x += (w / 2 - pos[i].x) * 0.02 * k; disp[i].y += (h / 2 - pos[i].y) * 0.02 * k;
      const d = Math.hypot(disp[i].x, disp[i].y) || 1, step = Math.min(d, temp);
      pos[i].x = Math.max(0, Math.min(w, pos[i].x + (disp[i].x / d) * step)); pos[i].y = Math.max(0, Math.min(h, pos[i].y + (disp[i].y / d) * step));
    }
    temp *= 0.985;
  }
  return pos;
}
const network = {
  element: 'node', name: 'Network graph', axes: 'none', legend: 'none', colors: 'none',
  defaults: { aspectRatio: 1.5, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
  parse(chart, meta) { const g = graphOf(meta); meta.graph = g; return g.links.map((l) => ({ index: l.i, value: l.weight, name: `${g.nodes[l.s].name} — ${g.nodes[l.t].name}`, raw: l.raw, i: l.i })); },
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const a = chart.chartArea, g = meta.graph, pad = 24, top = pad + 10, W = a.right - a.left - pad * 2, H = a.bottom - a.top - pad - top, key = `${W}|${H}|${g.nodes.length}|${g.links.length}`;
    // the layout and the dragged nodes outlive an update (metas are made again on each)
    let st = NET.get(meta.dataset); if (!st) NET.set(meta.dataset, (st = { dragged: new Map() }));
    meta.dragged = st.dragged;
    if (st.key !== key || !st.layout) { st.layout = forceLayout(g.nodes.length, g.links, { w: W, h: H, iterations: meta.dataset.iterations ?? 300 }); st.key = key; }
    meta.layout = st.layout;
    const pal = paletteOf(chart, meta), maxDeg = Math.max(1, ...g.nodes.map((n) => n.links));
    const pos = g.nodes.map((n, i) => { const d = meta.dragged.get(n.id); return d ? { x: d.x, y: d.y } : { x: a.left + pad + meta.layout[i].x, y: a.top + top + meta.layout[i].y }; });
    const n0 = meta.parsed.length;
    const links = g.links.map((l) => { const p = pos[l.s], q = pos[l.t]; return { kind: 'link', datasetIndex: meta.index, index: l.i, x1: p.x, y1: p.y, x2: q.x, y2: q.y, s: l.s, t: l.t, weight: l.weight, skip: false, raw: l.raw, parsed: meta.parsed[l.i], hit: (x, y) => segDist(x, y, p.x, p.y, q.x, q.y) < 4, center: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 } }; });
    const nodes = g.nodes.map((n, i) => {
      const r = n.radius ?? n.marker?.radius ?? (meta.dataset.nodeRadius ?? 5) + 7 * Math.sqrt(n.links / maxDeg), c = n.color ?? pal[(n.group != null ? hash(n.group) : i) % pal.length];
      return { kind: 'node', datasetIndex: meta.index, index: n0 + i, k: i, node: n, x: pos[i].x, y: pos[i].y, radius: r, color: c, skip: false, parsed: { index: n0 + i, value: n.links, name: n.name }, hit: (x, y) => Math.hypot(x - pos[i].x, y - pos[i].y) <= r + 2, center: { x: pos[i].x, y: pos[i].y }, tip: { x: pos[i].x, y: pos[i].y - r } };
    });
    meta.elements = [...links, ...nodes];
  },
  initial(el) { return el; },
  draw(painter, meta, chart) {
    const th = themeOf(chart), f = fontOf(chart, { size: 11 }), act = meta.elements.find((e) => e.kind === 'node' && chart.isActive(meta.index, e.index));
    const near = act ? new Set([act.k, ...meta.elements.filter((e) => e.kind === 'link' && (e.s === act.k || e.t === act.k)).flatMap((e) => [e.s, e.t])]) : null;
    for (const e of meta.elements) if (e.kind === 'link') { const on = !near || (near.has(e.s) && near.has(e.t) && (e.s === act.k || e.t === act.k)); painter.line(e.x1, e.y1, e.x2, e.y2, { stroke: chart.isActive(meta.index, e.index) ? th.ink : on && act ? shade(act.color, -0.1) : th.axis, width: Math.min(4, 0.8 + Math.log2(1 + e.weight) * 0.6) * (chart.isActive(meta.index, e.index) ? 2 : 1), opacity: on ? 1 : 0.25 }); }
    for (const e of meta.elements) if (e.kind === 'node') {
      const on = !near || near.has(e.k);
      painter.circle(e.x, e.y, e.radius, { fill: e.color, stroke: act === e ? th.ink : th.bg, width: act === e ? 2 : 1.5, opacity: on ? 1 : 0.3 });
      if (meta.dataset.labels !== false && (e.radius > 7 || act === e || (near && near.has(e.k)))) painter.text(e.node.name, e.x, e.y - e.radius - 4, { fill: th.ink, font: f, align: 'center', baseline: 'bottom', opacity: on ? 1 : 0.3 });
    }
  },
  label(chart, meta, el) { return el.kind === 'node' ? el.node.name : el.parsed?.name ?? ''; },
  format(chart, meta, el) { return el.kind === 'node' ? `${el.node.links} link${el.node.links === 1 ? '' : 's'}` : `weight ${formatNumber(el.weight, { locale: chart.resolved.locale })}`; },
  swatch(chart, meta, el) { return el.color ?? themeOf(chart).axis; },
  describe(chart, meta) { const g = meta.graph, top = g.nodes.slice().sort((a, b) => b.links - a.links).slice(0, 3); return `${meta.label ? meta.label + ': ' : ''}${g.nodes.length} nodes and ${g.links.length} links; the most linked ${top.map((n) => `${n.name} (${n.links})`).join(', ')}`; },
};
const NET = new WeakMap();
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// ── trees: an organization chart (boxes, top down) and a tree graph (circles, left to right) ─────────
// [from, to] links (Highcharts's organization) or rows { id, parent, name, title } (its treegraph)
function treeOfRows(meta) {
  const ds = meta.dataset, byId = new Map(), order = [];
  // a row's own parent and children are words in the data; the tree's are the nodes themselves
  const node = (id, extra = {}) => { const k = String(id); if (!byId.has(k)) { byId.set(k, { id: k, name: k, children: [], parent: null }); order.push(k); } const { parent, children, ...own } = extra; void parent; void children; Object.assign(byId.get(k), own); return byId.get(k); };
  for (const n of ds.nodes ?? []) node(n.id, { ...n, id: String(n.id), name: String(n.name ?? n.id) });
  const rows = ds.data ?? [];
  rows.forEach((raw, i) => {
    if (Array.isArray(raw) || (raw && raw.from != null)) { const o = Array.isArray(raw) ? { from: raw[0], to: raw[1] } : raw; const p = node(o.from), c = node(o.to); if (!c.parent) { c.parent = p; p.children.push(c); } c.dataIndex = i; return; }
    if (raw && typeof raw === 'object') { const c = node(raw.id ?? raw.name ?? i, { ...raw, id: String(raw.id ?? raw.name ?? i), name: String(raw.name ?? raw.id ?? i), dataIndex: i }); if (raw.parent != null && raw.parent !== '') { const p = node(raw.parent); if (!c.parent) { c.parent = p; p.children.push(c); } } }
  });
  const nodes = order.map((k) => byId.get(k)), roots = nodes.filter((n) => !n.parent);
  const depth = (n, d) => { n.depth = d; n.children.forEach((c) => depth(c, d + 1)); };
  roots.forEach((r) => depth(r, 0));
  return { nodes, roots };
}
// places for a tree: leaves one after another, a parent over the middle of its children (a tidy tree, simply)
export function treeLayout(roots) {
  let next = 0;
  const place = (n) => { if (!n.children.length || n.collapsed) { n.u = next++; return; } n.children.forEach(place); n.u = (n.children[0].u + n.children.at(-1).u) / 2; };
  roots.forEach((r) => { place(r); next += 0.5; });
  return { span: Math.max(1, next - 0.5) };
}
function treeType(kind) {
  const org = kind === 'organization';
  return {
    element: 'node', name: org ? 'Organization chart' : 'Tree graph', axes: 'none', legend: 'none', colors: 'none',
    defaults: { aspectRatio: org ? 1.7 : 1.5, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
    parse(chart, meta) { const t = treeOfRows(meta); meta.tree = t; return t.nodes.map((n, i) => ({ index: i, value: n.children.length, name: n.name, raw: n, i })); },
    limits: () => [Infinity, -Infinity],
    update(chart, meta) {
      const a = chart.chartArea, t = meta.tree, { span } = treeLayout(t.roots), levels = Math.max(1, ...t.nodes.map((n) => n.depth)) + 1, across = meta.dataset.inverted ?? !org;
      const W = a.right - a.left, H = a.bottom - a.top, pal = paletteOf(chart, meta);
      // boxes as wide as the room for the leaves allows, as tall as the room for the levels
      const along = across ? W : H, wide = across ? H : W, gapL = along / levels, gapU = wide / Math.max(1, span);
      const bw = org ? Math.min(meta.dataset.nodeWidth ?? 170, (across ? gapL : gapU) * 0.92) : 0, bh = org ? Math.min(meta.dataset.nodeHeight ?? 52, (across ? gapU : gapL) * 0.66) : 0;
      const pos = (n) => { const l = (n.depth + 0.5) * gapL, u = (n.u + 0.5) * gapU; return across ? { x: a.left + l, y: a.top + u } : { x: a.left + u, y: a.top + l }; };
      const colorOf = (n) => n.color ?? (n.depth === 0 ? themeOf(chart).ink : pal[(n.parent?.depth === 0 ? n.parent.children.indexOf(n) : topIndex(n)) % pal.length]);
      meta.box = { bw, bh, across };
      meta.elements = t.nodes.map((n, i) => {
        const p = pos(n), r = org ? 0 : (meta.dataset.nodeRadius ?? 7), c = colorOf(n);
        const bounds = org ? { l: p.x - bw / 2, r: p.x + bw / 2, t: p.y - bh / 2, b: p.y + bh / 2 } : { l: p.x - r - 2, r: p.x + r + 2, t: p.y - r - 2, b: p.y + r + 2 };
        return { kind: 'node', datasetIndex: meta.index, index: i, node: n, x: p.x, y: p.y, radius: r, color: c, skip: false, raw: n, parsed: meta.parsed[i], bounds, center: p, tip: { x: p.x, y: bounds.t } };
      });
    },
    initial(el) { return el; },
    draw(painter, meta, chart) {
      const th = themeOf(chart), f = fontOf(chart, { size: 11 }), { bw, bh, across } = meta.box, byNode = new Map(meta.elements.map((e) => [e.node, e]));
      // the lines first: elbows for an organization, curves for a tree graph
      for (const e of meta.elements) for (const c of e.node.children) {
        const q = byNode.get(c); if (!q) continue;
        if (org) {
          if (across) { const x0 = e.x + bw / 2, x1 = q.x - bw / 2, xm = (x0 + x1) / 2; painter.path(`M${r1(x0)},${r1(e.y)}H${r1(xm)}V${r1(q.y)}H${r1(x1)}`, { stroke: th.axis, width: 1.5 }); }
          else { const y0 = e.y + bh / 2, y1 = q.y - bh / 2, ym = (y0 + y1) / 2; painter.path(`M${r1(e.x)},${r1(y0)}V${r1(ym)}H${r1(q.x)}V${r1(y1)}`, { stroke: th.axis, width: 1.5 }); }
        } else { const mx = (e.x + q.x) / 2, my = (e.y + q.y) / 2; painter.path(across ? `M${r1(e.x)},${r1(e.y)}C${r1(mx)},${r1(e.y)} ${r1(mx)},${r1(q.y)} ${r1(q.x)},${r1(q.y)}` : `M${r1(e.x)},${r1(e.y)}C${r1(e.x)},${r1(my)} ${r1(q.x)},${r1(my)} ${r1(q.x)},${r1(q.y)}`, { stroke: withAlpha(typeof q.color === 'string' ? q.color : '#888', 0.6), width: 1.5 }); }
      }
      for (const e of meta.elements) {
        const n = e.node, active = chart.isActive(meta.index, e.index);
        if (org) {
          const l = e.x - bw / 2, t = e.y - bh / 2, card = th.mode === 'dark' ? '#1e252e' : '#ffffff';
          painter.rect(l, t, bw, bh, { fill: active ? mix(card, e.color, 0.12) : card, stroke: active ? e.color : th.grid, width: active ? 2 : 1, radius: 6 });
          painter.rect(l, t, 5, bh, { fill: e.color, radius: 2 });
          const title = n.title ?? n.description, { big, small } = meta.box.fonts ??= orgFonts(painter, meta.elements, f, bw, bh);
          painter.text(clip(painter, n.name, bw - 18, big), l + 12, t + (title ? bh * 0.38 : bh / 2), { fill: th.ink, font: big, baseline: 'middle' });
          if (title) painter.text(clip(painter, title, bw - 18, small), l + 12, t + bh * 0.7, { fill: chart.resolved.color, font: small, baseline: 'middle' });
        } else {
          painter.circle(e.x, e.y, active ? e.radius + 2 : e.radius, { fill: e.color, stroke: th.bg, width: 1.5 });
          // leaves name themselves after the node, the root before it, the ones between above it (clear of the lines)
          const leaf = !n.children.length, root = !n.parent;
          if (across) painter.text(n.name, leaf ? e.x + e.radius + 5 : root ? e.x - e.radius - 5 : e.x, leaf || root ? e.y : e.y - e.radius - 4, { fill: th.ink, font: f, align: leaf ? 'left' : root ? 'right' : 'center', baseline: leaf || root ? 'middle' : 'bottom' });
          else painter.text(n.name, leaf ? e.x : e.x + e.radius + 5, leaf ? e.y + e.radius + 12 : e.y, { fill: th.ink, font: f, align: leaf ? 'center' : 'left', baseline: 'middle' });
        }
      }
    },
    label(chart, meta, el) { return el.node.name; },
    format(chart, meta, el) { const n = el.node; return [n.title, n.children.length ? `${n.children.length} under` : null].filter(Boolean).join(' · ') || (n.parent ? `under ${n.parent.name}` : 'top'); },
    swatch(chart, meta, el) { return el.color; },
    describe(chart, meta) { const t = meta.tree, levels = Math.max(0, ...t.nodes.map((n) => n.depth)) + 1; return `${meta.label ? meta.label + ': ' : ''}${t.nodes.length} people in ${levels} levels; at the top ${t.roots.map((r) => r.name + (r.title ? ` (${r.title})` : '')).join(', ')}`; },
  };
}
// one size of type for every box: the largest at which (nearly) every name and title fits
function orgFonts(painter, els, f, bw, bh) {
  const room = bw - 18, fit = (key, size, min, weight) => { let z = size; for (const e of els) { const t = String(e.node[key] ?? (key === 'title' ? e.node.description ?? '' : '')); while (z > min && painter.measure(t, { ...f, size: z, weight }) > room) z -= 0.5; } return { ...f, size: z, weight }; };
  return { big: fit('name', Math.min(13, Math.max(9, bh / 3.6)), 9, '600'), small: fit('title', Math.min(11, Math.max(8, bh / 4.6)), 8) };
}
const topIndex = (n) => { let q = n; while (q.parent && q.parent.parent) q = q.parent; return q.parent ? q.parent.children.indexOf(q) : 0; };

// ── a Venn diagram ───────────────────────────────────────────────────────────────────────────────
// the area two circles of radius r1 and r2 share at distance d
export function overlap(ra, rb, d) {
  if (d >= ra + rb) return 0;
  if (d <= Math.abs(ra - rb)) return Math.PI * Math.min(ra, rb) ** 2;
  const a = ra * ra * Math.acos((d * d + ra * ra - rb * rb) / (2 * d * ra)), b = rb * rb * Math.acos((d * d + rb * rb - ra * ra) / (2 * d * rb));
  return a + b - 0.5 * Math.sqrt((-d + ra + rb) * (d + ra - rb) * (d - ra + rb) * (d + ra + rb));
}
/** The distance at which two circles share an area (by halving). */
export function distanceFor(ra, rb, area) {
  if (area <= 0) return ra + rb + 1e-9;
  if (area >= Math.PI * Math.min(ra, rb) ** 2) return Math.abs(ra - rb);
  let lo = Math.abs(ra - rb), hi = ra + rb;
  for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (overlap(ra, rb, mid) > area) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
/** Circles for sets: [{ sets: ['A'], value }, { sets: ['A', 'B'], value }, …] → { A: { x, y, r }, … } (exact for two, close for more). */
export function vennLayout(rows) {
  const singles = rows.filter((r) => r.sets.length === 1), names = singles.map((r) => r.sets[0]);
  const rad = Object.fromEntries(singles.map((r) => [r.sets[0], Math.sqrt(Math.max(0, r.value) / Math.PI)]));
  const pair = (a, b) => rows.find((r) => r.sets.length === 2 && r.sets.includes(a) && r.sets.includes(b))?.value ?? 0;
  const dist = (a, b) => distanceFor(rad[a], rad[b], pair(a, b));
  const pos = {};
  if (names[0]) pos[names[0]] = { x: 0, y: 0 };
  if (names[1]) pos[names[1]] = { x: dist(names[0], names[1]), y: 0 };
  // each further set: where its distances to the first two meet (the law of cosines), then nudged towards all of them
  for (let k = 2; k < names.length; k++) {
    const c = names[k], a = names[0], b = names[1], dab = Math.max(1e-9, pos[b].x), dac = dist(a, c), dbc = dist(b, c);
    const x = (dac * dac - dbc * dbc + dab * dab) / (2 * dab), y = -Math.sqrt(Math.max(0, dac * dac - x * x));
    pos[c] = { x, y };
  }
  for (let it = 0; it < (names.length > 3 ? 400 : 0); it++) for (let i = 0; i < names.length; i++) for (let j = 0; j < names.length; j++) {
    if (i === j) continue;
    const a = names[i], b = names[j], want = dist(a, b), p = pos[a], q = pos[b], d = Math.hypot(p.x - q.x, p.y - q.y) || 1e-6, f = ((d - want) / d) * 0.02;
    p.x -= (p.x - q.x) * f; p.y -= (p.y - q.y) * f;
  }
  return Object.fromEntries(names.map((n) => [n, { ...pos[n], r: rad[n] }]));
}
const venn = {
  element: 'region', name: 'Venn diagram', axes: 'none', legend: 'points', colors: 'none',
  defaults: { aspectRatio: 1.4, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
  parse(chart, meta) {
    return (meta.dataset.data ?? []).map((raw, i) => { const sets = (raw.sets ?? (Array.isArray(raw) ? raw[0] : [])).map(String); return { index: i, value: num(raw.value ?? raw.size ?? (Array.isArray(raw) ? raw[1] : NaN)), sets, name: raw.name ?? sets.join(' ∩ '), raw, i }; });
  },
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const a = chart.chartArea, lay = vennLayout(meta.parsed.filter((p) => Number.isFinite(p.value))), names = Object.keys(lay), pal = paletteOf(chart, meta);
    const xs = names.flatMap((n) => [lay[n].x - lay[n].r, lay[n].x + lay[n].r]), ys = names.flatMap((n) => [lay[n].y - lay[n].r, lay[n].y + lay[n].r]);
    const bw = Math.max(...xs) - Math.min(...xs) || 1, bh = Math.max(...ys) - Math.min(...ys) || 1, s = Math.min((a.right - a.left) / bw, (a.bottom - a.top) / bh) * 0.92;
    const ox = (a.left + a.right) / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * s, oy = (a.top + a.bottom) / 2 - ((Math.max(...ys) + Math.min(...ys)) / 2) * s;
    const circles = Object.fromEntries(names.map((n, k) => [n, { x: ox + lay[n].x * s, y: oy + lay[n].y * s, r: lay[n].r * s, color: meta.parsed.find((p) => p.sets.length === 1 && p.sets[0] === n)?.raw?.color ?? pal[k % pal.length] }]));
    meta.circles = circles;
    const inside = (x, y) => names.filter((n) => Math.hypot(x - circles[n].x, y - circles[n].y) <= circles[n].r);
    // where a region's label goes: the point inside exactly its sets furthest from every edge (on a grid)
    const spot = (sets) => { let best = null; const c = sets.map((n) => circles[n]).filter(Boolean); if (!c.length) return null; const x0 = Math.min(...c.map((q) => q.x - q.r)), x1 = Math.max(...c.map((q) => q.x + q.r)), y0 = Math.min(...c.map((q) => q.y - q.r)), y1 = Math.max(...c.map((q) => q.y + q.r)); for (let gx = 0; gx <= 24; gx++) for (let gy = 0; gy <= 24; gy++) { const x = x0 + ((x1 - x0) * gx) / 24, y = y0 + ((y1 - y0) * gy) / 24, inn = inside(x, y); if (inn.length !== sets.length || !sets.every((n) => inn.includes(n))) continue; const m = Math.min(...names.map((n) => Math.abs(Math.hypot(x - circles[n].x, y - circles[n].y) - circles[n].r))); if (!best || m > best.m) best = { x, y, m }; } return best; };
    meta.elements = meta.parsed.map((p) => {
      const at = spot(p.sets), c = p.sets.length === 1 ? circles[p.sets[0]] : null;
      return { kind: 'region', datasetIndex: meta.index, index: p.i, sets: p.sets, color: c?.color ?? mix(circles[p.sets[0]]?.color ?? '#888', circles[p.sets[1]]?.color ?? '#888', 0.5), skip: !at, raw: p.raw, parsed: p, hit: (x, y) => { const inn = inside(x, y); return inn.length === p.sets.length && p.sets.every((n) => inn.includes(n)); }, center: at ? { x: at.x, y: at.y } : { x: 0, y: 0 }, tip: at ? { x: at.x, y: at.y - 6 } : { x: 0, y: 0 } };
    });
  },
  initial(el) { return el; },
  draw(painter, meta, chart) {
    const th = themeOf(chart), f = fontOf(chart, { size: 12 }), fmt = (v) => formatNumber(v, { locale: chart.resolved.locale });
    for (const [, c] of Object.entries(meta.circles)) painter.circle(c.x, c.y, c.r, { fill: withAlpha(typeof c.color === 'string' ? c.color : '#3d7dd8', 0.35), stroke: c.color, width: 1.5 });
    for (const e of meta.elements) {
      if (e.skip) continue;
      if (chart.isActive(meta.index, e.index)) painter.circle(e.center.x, e.center.y, 5, { fill: th.ink });
      const single = e.sets.length === 1, text = single ? `${e.parsed.name}` : fmt(e.parsed.value);
      painter.text(text, e.center.x, e.center.y, { fill: th.ink, font: single ? { ...f, weight: '600' } : f, align: 'center', baseline: 'middle' });
      if (single) painter.text(fmt(e.parsed.value), e.center.x, e.center.y + f.size * 1.2, { fill: chart.resolved.color, font: { ...f, size: f.size - 1 }, align: 'center', baseline: 'middle' });
    }
  },
  label(chart, meta, el) { return el.parsed.name; },
  format(chart, meta, el, fmt) { return fmt(el.parsed.value); },
  swatch(chart, meta, el) { return el.color; },
  legendItems(chart, meta) { return meta.parsed.filter((p) => p.sets.length === 1).map((p) => ({ text: p.name, fillStyle: meta.circles?.[p.sets[0]]?.color ?? '#888', strokeStyle: 'transparent', lineWidth: 0, hidden: false, index: p.i, pointStyle: 'circle' })); },
  describe(chart, meta, fmt) { return `${meta.label ? meta.label + ': ' : ''}${meta.parsed.map((p) => `${p.name} ${fmt(p.value)}`).join(', ')}`; },
};

// ── parallel coordinates ───────────────────────────────────────────────────────────────────────
// the dimensions are the labels; a row is an array (one value per dimension) or an object by dimension
const parallel = {
  element: 'line', name: 'Parallel coordinates', axes: 'none', alpha: 0.55,
  defaults: { aspectRatio: 1.9, interaction: { mode: 'nearest', intersect: true } },
  parse(chart, meta) {
    const dims = chart.data.labels ?? [];
    return (meta.dataset.data ?? []).map((raw, i) => ({ index: i, values: dims.map((d, k) => (Array.isArray(raw) ? raw[k] : raw?.[d])), value: NaN, name: raw?.name ?? `${meta.label || 'Row'} ${i + 1}`, raw, i }));
  },
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const dims = chart.data.labels ?? [], a = chart.chartArea, f = fontOf(chart), all = chart.metas.filter((m) => m.type === meta.type && chart.isDatasetVisible(m.index)).flatMap((m) => m.parsed);
    const top = a.top + f.size * 2.4, bottom = a.bottom - 6;
    // an axis for each dimension: numbers on a round scale, words in the order first met
    if (!chart._pcAxes || chart._pcStamp !== chart._updates) {
      chart._pcAxes = dims.map((d, k) => {
        const vals = all.map((p) => p.values[k]).filter((v) => v != null && v !== '');
        if (vals.length && vals.every((v) => typeof v === 'string' && !Number.isFinite(Number(v)))) { const cats = [...new Set(vals)]; return { name: String(d), cats, at: (v) => cats.indexOf(v) / Math.max(1, cats.length - 1), ticks: cats.map((c, j) => ({ v: c, t: j / Math.max(1, cats.length - 1), label: c })) }; }
        const own = chart.resolved.parallelAxes?.[k] ?? chart.resolved.parallelAxes?.[d] ?? {};
        let lo = own.min ?? Math.min(...vals.map(Number)), hi = own.max ?? Math.max(...vals.map(Number)); if (!(hi > lo)) { lo -= 1; hi += 1; }
        const step = niceStep(hi - lo, 4); if (own.min == null) lo = Math.floor(lo / step) * step; if (own.max == null) hi = Math.ceil(hi / step) * step;
        const ticks = []; for (let v = lo, j = 0; v <= hi + step * 1e-9 && j < 12; v += step, j++) ticks.push({ v, t: (v - lo) / (hi - lo), label: formatNumber(+v.toPrecision(10), { locale: chart.resolved.locale }) });
        return { name: String(d), at: (v) => (Number(v) - lo) / (hi - lo || 1), ticks, reversed: !!own.reversed };
      });
      chart._pcStamp = chart._updates;
    }
    const axes = chart._pcAxes, n = Math.max(1, axes.length - 1), X = (k) => a.left + 30 + ((a.right - a.left - 60) * k) / n, Y = (ax, t) => (ax.reversed ? top + (bottom - top) * t : bottom - (bottom - top) * t);
    meta.pc = { axes, X, Y, top, bottom };
    meta.elements = meta.parsed.map((p) => {
      const pts = axes.map((ax, k) => { const v = p.values[k]; const t = v == null || v === '' ? NaN : ax.at(v); return Number.isFinite(t) ? [X(k), Y(ax, t)] : null; });
      const ok = pts.filter(Boolean);
      return { kind: 'line', datasetIndex: meta.index, index: p.i, pts, skip: ok.length < 2, raw: p.raw, parsed: p, hit: (x, y) => { for (let k = 1; k < pts.length; k++) if (pts[k - 1] && pts[k] && segDist(x, y, pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1]) < 4) return true; return false; }, center: ok.length ? { x: ok[Math.floor(ok.length / 2)][0], y: ok[Math.floor(ok.length / 2)][1] } : { x: 0, y: 0 } };
    });
  },
  initial(el) { return el; },
  draw(painter, meta, chart) {
    const { axes, X, Y, top, bottom } = meta.pc, th = themeOf(chart), f = fontOf(chart, { size: 10 }), c = chart.option(meta, 'borderColor', 0) ?? meta.auto?.borderColor ?? PALETTE[0];
    const first = chart.metas.find((m) => m.type === meta.type && chart.isDatasetVisible(m.index));
    if (first === meta) {
      painter.layer('grid');
      axes.forEach((ax, k) => {
        painter.line(X(k), top, X(k), bottom, { stroke: th.axis, width: 1 });
        painter.text(ax.name, X(k), top - f.size * 1.3, { fill: th.ink, font: { ...f, size: 11, weight: '600' }, align: 'center', baseline: 'middle' });
        for (const tk of ax.ticks) { const y = Y(ax, tk.t); painter.line(X(k) - 3, y, X(k), y, { stroke: th.axis, width: 1 }); painter.text(tk.label, X(k) - 5, y, { fill: chart.resolved.color, font: f, align: 'right', baseline: 'middle' }); }
      });
      painter.layer('datasets');
    }
    const act = meta.elements.find((e) => chart.isActive(meta.index, e.index));
    for (const e of meta.elements) {
      if (e.skip || e === act) continue;
      const own = chart.option(meta, 'borderColor', e.index) ?? c;
      painter.path(runs(e.pts), { stroke: withAlpha(typeof own === 'string' ? own : PALETTE[0], act ? 0.15 : chart.option(meta, 'opacity', 0, null, 0.55)), width: chart.option(meta, 'borderWidth', 0, null, 1.5), join: 'round' });
    }
    if (act) painter.path(runs(act.pts), { stroke: shade(typeof c === 'string' ? c : PALETTE[0], -0.15), width: 3, join: 'round' });
  },
  label(chart, meta, el) { return el.parsed.name; },
  lines(chart, meta, el) { return meta.pc.axes.map((ax, k) => `${ax.name}: ${el.parsed.values[k] ?? '–'}`); },
  format(chart, meta, el) { return meta.pc.axes.map((ax, k) => `${ax.name} ${el.parsed.values[k] ?? '–'}`).join(', '); },
  swatch(chart, meta) { return chart.option(meta, 'borderColor', 0) ?? meta.auto?.borderColor; },
  describe(chart, meta) { return `${meta.label ? meta.label + ': ' : ''}${meta.parsed.length} rows across ${(chart.data.labels ?? []).length} dimensions (${(chart.data.labels ?? []).join(', ')})`; },
};
const runs = (pts) => { let d = '', pen = false; for (const p of pts) { if (!p) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${r1(p[0])},${r1(p[1])}`; pen = true; } return d; };

// ── dragging a node of a network ─────────────────────────────────────────────────────────────────
export const nodeDrag = {
  id: 'nodeDrag',
  defaults: { enabled: true },
  afterInit(chart) {
    if (typeof chart.surface?.addEventListener !== 'function') return;
    let drag = null;
    chart.surface.addEventListener('pointerdown', (e) => {
      if (chart.resolved?.plugins?.nodeDrag?.enabled === false) return;
      const p = chart._pos(e);
      for (const m of chart.metas) if (m.type === 'network' || m.type === 'networkgraph') { const n = m.elements.find((q) => q.kind === 'node' && Math.hypot(q.x - p.x, q.y - p.y) <= q.radius + 3); if (n) { drag = { m, id: n.node.id }; chart.surface.setPointerCapture?.(e.pointerId); e.stopPropagation(); return; } }
    });
    chart.surface.addEventListener('pointermove', (e) => { if (!drag) return; const p = chart._pos(e), a = chart.chartArea; drag.m.dragged.set(drag.id, { x: Math.max(a.left, Math.min(a.right, p.x)), y: Math.max(a.top, Math.min(a.bottom, p.y)) }); drag.moved = true; chart.update('none'); });
    const end = () => { if (drag?.moved) chart._justDragged = true; drag = null; };
    chart.surface.addEventListener('pointerup', end); chart.surface.addEventListener('pointercancel', end);
  },
};

export const GRAPH_TYPES = { network, networkgraph: network, organization: treeType('organization'), treegraph: treeType('treegraph'), venn, parallel, parallelCoordinates: parallel };
void contrastOn;
