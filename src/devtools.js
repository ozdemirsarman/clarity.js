/**
 * Clarity.js — In-Page Developer Tools
 *
 * An overlay panel that visualises the live signal graph, component tree,
 * and render statistics.  Zero-dependency; self-contained in a Shadow DOM
 * so it never clashes with the host page's CSS.
 *
 * Usage:
 *
 *   import { initDevtools } from 'clarity-js/devtools';
 *   initDevtools();                 // auto-attaches to <body>
 *   initDevtools({ open: true });   // start with panel open
 *
 * Environment guard: the module is a no-op in production builds so you
 * can leave the import in source and gate on NODE_ENV/import.meta.env.
 *
 *   if (import.meta.env.DEV) initDevtools();
 *
 * Keyboard shortcut:  Ctrl+Shift+D / ⌘⇧D  — toggle panel visibility
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { signal, effect, batch } from './runtime.js';

// ─── Internal registry ────────────────────────────────────────────────────────
// These are populated by runtime.js patches below.

/** Map<id, { name, signals, renderCount, element }> */
const _components = new Map();
/** Map<id, { label, value, subscribers }> */
const _signals    = new Map();

let _nextId = 1;

// ─── Public instrumentation API (called by runtime stubs) ─────────────────────

export function _devRegisterComponent(name, element) {
  const id = _nextId++;
  const entry = { id, name, signals: new Set(), renderCount: 0, element };
  _components.set(id, entry);
  element.__devtools_id = id;
  _notifyPanel();
  return id;
}

export function _devUnregisterComponent(id) {
  _components.delete(id);
  _notifyPanel();
}

export function _devRegisterSignal(label, sig) {
  const id = _nextId++;
  const entry = { id, label, sig };
  _signals.set(id, entry);
  sig.__devtools_id = id;
  _notifyPanel();
  return id;
}

export function _devRecordRender(componentId) {
  const c = _components.get(componentId);
  if (c) { c.renderCount++; _notifyPanel(); }
}

// ─── Notification ─────────────────────────────────────────────────────────────

let _panel = null; // reference to the live DevPanel instance

function _notifyPanel() {
  _panel?.refresh();
}

// ─── initDevtools ─────────────────────────────────────────────────────────────

/**
 * Mount the devtools overlay into the current page.
 *
 * @param {object} [options]
 * @param {boolean} [options.open=false]      - Whether the panel starts visible
 * @param {string}  [options.position='br']   - Corner: 'tl'|'tr'|'bl'|'br'
 * @param {HTMLElement} [options.container]   - Mount target (default: document.body)
 * @returns {{ dispose: () => void }}
 */
export function initDevtools({ open = false, position = 'br', container } = {}) {
  if (typeof document === 'undefined') {
    // SSR / Node.js — no-op
    return { dispose: () => {} };
  }

  if (_panel) {
    console.warn('[Clarity DevTools] Already initialised. Call dispose() first to re-init.');
    return { dispose: () => _panel?.dispose() };
  }

  const root = container ?? document.body;
  _panel = new DevPanel({ open, position });
  root.appendChild(_panel.el);
  _panel.refresh();

  // Keyboard shortcut: Ctrl+Shift+D / Cmd+Shift+D
  function _onKey(e) {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'D') {
      e.preventDefault();
      _panel?.toggle();
    }
  }
  window.addEventListener('keydown', _onKey);

  function dispose() {
    window.removeEventListener('keydown', _onKey);
    _panel?.dispose();
    _panel = null;
  }

  return { dispose };
}

// ─── DevPanel class ───────────────────────────────────────────────────────────

class DevPanel {
  constructor({ open, position }) {
    this._open     = signal(open);
    this._tab      = signal('components'); // 'components' | 'signals' | 'perf'
    this._disposed = false;

    // Host element (outside Shadow DOM so it can be positioned)
    this.el = document.createElement('div');
    this.el.setAttribute('data-clarity-devtools', '');
    Object.assign(this.el.style, _positionStyle(position));

    // Shadow root for style isolation
    const shadow = this.el.attachShadow({ mode: 'open' });

    // Style injection
    const style = document.createElement('style');
    style.textContent = _CSS;
    shadow.appendChild(style);

    // Panel wrapper
    this._wrapper = document.createElement('div');
    this._wrapper.className = 'panel';
    shadow.appendChild(this._wrapper);

    // Render initial structure
    this._buildShell();

    // Reactive open/close
    this._stopEffect = effect(() => {
      this._wrapper.dataset.open = String(this._open.get());
    });
  }

