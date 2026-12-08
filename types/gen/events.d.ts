// Written by scripts/gen-types.mjs from src/events.js. Do not edit: edit the source and run the script.
/**
 * A text. No longer than `max` (1000 unless said), no shorter than `min`, and matching `pattern` when one is given.
 * @param {{ min?: number, max?: number, pattern?: RegExp | null }} [options]
 * @returns {Checker}
 */
export function text({ min, max, pattern }?: {
    min?: number;
    max?: number;
    pattern?: RegExp | null;
}): Checker;
/**
 * A whole number between `min` and `max`.
 * @param {{ min?: number, max?: number }} [options]
 * @returns {Checker}
 */
export function int({ min, max }?: {
    min?: number;
    max?: number;
}): Checker;
/**
 * A finite number between `min` and `max`.
 * @param {{ min?: number, max?: number }} [options]
 * @returns {Checker}
 */
export function number({ min, max }?: {
    min?: number;
    max?: number;
}): Checker;
/** True or false. @returns {Checker} */
export function bool(): Checker;
/**
 * One of the texts or numbers listed.
 * @param {...(string | number)} values
 * @returns {Checker}
 */
export function oneOf(...values: (string | number)[]): Checker;
/**
 * A list whose every item passes `item`, no longer than `max` (100 unless said).
 * @param {Checker} item
 * @param {{ min?: number, max?: number }} [options]
 * @returns {Checker}
 */
export function list(item: Checker, { min, max }?: {
    min?: number;
    max?: number;
}): Checker;
/**
 * A field that may be left out.
 * @param {Checker} inner
 * @returns {Checker}
 */
export function optional(inner: Checker): Checker;
/**
 * An object with exactly these fields. A field that is not named here fails the whole object, and what
 * passes is a new object built from the named fields: nothing else of what came in is carried over.
 * @param {Record<string, Checker>} fields
 * @returns {Checker}
 */
export function shape(fields: Record<string, Checker>): Checker;
/**
 * A length of time as milliseconds: a number, or '250ms', '5s', '1m', '2h'.
 * @param {number | string} d
 * @returns {number}
 */
export function duration(d: number | string): number;
/**
 * @typedef {object} EventDefinition
 * @property {true} __event
 * @property {string} name
 * @property {'browser' | 'server' | 'both'} from       who may send it
 * @property {Checker} shape                             what its data must be
 * @property {string[]} needs                            ['anyone'], ['session'], or the roles one of which the sender must have
 * @property {{ max: number, per: number } | null} rate  how many of it one connection may send in how long (ms)
 * @property {string[]} log                              the fields of its data whose values are written to the log
 */
/**
 * Define an event. Import the result on both sides; an event that is not defined is never handled.
 *
 * @param {string} name   e.g. 'cart/add'
 * @param {object} [options]
 * @param {'browser' | 'server' | 'both'} [options.from]   who may send it (default 'browser')
 * @param {Record<string, Checker>} [options.data]          its fields; anything else in the data fails it
 * @param {'anyone' | 'session' | string | string[]} [options.needs]  who may send it from a browser: anyone,
 *   someone with a session, or someone with (one of) the named role(s). Default 'anyone'.
 * @param {{ max: number, per: number | string }} [options.rate]  how many one connection may send, e.g. { max: 10, per: '1m' }
 * @param {string[]} [options.log]   the fields whose values the log may keep (none unless said)
 * @returns {EventDefinition}
 */
export function defineEvent(name: string, { from, data, needs, rate, log }?: {
    from?: "browser" | "server" | "both";
    data?: Record<string, Checker>;
    needs?: "anyone" | "session" | string | string[];
    rate?: {
        max: number;
        per: number | string;
    };
    log?: string[];
}): EventDefinition;
/**
 * @typedef {{ ok: true } | { ok: false, code: string }} EmitResult
 *   What the server said of an event. The codes of the gate: unknown_event, bad_data, not_allowed,
 *   replayed, too_fast. `failed`: its handler threw. `offline`: it could not be sent. Any other code
 *   is one a handler chose with ctx.reject().
 * @typedef {object} EventClient
 * @property {(def: EventDefinition, data?: object) => Promise<EmitResult>} emit
 * @property {(def: EventDefinition, fn: (data: any, about: { name: string, n: number }) => void) => () => void} on
 * @property {() => void} close
 * @property {() => 'websocket' | 'post+sse' | 'none' | 'unknown'} via   how events travel now
 */
/**
 * A connection to the event line of a server. `emit()` and `on()` below use one made for the page; make
 * your own for a second server or in a test.
 *
 * @param {object} [options]
 * @param {string} [options.url]         where the line lives (default '/_clarity/events')
 * @param {'auto' | 'post+sse' | 'websocket'} [options.transport]   how events travel. 'auto': on a WebSocket when the
 *   server offers one and the browser has it, else up with POST and down with SSE — and back to those when the socket
 *   cannot be opened. 'post+sse': never a socket. 'websocket': only a socket.
 * @param {typeof fetch} [options.fetch]
 * @param {typeof EventSource} [options.EventSource]
 * @param {typeof WebSocket} [options.WebSocket]
 * @param {number[]} [options.retry]     how long to wait before each new try when a request does not arrive (ms)
 * @param {(error: unknown) => void} [options.onError]
 * @returns {EventClient}
 */
