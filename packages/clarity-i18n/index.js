/**
 * @clarity-js/i18n — Internationalization
 *
 * Signal-reactive i18n with pluralization, interpolation, locale switching,
 * and lazy message loading.  Inspired by vue-i18n and i18next.
 *
 * Quick start:
 *
 *   import { createI18n } from '@clarity-js/i18n';
 *
 *   const i18n = createI18n({
 *     locale: 'tr',
 *     fallbackLocale: 'en',
 *     messages: {
 *       en: {
 *         greeting:  'Hello, {name}!',
 *         items:     '{count} item | {count} items',
 *         nav: { home: 'Home', about: 'About' },
 *       },
 *       tr: {
 *         greeting:  'Merhaba, {name}!',
 *         items:     '{count} öğe',
 *         nav: { home: 'Ana Sayfa', about: 'Hakkında' },
 *       },
 *     },
 *   });
 *
 *   // In a component:
 *   const { t, locale, setLocale } = i18n;
 *
 *   t('greeting', { name: 'Özdemir' })     // → 'Merhaba, Özdemir!'
 *   t('items', { count: 3 }, 3)            // → '3 öğe'
 *   t('nav.home')                          // → 'Ana Sayfa'
 *   locale.get()                           // → 'tr'
 *   setLocale('en')                        // reactive — all t() calls re-evaluate
 *
 * Lazy loading:
 *
 *   const i18n = createI18n({
 *     locale: 'en',
 *     loader: async (locale) => import(`./locales/${locale}.json`).then(m => m.default),
 *   });
 *   await i18n.loadLocale('fr');
 *   i18n.setLocale('fr');
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { signal, computed, effect } from '../../src/runtime.js';

// ─── createI18n ───────────────────────────────────────────────────────────────

/**
 * @param {object} options
 * @param {string}   options.locale            — initial locale code ('en', 'tr', …)
 * @param {string}   [options.fallbackLocale]  — used when key missing in current locale
 * @param {object}   [options.messages]        — { [locale]: { [key]: string } }
 * @param {Function} [options.loader]          — async (locale) → messages object
 * @param {string}   [options.missing]         — strategy: 'key' | 'empty' | 'warn' (default: 'key')
 * @param {object}   [options.dateFormats]     — Intl.DateTimeFormat options per locale
 * @param {object}   [options.numberFormats]   — Intl.NumberFormat options per locale
 * @returns {I18nInstance}
 */
export function createI18n({
  locale:         initialLocale    = 'en',
  fallbackLocale: fallback         = null,
  messages:       initialMessages  = {},
  loader                           = null,
  missing                          = 'key',
  dateFormats                      = {},
  numberFormats                    = {},
} = {}) {

  // ── State ──────────────────────────────────────────────────────────────────
  const _locale   = signal(initialLocale);
  const _messages = signal({ ...initialMessages });
  const _loading  = signal(false);
  const _loadedLocales = new Set(Object.keys(initialMessages));

  // ── Translation function ───────────────────────────────────────────────────

  /**
   * Translate a key in the current locale.
   *
   * @param {string} key          — dot-path e.g. 'nav.home'
   * @param {object} [values]     — interpolation values: { name: 'Özdemir' }
   * @param {number} [count]      — for pluralization
   * @returns {string}
   */
  function t(key, values, count) {
    // Track locale signal so component re-renders on setLocale()
    const loc  = _locale.get();
    const msgs = _messages.get();

    let raw = _resolve(msgs, loc, key) ?? (fallback ? _resolve(msgs, fallback, key) : null);

    if (raw == null) {
      return _handleMissing(key, missing);
    }

    // Pluralization: "one item | {count} items"
    if (typeof count === 'number' && raw.includes('|')) {
      raw = _pluralize(raw, count, loc);
    }

    // Interpolation: "Hello, {name}!"
    if (values && typeof values === 'object') {
      raw = _interpolate(raw, values);
    }

    return raw;
  }

  // Alias
  const $t = t;

  // ── Locale management ──────────────────────────────────────────────────────

  function setLocale(loc) {
    _locale.set(loc);
  }

  /**
   * Load messages for a locale lazily (uses the `loader` option).
   * @param {string} loc
   * @returns {Promise<void>}
   */
  async function loadLocale(loc) {
    if (_loadedLocales.has(loc)) return;
    if (!loader) throw new Error(`[i18n] No loader configured — cannot load locale "${loc}"`);

    _loading.set(true);
    try {
      const msgs = await loader(loc);
      _messages.update(all => ({ ...all, [loc]: msgs }));
      _loadedLocales.add(loc);
    } finally {
      _loading.set(false);
    }
  }

  /**
   * Merge extra messages into an existing locale (useful for lazy component splits).
   * @param {string} loc
   * @param {object} extra
   */
  function mergeMessages(loc, extra) {
    _messages.update(all => ({
      ...all,
      [loc]: _deepMerge(all[loc] ?? {}, extra),
    }));
  }

  // ── Date / Number formatting ───────────────────────────────────────────────

  /**
   * Format a date according to the current locale's dateFormats.
   * @param {Date | number | string} date
   * @param {string | Intl.DateTimeFormatOptions} [format='short']
   */
  function d(date, format = 'short') {
    const loc = _locale.get();
    const opts = typeof format === 'string'
      ? (dateFormats[loc]?.[format] ?? dateFormats['*']?.[format] ?? { dateStyle: format })
      : format;
    try {
      return new Intl.DateTimeFormat(loc, opts).format(new Date(date));
    } catch {
      return String(date);
    }
  }

  /**
   * Format a number according to the current locale's numberFormats.
   * @param {number} num
   * @param {string | Intl.NumberFormatOptions} [format='decimal']
   */
  function n(num, format = 'decimal') {
    const loc = _locale.get();
    const opts = typeof format === 'string'
      ? (numberFormats[loc]?.[format] ?? numberFormats['*']?.[format] ?? { style: format })
      : format;
    try {
      return new Intl.NumberFormat(loc, opts).format(num);
    } catch {
      return String(num);
    }
  }

  // ── Public instance ────────────────────────────────────────────────────────
  return {
    // Core
    t,
    $t,
    d,
    n,

    // Reactive locale signal (read-only via .get())
    locale:          _locale,
    loading:         _loading,
    messages:        _messages,
    availableLocales: computed(() => Object.keys(_messages.get())),

    // Mutations
    setLocale,
    loadLocale,
    mergeMessages,

    // Utils
    has(key) {
      const loc  = _locale.peek();
      const msgs = _messages.peek();
      return _resolve(msgs, loc, key) != null;
    },

    // Install into a global context (optional)
    install(app) {
      app.$i18n = this;
      app.$t    = t;
      app.$d    = d;
      app.$n    = n;
    },
  };
}

