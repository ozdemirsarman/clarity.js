/**
 * Clarity.js — Component-level SSR data fetching (`useServerData`)
 *
 * The companion to the file router's `loader()` export: a hook any component
 * can call to fetch data on the server, have it serialized into the HTML, and
 * hydrate on the client WITHOUT re-fetching. On client-side navigation (no
 * server pass) it falls back to fetching in the browser, like SWR/createQuery.
 *
 *   import { useServerData } from '@ozsarman/clarityjs/server-data';
 *
 *   component Posts() {
 *     const posts = useServerData('posts', () => fetch('/api/posts').then(r => r.json()));
 *     // posts.data() · posts.loading() · posts.error() · posts.refetch()
 *   }
 *
 * Render side (Express / edge):
 *
 *   import { renderWithServerData } from '@ozsarman/clarityjs/server-data';
 *   const { html, state } = await renderWithServerData(Posts, props, ctx);
 *   //  embed state into window.__CLARITY_DATA__ (renderToDocumentWithData does this)
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { signal } from './runtime.js';
import { renderToString, safeJSONForScript } from './ssr.js';

// ─── SSR collection context (null in the browser) ─────────────────────────────
// During a server render, `_ctx` holds:
//   data    — resolved key → value map (populated on the 2nd pass)
//   pending — [{ key, fetcher }] collected on the 1st pass
//   keys    — every key requested (for diagnostics)
let _ctx = null;

/** @internal — begin an SSR data collection scope. */
export function _beginServerData(data = {}) {
  _ctx = { data, pending: [], keys: new Set() };
  return _ctx;
}

/** @internal — end the current scope and return it. */
export function _endServerData() {
  const ctx = _ctx;
  _ctx = null;
  return ctx;
}

/** @internal — are we currently collecting on the server? */
export function _isCollectingServerData() {
  return _ctx !== null;
}

// ─── Hydration read (client) ──────────────────────────────────────────────────
const SERVER_DATA_KEY = '__serverData';

function _readHydrated(key) {
  if (typeof window === 'undefined') return undefined;
  const all = window.__CLARITY_DATA__;
  const bag = all && all[SERVER_DATA_KEY];
  return bag && Object.prototype.hasOwnProperty.call(bag, key) ? bag[key] : undefined;
}

// ─── Result shape ─────────────────────────────────────────────────────────────
function _result(dataSig, loadingSig, errorSig, fetcher) {
  const refetch = () => {
    if (typeof fetcher !== 'function') return Promise.resolve(dataSig.get());
    loadingSig.set(true);
    errorSig.set(null);
    return Promise.resolve()
      .then(() => fetcher())
      .then(d => { dataSig.set(d); loadingSig.set(false); return d; })
      .catch(e => { errorSig.set(e); loadingSig.set(false); throw e; });
  };

  return {
    // Signal-style accessors (call to read, reactive inside effects/render)
    data:    Object.assign(() => dataSig.get(),    dataSig),
    loading: Object.assign(() => loadingSig.get(), loadingSig),
    error:   Object.assign(() => errorSig.get(),   errorSig),
    refetch,
  };
}

/**
 * Fetch data on the server, serialize it, and hydrate it on the client.
 *
 * @param {string}   key       Stable key used to serialize + look up the data
 * @param {Function} fetcher   () => value | Promise<value>  (receives the server ctx on the server)
 * @param {object}   [options]
 * @param {*}        [options.initialData]  Seed value before the first fetch resolves
 * @returns {{ data, loading, error, refetch }}
 */