export function createEventClient({ url, transport, fetch: fetchFn, EventSource: Source, WebSocket: Ws, retry, onError }?: {
    url?: string;
    transport?: "auto" | "post+sse" | "websocket";
    fetch?: typeof fetch;
    EventSource?: typeof EventSource;
    WebSocket?: typeof WebSocket;
    retry?: number[];
    onError?: (error: unknown) => void;
}): EventClient;
/**
 * Set how this page reaches the line (another address, your own fetch). Without a call, the first
 * emit() or on() connects to '/_clarity/events' on the page's own server.
 * @param {Parameters<typeof createEventClient>[0]} [options]
 * @returns {EventClient}
 */
export function connectEvents(options?: Parameters<typeof createEventClient>[0]): EventClient;
/** Close the page's connection to the line. */
export function disconnectEvents(): void;
/**
 * Send an event to the server. The promise tells what the server said: `{ ok: true }`, or `{ ok: false, code }`.
 * It does not reject: an event that could not be sent answers `{ ok: false, code: 'offline' }`.
 * @param {EventDefinition} def
 * @param {object} [data]
 * @returns {Promise<EmitResult>}
 */
export function emit(def: EventDefinition, data?: object): Promise<EmitResult>;
/**
 * Hear an event the server sends. Returns the function that stops hearing it (return it from onMount).
 * @param {EventDefinition} def
 * @param {(data: any, about: { name: string, n: number }) => void} fn
 * @returns {() => void}
 */
export function on(def: EventDefinition, fn: (data: any, about: {
    name: string;
    n: number;
}) => void): () => void;
/**
 * Clarity.js: the event line. What both sides share, and the browser's side.
 *
 * An event is defined once, in a file the browser and the server both import. The definition
 * says its name, which way it goes, the shape of its data and who may send it:
 *
 *   // events/cart.js
 *   import { defineEvent, text, int, number } from '@ozsarman/clarityjs/events';
 *
 *   export const addToCart = defineEvent('cart/add', {
 *     from: 'browser',
 *     data: { productId: text({ max: 40 }), quantity: int({ min: 1, max: 20 }) },
 *     needs: 'session',
 *   });
 *   export const cartChanged = defineEvent('cart/changed', {
 *     from: 'server',
 *     data: { count: int({ min: 0 }), total: number({ min: 0 }) },
 *   });
 *
 * In the browser (a component):
 *
 *   import { emit, on } from '@ozsarman/clarityjs/events';
 *   onMount { return on(cartChanged, (e) => { count = e.count }) }
 *   action add() { emit(addToCart, { productId, quantity: 1 }) }
 *
 * What the browser sends is a claim. The server (events-server.js) decides whether it is true
 * and what follows from it; nothing here is a protection, it is only the polite half.
 *
 * Author: Özdemir Şarman
 */
/** Where the line lives on a server: POST here, GET `/hello` and `/stream` under it. */
export const EVENTS_PATH: "/_clarity/events";
/** The version of the envelope an event travels in. */
export const ENVELOPE_VERSION: 1;
/** The most one event may weigh, as JSON. */
export const MAX_EVENT_BYTES: number;
/** The most events one request may carry. */
export const MAX_BATCH: 16;
export function isEvent(def: any): boolean;
export type Checked = {
    ok: true;
    value: any;
} | {
    ok: false;
    why: string;
};
/**
 * `spec` is what the checker was made with (min, max, pattern, values, item), for describing it: to an agent as
 * JSON Schema (agent-content), to a person in an error.
 */
export type Checker = {
    __check: true;
    kind: string;
    optional?: boolean;
    spec?: object;
    fields?: Record<string, any>;
    check(value: unknown): Checked;
};
export type EventDefinition = {
    __event: true;
    name: string;
    /**
     * who may send it
     */
    from: "browser" | "server" | "both";
    /**
     * what its data must be
     */
    shape: Checker;
    /**
     * ['anyone'], ['session'], or the roles one of which the sender must have
     */
    needs: string[];
    /**
     * how many of it one connection may send in how long (ms)
     */
    rate: {
        max: number;
        per: number;
    } | null;
    /**
     * the fields of its data whose values are written to the log
     */
    log: string[];
};
/**
 * What the server said of an event. The codes of the gate: unknown_event, bad_data, not_allowed,
 * replayed, too_fast. `failed`: its handler threw. `offline`: it could not be sent. Any other code
 * is one a handler chose with ctx.reject().
 */
export type EmitResult = {
    ok: true;
} | {
    ok: false;
    code: string;
};
export type EventClient = {
    emit: (def: EventDefinition, data?: object) => Promise<EmitResult>;
    on: (def: EventDefinition, fn: (data: any, about: {
        name: string;
        n: number;
    }) => void) => () => void;
    close: () => void;
    /**
     * how events travel now
     */
    via: () => "websocket" | "post+sse" | "none" | "unknown";
};