// ─── useI18n — composable hook ────────────────────────────────────────────────

let _globalI18n = null;

/**
 * Set the global i18n instance (usually called once in your app entry).
 * @param {object} instance  — return value of createI18n()
 */
export function setGlobalI18n(instance) {
  _globalI18n = instance;
}

/**
 * Get the global i18n instance — or pass a local one.
 * @param {object} [local]
 * @returns {{ t, d, n, locale, setLocale }}
 */
export function useI18n(local) {
  const inst = local ?? _globalI18n;
  if (!inst) throw new Error('[i18n] No i18n instance. Call setGlobalI18n() first.');
  return inst;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Resolve a dot-path key from a message object.
 * e.g. 'nav.home' → messages.en.nav.home
 */
function _resolve(messages, locale, key) {
  const locMsgs = messages[locale];
  if (!locMsgs) return null;

  const parts = key.split('.');
  let   cur   = locMsgs;

  for (const part of parts) {
    if (cur == null || typeof cur !== 'object') return null;
    cur = cur[part];
  }

  return typeof cur === 'string' ? cur : null;
}

/**
 * Pluralization: splits message on ' | ' and picks the correct form.
 * Simple CLDR-inspired: index 0 = singular (count === 1), index 1 = plural.
 * Extend for languages with more plural forms by overriding pluralResolver.
 */
function _pluralize(raw, count, locale) {
  const forms = raw.split('|').map(s => s.trim());
  // CLDR "other" forms for EN: 0=one if count===1, else 1=other
  const idx = count === 1 ? 0 : Math.min(1, forms.length - 1);
  return forms[idx] ?? raw;
}

/**
 * Interpolate {key} placeholders with values.
 * Supports nested: {user.name}, numbers, and function values.
 */
function _interpolate(str, values) {
  return str.replace(/\{(\w+(?:\.\w+)*)\}/g, (_, key) => {
    const parts = key.split('.');
    let val = values;
    for (const p of parts) {
      if (val == null) return _;
      val = val[p];
    }
    if (typeof val === 'function') return val();
    return val != null ? String(val) : _;
  });
}

function _handleMissing(key, strategy) {
  if (strategy === 'empty') return '';
  if (strategy === 'warn') {
    if (typeof console !== 'undefined') {
      console.warn(`[i18n] Missing translation key: "${key}"`);
    }
  }
  return key; // 'key' strategy — return the key itself
}

function _deepMerge(target, source) {
  const result = { ...target };
  for (const [k, v] of Object.entries(source)) {
    if (v && typeof v === 'object' && !Array.isArray(v) &&
        result[k] && typeof result[k] === 'object') {
      result[k] = _deepMerge(result[k], v);
    } else {
      result[k] = v;
    }
  }
  return result;
}
