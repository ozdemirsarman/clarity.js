// Written by scripts/gen-types.mjs from src/events-server.js. Do not edit: edit the source and run the script.
/**
 * @typedef {import('./events.js').EventDefinition} EventDefinition
 * @typedef {{ id?: string, userId?: string | number | null, roles?: string[] } & Record<string, any>} EventSession
 * @typedef {object} ServerEvent                      an event that passed the gate
 * @property {string} name
 * @property {any} data                               rebuilt from the definition: only its fields, checked
 * @property {string} id
 * @property {EventSession | null} session            from your `session` option, never from the envelope
 * @property {number} at                              the server's clock
 * @property {'post' | 'ws'} transport
 * @property {string | null} ip
 * @typedef {object} EventContext
 * @property {EventSession | null} session
 * @property {(def: EventDefinition, data?: object, to?: EventTarget_) => number} emit   to the sender's browser unless `to` says otherwise
 * @property {(code?: string) => object} reject       return it from a handler: the event is refused with this short code
 * @property {Request} request
 * @property {unknown} platform
 * @typedef {'all' | { user: string | number } | { connection: string }} EventTarget_
 * @typedef {object} EventRecord                      one line of the log
 * @property {string} at
 * @property {string | null} id
 * @property {string | null} name
 * @property {'accepted' | 'rejected' | 'sent'} outcome
 * @property {string | null} code
 * @property {'gate' | 'handler' | 'server'} stage
 * @property {string | null} connection               the first letters of the connection's id
 * @property {string | number | null} user
 * @property {string | null} ip
 * @property {'post' | 'sse' | 'ws'} transport
 * @typedef {{ send: (text: string) => void, close: (code?: number, reason?: string) => void, ping: () => void, readonly buffered: number }} SocketApi
 *   what an adapter gives the line for one open socket
 * @property {number} ms
 * @typedef {ReturnType<typeof createEventLine>} EventLine   what createEventLine() returns
 */
/**
 * An event line.
 *
 * @param {object} [options]
 * @param {(request: Request, platform?: unknown) => EventSession | null | Promise<EventSession | null>} [options.session]
 *   who is asking: read your own session cookie here. `{ userId, roles }`, or null for nobody. Without it
 *   every sender is nobody, and only events that need 'anyone' pass.
 * @param {string} [options.secret]     signs the line's own cookie. Set one in production (the same on every
 *   start): without it a new one is made each time the process starts and browsers greet the line again.
 * @param {string[]} [options.origins]  origins that may talk to the line besides the request's own. Needed when a
 *   proxy in front makes the request's address differ from the page's.
 * @param {(request: Request, platform?: unknown) => string | null} [options.address]   the sender's address.
 *   Default: the socket's, on Node. Behind a proxy read the header your proxy sets.
 * @param {{ connection?: { max: number, per: number | string }, address?: { max: number, per: number | string } }} [options.rate]
 *   how many events a connection (60 in 10s) and an address (300 in 10s) may send
 * @param {{ size?: number, age?: number | string }} [options.buffer]   the events kept for a browser whose stream dropped (100, 30s)
 * @param {number} [options.maxBatch]        events in one request (16)
 * @param {number} [options.maxEventBytes]   bytes of one event (16 KB)
 * @param {number} [options.logSize]         lines the log keeps in memory (1000)
 * @param {boolean} [options.debug]          print a line for every record
 * @param {(error: unknown) => void} [options.onError]
 * @param {() => number} [options.now]
 */
