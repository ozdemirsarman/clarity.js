// Written by scripts/gen-types.mjs from src/file-conventions.js. Do not edit: edit the source and run the script.
/**
 * Register convention files for a route segment.
 *
 * @param {string}    prefix   — route prefix (e.g. '/' for root, '/blog' for /blog/*)
 * @param {object}    files
 * @param {Function}  [files.loading]   — Suspense fallback component
 * @param {Function}  [files.error]     — ErrorBoundary fallback component
 * @param {Function}  [files.notFound]  — 404 component
 */
export function registerConventions(prefix: string, { loading, error, notFound }?: {
    loading?: Function;
    error?: Function;
    notFound?: Function;
}): void;
/**
 * Get the nearest convention files for a given route path.
 * Walks up the path hierarchy from most-specific to least-specific.
 *
 * @param {string}  routePath  — e.g. '/blog/my-post'
 * @returns {{ loading?, error?, notFound? }}
 */
export function resolveConventions(routePath: string): {
    loading?: any;
    error?: any;
    notFound?: any;
};
/** Clear all registered conventions (useful for testing). */
export function resetConventionRegistry(): void;
/**
 * Wrap a page component with its nearest convention files.
 *
 * - If `loading` is provided: wraps page in a Suspense boundary.
 * - If `error` is provided: wraps page in an ErrorBoundary.
 * - Both can be combined (ErrorBoundary > Suspense > Page).
 *
 * @param {Function} PageComponent
 * @param {object}   conventions
 * @param {Function} [conventions.loading]   — loading component (props: none)
 * @param {Function} [conventions.error]     — error component (props: { error, reset })
 * @returns {Function}  wrapped component
 */
export function wrapWithConventions(PageComponent: Function, { loading, error }?: {
    loading?: Function;
    error?: Function;
}): Function;
/**
 * Scan the pages directory, discover all convention files, and register them.
 *
 * Convention files (loading.js, error.js, not-found.js) are loaded and registered
 * so that subsequent `resolveConventions()` calls can find them.
 *
 * @param {string}  pagesDir  — absolute path to pages/ directory
 * @returns {Promise<ConventionMap>}  { '/': { loading, error, notFound }, '/blog': {...} }
 */
export function scanConventions(pagesDir: string): Promise<ConventionMap>;
/**
 * Default built-in not-found page.
 * Used when no `not-found.js` is registered.
 *
 * @param {object} [props]
 * @param {string} [props.path]  — the unmatched path
 * @returns {HTMLElement}
 */
export function DefaultNotFound({ path }?: {
    path?: string;
}): HTMLElement;
/**
 * Create a not-found component from the registered convention,
 * falling back to DefaultNotFound.
 *
 * @param {string} routePath
 * @returns {Function}
 */
export function resolveNotFound(routePath: string): Function;
/**
 * Default loading spinner.
 * Used when no `loading.js` is registered.
 */
export function DefaultLoading(): HTMLDivElement | {
    nodeType: number;
    textContent: string;
};
/**
 * High-level file router that integrates loading/error/not-found conventions
 * with the Clarity router and layout system.
 *
 * @param {object}  opts
 * @param {string}  opts.pagesDir    — path to pages/ directory
 * @param {boolean} [opts.scan=true] — auto-scan for convention files on init
 * @returns {Promise<FileRouterResult>}
 *
 * @typedef {object} FileRouterResult
 * @property {Function}       Root      — root component to mount
 * @property {Map}            routes    — discovered routes
 * @property {Map}            conventions — registered conventions
 */
export function createFileRouter({ pagesDir, scan }?: {
    pagesDir: string;
    scan?: boolean;
}): Promise<FileRouterResult>;
/**
 * Vite plugin hook — discovers convention files and generates
 * virtual module `virtual:clarity-conventions` with all imports.
 *
 * Add to your vite.config.js plugins array via the main clarity Vite plugin.
 *
 * @param {object}  opts
 * @param {string}  opts.pagesDir
 * @returns {import('vite').Plugin}
 */
export function clarityConventionsPlugin({ pagesDir }?: {
    pagesDir: string;
}): any;
/**
 * Clarity.js — File-Based Routing Conventions
 *
 * Next.js App Router / SvelteKit tarzı özel dosya konvansiyonları:
 *
 *   pages/
 *   ├── _layout.js          ← root layout (tüm sayfaları sarar)
 *   ├── loading.js          ← Suspense fallback (sayfa yüklenirken gösterilir)
 *   ├── error.js            ← ErrorBoundary fallback (hata durumunda gösterilir)
 *   ├── not-found.js        ← 404 sayfası (hiçbir route eşleşmediğinde)
 *   ├── index.js            ← /
 *   ├── about.js            ← /about
 *   └── blog/
 *       ├── loading.js      ← /blog/* Suspense fallback (daha spesifik)
 *       ├── error.js        ← /blog/* hata sayfası
 *       └── [slug].js       ← /blog/:slug
 *
 * ─── Kullanım ─────────────────────────────────────────────────────────────────
 *
 *   import { createFileRouter, wrapWithConventions } from '@ozsarman/clarityjs/file-conventions';
 *
 *   const router = await createFileRouter({ pagesDir: './pages' });
 *   mount(router.Root, document.getElementById('app'));
 *
 * ─── Programatik wrap ─────────────────────────────────────────────────────────
 *
 *   import { wrapWithConventions } from '@ozsarman/clarityjs/file-conventions';
 *
 *   // Wrap a page component with its nearest loading/error conventions
 *   const WrappedPage = wrapWithConventions(MyPage, {
 *     loading: LoadingComponent,
 *     error:   ErrorComponent,
 *   });
 *
 * Author: Özdemir Şarman
 */
/** @typedef {Record<string, { loading?: Function, error?: Function, notFound?: Function }>} ConventionMap  For each folder of routes, its special files. */
export const LOADING_FILE: "loading.js";
export const ERROR_FILE: "error.js";
export const NOT_FOUND_FILE: "not-found.js";
export const LAYOUT_FILE: "_layout.js";
/** All special file names that are NOT treated as route pages. */
export const SPECIAL_FILES: Set<string>;
/**
 * High-level file router that integrates loading/error/not-found conventions
 * with the Clarity router and layout system.
 */
export type FileRouterResult = {
    /**
     * — root component to mount
     */
    Root: Function;
    /**
     * — discovered routes
     */
    routes: Map<any, any>;
    /**
     * — registered conventions
     */
    conventions: Map<any, any>;
};
/**
 * For each folder of routes, its special files.
 */
export type ConventionMap = Record<string, {
    loading?: Function;
    error?: Function;
    notFound?: Function;
}>;
