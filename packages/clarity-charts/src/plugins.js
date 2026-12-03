// @clarity-js/charts — the plugins Chart.js has built in: title, subtitle, legend, tooltip, filler,
// decimation and colors. Each is a plain object with hooks (beforeDraw, afterEvent …) and its
// defaults, as a plugin of your own would be: Chart.register(myPlugin), or config.plugins.

import { pointShape, runsOf, pathThrough, tipPoint } from './controllers.js';
import { cssPaint } from './fills.js';
import { formatNumber } from './format.js';
import { formatTime, TIME_FORMATS } from './axes.js';

const lineOf = (f) => (f?.size ?? 12) * (f?.lineHeight ?? 1.2);
const font = (chart, own) => ({ ...chart.resolved.font, ...(own ?? {}) });
const ROUND = new Set(['pie', 'doughnut', 'polarArea']);
// a type whose legend and tooltip speak of its points (slices, cells, segments, nodes), not its datasets
export const perPoint = (m) => !!m && (ROUND.has(m.type) || m.controller?.legend === 'points');

/** The colours datasets take when they name none (the colors plugin; Chart.defaults.plugins.colors.palette to change them). */
export const PALETTE = ['#3d7dd8', '#e0793a', '#2a9d8f', '#c94f7c', '#8a6fd1', '#c99a1e', '#5b8c3a', '#6f7d8c'];
const alpha = (hex, a) => { const m = /^#([0-9a-f]{6})$/i.exec(hex); if (!m) return hex; const n = parseInt(m[1], 16); return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`; };
export function colorize(chart) {
  const o = chart.resolved.plugins?.colors ?? {};
  if (o.enabled === false) return;
  const pal = o.palette ?? PALETTE;
  let k = 0;
  for (const m of chart.metas) {
    const ds = m.dataset, own = ds.backgroundColor != null || ds.borderColor != null;
    m.auto = null;
    if (m.controller.colors === 'none') continue;
    if (own && !o.forceOverride) continue;
    if (ROUND.has(m.type)) { const n = (ds.data ?? []).length; m.auto = { backgroundColor: Array.from({ length: n }, (_, i) => (m.type === 'polarArea' ? alpha(pal[i % pal.length], 0.6) : pal[i % pal.length])), borderColor: chart.resolved.theme?.bg ?? 'var(--clarity-chart-bg, #fff)' }; continue; }
    if (m.controller.colors === 'points') { const n = m.controller.count?.(m, chart) ?? (ds.data ?? []).length; m.auto = { backgroundColor: Array.from({ length: n }, (_, i) => pal[i % pal.length]), borderColor: chart.resolved.theme?.bg ?? 'var(--clarity-chart-bg, #fff)', palette: pal }; continue; }
    const c = pal[k++ % pal.length];
    m.auto = { borderColor: c, backgroundColor: m.type === 'bar' || m.controller.solid ? c : alpha(c, m.type === 'bubble' || m.type === 'radar' ? 0.35 : m.controller.alpha ?? 0.5), palette: pal, colorIndex: k - 1 };
  }
}
const colors = { id: 'colors', defaults: { enabled: true, forceOverride: false } };

// ── title and subtitle ───────────────────────────────────────────────────────────
function titleBox(id, weight, defaultsOwn) {
  return {
    id, defaults: defaultsOwn,
    beforeLayout(chart, _args, o) {
      if (!o.display) return;
      const lines = [o.text].flat().filter((t) => t != null && t !== '').map(String);
      if (!lines.length) return;
      const f = font(chart, o.font), pad = typeof o.padding === 'number' ? { top: o.padding, bottom: o.padding } : { top: 0, bottom: 0, ...(o.padding ?? {}) };
      const vertical = o.position === 'left' || o.position === 'right';
      chart.addBox({
        id, weight: o.weight ?? weight, position: o.position ?? 'top',
        size: () => lines.length * lineOf(f) + pad.top + pad.bottom,
        draw(p, r) {
          const x = o.align === 'start' ? r.left : o.align === 'end' ? r.right : (r.left + r.right) / 2;
          lines.forEach((line, i) => {
            if (vertical) { const cx = o.position === 'left' ? r.left + pad.top + lineOf(f) * (i + 0.8) : r.right - pad.top - lineOf(f) * (lines.length - i - 0.8); p.text(line, cx, (r.top + r.bottom) / 2, { fill: o.color ?? chart.resolved.color, font: f, align: 'center', rotate: o.position === 'left' ? -90 : 90 }); }
            else p.text(line, x, r.top + pad.top + lineOf(f) * (i + 0.8), { fill: o.color ?? chart.resolved.theme?.ink ?? 'var(--clarity-chart-ink, #1b2430)', font: f, align: o.align === 'start' ? 'left' : o.align === 'end' ? 'right' : 'center' });
          });
        },
      });
    },
  };
}
const title = titleBox('title', 2000, { display: false, text: '', position: 'top', align: 'center', padding: 10, font: { weight: 'bold', size: 14 } });
const subtitle = titleBox('subtitle', 1500, { display: false, text: '', position: 'top', align: 'center', padding: { top: 0, bottom: 10 }, font: { size: 12 } });

// ── legend ────────────────────────────────────────────────────────────────────
/** The legend's items, as Chart.js makes them: a dataset each, or a data point each for pie, doughnut and polar area. */
export function generateLabels(chart) {
  const m0 = chart.metas[0], round = chart.metas.length && perPoint(m0) && (ROUND.has(chart.type) || m0.type === chart.type);
  if (round && m0.controller.legendItems) return m0.controller.legendItems(chart, m0);
  if (round && !ROUND.has(m0.type)) { const labels = chart.data.labels ?? []; return (m0.parsed ?? []).map((p, i) => ({ text: String(p.name ?? labels[i] ?? i + 1), fillStyle: chart.fillOf(m0, i), strokeStyle: chart.strokeOf(m0, i), lineWidth: 0, hidden: !chart.getDataVisibility(i), index: i, pointStyle: 'circle' })); }
  if (round) {
    const m = chart.metas[0], labels = chart.data.labels ?? [];
    return (m.dataset.data ?? []).map((_, i) => { const o = chart.arcOptions(m, i); return { text: String(labels[i] ?? i + 1), fillStyle: o.backgroundColor, strokeStyle: o.borderColor, lineWidth: o.borderWidth, hidden: !chart.getDataVisibility(i), index: i, pointStyle: 'circle' }; });
  }
  return chart.metas.filter((m) => m.controller.legend !== 'none').map((m) => {
    const line = m.type === 'line' || m.type === 'radar' || m.type === 'scatter' || m.type === 'bubble';
    const lo = line ? chart.lineOptions(m) : null, po = chart.pointOptions(m, 0), bo = m.type === 'bar' ? chart.barOptions(m, 0) : null;
    const item = { text: m.label || `Dataset ${m.index + 1}`, fillStyle: bo?.backgroundColor ?? po.backgroundColor, strokeStyle: lo?.borderColor ?? bo?.borderColor ?? po.borderColor, lineWidth: line ? Math.min(3, lo.borderWidth) : bo?.borderWidth ?? 0, lineDash: lo?.borderDash, hidden: !chart.isDatasetVisible(m.index), datasetIndex: m.index, pointStyle: po.pointStyle };
    return m.controller.legendItem ? Object.assign(item, m.controller.legendItem(chart, m)) : item;
  });
}
const legend = {
  id: 'legend',
  defaults: { display: true, position: 'top', align: 'center', fullSize: true, reverse: false, weight: 1000, onClick: null, onHover: null, onLeave: null, labels: { boxWidth: 40, boxHeight: undefined, padding: 10, usePointStyle: false, pointStyle: undefined, color: undefined, font: {}, filter: null, sort: null, generateLabels: null, textAlign: 'left' }, title: { display: false, text: '', padding: 10 } },
  beforeLayout(chart, _args, o) {
    const want = o.display && !(o.display === 'auto' && chart.metas.length < 2) && !(ROUND.has(chart.type) ? false : chart.metas.length === 0 || chart.metas.every((m) => m.controller.legend === 'none'));
    chart.legend = { items: [], hits: [], options: o, get legendItems() { return this.items; }, chart };
    if (!want) return;
    let items = (o.labels.generateLabels ?? generateLabels)(chart);
    if (o.labels.filter) items = items.filter((it, i) => o.labels.filter(it, { chart, ...chart.data }));
    if (o.labels.sort) items.sort((a, b) => o.labels.sort(a, b, chart.data));
    if (o.reverse) items.reverse();
    chart.legend.items = items;
    const f = font(chart, o.labels.font), lh = lineOf(f), boxW = o.labels.usePointStyle ? Math.min(f.size, o.labels.boxWidth) : o.labels.boxWidth, boxH = o.labels.usePointStyle ? f.size : o.labels.boxHeight ?? f.size, pad = o.labels.padding;
    const itemW = (it) => boxW + f.size / 2 + chart.painter.measure(it.text, f);
    const vertical = o.position === 'left' || o.position === 'right';
    const titleH = o.title?.display ? lineOf(font(chart, o.title.font)) + (o.title.padding ?? 10) : 0;
    let rows = [];
    const layoutRows = (maxW) => {
      rows = [[]]; let w = 0;
      for (const it of items) { const iw = itemW(it) + pad; if (!vertical && w + iw > maxW && rows.at(-1).length) { rows.push([]); w = 0; } rows.at(-1).push(it); w += iw; if (vertical) { rows.push([]); w = 0; } }
      rows = rows.filter((r) => r.length);
    };
    chart.addBox({
      id: 'legend', weight: o.weight ?? 1000, position: o.position,
      size(len, horizontal) {
        if (horizontal) { layoutRows(len); return titleH + rows.length * (lh + pad) + pad / 2; }
        layoutRows(Infinity); return Math.min(len * 0.4, Math.max(...items.map(itemW)) + pad * 2);
      },
      draw(p, r) {
        chart.legend.hits = [];
        let y = r.top + pad / 2 + titleH;
        if (titleH) p.text(o.title.text, (r.left + r.right) / 2, r.top + lineOf(font(chart, o.title.font)), { fill: o.title.color ?? chart.resolved.color, font: font(chart, o.title.font), align: 'center' });
        for (const row of rows) {
          const width = row.reduce((s, it) => s + itemW(it) + pad, -pad);
          let x = vertical ? r.left + pad : o.align === 'start' ? r.left : o.align === 'end' ? r.right - width : (r.left + r.right - width) / 2;
          for (const it of row) {
            const w = itemW(it), cy = y + lh / 2, colour = o.labels.color ?? chart.resolved.color, op = it.hidden ? 0.4 : 1;
            if (o.labels.usePointStyle) { const d = pointShape(o.labels.pointStyle ?? it.pointStyle ?? 'circle', x + boxW / 2, cy, boxH / 2.2); p.path(d, { fill: it.fillStyle, stroke: it.strokeStyle, width: Math.max(1, Math.min(2, it.lineWidth ?? 1)), opacity: op }); }
            else p.rect(x, cy - boxH / 2, boxW, boxH, { fill: it.fillStyle, stroke: it.lineWidth ? it.strokeStyle : null, width: it.lineWidth, dash: it.lineDash, opacity: op });
            const t = p.text(it.text, x + boxW + f.size / 2, cy, { fill: colour, font: f, baseline: 'middle', opacity: op });
            if (it.hidden && t?.setAttribute) t.setAttribute('text-decoration', 'line-through');
            if (it.hidden && !t) p.line(x + boxW + f.size / 2, cy, x + w, cy, { stroke: colour, width: 1 });
            chart.legend.hits.push({ left: x, top: y, right: x + w, bottom: y + lh, item: it });
            x += w + pad;
          }
          y += lh + pad;
        }
      },
      handle(event) {
        const hit = chart.legend.hits.find((h) => event.x >= h.left && event.x <= h.right && event.y >= h.top && event.y <= h.bottom);
        if (!hit) { if (chart._legendHover) { o.onLeave?.call(chart.legend, event, chart._legendHover, chart.legend); chart._legendHover = null; } return false; }
        if (event.type === 'mousemove') { if (chart._legendHover !== hit.item) { chart._legendHover = hit.item; o.onHover?.call(chart.legend, event, hit.item, chart.legend); } return true; }
        if (event.type !== 'click') return true;
        if (o.onClick) o.onClick.call(chart.legend, event, hit.item, chart.legend);
        else toggle(chart, hit.item);
        return true;
      },
    });
  },
  afterDraw(chart) { syncLegendButtons(chart); },
};
function toggle(chart, item) {
  if (item.datasetIndex != null) chart.setDatasetVisibility(item.datasetIndex, !chart.isDatasetVisible(item.datasetIndex));
  else chart.toggleDataVisibility(item.index);
  chart.update();
}
// the legend for the keyboard: a button per item, read by screen readers, seen when it has focus
function syncLegendButtons(chart) {
  const box = chart._a11yEl;
  if (!box || !chart.legend?.items?.length) return;
  let wrap = box.querySelector?.('.clarity-chart-legend');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'clarity-chart-legend'; wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', 'Legend'); box.prepend(wrap); }
  const key = chart.legend.items.map((it) => it.text + it.hidden).join('|');
  if (wrap.dataset.key === key) return;
  wrap.dataset.key = key; wrap.replaceChildren();
  for (const it of chart.legend.items) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = it.text; b.setAttribute('aria-pressed', it.hidden ? 'false' : 'true');
    b.addEventListener('click', () => toggle(chart, it));
    wrap.appendChild(b);
  }
}