export function createEventLine(options?: {
    session?: (request: Request, platform?: unknown) => EventSession | null | Promise<EventSession | null>;
    secret?: string;
    origins?: string[];
    address?: (request: Request, platform?: unknown) => string | null;
    rate?: {
        connection?: {
            max: number;
            per: number | string;
        };
        address?: {
            max: number;
            per: number | string;
        };
    };
    buffer?: {
        size?: number;
        age?: number | string;
    };
    maxBatch?: number;
    maxEventBytes?: number;
    logSize?: number;
    debug?: boolean;
    onError?: (error: unknown) => void;
    now?: () => number;
}): {
    on: (def: EventDefinition, handler: (event: ServerEvent, ctx: EventContext) => unknown) => () => void;
    accept: (...defs: any[]) => /*elided*/ any;
    emit: (def: EventDefinition, data?: object, to?: EventTarget_) => number;
    disconnect: (who: {
        user: string | number;
    } | {
        connection: string;
    }) => number;
    fetch: (request: Request, platform?: unknown) => Promise<Response>;
    configure: (more?: {}) => /*elided*/ any;
    acceptSocket: (request: Request, platform?: unknown) => Promise<{
        ok: false;
        status: number;
        error: string;
    } | {
        ok: true;
        maxMessage: number;
        open: (socket: SocketApi) => {
            message: (text: string) => void;
            closed: () => void;
        };
    }>;
    /** Where sockets are opened: '/_clarity/events/socket'. */
    socketPath: () => string;
    /** An adapter says it takes upgrades for this line (attachEventSocket() does): the line then offers sockets to pages. */
    socketsHeld: (yes?: boolean) => /*elided*/ any;
    log: {
        /** The last `n` lines, oldest first. @param {number} [n] @returns {EventRecord[]} */
        recent: (n?: number) => EventRecord[];
        /** Call `fn` with every new line. @param {(r: EventRecord) => void} fn @returns {() => void} */
        subscribe: (fn: (r: EventRecord) => void) => () => void;
        clear: () => void;
    };
    /** How much the line holds. */
    stats: () => {
        events: number;
        connections: number;
        streams: number;
    };
    /** Close every stream and forget every connection. */
    close(): void;
};
/** The app's own line: the one `on()` and `emit()` below use, and createHandler({ events: true }) mounts. @returns {EventLine} */
export function eventLine(): EventLine;
/**
 * Handle an event browsers send, on the app's line.
 * @param {EventDefinition} def
 * @param {(event: ServerEvent, ctx: EventContext) => unknown} handler
 * @returns {() => void}
 */
export function on(def: EventDefinition, handler: (event: ServerEvent, ctx: EventContext) => unknown): () => void;
/**
 * Send an event to browsers, on the app's line.
 * @param {EventDefinition} def
 * @param {object} [data]
 * @param {EventTarget_} [to]   'all' (default), { user } or { connection }
 * @returns {number}
 */
export function emit(def: EventDefinition, data?: object, to?: EventTarget_): number;
/** The codes the gate answers with, in the order of its checks. */
export const GATE_CODES: readonly string[];
export type EventDefinition = import("./events.js").EventDefinition;
export type EventSession = {
    id?: string;
    userId?: string | number | null;
    roles?: string[];
} & Record<string, any>;
/**
 * an event that passed the gate
 */
export type ServerEvent = {
    name: string;
    /**
     * rebuilt from the definition: only its fields, checked
     */
    data: any;
    id: string;
    /**
     * from your `session` option, never from the envelope
     */
    session: EventSession | null;
    /**
     * the server's clock
     */
    at: number;
    transport: "post" | "ws";
    ip: string | null;
};
export type EventContext = {
    session: EventSession | null;
    /**
     * to the sender's browser unless `to` says otherwise
     */
    emit: (def: EventDefinition, data?: object, to?: EventTarget_) => number;
    /**
     * return it from a handler: the event is refused with this short code
     */
    reject: (code?: string) => object;
    request: Request;
    platform: unknown;
};
export type EventTarget_ = "all" | {
    user: string | number;
} | {
    connection: string;
};
/**
 * one line of the log
 */
export type EventRecord = {
    at: string;
    id: string | null;
    name: string | null;
    outcome: "accepted" | "rejected" | "sent";
    code: string | null;
    stage: "gate" | "handler" | "server";
    /**
     * the first letters of the connection's id
     */
    connection: string | null;
    user: string | number | null;
    ip: string | null;
    transport: "post" | "sse" | "ws";
};
/**
 * what an adapter gives the line for one open socket
 */
export type SocketApi = {
    send: (text: string) => void;
    close: (code?: number, reason?: string) => void;
    ping: () => void;
    readonly buffered: number;
};
/**
 * what createEventLine() returns
 */
export type EventLine = ReturnType<typeof createEventLine>;
