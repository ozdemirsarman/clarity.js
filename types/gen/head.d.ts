// Written by scripts/gen-types.mjs from src/head.js. Do not edit: edit the source and run the script.
/**
 * Create and activate a new head manager.
 * Call this once per app (or once per SSR request).
 *
 * @param {object} [opts]
 * @param {string} [opts.titleTemplate]   – e.g. '%s | MyApp'  (%s = page title)
 * @param {string} [opts.defaultTitle]    – fallback when no component sets a title
 * @returns {HeadManager}
 */
export function createHead(opts?: {
    titleTemplate?: string;
    defaultTitle?: string;
}): HeadManager;
/**
 * Get the active global head manager (created by createHead).
 * @returns {HeadManager|null}
 */
export function getHead(): HeadManager | null;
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
export function useHead(entry?: {
    title?: string | Function;
    description?: string | Function;
    keywords?: string | Function;
    robots?: string | Function;
    og?: object;
    twitter?: object;
    meta?: any[];
    link?: any[];
    script?: any[];
}): any;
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
export function renderHead(head?: HeadManager): {
    title: string;
    metas: any;
    links: any;
    scripts: any;
};
/**
 * Called by the runtime to inject the onCleanup hook.
 * This avoids a circular import between head.js and runtime.js.
 * @internal
 */
export function _setHeadLifecycleHook(fn: any): void;
export class HeadManager {
    constructor({ titleTemplate, defaultTitle }?: {
        titleTemplate?: any;
        defaultTitle?: string;
    });
    _titleTemplate: any;
    _defaultTitle: string;
    _entries: any[];
    _disposes: any[];
    _resolvedTitle: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    _resolvedMetas: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    _resolvedLinks: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    _resolvedScripts: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    /**
     * Register a head entry (called by useHead()).
     * Returns a dispose function that removes the entry.
     */
    _register(entry: any): () => void;
    /** Merge all entries and update resolved signals */
    _recompute(): void;
    _initDOMPatcher(): void;
    dispose(): void;
}
