/**
 * Clarity.js — Head / Meta Management
 *
 * Reactive <title>, <meta>, <link>, <script> injection — works in both
 * client-side and SSR contexts.
 *
 * ── Client API ──────────────────────────────────────────────────────────────
 *
 *   import { useHead } from '@ozsarman/clarityjs/head';
 *
 *   component ProductPage(product: Object) {
 *     useHead({
 *       title:       () => `${product.name} — MyShop`,
 *       description: () => product.description,
 *       og: {
 *         title: () => product.name,
 *         image: () => product.imageUrl,
 *         type:  'website',
 *       },
 *       link: [
 *         { rel: 'canonical', href: () => `https://myshop.com/products/${product.slug}` },
 *       ],
 *     });
 *   }
 *
 * ── SSR API ─────────────────────────────────────────────────────────────────
 *
 *   import { createHead, renderHead } from '@ozsarman/clarityjs/head';
 *
 *   const head = createHead();
 *   // ... render component tree (components call useHead internally) ...
 *   const { title, metas, links, scripts } = renderHead(head);
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { signal, effect, batch } from './runtime.js';

// ─── Global head instance ────────────────────────────────────────────────────

let _globalHead = null;

/**
 * Create and activate a new head manager.
 * Call this once per app (or once per SSR request).
 *
 * @param {object} [opts]
 * @param {string} [opts.titleTemplate]   – e.g. '%s | MyApp'  (%s = page title)
 * @param {string} [opts.defaultTitle]    – fallback when no component sets a title
 * @returns {HeadManager}
 */
export function createHead(opts = {}) {
  const head = new HeadManager(opts);
  _globalHead = head;
  return head;
}

/**
 * Get the active global head manager (created by createHead).
 * @returns {HeadManager|null}
 */
export function getHead() {
  return _globalHead;
}

// ─── HeadManager ─────────────────────────────────────────────────────────────

class HeadManager {
  constructor({ titleTemplate = null, defaultTitle = '' } = {}) {
    this._titleTemplate = titleTemplate;   // '%s | MyApp'
    this._defaultTitle  = defaultTitle;

    // Each entry is an object from useHead() — stored in render order.
    // Later entries win (deeper component wins over parent).
    this._entries  = [];
    this._disposes = [];                   // cleanup functions from effect()

    // Reactive resolved values (signals) — DOM patches subscribe to these
    this._resolvedTitle   = signal(defaultTitle);
    this._resolvedMetas   = signal([]);
    this._resolvedLinks   = signal([]);
    this._resolvedScripts = signal([]);

    // DOM patching (client only)
    if (typeof document !== 'undefined') {
      this._initDOMPatcher();
    }
  }

  /**
   * Register a head entry (called by useHead()).
   * Returns a dispose function that removes the entry.
   */
  _register(entry) {
    this._entries.push(entry);
    this._recompute();

    return () => {
      const idx = this._entries.indexOf(entry);
      if (idx !== -1) this._entries.splice(idx, 1);
      this._recompute();
    };
  }

