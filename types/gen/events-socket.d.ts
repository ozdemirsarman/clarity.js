// Written by scripts/gen-types.mjs from src/events-socket.js. Do not edit: edit the source and run the script.
/** The Sec-WebSocket-Accept a server answers a Sec-WebSocket-Key with. */
export function acceptKey(key: any): any;
/** One frame from the server: unmasked, FIN set. */
export function encodeFrame(opcode: any, payload?: any): any;
/** A close frame: the code, then a reason of at most 123 bytes. */
export function closeFrame(code?: 1000, reason?: string): any;
/** A masked frame, as a browser sends one — for tests. */
export function clientFrame(opcode: any, payload?: any, { fin, mask, rsv }?: {
    fin?: boolean;
    mask?: boolean;
    rsv?: number;
}): any;
/**
 * Read frames from a stream of bytes. Calls `on.message(text)`, `on.ping(buf)`, `on.pong(buf)`,
 * `on.close(code, reason)` and, when a rule is broken, `on.fail(code, why)` (after which it reads nothing more).
 * @param {{ maxMessage: number }} limits
 */
export function createFrameReader({ maxMessage }: {
    maxMessage: number;
}, on: any): {
    push(chunk: any): void;
};
/**
 * Let pages reach a line over a WebSocket on a Node HTTP (or HTTPS) server. Upgrades to other paths are
 * left to whoever else listens for them.
 * @param {import('node:http').Server} server
 * @param {import('./events-server.js').EventLine} line
 * @returns {() => void} stops taking upgrades
 */
export function attachEventSocket(server: any, line: import("./events-server.js").EventLine): () => void;
export const CLOSE: Readonly<{
    normal: 1000;
    going: 1001;
    protocol: 1002;
    data: 1003;
    invalid: 1007;
    policy: 1008;
    size: 1009;
    error: 1011;
}>;
