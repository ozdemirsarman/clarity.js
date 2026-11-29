// Written by scripts/gen-types.mjs from src/i18n.js. Do not edit: edit the source and run the script.
/**
 * Returns true if the given locale code is a known RTL language.
 *
 * @param {string} localeCode  e.g. 'ar', 'he-IL', 'en-US'
 * @returns {boolean}
 */
export function isRTLLocale(localeCode: string): boolean;
/**
 * Create (and register globally) an i18n instance.
 *
 * @param {object} config
 * @param {string}          config.locale           - Initial locale code (e.g. 'en')
 * @param {object}          config.messages         - { [locale]: { [key]: string | object } }
 * @param {string}          [config.fallbackLocale] - Fallback when a key is missing
 * @param {boolean}         [config.updateHtmlDir=true] - Auto-set <html dir> on locale change
 * @param {boolean}         [config.ssr=false]      - Disable DOM side-effects (for SSR)
 * @returns {I18nInstance}
 */
export function createI18n(config?: {
    locale: string;
    messages: object;
    fallbackLocale?: string;
    updateHtmlDir?: boolean;
    ssr?: boolean;
}): I18nInstance;
/**
 * Access the global i18n instance (must call createI18n first).
 *
 * @returns {I18nInstance}
 */
export function useI18n(): I18nInstance;
/** Reactive translation function (delegates to global instance). */
export function t(key: any, vars: any): any;
/** Reactive locale signal (read: locale.get(), write: locale.set('fr')). */
export function getLocale(): any;
/** Reactive isRTL signal — true when current locale is RTL. */
export function getIsRTL(): any;
/**
 * Apply dir="rtl|ltr" to any element (useful for portals / shadow roots).
 *
 * @param {Element} el
 * @param {boolean} rtl
 */
export function applyDir(el: Element, rtl: boolean): void;
/**
 * A Clarity component that wraps children in a dir-aware container.
 * Use for mixed-direction content.
 *
 * @param {object} props
 * @param {boolean} props.rtl  - Force RTL direction
 * @param {*}       props.children
 * @returns {HTMLElement}
 */
export function BiDiWrapper({ rtl, children }: {
    rtl: boolean;
    children: any;
}): HTMLElement;
/**
 * Languages written right-to-left.
 * Includes all major RTL scripts: Arabic, Hebrew, Persian, Urdu, …
 */
export const RTL_LOCALES: Set<string>;
/**
 * A signal, as far as its user is concerned.
 */
export type Signal<T> = {
    get(): T;
    set(value: T): void;
    peek(): T;
};
declare class I18nInstance {
    /** @param {{ locale?: string, messages?: object, fallbackLocale?: string, updateHtmlDir?: boolean, ssr?: boolean }} [config] */
    constructor({ locale: initialLocale, messages, fallbackLocale, updateHtmlDir, ssr, }?: {
        locale?: string;
        messages?: object;
        fallbackLocale?: string;
        updateHtmlDir?: boolean;
        ssr?: boolean;
    });
    _messages: any;
    _fallback: string;
    _ssr: boolean;
    _loaders: Map<any, any>;
    _loaded: Set<string>;
    /** @type {Signal<string>} */
    locale: Signal<string>;
    /** @type {Signal<boolean>} */
    isRTL: Signal<boolean>;
    /** @type {Signal<string>} Convenience alias: 'ltr' | 'rtl' */
    dir: Signal<string>;
    /**
     * Translate a key in the current locale.
     *
     * @param {string}  key    Dot-separated key path, e.g. 'user.profile.title'
     * @param {object}  [vars] Interpolation variables + optional `count` for pluralisation
     * @returns {string}
     */
    t(key: string, vars?: object): string;
    /**
     * Translate in a specific locale (non-reactive).
     */
    tIn(localeCode: any, key: any, vars?: {}): any;
    /**
     * Change the active locale, loading it lazily if needed.
     *
     * @param {string} code  e.g. 'fr', 'ar', 'zh-TW'
     * @returns {Promise<void>}
     */
    setLocale(code: string): Promise<void>;
    /**
     * Register a lazy locale loader.
     *
     * @param {string}   code    Locale code
     * @param {function} loader  () => Promise<{ default: messages } | messages>
     */
    loadLocale(code: string, loader: Function): this;
    /**
     * Add or merge message keys for a locale.
     */
    addMessages(code: any, msgs: any): this;
    /**
     * Returns all registered locale codes.
     */
    availableLocales(): any[];
    /**
     * Format a number using Intl.NumberFormat.
     *
     * @param {number}  value
     * @param {object}  [opts]  Intl.NumberFormat options
     * @returns {string}
     */
    n(value: number, opts?: object): string;
    /**
     * Format a currency amount.
     *
     * @param {number}  value
     * @param {string}  currency  ISO 4217 code, e.g. 'USD', 'EUR', 'TRY'
     * @param {object}  [opts]    Additional Intl.NumberFormat options
     * @returns {string}
     */
    currency(value: number, currency: string, opts?: object): string;
    /**
     * Format a date.
     *
     * @param {Date|number|string} value
     * @param {object}  [opts]  Intl.DateTimeFormat options
     * @returns {string}
     */
    d(value: Date | number | string, opts?: object): string;
    /**
     * Format a relative time (e.g. "3 hours ago").
     *
     * @param {number}  value    Numeric value (negative = past, positive = future)
     * @param {string}  unit     'second'|'minute'|'hour'|'day'|'week'|'month'|'year'
     * @param {object}  [opts]   Intl.RelativeTimeFormat options
     * @returns {string}
     */
    relative(value: number, unit?: string, opts?: object): string;
    formatDate(value: any, opts?: {}): string;
    formatNumber(value: any, opts?: {}): string;
    formatCurrency(value: any, cur: any, opts?: {}): string;
    formatRelative(value: any, unit: any, opts?: {}): string;
    _resolve(code: any, key: any, vars: any): any;
    _pluralize(code: any, forms: any, count: any): any;
    _lazyLoad(code: any): Promise<void>;
}
export {};