  /** Merge all entries and update resolved signals */
  _recompute() {
    // Title: last entry with a title wins
    let rawTitle = this._defaultTitle;
    let metaMap  = new Map();   // key → { attrs }
    let linkMap  = new Map();   // key → { attrs }
    let scripts  = [];

    for (const entry of this._entries) {
      // ── title ──────────────────────────────────────────────────────────────
      const t = _resolve(entry.title);
      if (t != null && t !== '') rawTitle = String(t);

      // ── description meta ───────────────────────────────────────────────────
      const desc = _resolve(entry.description);
      if (desc != null) {
        metaMap.set('name:description', { name: 'description', content: desc });
      }

      // ── keywords ───────────────────────────────────────────────────────────
      const kw = _resolve(entry.keywords);
      if (kw != null) {
        const kwStr = Array.isArray(kw) ? kw.join(', ') : String(kw);
        metaMap.set('name:keywords', { name: 'keywords', content: kwStr });
      }

      // ── robots ─────────────────────────────────────────────────────────────
      const robots = _resolve(entry.robots);
      if (robots != null) {
        metaMap.set('name:robots', { name: 'robots', content: robots });
      }

      // ── og: ────────────────────────────────────────────────────────────────
      const og = entry.og ?? {};
      for (const [k, v] of Object.entries(og)) {
        const val = _resolve(v);
        if (val != null) {
          metaMap.set(`property:og:${k}`, { property: `og:${k}`, content: val });
        }
      }

      // ── twitter: ───────────────────────────────────────────────────────────
      const twitter = entry.twitter ?? {};
      for (const [k, v] of Object.entries(twitter)) {
        const val = _resolve(v);
        if (val != null) {
          metaMap.set(`name:twitter:${k}`, { name: `twitter:${k}`, content: val });
        }
      }

      // ── arbitrary meta array ───────────────────────────────────────────────
      for (const m of (entry.meta ?? [])) {
        const key = m.name
          ? `name:${m.name}`
          : m.property
            ? `property:${m.property}`
            : m['http-equiv']
              ? `http-equiv:${m['http-equiv']}`
              : JSON.stringify(m);
        const resolved = {};
        for (const [mk, mv] of Object.entries(m)) resolved[mk] = _resolve(mv);
        metaMap.set(key, resolved);
      }

      // ── link array ─────────────────────────────────────────────────────────
      for (const l of (entry.link ?? [])) {
        const resolved = {};
        for (const [lk, lv] of Object.entries(l)) resolved[lk] = _resolve(lv);
        const key = `${resolved.rel ?? ''}:${resolved.href ?? ''}`;
        linkMap.set(key, resolved);
      }

      // ── script array ───────────────────────────────────────────────────────
      for (const s of (entry.script ?? [])) {
        const resolved = {};
        for (const [sk, sv] of Object.entries(s)) resolved[sk] = _resolve(sv);
        scripts.push(resolved);
      }
    }

    // Apply title template
    let finalTitle = rawTitle;
    if (this._titleTemplate && rawTitle !== this._defaultTitle) {
      finalTitle = this._titleTemplate.replace('%s', rawTitle);
    }

    batch(() => {
      this._resolvedTitle.set(finalTitle);
      this._resolvedMetas.set([...metaMap.values()]);
      this._resolvedLinks.set([...linkMap.values()]);
      this._resolvedScripts.set(scripts);
    });
  }

  // ─── DOM patcher (client only) ──────────────────────────────────────────────

  _initDOMPatcher() {
    // Title
    const disposeTitle = effect(() => {
      const t = this._resolvedTitle.get();
      if (document.title !== t) document.title = t;
    });

    // Meta
    const disposeMeta = effect(() => {
      const metas = this._resolvedMetas.get();
      _patchMeta(metas);
    });

    // Link (canonical etc.)
    const disposeLink = effect(() => {
      const links = this._resolvedLinks.get();
      _patchLinks(links);
    });

    this._disposes.push(disposeTitle, disposeMeta, disposeLink);
  }

  dispose() {
    this._disposes.forEach(d => d());
    this._disposes = [];
    this._entries  = [];
    if (_globalHead === this) _globalHead = null;
  }
}

// ─── useHead ─────────────────────────────────────────────────────────────────

/**
 * Declare head tags from a component.
 * Merges with any parent/sibling useHead() calls; later/deeper entries win.
 *
 * @param {object} entry
 * @param {string|Function} [entry.title]
 * @param {string|Function} [entry.description]
 * @param {string|Function} [entry.keywords]     – string or string[]
 * @param {string|Function} [entry.robots]
 * @param {object}          [entry.og]           – Open Graph { title, description, image, type, url }
 * @param {object}          [entry.twitter]      – Twitter Card { card, site, creator, ... }
 * @param {Array}           [entry.meta]         – arbitrary <meta> objects
 * @param {Array}           [entry.link]         – arbitrary <link> objects
 * @param {Array}           [entry.script]       – arbitrary <script> objects
 */
export function useHead(entry = {}) {
  const head = _globalHead;
  if (!head) {
    if (typeof console !== 'undefined') {
      console.warn('[clarity/head] useHead() called before createHead(). Call createHead() in your app entry.');
    }
    return;
  }

  // Register the entry — recompute immediately so effects run synchronously
  const dispose = head._register(entry);

  // Hook into component lifecycle if available
  if (typeof _onCleanup === 'function') {
    _onCleanup(dispose);
  }

  return dispose;
}

