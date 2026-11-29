// Written by scripts/gen-types.mjs from src/ai-stream.js. Do not edit: edit the source and run the script.
/**
 * Bridge the AI audit feed to an arbitrary sink function. This is the core
 * primitive every other helper builds on.
 *
 * @param {(entry: object) => void} send  — called with each audit entry
 * @param {object} [opts]
 * @param {boolean} [opts.replay=false]   — first replay the existing audit log
 * @param {(entry: object) => boolean} [opts.filter] — only forward entries that pass
 * @returns {{ close: () => void }}
 */
export function createAuditStream(send: (entry: object) => void, opts?: {
    replay?: boolean;
    filter?: (entry: object) => boolean;
}): {
    close: () => void;
};
/**
 * Serialise an audit entry to a JSON string safe to send over the wire.
 * Drops non-serialisable values (functions, DOM nodes) defensively.
 */
export function serializeAuditEntry(entry: any): string;
/**
 * Attach the audit stream to a `ws`-style WebSocketServer (or anything with a
 * `clients` iterable of objects exposing `.send()` and `.readyState`). No hard
 * dependency on the `ws` package — pass your own server instance.
 *
 * @param {{ clients: Iterable<{send: Function, readyState?: number}>, on?: Function }} wss
 * @param {object} [opts]
 * @param {boolean} [opts.replay=false]  — replay existing log to each new connection
 * @returns {{ close: () => void }}
 */
export function attachAuditStreamToServer(wss: {
    clients: Iterable<{
        send: Function;
        readyState?: number;
    }>;
    on?: Function;
}, opts?: {
    replay?: boolean;
}): {
    close: () => void;
};
/**
 * Browser-side: connect to an audit stream over WebSocket. Auto-reconnects with
 * backoff unless closed explicitly.
 *
 * @param {string} url
 * @param {(entry: object) => void} onEntry
 * @param {object} [opts]
 * @param {boolean} [opts.reconnect=true]
 * @param {number}  [opts.maxBackoffMs=10000]
 * @param {typeof WebSocket} [opts.WebSocketImpl] — inject for tests / Node
 * @returns {{ close: () => void, get socket(): any }}
 */
export function connectAuditStream(url: string, onEntry: (entry: object) => void, opts?: {
    reconnect?: boolean;
    maxBackoffMs?: number;
    WebSocketImpl?: typeof WebSocket;
}): {
    close: () => void;
    get socket(): any;
};