// ── tooltip ───────────────────────────────────────────────────────────────────
export function formattedValue(chart, meta, el) {
  if (meta.controller.format) return meta.controller.format(chart, meta, el, (v) => formatNumber(v, { locale: chart.resolved.locale }));
  const p = el.parsed, v = p?.value, ax = chart.scales[meta.vAxisID];
  if (Number.isFinite(p?.low)) return `[${formatNumber(p.low, { locale: chart.resolved.locale })}, ${formatNumber(v, { locale: chart.resolved.locale })}]`;
  if (meta.type === 'bubble') return `(${p.index}, ${v}, ${p.r})`;
  if (meta.type === 'scatter') return `(${formatNumber(p.index, { locale: chart.resolved.locale })}, ${formatNumber(v, { locale: chart.resolved.locale })})`;
  void ax;
  return formatNumber(v, { locale: chart.resolved.locale });
}
function labelFor(chart, meta, el) {
  if (meta.controller.label) return meta.controller.label(chart, meta, el);
  const labels = chart.data.labels ?? [], ix = chart.scales[meta.iAxisID];
  if (labels[el.index] != null) return String(labels[el.index]);
  if (ix?.type?.startsWith('time')) return formatTime(el.parsed.index, ix.options.time?.tooltipFormat ?? 'MMM d, yyyy HH:mm');
  return el.parsed?.index != null && meta.type !== 'scatter' && meta.type !== 'bubble' ? String(el.parsed.index) : '';
}
const tooltip = {
  id: 'tooltip',
  defaults: { enabled: true, external: null, position: 'average', backgroundColor: 'rgba(20, 32, 43, 0.92)', titleColor: '#fff', bodyColor: '#fff', footerColor: '#fff', displayColors: true, padding: 8, cornerRadius: 6, boxWidth: 10, boxHeight: 10, usePointStyle: false, callbacks: {}, filter: null, itemSort: null, titleFont: { weight: 'bold' }, bodyFont: {}, footerFont: { weight: 'bold' }, caretPadding: 8 },
  afterInit(chart) {
    if (!chart.container?.appendChild) return;
    const el = document.createElement('div');
    el.className = 'clarity-chart-tooltip'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    Object.assign(el.style, { position: 'absolute', pointerEvents: 'none', display: 'none', zIndex: '3', whiteSpace: 'nowrap', transform: 'translate(-50%, calc(-100% - 8px))', transition: 'opacity .12s' });
    chart.container.appendChild(el);
    chart._tipEl = el;
    chart.tooltip = {
      getActiveElements: () => chart._tipActive ?? [],
      setActiveElements: (list, at) => { chart._tipActive = (list ?? []).map((a) => ({ ...a, element: chart._elementAt(a.datasetIndex, a.index) })); chart._tipAt = at; show(chart); },
    };
    chart._tip = () => { chart._tipActive = chart.getActiveElements(); show(chart); };
  },
  tooltipEvent(chart, { event }, o) {
    if (!o.enabled && !o.external) return;
    const els = event.type === 'mouseout' ? [] : chart.getElementsAtEventForMode(event, o.mode, { intersect: o.intersect, axis: o.axis ?? chart.resolved.interaction.axis });
    chart._tipActive = els; chart._tipAt = o.position === 'nearest' ? { x: event.x, y: event.y } : null;
    show(chart);
  },
  afterUpdate(chart) { if (chart._tipActive?.length) { chart._tipActive = chart._tipActive.map((a) => ({ ...a, element: chart._elementAt(a.datasetIndex, a.index) })).filter((a) => a.element); show(chart); } },
};
function show(chart) {
  const o = chart.resolved.plugins.tooltip, el = chart._tipEl;
  if (!el) return;
  let items = (chart._tipActive ?? []).filter((a) => a.element && !a.element.skip);
  const cb = o.callbacks ?? {};
  const dataPoints = items.map((a) => {
    const meta = chart.metas[a.datasetIndex], e = a.element;
    return { chart, dataset: meta.dataset, datasetIndex: a.datasetIndex, dataIndex: a.index, element: e, raw: e.raw, parsed: { x: e.parsed?.index, y: e.parsed?.value, r: e.parsed?.r }, label: labelFor(chart, meta, e), formattedValue: formattedValue(chart, meta, e) };
  }).filter((d) => !o.filter || o.filter(d, 0, [], chart.data));
  if (o.itemSort) dataPoints.sort((a, b) => o.itemSort(a, b, chart.data));
  const model = { opacity: dataPoints.length ? 1 : 0, dataPoints, title: [], body: [], footer: [], labelColors: [], x: 0, y: 0 };
  if (dataPoints.length) {
    const arr = (v) => (v == null ? [] : [v].flat().map(String));
    const round = perPoint(chart.metas[dataPoints[0].datasetIndex]);
    model.title = [...arr(cb.beforeTitle?.(dataPoints)), ...(cb.title ? arr(cb.title(dataPoints)) : round ? [] : arr(dataPoints[0].label)), ...arr(cb.afterTitle?.(dataPoints))];
    model.beforeBody = arr(cb.beforeBody?.(dataPoints));
    for (const d of dataPoints) {
      const meta = chart.metas[d.datasetIndex];
      const def = round ? `${d.label}: ${d.formattedValue}` : `${d.dataset.label ? d.dataset.label + ': ' : ''}${d.formattedValue}`;
      const own = !cb.label && meta.controller.lines ? meta.controller.lines(chart, meta, d.element, (v) => formatNumber(v, { locale: chart.resolved.locale })) : null;
      model.body.push({ before: arr(cb.beforeLabel?.(d)), lines: cb.label ? arr(cb.label(d)) : own ? [meta.label, ...own].filter(Boolean) : [def], after: arr(cb.afterLabel?.(d)) });
      const fill = meta.controller.swatch ? meta.controller.swatch(chart, meta, d.element) : ROUND.has(meta.type) ? chart.arcOptions(meta, d.dataIndex).backgroundColor : round ? chart.fillOf(meta, d.dataIndex) : meta.type === 'bar' ? chart.barOptions(meta, d.dataIndex).backgroundColor : chart.lineOptions(meta).borderColor;
      model.labelColors.push(cb.labelColor?.(d) ?? { backgroundColor: fill, borderColor: fill });
    }
    model.afterBody = arr(cb.afterBody?.(dataPoints));
    model.footer = [...arr(cb.beforeFooter?.(dataPoints)), ...arr(cb.footer?.(dataPoints)), ...arr(cb.afterFooter?.(dataPoints))];
    const pts = dataPoints.map((d) => tipPoint(d.element));
    const at = chart._tipAt ?? { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: Math.min(...pts.map((p) => p.y)) };
    model.x = at.x; model.y = at.y;
  }
  chart.tooltip.model = model;
  if (o.external) { el.style.display = 'none'; o.external({ chart, tooltip: model }); return; }
  if (!o.enabled || !model.opacity) { el.style.display = 'none'; return; }
  el.replaceChildren();
  Object.assign(el.style, { background: o.backgroundColor, color: o.bodyColor, padding: o.padding + 'px', borderRadius: o.cornerRadius + 'px', font: `12px/1.45 ${chart.resolved.font.family}` });
  const line = (text, style) => { const d = document.createElement('div'); d.textContent = text; Object.assign(d.style, style); el.appendChild(d); return d; };
  for (const t of model.title) line(t, { fontWeight: '600', color: o.titleColor });
  for (const t of model.beforeBody ?? []) line(t, {});
  model.body.forEach((b, k) => {
    for (const t of b.before) line(t, {});
    b.lines.forEach((t, j) => {
      const row = line('', { display: 'flex', alignItems: 'center', gap: '6px' });
      if (o.displayColors && j === 0) { const sw = document.createElement('i'); Object.assign(sw.style, { width: o.boxWidth + 'px', height: o.boxHeight + 'px', background: cssPaint(model.labelColors[k].backgroundColor), border: `1px solid ${cssPaint(model.labelColors[k].borderColor)}`, borderRadius: o.usePointStyle ? '50%' : '2px', display: 'inline-block', flex: 'none' }); row.appendChild(sw); }
      row.appendChild(document.createTextNode(t));
    });
    for (const t of b.after) line(t, {});
  });
  for (const t of model.afterBody ?? []) line(t, {});
  for (const t of model.footer) line(t, { fontWeight: '600', color: o.footerColor, marginTop: '4px' });
  const w = chart.width;
  el.style.left = Math.max(70, Math.min(w - 70, model.x)) + 'px'; el.style.top = Math.max(16, model.y) + 'px';
  el.style.display = 'block';
}

