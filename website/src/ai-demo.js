// Live "AI permissions" demo. The form is a real compiled Clarity component;
// the agent panel talks to its generated __clarity_ai__ contract, so every
// allow/block below is genuine runtime enforcement — nothing is mocked.
import { mount, onAIAction } from '@ozsarman/clarityjs/runtime';
import { CheckoutForm } from '../components/CheckoutForm.clarity';

export function mountAIDemo(host) {
  host.innerHTML = '';
  host.classList.add('ai-demo');

  const grid = el('div', 'ai-grid');
  const left = el('div', 'ai-col');
  const right = el('div', 'ai-col');
  grid.append(left, right);
  host.append(grid);

  // ── Left: the real component ──
  left.append(label('Live Clarity.js component'));
  const formHost = el('div', 'ai-form-host');
  left.append(formHost);
  const unmount = mount(CheckoutForm, formHost);
  const contract = formHost.firstElementChild.__clarity_ai__;

  // ── Right: the agent panel ──
  right.append(label('AI agent — talking to the contract'));
  const btns = el('div', 'ai-btns');
  const out = el('div', 'ai-out');

  const show = (ok, msg) => { out.className = 'ai-out ' + (ok ? 'ok' : 'bad'); out.textContent = msg; };
  const guarded = (label, fn) => () => {
    try { show(true, fn()); }
    catch (e) { show(false, 'BLOCKED — ' + e.name); }
  };

  btns.append(
    mkBtn('snapshot()', 'btn-ghost', () => show(true, JSON.stringify(contract.snapshot()))),
    mkBtn("read('email')", 'btn-ghost', guarded('email', () => 'email = ' + JSON.stringify(contract.read('email')))),
    mkBtn("act('applyDiscount')", 'btn-primary', guarded('disc', () => { contract.act('applyDiscount', 'SAVE10'); return 'applied — total is now ' + contract.read('total'); })),
    mkBtn("read('paymentToken')", 'btn-danger', guarded('tok', () => 'LEAKED: ' + contract.read('paymentToken'))),
    mkBtn("act('leakToken')", 'btn-danger', guarded('leak', () => 'LEAKED: ' + contract.act('leakToken'))),
  );
  right.append(btns, out);

  // ── Live audit log ──
  right.append(label('Audit log (live)'));
  const log = el('div', 'ai-log');
  right.append(log);
  const off = onAIAction((entry) => {
    const forbidden = String(entry.type).startsWith('forbidden');
    const row = el('div', 'ai-log-row ' + (forbidden ? 'bad' : 'ok'));
    const t = new Date(entry.timestamp).toLocaleTimeString();
    const what = entry.field || entry.action || '';
    row.textContent = `${t}  ${entry.type}${what ? '  ·  ' + what : ''}`;
    log.prepend(row);
  });

  return {
    destroy() {
      off();
      try { unmount(); } catch { /* noop */ }
      host.innerHTML = '';
    },
  };
}

function mkBtn(text, cls, fn) {
  const b = el('button', 'btn ' + cls);
  b.textContent = text;
  b.addEventListener('click', fn);
  return b;
}
function el(tag, cls) { const e = document.createElement(tag); if (cls) e.className = cls; return e; }
function label(text) { const e = el('div', 'ai-label'); e.textContent = text; return e; }
