// Written by scripts/gen-types.mjs from src/server-components.js. Do not edit: edit the source and run the script.
/**
 * @internal — compiled `server component X`. On the server it waits for its loader (in the passes of
 * resolveServerComponents()); in a browser that got the full code (no server in front of it) it loads
 * and then draws, as an async component.
 */
export function _serverComponent(name: any, fileId: any, load: any): {
    (props?: {}): any;
    __clarity_server_component__: {
        name: any;
        fileId: any;
        id: string;
    };
};
/**
 * The request, inside a server component: `const req = serverContext()` — url, params, query, cookies,
 * setStatus(), setHeader(), locals. Read it before the component's first `await` (after an await the
 * server may be busy with another request), or while its view is drawn.
 */
export function serverContext(): any;
/**
 * @internal — compiled use of an imported component inside a server component's view. On the server it
 * is drawn there and marked as an island; a server component from another file is simply drawn.
 */
export function _island(C: any, props: any, name: any, fileId: any): any;
/** The server component with this id (`fileId:Name`), if its module was imported on this server. */
export function serverComponentById(id: any): any;
/**
 * Render with server components: run `pass` (one synchronous render, e.g. `() => renderToString(App)`)
 * until no loader is left waiting. Loaders met in one pass all run at the same time.
 * @param {() => any} pass
 * @param {{ ctx?: object, ns?: string, maxPasses?: number, cache?: Map }} [options]  `cache`: what was loaded, kept
 *   between calls (a second render of the same request loads nothing again)
 * @returns {Promise<{ result: any, islands: Record<string, { c: string, p: object }>, passes: number }>}
 */
export function resolveServerComponents(pass: () => any, { ctx, ns, maxPasses, cache }?: {
    ctx?: object;
    ns?: string;
    maxPasses?: number;
    cache?: Map<any, any>;
}): Promise<{
    result: any;
    islands: Record<string, {
        c: string;
        p: object;
    }>;
    passes: number;
}>;
/** @internal — compiled into the browser's module of a server-component file: how to load its islands. */
export function _islands(fileId: any, map: any): void;
/** Where the browser asks for server components (default `/_clarity/server`). */
export function configureServerComponents({ endpoint }?: {}): void;
/**
 * @internal — compiled into the browser's module: a server component there. When the page was rendered
 * on the server it takes the HTML the server drew (and brings its islands to life); otherwise, and when
 * its props change, it asks the server for it.
 */
export function _serverStub(name: any, fileId: any): {
    (props?: {}): any;
    __clarity_server_component__: {
        name: any;
        fileId: any;
        id: string;
        stub: boolean;
    };
};
/**
 * Bring every island of a server-rendered page to life without rendering the page again in the browser
 * (a page whose root is a server component, or a page with no client entry of its own): import the
 * modules of its server components (they say where the islands' code is), then call this.
 * @param {Node} [root=document.body]
 * @returns {() => void} stops them
 */
export function hydrateIslands(root?: Node): () => void;