export function useServerData(key, fetcher, options = {}) {
  const initial = options.initialData;

  // ── Server path — we are inside renderWithServerData ──────────────────────
  if (_ctx) {
    _ctx.keys.add(key);
    if (Object.prototype.hasOwnProperty.call(_ctx.data, key)) {
      // 2nd pass: data resolved → seed synchronously.
      return _result(signal(_ctx.data[key]), signal(false), signal(null), fetcher);
    }
    // 1st pass: register the fetcher to be awaited, render with the seed value.
    _ctx.pending.push({ key, fetcher });
    return _result(signal(initial), signal(true), signal(null), fetcher);
  }

  // ── Client path ───────────────────────────────────────────────────────────
  const hydrated = _readHydrated(key);
  if (hydrated !== undefined) {
    // Server already fetched this — adopt it, no client fetch.
    return _result(signal(hydrated), signal(false), signal(null), fetcher);
  }

  // No server data (client navigation / pure SPA) → fetch in the browser.
  const dataSig    = signal(initial);
  const loadingSig = signal(true);
  const errorSig   = signal(null);
  Promise.resolve()
    .then(() => (typeof fetcher === 'function' ? fetcher() : initial))
    .then(d => { dataSig.set(d); loadingSig.set(false); })
    .catch(e => { errorSig.set(e); loadingSig.set(false); });

  return _result(dataSig, loadingSig, errorSig, fetcher);
}

// ─── Server render orchestrator ───────────────────────────────────────────────

/**
 * Render a component to HTML, resolving every `useServerData()` call first.
 *
 * Two-pass strategy: render once to collect the requested keys + fetchers,
 * await them, then render again with the resolved data. If the component uses
 * no server data, the second pass is skipped. The resolved data is merged into
 * `state.__serverData` so it can be embedded for client hydration.
 *
 * @param {Function} componentFn
 * @param {object}   [props={}]
 * @param {object}   [ctx={}]    Server context forwarded to each fetcher
 * @returns {Promise<{ html, state, aiContracts, serverData }>}
 */
export async function renderWithServerData(componentFn, props = {}, ctx = {}) {
  // Pass 1 — collect.
  _beginServerData({});
  let result, collected;
  try {
    result = renderToString(componentFn, props);
  } finally {
    collected = _endServerData();
  }

  if (!collected || collected.pending.length === 0) {
    return { ...result, serverData: {} };
  }

  // Resolve all pending fetchers (deduped by key — last writer wins).
  const data = {};
  await Promise.all(
    collected.pending.map(async ({ key, fetcher }) => {
      data[key] = typeof fetcher === 'function' ? await fetcher(ctx) : undefined;
    })
  );

  // Pass 2 — render with resolved data.
  _beginServerData(data);
  try {
    result = renderToString(componentFn, props);
  } finally {
    _endServerData();
  }

  // Merge server data into the serialized state for hydration.
  const state = { ...result.state, [SERVER_DATA_KEY]: data };
  return { ...result, state, serverData: data };
}

/**
 * Convenience: render a full HTML document with server data embedded into
 * window.__CLARITY_DATA__ so client `useServerData()` calls hydrate without
 * re-fetching.
 *
 * @param {Function} componentFn
 * @param {object}   [options]
 * @param {object}   [options.props]
 * @param {object}   [options.ctx]
 * @param {string}   [options.title]
 * @param {string}   [options.lang]
 * @param {string}   [options.clientScript]
 * @param {string}   [options.styles]
 * @returns {Promise<string>}
 */
export async function renderToDocumentWithData(componentFn, options = {}) {
  const {
    props = {}, ctx = {}, title = '', lang = 'en',
    clientScript = null, styles = null,
  } = options;

  const { html, state } = await renderWithServerData(componentFn, props, ctx);

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const stateScript = Object.keys(state).length > 0
    ? `<script>window.__CLARITY_DATA__=${safeJSONForScript(state)};</script>`
    : '';
  const clientTag = clientScript ? `<script type="module" src="${esc(clientScript)}"></script>` : '';
  const styleTag  = styles ? `<style>${styles}</style>` : '';

  return [
    `<!DOCTYPE html>`,
    `<html lang="${esc(lang)}">`,
    `<head>`,
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width,initial-scale=1">`,
    title ? `<title>${esc(title)}</title>` : '',
    styleTag,
    `</head>`,
    `<body>`,
    `<div id="app">${html}</div>`,
    stateScript,
    clientTag,
    `</body>`,
    `</html>`,
  ].filter(Boolean).join('\n');
}
