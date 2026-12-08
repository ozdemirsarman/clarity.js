// Written by scripts/gen-types.mjs from src/events-sinks.js. Do not edit: edit the source and run the script.
/** How serious a line of the log is, for syslog. */
export function severityOf(r: any): number;
/**
 * One message in the syslog format of RFC 5424: `<PRI>1 TIME HOST APP PROCID MSGID [clarity@PEN …] text`.
 * @param {object} r   a line of the log, a notice ({ kind: 'notice' }) or a block ({ kind: 'hold' })
 * @param {{ facility?: number, app?: string, hostname?: string, procid?: string | number, pen?: number }} [options]
 */
export function formatSyslog(r: object, { facility, app, hostname, procid, pen }?: {
    facility?: number;
    app?: string;
    hostname?: string;
    procid?: string | number;
    pen?: number;
}): string;
/**
 * A sink that sends to a syslog server (Node): UDP (RFC 5426), TCP (RFC 6587, octet counting) or TLS (RFC 5425).
 * @param {{ host?: string, port?: number, protocol?: 'udp' | 'tcp' | 'tls', facility?: number, app?: string, hostname?: string, pen?: number,
 *   tls?: object, queue?: number, filter?: (r: object) => boolean, onError?: (e: unknown) => void }} [options]
 */
export function syslogSink({ host: to, port, protocol, facility, app, hostname, pen, tls: tlsOptions, queue: maxQueue, filter, onError }?: {
    host?: string;
    port?: number;
    protocol?: "udp" | "tcp" | "tls";
    facility?: number;
    app?: string;
    hostname?: string;
    pen?: number;
    tls?: object;
    queue?: number;
    filter?: (r: object) => boolean;
    onError?: (e: unknown) => void;
}): {
    write: (r: any) => void;
    notice: (n: any) => void;
    hold: (h: any) => void;
    stats: () => {
        sent: number;
        waiting: number;
        dropped: number;
    };
    close(): Promise<void>;
};
/** The signature header of a notice: `t=<seconds>,v1=<HMAC-SHA256 of "t.body" with the key>`. */
export function signNotice(body: any, key: any, now?: number): string;
/**
 * Check a notice on the firewall's side: the signature is the key's, and it was made within `tolerance` seconds.
 * @returns {{ ok: true, notice: object, t: number, sig: string } | { ok: false, why: string }}
 */
export function verifyNotice(body: any, header: any, key: any, { tolerance, now }?: {
    tolerance?: number;
    now?: number;
}): {
    ok: true;
    notice: object;
    t: number;
    sig: string;
} | {
    ok: false;
    why: string;
};
/**
 * A sink that tells a firewall, with a signed notice, when a rule blocks an address and when the block is lifted
 * (and, with `send: 'all'`, every notice a rule sends).
 * @param {{ url: string, key: string, send?: 'blocks' | 'all', fetch?: typeof fetch, timeout?: number, retry?: number[], from?: string, onError?: (e: unknown) => void }} options
 */
export function firewallSink({ url, key, send, fetch: fetchFn, timeout, retry, from, onError }?: {
    url: string;
    key: string;
    send?: "blocks" | "all";
    fetch?: typeof fetch;
    timeout?: number;
    retry?: number[];
    from?: string;
    onError?: (e: unknown) => void;
}): {
    write: () => void;
    hold: (h: any) => Promise<boolean>;
    notice: (n: any) => Promise<boolean>;
    stats: () => {
        sent: number;
        failed: number;
    };
};
/**
 * The firewall's side: a Web handler that takes signed notices. It refuses a notice whose signature is not the key's,
 * one made too long ago and one it has seen before, then calls you. What to do with an address is yours.
 * @param {{ key: string, onBlock?: (n: object) => unknown, onLift?: (n: object) => unknown, onNotice?: (n: object) => unknown, tolerance?: number, now?: () => number }} options
 */
export function firewallReceiver({ key, onBlock, onLift, onNotice, tolerance, now }?: {
    key: string;
    onBlock?: (n: object) => unknown;
    onLift?: (n: object) => unknown;
    onNotice?: (n: object) => unknown;
    tolerance?: number;
    now?: () => number;
}): (request: any) => Promise<Response>;