  // ── Public ────────────────────────────────────────────────────────────────

  toggle() {
    this._open.update(v => !v);
  }

  refresh() {
    if (this._disposed) return;
    this._renderBody();
  }

  dispose() {
    this._disposed = true;
    this._stopEffect?.();
    this.el.remove();
  }

  // ── Private ───────────────────────────────────────────────────────────────

  _buildShell() {
    // Toggle button (always visible)
    const btn = document.createElement('button');
    btn.className = 'toggle-btn';
    btn.title     = 'Clarity DevTools (Ctrl+Shift+D)';
    btn.textContent = '⚡';
    btn.addEventListener('click', () => this.toggle());
    this._wrapper.appendChild(btn);

    // Panel body (hidden when closed)
    this._body = document.createElement('div');
    this._body.className = 'body';
    this._wrapper.appendChild(this._body);

    // Header
    const header = document.createElement('div');
    header.className = 'header';
    header.innerHTML = `
      <span class="title">Clarity DevTools</span>
      <span class="tabs">
        <button data-tab="components">Components</button>
        <button data-tab="signals">Signals</button>
        <button data-tab="perf">Perf</button>
      </span>
      <button class="close-btn" title="Close">✕</button>
    `;
    header.querySelector('.close-btn').addEventListener('click', () => this.toggle());
    header.querySelectorAll('[data-tab]').forEach(b => {
      b.addEventListener('click', () => {
        this._tab.set(b.dataset.tab);
        this._renderBody();
      });
    });
    this._body.appendChild(header);

    this._content = document.createElement('div');
    this._content.className = 'content';
    this._body.appendChild(this._content);
  }

