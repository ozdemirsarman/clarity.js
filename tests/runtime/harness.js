/**
 * Runtime regression harness.
 *
 * Compiles .clarity source with the real compiler, writes the generated module
 * to a temp directory, imports it, and runs it inside a jsdom document so tests
 * can assert on real DOM structure and behaviour — never on generated strings.
 *
 * The generated module imports the runtime/router through absolute file URLs
 * that are identical to the ones this harness uses, so tests share the same
 * runtime instance (signals, owners, audit log) as the component under test.
 */

import * as _jsdomMod from 'jsdom';
import zlib from 'node:zlib';
const { JSDOM } = _jsdomMod;
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SRC = path.resolve(HERE, '../../src');
export const RUNTIME_URL = pathToFileURL(path.join(SRC, 'runtime.js')).href;
export const ROUTER_URL  = pathToFileURL(path.join(SRC, 'router.js')).href;

const DOM_KEYS = [
  'window', 'document', 'Node', 'Element', 'HTMLElement', 'SVGElement', 'DocumentFragment',
  'Comment', 'Text', 'Event', 'CustomEvent', 'KeyboardEvent', 'MouseEvent', 'InputEvent',
  'HTMLInputElement', 'localStorage', 'location', 'history', 'getComputedStyle',
  'requestAnimationFrame', 'cancelAnimationFrame', 'navigator',
  'customElements', 'FocusEvent', 'MutationObserver', 'HTMLCanvasElement', 'devicePixelRatio',
];

let _dom = null;
let _saved = null;
let _tmpDir = null;
let _n = 0;

/** Errors thrown asynchronously (event listeners, microtasks) during a test. */
export const asyncErrors = [];

export function installDOM() {
  const { VirtualConsole } = _jsdomMod;
  const virtualConsole = new VirtualConsole();
  // Exceptions thrown inside event listeners are reported here by jsdom.
  virtualConsole.on('jsdomError', (e) => asyncErrors.push(e.detail ?? e));
  _dom = new JSDOM('<!doctype html><html><head></head><body><div id="app"></div></body></html>', {
    url: 'http://localhost/',
    pretendToBeVisual: true,
    virtualConsole,
  });
  // jsdom does not implement scrolling (the router restores scroll position).
  _dom.window.scrollTo = () => {};
  _saved = {};
  for (const k of DOM_KEYS) {
    _saved[k] = Object.getOwnPropertyDescriptor(globalThis, k);
    try {
      Object.defineProperty(globalThis, k, { value: _dom.window[k], configurable: true, writable: true });
    } catch { /* read-only global in this Node version — skip */ }
  }
  _tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-rt-'));
  return _dom;
}

export function uninstallDOM() {
  if (_saved) {
    for (const k of DOM_KEYS) {
      try {
        if (_saved[k]) Object.defineProperty(globalThis, k, _saved[k]);
        else delete globalThis[k];
      } catch { /* ignore */ }
    }
  }
  try { _dom?.window.close(); } catch { /* ignore */ }
  try { if (_tmpDir) fs.rmSync(_tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
  _dom = null; _saved = null; _tmpDir = null;
}

/** Write a helper module into the temp dir; returns its file:// URL. */
export function writeTmp(name, content) {
  const file = path.join(_tmpDir, name);
  fs.writeFileSync(file, content);
  return pathToFileURL(file).href;
}

/** Fresh #app container (previous content removed). */
export function container() {
  const app = document.getElementById('app');
  app.innerHTML = '';
  return app;
}

let _compile = null;
async function getCompile() {
  if (!_compile) _compile = (await import(pathToFileURL(path.join(SRC, 'index.js')).href)).compile;
  return _compile;
}

/**
 * Compile a .clarity source string and import the resulting ES module.
 * @returns {Promise<{ mod: object, code: string }>}
 */
export async function load(source, options = {}) {
  const compile = await getCompile();
  const { code } = compile(source, {
    filename: options.filename ?? `T${_n}.clarity`,
    runtimePath: RUNTIME_URL,
    routerPath: ROUTER_URL,
    ...options,
  });
  const file = path.join(_tmpDir, `m${_n++}.mjs`);
  fs.writeFileSync(file, code);
  let mod;
  try {
    mod = await import(pathToFileURL(file).href);
  } catch (e) {
    e.message += '\n--- generated code ---\n' + code;
    throw e;
  }
  return { mod, code };
}

/**
 * Compile, import and mount a component (the module's default export unless
 * `component` is given) into a fresh #app container.
 */
export async function render(source, { component, props = {}, ...options } = {}) {
  const { mod, code } = await load(source, options);
  const R = await import(RUNTIME_URL);
  const Comp = component ? mod[component] : mod.default;
  if (typeof Comp !== 'function') throw new Error(`component ${component ?? 'default'} not exported`);
  const app = container();
  const unmount = R.mount(Comp, app, props);
  await flush();
  return {
    mod, code, app, unmount, R,
    $:    (sel) => app.querySelector(sel),
    $$:   (sel) => [...app.querySelectorAll(sel)],
    text: () => app.textContent,
    html: () => app.innerHTML,
  };
}

export const tick = () => new Promise(r => setTimeout(r, 0));
export async function flush() { await Promise.resolve(); await tick(); }

export function click(el) {
  if (!el) throw new Error('click(): element not found');
  el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
}

export function input(el, value) {
  el.value = value;
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
}

// Node's own Zstandard compressor came in Node 22.15 / 23.8: tests that squeeze bytes with it to check our reader
// (unzstd, KTX2, .spz) are left out on an older Node and say so once; the reader itself is plain JavaScript
let _zstdNoted = false;
export function withNodeZstd(fn) {
  return (...args) => {
    if (typeof zlib.zstdCompressSync === 'function') return fn(...args);
    if (!_zstdNoted) { _zstdNoted = true; console.log(`  note: Node ${process.versions.node} cannot write Zstandard, so the tests that check our reader against it (ZS, KX1–2, SPL5) are left out here`); }
  };
}
export function assert(cond, msg) { if (!cond) throw new Error(msg ?? 'Assertion failed'); }
export function assertEqual(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error(`${msg ? msg + ': ' : ''}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}
export async function assertThrows(fn, re, msg) {
  let threw = false;
  try { await fn(); } catch (e) {
    threw = true;
    if (re && !re.test(e.message)) throw new Error(`${msg ?? 'error'}: message ${JSON.stringify(e.message.split('\n')[0])} does not match ${re}`);
  }
  if (!threw) throw new Error(msg ?? 'expected function to throw');
}

/** Run `fn` with a hard time limit — guards against compiler infinite loops. */
export function withTimeout(promiseOrFn, ms, label = 'operation') {
  const p = typeof promiseOrFn === 'function' ? Promise.resolve().then(promiseOrFn) : promiseOrFn;
  let t;
  return Promise.race([
    p.finally(() => clearTimeout(t)),
    new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`${label} timed out after ${ms}ms`)), ms); }),
  ]);
}
