// Written by scripts/gen-types.mjs from src/server-actions.js. Do not edit: edit the source and run the script.
/**
 * Define a server action — registers it in the global registry with a unique name.
 *
 * Returns the original handler so it can also be called locally (server-to-server).
 *
 * With a third argument (1.22) the action passes the event line's gate when it is called over HTTP through a router
 * given the line: its input is checked against `input` (the event line's checkers) and rebuilt from it, `needs` says
 * who may call it, `rate` how often, the rules are asked, and every call leaves a line in the same log.
 *
 *   defineServerAction('order/refund', async ({ orderId }, ctx) => { … }, {
 *     input: { orderId: text({ pattern: /^o_[a-z0-9]{8}$/ }) }, needs: 'support', rate: { max: 5, per: '1m' }, log: ['orderId'],
 *   });
 *
 * @template I, O
 * @param {string}               name    — unique action identifier (e.g. 'user/create')
 * @param {(input: I, ctx?: { session: any, trace: string | null, reject: (code?: string) => object }) => Promise<O>} handler — async server function
 * @param {{ input?: Record<string, object>, needs?: string | string[], rate?: { max: number, per: number | string }, log?: string[] }} [spec]
 * @returns {(input: I) => Promise<O>}   — the handler itself (callable directly on server)
 */
export function defineServerAction<I, O>(name: string, handler: (input: I, ctx?: {
    session: any;
    trace: string | null;
    reject: (code?: string) => object;
}) => Promise<O>, spec?: {
    input?: Record<string, object>;
    needs?: string | string[];
    rate?: {
        max: number;
        per: number | string;
    };
    log?: string[];
}): (input: I) => Promise<O>;
/**
 * List all registered server actions.
 * @returns {string[]}
 */
export function listServerActions(): string[];
/**
 * Create an HTTP router that dispatches POST requests to registered actions.
 *
 * Endpoint convention:  POST /_clarity/actions/:name
 * Request body:  JSON  { input: {...} }
 * Response body: JSON  { data: {...} }  or  { error: 'message' }
 *
 * @param {...object} actionModules — spread of { [fnName]: serverActionFn } exports
 * @returns {{ express(): Function, fetch(): Function, handle(name, input): Promise }}
 */
export function createActionRouter(...actionModules: object[]): {
    express(): Function;
    fetch(): Function;
    handle(name: any, input: any): Promise<any>;
};
/**
 * Create a typed client for calling server actions over HTTP.
 *
 * Reads the base URL from (in priority order):
 *   1. opts.baseUrl
 *   2. globalThis.__CLARITY_SERVER__
 *   3. import.meta.env.VITE_CLARITY_SERVER_URL
 *   4. '' (same origin — default for most setups)
 *
 * @param {object}  [opts]
 * @param {string}  [opts.baseUrl]   — e.g. 'https://api.mysite.com'
 * @param {string}  [opts.prefix]    — action endpoint prefix (default: '/_clarity/actions')
 * @param {object}  [opts.headers]   — extra headers (e.g. auth token)
 * @param {Function}[opts.onError]   — global error hook (err) => void
 * @returns {ServerClient}
 */
export function createServerClient({ baseUrl, prefix, headers, onError, }?: {
    baseUrl?: string;
    prefix?: string;
    headers?: object;
    onError?: Function;
}): ServerClient;
/**
 * Reactive hook for calling a server action.
 *
 * Returns reactive signals for loading, error, and data states.
 * Supports optimistic updates via the `optimistic` option.
 *
 * @template I, O
 * @param {ServerClient}  client     — from createServerClient()
 * @param {string}        name       — server action name
 * @param {object}        [opts]
 * @param {O}             [opts.initialData]  — initial value for data signal
 * @param {Function}      [opts.optimistic]   — (input, currentData) => O  — optimistic updater
 * @param {Function}      [opts.onSuccess]    — (data: O) => void
 * @param {Function}      [opts.onError]      — (err: Error) => void
 *
 * @returns {{
 *   execute:  (input?: I) => Promise<O>,
 *   loading:  Signal<boolean>,
 *   error:    Signal<Error|null>,
 *   data:     Signal<O|null>,
 *   reset:    () => void,
 * }}
 */
export function useServerAction<I, O>(client: ServerClient, name: string, { initialData, optimistic, onSuccess, onError, }?: {
    initialData?: O;
    optimistic?: Function;
    onSuccess?: Function;
    onError?: Function;
}): {
    execute: (input?: I) => Promise<O>;
    loading: Signal<boolean>;
    error: Signal<Error | null>;
    data: Signal<O | null>;
    reset: () => void;
};
/**
 * Auto-register all exported server actions from a module that uses
 * the "use server" convention.
 *
 * In a Clarity + Vite pipeline the compiler can insert this call automatically
 * for any module whose first line is `'use server'`.
 *
 * @param {object} mod  — ES module namespace object
 */
export function registerServerModule(mod: object): void;
/**
 * Compose multiple server action middleware functions.
 * Each middleware receives (name, input, next) and must call next().
 *
 * @param {...Function} middlewares
 * @returns {Function}  composed handler: (name, input) => Promise<*>
 *
 * @example
 *   const handler = composeActionMiddleware(
 *     authMiddleware,
 *     logMiddleware,
 *   );
 *   app.post('/_clarity/actions/:name', async (req, res) => {
 *     const data = await handler(req.params.name, req.body.input);
 *     res.json({ data });
 *   });
 */
export function composeActionMiddleware(...middlewares: Function[]): Function;
/**
 * Built-in logging middleware — logs action name, input size, duration, and result.
 *
 * @param {string}   name
 * @param {*}        input
 * @param {Function} next
 */
export function logActionMiddleware(name: string, input: any, next: Function): Promise<any>;
/**
 * Built-in auth middleware — validates a Bearer token in headers.
 * Inject into composeActionMiddleware() before your action logic.
 *
 * @param {Function} getToken   — (name, input) => string | null — extract token from context
 * @param {Function} verify     — (token) => boolean | Promise<boolean> — validate token
 */
export function createAuthMiddleware(getToken: Function, verify: Function): (name: any, input: any, next: any) => Promise<any>;
/**
 * What createServerClient() gives: a function for each server action.
 */
export type ServerClient = Record<string, any>;
/**
 * A signal, as far as its user is concerned.
 */
export type Signal<T> = {
    get(): T;
    set(value: T): void;
    peek(): T;
};
