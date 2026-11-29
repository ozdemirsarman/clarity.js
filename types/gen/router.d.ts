// Written by scripts/gen-types.mjs from src/router.js. Do not edit: edit the source and run the script.
/**
 * Configure global router options.
 * Call once at app startup before mounting.
 *
 * @param {object} opts
 * @param {'top'|'restore'|'none'} [opts.scrollBehavior='top']  — scroll behaviour on navigation
 * @param {string}  [opts.base='']          — base URL prefix (e.g. '/app')
 * @param {boolean} [opts.trailingSlash]    — normalize trailing slashes
 * @param {'auto'|'none'|string|Function} [opts.focus='auto'] — where keyboard focus goes after a
 *   navigation: 'auto' = the first [data-route-focus], else main h1, else h1, else main;
 *   a CSS selector; a function (path) => Element; or 'none'
 * @param {boolean|Function} [opts.announce=true] — announce the new page in an aria-live region
 *   (text: the function's result, else the focused h1, else document.title, else the path)
 */
export function createRouter(opts?: {
    scrollBehavior?: "top" | "restore" | "none";
    base?: string;
    trailingSlash?: boolean;
    focus?: "auto" | "none" | string | Function;
    announce?: boolean | Function;
}): void;
/**
 * Navigate to `path` using pushState. Runs guards before committing.
 *
 * @param {string} path   — e.g. '/users/42?tab=profile'
 * @param {object} [opts]
 * @param {object} [opts.state]       — arbitrary state stored in history entry
 * @param {boolean}[opts.scroll=true] — whether to apply scrollBehavior
 * @param {boolean}[opts.viewTransition] — use document.startViewTransition() for this one (default: the router's setting)
 * @returns {Promise<boolean>}  false if navigation was cancelled by a guard
 */
export function navigate(path: string, { state, scroll, viewTransition }?: {
    state?: object;
    scroll?: boolean;
    viewTransition?: boolean;
}): Promise<boolean>;
/**
 * Replace the current history entry. Same guard/scroll logic as navigate().
 * @param {string} path
 * @param {object} [opts]
 * @param {boolean} [opts.viewTransition]  — override global viewTransition setting
 */
export function navigateReplace(path: string, { viewTransition }?: {
    viewTransition?: boolean;
}): Promise<boolean>;
/** Go back one step in history. */
export function back(): void;
/** Go forward one step in history. */
export function forward(): void;
/**
 * SSR: inject the request path so server-rendered components see the right route.
 * Call before rendering the component tree on the server.
 *
 * @param {string} path  — from req.url or req.path
 */
export function setServerPath(path: string): void;
/**
 * @internal — a router that renders a route asynchronously (lazy page chunk) hands
 * its promise here; focus and the announcement wait for it (up to 5 s).
 */
export function _awaitRoute(promise: any): void;
/**
 * Register a navigation guard.
 *
 * @param {string|null} pattern  — pattern to guard (null = global)
 * @param {Function}    guardFn  — ({ path, params, query }) => bool | string | Promise<…>
 * @returns {number} guard id
 */
export function beforeEnter(pattern: string | null, guardFn: Function): number;
/** Remove a guard by id. */
export function removeGuard(id: any): void;
/**
 * View Transition API hook.
 *
 * Returns a reactive `isTransitioning` flag and a `startTransition` helper
 * that wraps any callback in `document.startViewTransition()` when supported.
 *
 * @example
 *   const { isTransitioning, startTransition } = useViewTransition();
 *   effect(() => { if (isTransitioning.get()) body.classList.add('transitioning'); });
 *
 * @returns {{ isTransitioning: Signal<boolean>, startTransition: (cb: Function) => void }}
 */
export function useViewTransition(): {
    isTransitioning: Signal<boolean>;
    startTransition: (cb: Function) => void;
};
/**
 * Match a route pattern against a concrete path.
 *
 * Supports:
 *   /users/:id          named params
 *   /docs/*             wildcard suffix
 *   /a/:b/c/:d          multiple params
 *
 * @param {string} pattern
 * @param {string} path
 * @returns {Record<string,string> | null}
 */
