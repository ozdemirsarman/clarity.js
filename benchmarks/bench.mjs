/**
 * Cross-framework micro-benchmark: Clarity.js vs Solid vs React.
 *
 * Workload (js-framework-benchmark inspired), run in jsdom for a CONSISTENT,
 * reproducible environment across all three frameworks:
 *   • create    — build N rows and mount into an empty container
 *   • updateAll — change the label of every row
 *   • update10  — change the label of every 10th row
 *   • clear     — remove all rows
 *
 * Each framework uses its idiomatic update path:
 *   • React  — state array + reconciliation, committed synchronously via flushSync,
 *              Row wrapped in React.memo (so unchanged rows skip re-render — fair to React)
 *   • Solid  — createStore (fine-grained), batched per-cell updates
 *   • Clarity— per-row signal + effect (fine-grained), batched updates
 *
 * CAVEATS — read before quoting any number:
 *   • jsdom is NOT a real browser. Absolute times are far slower and less
 *     representative than Chrome/V8 + real layout. What this measures is the
 *     RELATIVE cost of each framework's update model in an identical environment.
 *   • This is a micro-benchmark, not a full application.
 *   • Clarity.js is early / experimental. Numbers are directional, not a
 *     marketing claim. Re-run them yourself: `npm i && npm run bench`.
 *
 * Env: N (rows, default 5000), RUNS (default 7). Reports the median.
 */
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.Text = dom.window.Text;

const N = Number(process.env.N ?? 5000);
const RUNS = Number(process.env.RUNS ?? 7);

const label = (i, gen) => `row ${i} v${gen}`;
const freshData = (n, gen = 0) => Array.from({ length: n }, (_, i) => ({ id: i + 1, label: label(i, gen) }));

function median(xs) { const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
function time(fn) { const t = performance.now(); fn(); return performance.now() - t; }

async function benchReact() {
  const React = (await import('react')).default;
  const { createRoot } = await import('react-dom/client');
  const { flushSync } = await import('react-dom');
  const h = React.createElement;
  const Row = React.memo(({ label }) => h('div', { className: 'row' }, h('span', null, label)));
  const App = ({ items }) => h('div', null, items.map(it => h(Row, { key: it.id, label: it.label })));
  const results = { create: [], updateAll: [], update10: [], clear: [] };
  for (let r = 0; r < RUNS; r++) {
    const host = document.createElement('div'); document.body.appendChild(host);
    const root = createRoot(host);
    let data = freshData(N, 0);
    results.create.push(time(() => flushSync(() => root.render(h(App, { items: data })))));
    data = data.map((it, i) => ({ ...it, label: label(i, 1) }));
    results.updateAll.push(time(() => flushSync(() => root.render(h(App, { items: data })))));
    data = data.map((it, i) => (i % 10 === 0 ? { ...it, label: label(i, 2) } : it));
    results.update10.push(time(() => flushSync(() => root.render(h(App, { items: data })))));
    results.clear.push(time(() => flushSync(() => root.render(h(App, { items: [] })))));
    root.unmount(); host.remove();
  }
  return results;
}

async function benchSolid() {
  const { createRoot, createEffect, batch } = await import('solid-js');
  const { createStore } = await import('solid-js/store');
  const results = { create: [], updateAll: [], update10: [], clear: [] };
  for (let r = 0; r < RUNS; r++) {
    const host = document.createElement('div'); document.body.appendChild(host);
    createRoot((dispose) => {
      const [store, setStore] = createStore({ rows: [] });
      const mountRows = () => {
        for (let i = 0; i < store.rows.length; i++) {
          const idx = i;
          const div = document.createElement('div'); div.className = 'row';
          const span = document.createElement('span'); const txt = document.createTextNode('');
          createEffect(() => { txt.data = store.rows[idx]?.label ?? ''; });
          span.appendChild(txt); div.appendChild(span); host.appendChild(div);
        }
      };
      results.create.push(time(() => { setStore('rows', freshData(N, 0)); mountRows(); }));
      results.updateAll.push(time(() => batch(() => { for (let i = 0; i < N; i++) setStore('rows', i, 'label', label(i, 1)); })));
      results.update10.push(time(() => batch(() => { for (let i = 0; i < N; i += 10) setStore('rows', i, 'label', label(i, 2)); })));
      results.clear.push(time(() => { host.textContent = ''; setStore('rows', []); }));
      dispose();
    });
    host.remove();
  }
  return results;
}

async function benchClarity() {
  const { signal, effect, batch } = await import('@ozsarman/clarityjs/runtime');
  const results = { create: [], updateAll: [], update10: [], clear: [] };
  for (let r = 0; r < RUNS; r++) {
    const host = document.createElement('div'); document.body.appendChild(host);
    let sigs = [];
    results.create.push(time(() => {
      sigs = [];
      for (let i = 0; i < N; i++) {
        const s = signal(label(i, 0)); sigs.push(s);
        const div = document.createElement('div'); div.className = 'row';
        const span = document.createElement('span'); const txt = document.createTextNode('');
        effect(() => { txt.data = s.get(); });
        span.appendChild(txt); div.appendChild(span); host.appendChild(div);
      }
    }));
    results.updateAll.push(time(() => batch(() => { for (let i = 0; i < N; i++) sigs[i].set(label(i, 1)); })));
    results.update10.push(time(() => batch(() => { for (let i = 0; i < N; i += 10) sigs[i].set(label(i, 2)); })));
    results.clear.push(time(() => { host.textContent = ''; }));
    host.remove();
  }
  return results;
}

function summarize(name, res) { const row = { framework: name }; for (const k of ['create', 'updateAll', 'update10', 'clear']) row[k] = +median(res[k]).toFixed(2); return row; }

const out = [];
out.push(summarize('Clarity.js', await benchClarity()));
out.push(summarize('Solid', await benchSolid()));
out.push(summarize('React', await benchReact()));

console.log(`\nWorkload: N=${N} rows, median of ${RUNS} runs, jsdom. Times in ms (lower is better).\n`);
console.log(['framework', 'create', 'updateAll', 'update10', 'clear'].join('\t'));
for (const r of out) console.log([r.framework, r.create, r.updateAll, r.update10, r.clear].join('\t'));
console.log('\nJSON:', JSON.stringify(out));