// ── filler: the area under a line, to its base, to another dataset, or to a value ────
const filler = {
  id: 'filler',
  defaults: { propagate: true, drawTime: 'beforeDatasetDraw' },
  beforeDatasetsDraw(chart, _args, o) {
    const metas = chart.getSortedVisibleDatasetMetas().filter((m) => m.type === 'line' || m.type === 'radar' || m.controller.filled);
    for (const m of metas.slice().reverse()) {
      const lo = chart.lineOptions(m), fill = lo.fill;
      if (fill === false || fill == null) continue;
      const els = (m.drawn ?? m.elements);
      const spec = typeof fill === 'object' && fill !== null ? fill : { target: fill };
      let target = spec.target === true ? 'origin' : spec.target;
      const colour = spec.above ?? lo.backgroundColor, below = spec.below ?? colour;
      const lower = boundary(chart, m, target, o.propagate);
      if (!lower) continue;
      chart.painter.layer('fill');
      for (const run of runsOf(els, lo.spanGaps, (e) => e.parsed.index)) {
        if (run.length < 1) continue;
        const top = pathThrough(run, { ...lo, closed: m.type === 'radar' });
        let d;
        if (m.type === 'radar') d = lower.radar ? top + ' ' + lower.radar(run) : top;
        else {
          const back = lower.path(run);
          d = top + back + 'Z';
        }
        const st = { fill: colour, clip: chart.clip };
        if (below !== colour && lower.level != null) {
          const a = chart.chartArea;
          chart.painter.path(d, { fill: colour, clip: chart.painter.clipRect(a.left, a.top, a.right - a.left, Math.max(0, lower.level - a.top)) });
          chart.painter.path(d, { fill: below, clip: chart.painter.clipRect(a.left, lower.level, a.right - a.left, Math.max(0, a.bottom - lower.level)) });
        } else chart.painter.path(d, m.type === 'radar' ? { fill: colour, ...(lower.radar ? { } : {}) } : st);
      }
    }
  },
};
// what an area is filled down (or across) to
function boundary(chart, m, target, propagate) {
  const horiz = m.indexAxis === 'y', vx = chart.scales[m.vAxisID], area = chart.chartArea;
  const level = (px) => ({ level: px, path: (run) => { const a = run[0], b = run.at(-1); return horiz ? `L${px},${b.y}L${px},${a.y}` : `L${b.x},${px}L${a.x},${px}`; }, radar: null });
  if (m.type === 'radar') {
    const r = chart.scales.r;
    if (target === 'origin' || target === 'start') return { radar: null };
    const other = otherMeta(chart, m, target, propagate);
    if (!other) return { radar: null };
    const pts = (other.drawn ?? other.elements).filter((e) => !e.skip).slice().reverse();
    return { radar: () => 'M' + pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join('L') + 'Z', fillRule: 'evenodd', r };
  }
  if (target === 'origin') return level(vx.getBasePixel());
  if (target === 'start') return level(horiz ? area.left : area.bottom);
  if (target === 'end') return level(horiz ? area.right : area.top);
  if (target && typeof target === 'object' && 'value' in target) return level(vx.getPixelForValue(target.value));
  if (target === 'stack') {
    if (!m.stack) return level(vx.getBasePixel());
    // the line below, drawn with the same curve as the line above, so the two meet with no gap
    const lo = chart.lineOptions(m);
    return { level: null, path: (run) => pathThrough(run.slice().reverse().map((e) => { const s = m.stack[e.index], p = vx.getPixelForValue(s ? s[0] : 0); return horiz ? { x: p, y: e.y } : { x: e.x, y: p }; }), lo).replace(/^M/, 'L') };
  }
  const other = otherMeta(chart, m, target, propagate);
  if (!other) return level(vx.getBasePixel());
  const lo = chart.lineOptions(other);
  return { level: null, path: (run) => { const idx = new Set(run.map((e) => e.index)); const pts = (other.drawn ?? other.elements).filter((e) => !e.skip && idx.has(e.index)).reverse(); return pts.length ? pathThrough(pts, lo).replace(/^M/, 'L') : ''; } };
}
function otherMeta(chart, m, target, propagate) {
  let i = typeof target === 'number' ? target : typeof target === 'string' && /^[+-]\d+$/.test(target) ? m.index + Number(target) : NaN;
  if (!Number.isInteger(i)) return null;
  const seen = new Set();
  while (chart.metas[i] && !chart.isDatasetVisible(i) && propagate && !seen.has(i)) { seen.add(i); const f = chart.lineOptions(chart.metas[i]).fill; const next = typeof f === 'number' ? f : typeof f === 'string' && /^[+-]\d+$/.test(f) ? i + Number(f) : NaN; if (!Number.isInteger(next)) return null; i = next; }
  return chart.metas[i] && chart.isDatasetVisible(i) ? chart.metas[i] : null;
}