export function matchRoute(pattern: string, path: string): Record<string, string> | null;
/**
 * Renders children reactively when the current path matches `pattern`.
 * This is the runtime target for `<Route path="…">` in .clarity files.
 *
 * @param {string}   pattern
 * @param {Function} renderChildren  — (params) => Node | Node[]
 * @param {Function} [_e]            — effect dispose collector
 * @param {object}   [opts]
 * @param {boolean}  [opts.exact]    — exact match only (default: prefix-ok for /dash matching /dash/sub)
 * @param {Function} [opts.guard]    — inline sync guard
 * @returns {Comment}
 */
export function Route(pattern: string, renderChildren: Function, _e?: Function, opts?: {
    exact?: boolean;
    guard?: Function;
}): Comment;
/**
 * Renders the FIRST matching route from an array of { pattern, render } entries.
 * Equivalent to React Router's <Switch> / <Routes>.
 *
 * @param {Array<{pattern:string, render:Function}>} routes
 * @param {Function} [fallback]  — rendered when nothing matches (404 UI)
 * @param {Function} [_e]
 * @returns {Comment}
 */
export function Switch(routes: Array<{
    pattern: string;
    render: Function;
}>, fallback?: Function, _e?: Function): Comment;
/**
 * Slot for nested routes inside a layout component.
 * Advanced mode: pass routes array explicitly for programmatic control.
 *
 * @param {object}    [props]
 * @param {Array}     [props.routes]   — explicit route list (advanced)
 * @param {Function}  [props.fallback]
 * @returns {Comment}
 */
export function Outlet({ routes, fallback }?: {
    routes?: any[];
    fallback?: Function;
}): Comment;
/**
 * <Link> — an `<a>` that navigates with pushState instead of reloading.
 *
 *   Link({ to: '/about', class: 'nav', children: [...] })
 *
 * Props:
 *   to          — path ('/users/42', '/docs#api', '?q=1'); may be a signal,
 *                 computed or function (reactive href). External URLs
 *                 (https:, mailto:, //host) render as plain links.
 *   class       — base classes (kept while the active class toggles)
 *   activeClass — class added when the link matches the current path
 *   exact       — only exact path matches are active
 *   replace     — use replaceState
 *   prefetch    — hover-prefetch the route chunk (default true)
 *   any other prop (id, title, target, rel, aria-*, data-*) is set as an attribute.
 *
 * Active links get aria-current="page"; inactive links have no aria-current.
 * Modified / middle clicks and target≠_self are left to the browser.
 */
export function Link(props?: {}): HTMLAnchorElement;
/**
 * Render the component tree for a specific server-side path.
 * Call before renderToString/renderToDocument on the server.
 *
 * @param {string}   path         — e.g. '/users/42'
 * @param {Function} componentFn  — root component function
 * @param {object}   [props]      — additional props
 * @returns {Node}
 */
export function renderWithPath(path: string, componentFn: Function, props?: object): Node;
/**
 * Express / Fastify middleware factory.
 * Injects the request path into the Clarity router before SSR rendering.
 *
 * @returns {Function}  Express middleware (req, res, next) => void
 */
export function createSSRMiddleware(): Function;
export function registerRouteChunk(pattern: any, importFn: any): void;
/**
 * Prefetch the JavaScript chunk for a route.
 * Uses <link rel="modulepreload"> if the chunk URL is known from the manifest,
 * otherwise calls import() to start fetching.
 *
 * @param {string} path  — route path to prefetch (e.g. '/about')
 */
export function prefetchRoute(path: string): Promise<void>;
/**
 * Inject <link rel="modulepreload"> tags for the current route.
 * Call this after the app mounts to preload the current page's chunk
 * and trigger prefetching of likely-next pages.
 *
 * @param {string} [path]  — defaults to currentPath().get()
 */
export function injectModulepreloads(path?: string): void;
/**
 * Reactive current pathname. Use .get() in effects or call as function.
 * @returns {string}
 */
export const currentPath: (() => any) & {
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
 * Reactive query params object.  { q: 'hello', page: '2' }
 */
export const currentQuery: (() => any) & {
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
 * Reactive params from the last matched route.
 */
export const routeParams: (() => any) & {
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
 * A signal, as far as its user is concerned.
 */
export type Signal<T> = {
    get(): T;
    set(value: T): void;
    peek(): T;
};
