// Written by scripts/gen-types.mjs from src/server-data.js. Do not edit: edit the source and run the script.
/** @internal — begin an SSR data collection scope. */
export function _beginServerData(data?: {}): {
    data: {};
    pending: any[];
    keys: Set<any>;
};
/** @internal — end the current scope and return it. */
export function _endServerData(): any;
/** @internal — are we currently collecting on the server? */
export function _isCollectingServerData(): boolean;
/**
 * Fetch data on the server, serialize it, and hydrate it on the client.
 *
 * @param {string}   key       Stable key used to serialize + look up the data
 * @param {Function} fetcher   () => value | Promise<value>  (receives the server ctx on the server)
 * @param {object}   [options]
 * @param {*}        [options.initialData]  Seed value before the first fetch resolves
 * @returns {{ data, loading, error, refetch }}
 */
export function useServerData(key: string, fetcher: Function, options?: {
    initialData?: any;
}): {
    data: any;
    loading: any;
    error: any;
    refetch: any;
};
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
export function renderWithServerData(componentFn: Function, props?: object, ctx?: object): Promise<{
    html: any;
    state: any;
    aiContracts: any;
    serverData: any;
}>;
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
export function renderToDocumentWithData(componentFn: Function, options?: {
    props?: object;
    ctx?: object;
    title?: string;
    lang?: string;
    clientScript?: string;
    styles?: string;
}): Promise<string>;