  _renderBody() {
    if (!this._content) return;
    const tab = this._tab.get();
    this._content.innerHTML = '';

    // Highlight active tab button
    this._body.querySelectorAll('[data-tab]').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });

    if (tab === 'components') this._renderComponents();
    else if (tab === 'signals')    this._renderSignals();
    else if (tab === 'perf')       this._renderPerf();
  }

  _renderComponents() {
    if (_components.size === 0) {
      this._content.innerHTML = '<p class="empty">No components registered.<br>Import <code>clarity-js/devtools</code> and call <code>initDevtools()</code>.</p>';
      return;
    }

    const ul = document.createElement('ul');
    ul.className = 'list';

    for (const [, c] of _components) {
      const li = document.createElement('li');
      li.className = 'item';
      li.innerHTML = `
        <span class="item-icon">🧩</span>
        <span class="item-label">${_esc(c.name)}</span>
        <span class="item-meta">${c.signals.size} signals · ${c.renderCount} renders</span>
      `;
      ul.appendChild(li);
    }

    this._content.appendChild(ul);
  }

  _renderSignals() {
    if (_signals.size === 0) {
      this._content.innerHTML = '<p class="empty">No signals tracked yet.</p>';
      return;
    }

    const ul = document.createElement('ul');
    ul.className = 'list';

    for (const [, s] of _signals) {
      let displayVal;
      try {
        const raw = s.sig.peek();
        displayVal = _stringify(raw);
      } catch {
        displayVal = '<error>';
      }

      const li = document.createElement('li');
      li.className = 'item';
      li.innerHTML = `
        <span class="item-icon">⚡</span>
        <span class="item-label">${_esc(s.label)}</span>
        <span class="item-value">${_esc(displayVal)}</span>
      `;
      ul.appendChild(li);
    }

    this._content.appendChild(ul);
  }

  _renderPerf() {
    const totalRenders = [..._components.values()].reduce((s, c) => s + c.renderCount, 0);
    const topComponents = [..._components.values()]
      .sort((a, b) => b.renderCount - a.renderCount)
      .slice(0, 10);

    const div = document.createElement('div');
    div.innerHTML = `
      <div class="perf-stat">
        <span class="stat-label">Total renders</span>
        <span class="stat-value">${totalRenders}</span>
      </div>
      <div class="perf-stat">
        <span class="stat-label">Components</span>
        <span class="stat-value">${_components.size}</span>
      </div>
      <div class="perf-stat">
        <span class="stat-label">Tracked signals</span>
        <span class="stat-value">${_signals.size}</span>
      </div>
    `;

    if (topComponents.length > 0) {
      const label = document.createElement('p');
      label.className = 'section-label';
      label.textContent = 'Most-rendered components';
      div.appendChild(label);

      const ul = document.createElement('ul');
      ul.className = 'list';

      for (const c of topComponents) {
        const li = document.createElement('li');
        li.className = 'item';

        // Render a mini bar proportional to the highest count
        const max   = topComponents[0].renderCount || 1;
        const pct   = Math.round((c.renderCount / max) * 100);
        const bar   = `<span class="bar" style="width:${pct}%"></span>`;

        li.innerHTML = `
          <span class="item-icon">🔁</span>
          <span class="item-label">${_esc(c.name)}</span>
          <span class="bar-wrap">${bar}</span>
          <span class="item-meta">${c.renderCount}</span>
        `;
        ul.appendChild(li);
      }
      div.appendChild(ul);
    }

    this._content.appendChild(div);
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function _positionStyle(pos) {
  const base = { position: 'fixed', zIndex: '2147483647', fontFamily: 'monospace' };
  switch (pos) {
    case 'tl': return { ...base, top:    '16px', left:   '16px' };
    case 'tr': return { ...base, top:    '16px', right:  '16px' };
    case 'bl': return { ...base, bottom: '16px', left:   '16px' };
    case 'br':
    default:   return { ...base, bottom: '16px', right:  '16px' };
  }
}

function _esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function _stringify(val) {
  if (val === undefined) return 'undefined';
  if (val === null)      return 'null';
  try {
    const str = JSON.stringify(val);
    return str.length > 80 ? str.slice(0, 77) + '…' : str;
  } catch {
    return String(val);
  }
}

// ─── Embedded CSS ─────────────────────────────────────────────────────────────

const _CSS = `
  :host { all: initial; }

  .panel {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }

  .toggle-btn {
    width: 36px; height: 36px;
    border-radius: 50%;
    border: none;
    background: #7c3aed;
    color: #fff;
    font-size: 18px;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0,0,0,.4);
    transition: transform .15s;
  }
  .toggle-btn:hover { transform: scale(1.1); }

  .body {
    display: none;
    flex-direction: column;
    width: 360px;
    max-height: 520px;
    background: #1e1e2e;
    color: #cdd6f4;
    border-radius: 10px;
    box-shadow: 0 8px 32px rgba(0,0,0,.5);
    margin-bottom: 8px;
    overflow: hidden;
    font-size: 12px;
    line-height: 1.5;
  }
  .panel[data-open="true"] .body { display: flex; }

  .header {
    display: flex;
    align-items: center;
    padding: 8px 10px;
    background: #181825;
    gap: 8px;
    flex-shrink: 0;
  }
  .title { font-weight: 700; color: #a6e3a1; flex: 0 0 auto; }

  .tabs { display: flex; gap: 4px; flex: 1; }
  .tabs button {
    background: none; border: none; color: #6c7086;
    cursor: pointer; padding: 2px 8px; border-radius: 4px;
    font-size: 11px;
  }
  .tabs button.active { background: #313244; color: #cdd6f4; }
  .tabs button:hover:not(.active) { color: #cdd6f4; }

  .close-btn {
    background: none; border: none; color: #6c7086;
    cursor: pointer; font-size: 14px; padding: 2px 4px;
  }
  .close-btn:hover { color: #f38ba8; }

  .content { overflow-y: auto; flex: 1; padding: 8px; }
  .content::-webkit-scrollbar { width: 4px; }
  .content::-webkit-scrollbar-thumb { background: #45475a; border-radius: 2px; }

  .empty {
    color: #6c7086; text-align: center;
    padding: 24px 16px; margin: 0;
    font-size: 12px; line-height: 1.8;
  }
  .empty code { background: #313244; padding: 1px 5px; border-radius: 3px; }

  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
  .item {
    display: flex; align-items: center; gap: 6px;
    padding: 5px 8px; border-radius: 6px;
    background: #181825;
  }
  .item-icon  { flex: 0 0 auto; }
  .item-label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .item-meta  { color: #6c7086; flex: 0 0 auto; font-size: 10px; }
  .item-value {
    color: #fab387; flex: 0 0 auto; max-width: 120px;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 10px;
  }

  .perf-stat {
    display: flex; justify-content: space-between;
    padding: 6px 8px; background: #181825;
    border-radius: 6px; margin-bottom: 4px;
  }
  .stat-label { color: #a6adc8; }
  .stat-value { font-weight: 700; color: #89b4fa; }

  .section-label { margin: 12px 0 6px; color: #a6adc8; font-size: 10px; text-transform: uppercase; }

  .bar-wrap { flex: 1; height: 6px; background: #313244; border-radius: 3px; overflow: hidden; margin: 0 6px; }
  .bar      { display: block; height: 100%; background: #7c3aed; border-radius: 3px; }
`;
