// The playground runs your component in a frame of its own: an iframe with no origin of its own
// (sandbox="allow-scripts allow-forms allow-modals"), so what you write cannot reach this page, its
// storage or its cookies.
// The page sends the runtime and your compiled module across as text; the frame makes them into
// modules there, mounts the component and sends back what it logs and any error.

const BOOT = `
const send = (m) => parent.postMessage({ clarityPlayground: true, ...m }, '*');
const show = (v) => { try { return typeof v === 'string' ? v : v instanceof Error ? (v.stack || v.message) : JSON.stringify(v, null, 1); } catch { return String(v); } };
for (const level of ['log', 'info', 'warn', 'error']) {
  const was = console[level].bind(console);
  console[level] = (...a) => { send({ type: 'log', level, text: a.map(show).join(' ') }); was(...a); };
}
addEventListener('error', (e) => send({ type: 'error', text: show(e.error || e.message) }));
addEventListener('unhandledrejection', (e) => send({ type: 'error', text: show(e.reason) }));
let runtimeUrl = null, last = null;
addEventListener('message', async (e) => {
  const m = e.data;
  if (!m || !m.clarityRun) return;
  try {
    if (!runtimeUrl) runtimeUrl = URL.createObjectURL(new Blob([m.runtime], { type: 'text/javascript' }));
    const code = m.code.replace(/from\\s*['"](?:\\.\\/clarity-runtime\\.js|clarity-runtime|@ozsarman\\/clarityjs(?:\\/runtime)?)['"]/g, 'from ' + JSON.stringify(runtimeUrl));
    const other = code.match(/^\\s*import[^'"]*['"]([^'"]+)['"]/m);
    if (other && other[1] !== runtimeUrl) throw new Error('The playground has only the Clarity runtime to import from: "' + other[1] + '" is not here. Put what you need in this one component.');
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    const mod = await import(url), rt = await import(runtimeUrl);
    const fn = mod.default || Object.values(mod).find((v) => typeof v === 'function');
    if (!fn) throw new Error('Nothing to show: write a component (component Name() { … render { … } }).');
    last?.(); document.getElementById('app').replaceChildren();
    const out = rt.mount(fn, document.getElementById('app'));
    last = typeof out === 'function' ? out : out && out.unmount ? () => out.unmount() : null;
    send({ type: 'mounted', name: fn.name || 'component' });
  } catch (err) { send({ type: 'error', text: show(err) }); }
});
send({ type: 'ready' });
`;

/** The frame's whole document. */
export function sandboxDocument() {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1b2430;background:#fff}#app{padding:18px}button{font:inherit;padding:6px 12px;border-radius:6px;border:1px solid #c9d1db;background:#f5f7fa;cursor:pointer}input,select,textarea{font:inherit;padding:5px 8px;border:1px solid #c9d1db;border-radius:6px}</style>
</head><body><div id="app"></div><script type="module">${BOOT}<\/script></body></html>`;
}