// ─── SSR helpers ─────────────────────────────────────────────────────────────

/**
 * Serialize the current head state to HTML strings suitable for injection
 * into the <head> of a server-rendered document.
 *
 * Returns:
 *   {
 *     title:   '<title>My Page | MyApp</title>',
 *     metas:   '<meta name="description" content="…">\n...',
 *     links:   '<link rel="canonical" href="…">\n...',
 *     scripts: '<script type="application/ld+json">…</script>\n...',
 *   }
 *
 * @param {HeadManager} [head]  – defaults to the global head
 */
export function renderHead(head = _globalHead) {
  if (!head) return { title: '', metas: '', links: '', scripts: '' };

  const title   = head._resolvedTitle.get();
  const metas   = head._resolvedMetas.get();
  const links   = head._resolvedLinks.get();
  const scripts = head._resolvedScripts.get();

  return {
    title:   title   ? `<title>${_esc(title)}</title>`                          : '',
    metas:   metas   .map(_renderMeta)  .filter(Boolean).join('\n'),
    links:   links   .map(_renderLink)  .filter(Boolean).join('\n'),
    scripts: scripts .map(_renderScript).filter(Boolean).join('\n'),
  };
}

// ─── DOM helpers (client) ─────────────────────────────────────────────────────

const _CLARITY_META_KEY  = 'data-clarity-head';

function _patchMeta(metas) {
  // Remove old managed metas
  document.querySelectorAll(`meta[${_CLARITY_META_KEY}]`).forEach(el => el.remove());

  for (const attrs of metas) {
    const el = document.createElement('meta');
    el.setAttribute(_CLARITY_META_KEY, '');
    for (const [k, v] of Object.entries(attrs)) {
      if (v != null) el.setAttribute(k, String(v));
    }
    document.head.appendChild(el);
  }
}

function _patchLinks(links) {
  // Only manage links we created; don't touch stylesheet links etc.
  document.querySelectorAll(`link[${_CLARITY_META_KEY}]`).forEach(el => el.remove());

  for (const attrs of links) {
    const el = document.createElement('link');
    el.setAttribute(_CLARITY_META_KEY, '');
    for (const [k, v] of Object.entries(attrs)) {
      if (v != null) el.setAttribute(k, String(v));
    }
    document.head.appendChild(el);
  }
}

// ─── SSR serializers ─────────────────────────────────────────────────────────

function _renderMeta(attrs) {
  const parts = Object.entries(attrs)
    .filter(([, v]) => v != null)
    .map(([k, v]) => `${k}="${_esc(String(v))}"`)
    .join(' ');
  return parts ? `<meta ${parts}>` : '';
}

function _renderLink(attrs) {
  const parts = Object.entries(attrs)
    .filter(([, v]) => v != null)
    .map(([k, v]) => `${k}="${_esc(String(v))}"`)
    .join(' ');
  return parts ? `<link ${parts}>` : '';
}

function _renderScript(attrs) {
  const { children, ...rest } = attrs;
  const parts = Object.entries(rest)
    .filter(([, v]) => v != null)
    .map(([k, v]) => `${k}="${_esc(String(v))}"`)
    .join(' ');
  const inner = children != null ? String(children) : '';
  return `<script ${parts}>${inner}</script>`;
}

// ─── Utilities ────────────────────────────────────────────────────────────────

/** Resolve a value or a getter function */
function _resolve(v) {
  return typeof v === 'function' ? v() : v;
}

/** HTML-escape for attribute values and title */
function _esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ─── Lifecycle hook ───────────────────────────────────────────────────────────
// Injected by runtime.js to avoid circular dependencies.
// runtime.js calls head._setLifecycleHook(onCleanup) during init.

let _onCleanup = null;

/**
 * Called by the runtime to inject the onCleanup hook.
 * This avoids a circular import between head.js and runtime.js.
 * @internal
 */
export function _setHeadLifecycleHook(fn) {
  _onCleanup = fn;
}

// ─── Named export alias ───────────────────────────────────────────────────────

export { HeadManager };