// ── decimation: long lines cut down to what the picture can show ────────────────────
/** Largest-Triangle-Three-Buckets: `samples` points that keep the shape of a long line. */
export function lttb(points, samples) {
  const n = points.length;
  if (samples >= n || samples < 3) return points.slice();
  const out = [points[0]], every = (n - 2) / (samples - 2);
  let a = 0;
  for (let i = 0; i < samples - 2; i++) {
    const s = Math.floor((i + 1) * every) + 1, e = Math.min(n, Math.floor((i + 2) * every) + 1);
    let ax = 0, ay = 0; for (let j = s; j < e; j++) { ax += points[j].index; ay += points[j].value; } ax /= Math.max(1, e - s); ay /= Math.max(1, e - s);
    const rs = Math.floor(i * every) + 1, re = Math.floor((i + 1) * every) + 1, pa = points[a];
    let best = -1, pick = rs;
    for (let j = rs; j < re; j++) { const area = Math.abs((pa.index - ax) * (points[j].value - pa.value) - (pa.index - points[j].index) * (ay - pa.value)); if (area > best) { best = area; pick = j; } }
    out.push(points[pick]); a = pick;
  }
  out.push(points[n - 1]);
  return out;
}
/** For each pixel's column, the first, lowest, highest and last point: no peak is lost. */
export function minMax(points, width, x0, x1) {
  const out = [], span = (x1 - x0) || 1;
  let col = -1, f, lo, hi, last;
  const flush = () => { if (!f) return; const s = new Set(); for (const q of [f, lo, hi, last].sort((a, b) => a.index - b.index)) if (!s.has(q)) { s.add(q); out.push(q); } };
  for (const p of points) {
    if (!Number.isFinite(p.value)) continue;
    const c = Math.floor(((p.index - x0) / span) * width);
    if (c !== col) { flush(); col = c; f = lo = hi = last = p; continue; }
    if (p.value < lo.value) lo = p; if (p.value > hi.value) hi = p; last = p;
  }
  flush();
  return out;
}
const decimation = {
  id: 'decimation',
  defaults: { enabled: false, algorithm: 'min-max', samples: undefined, threshold: undefined },
  beforeDatasetsUpdate(chart, _args, o) {
    if (!o.enabled) return;
    const w = Math.max(1, Math.round(chart.chartArea.width));
    for (const m of chart.metas) {
      if (m.type !== 'line' || m.indexAxis !== 'x') continue;
      const ix = chart.scales[m.iAxisID];
      if (!ix || ix.type === 'category' || m.stack) continue;
      const pts = m.parsed, limit = o.threshold ?? w * 4;
      if (pts.length <= limit) continue;
      const inView = pts.filter((p) => p.index >= ix.min && p.index <= ix.max);
      m.decimated = o.algorithm === 'lttb' ? lttb(inView.filter((p) => Number.isFinite(p.value)), o.samples ?? w) : minMax(inView, w, ix.min, ix.max);
    }
  },
};

export const BUILT_IN_PLUGINS = [colors, decimation, filler, title, subtitle, legend, tooltip];
export { title as Title, subtitle as SubTitle, legend as Legend, tooltip as Tooltip, filler as Filler, decimation as Decimation, colors as Colors };
void TIME_FORMATS;
