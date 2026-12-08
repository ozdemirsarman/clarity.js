/**
 * Clarity.js: where the event line's log goes (1.21) — a syslog, a firewall, anything with a function.
 *
 * A sink is given every line of the log as it is written, every notice a rule sends and every block or slow-down
 * a rule starts or lifts. It is never waited for: a syslog that is down or a firewall that answers slowly does not
 * hold the line up; what cannot be sent is kept a little, then dropped and counted.
 *
 *   import { createEventLine } from '@ozsarman/clarityjs/events-server';
 *   import { syslogSink, firewallSink } from '@ozsarman/clarityjs/events-sinks';
 *
 *   const line = createEventLine({
 *     sinks: [
 *       syslogSink({ host: 'logs.internal', port: 6514, protocol: 'tls' }),           // RFC 5424 over TLS (RFC 5425)
 *       firewallSink({ url: 'https://fw.internal/clarity', key: process.env.FW_KEY }), // a signed notice per blocked address
 *     ],
 *   });
 *
 * On the firewall's side, `firewallReceiver({ key, onBlock, onLift })` is a Web handler that checks the signature,
 * the time and that a notice is not sent twice, and calls you with the address: what to do with it (nftables, a cloud
 * firewall's API) is yours. The notice never carries event data: who, from where, which rule, until when.
 *
 * Author: Özdemir Şarman
 */

import { hmacSha256 } from './digest.js';
import { timingSafeEqual } from './security.js';

const host = () => { try { return (globalThis.process?.env?.HOSTNAME || 'clarity').slice(0, 255); } catch { return 'clarity'; } };

// ── syslog ───────────────────────────────────────────────────────────────────

const SEVERITY = { emergency: 0, alert: 1, critical: 2, error: 3, warning: 4, notice: 5, info: 6, debug: 7 };

/** RFC 5424 escaping of a structured-data value: \ " and ] get a backslash. */
const sdValue = (v) => String(v).replace(/[\\"\]]/g, (c) => '\\' + c);
/** RFC 5424 names: printable ASCII without space, =, ] or ", 32 at most. */
const sdName = (v) => String(v).replace(/[^\x21-\x7e]|[= \]"]/g, '_').slice(0, 32);
const field = (v, max) => (v == null || v === '' ? '-' : String(v).replace(/[^\x21-\x7e]/g, '_').slice(0, max));

/** How serious a line of the log is, for syslog. */
export function severityOf(r) {
  if (r.kind === 'hold') return r.lifted ? SEVERITY.notice : SEVERITY.warning;
  if (r.kind === 'notice') return SEVERITY.notice;
  if (r.outcome === 'accepted') return SEVERITY.info;
  if (r.outcome === 'sent') return SEVERITY.debug;
  if (r.code === 'blocked' || r.stage === 'rules') return SEVERITY.warning;
  if (r.stage === 'handler') return SEVERITY.notice;
  return SEVERITY.warning;
}

/**
 * One message in the syslog format of RFC 5424: `<PRI>1 TIME HOST APP PROCID MSGID [clarity@PEN …] text`.
 * @param {object} r   a line of the log, a notice ({ kind: 'notice' }) or a block ({ kind: 'hold' })
 * @param {{ facility?: number, app?: string, hostname?: string, procid?: string | number, pen?: number }} [options]
 */
export function formatSyslog(r, { facility = 16, app = 'clarity', hostname = host(), procid = globalThis.process?.pid ?? '-', pen = 32473 } = {}) {
  const pri = facility * 8 + severityOf(r);
  const kind = r.kind ?? 'event';
  const keys = kind === 'hold' ? ['what', 'by', 'who', 'until', 'rule', 'lifted', 'trace']
    : kind === 'notice' ? ['rule', 'event', 'code', 'user', 'ip', 'count', 'enforced', 'trace']
      : ['outcome', 'code', 'name', 'stage', 'user', 'ip', 'connection', 'transport', 'trace', 'hash'];
  const params = keys.filter((k) => r[k] != null).map((k) => `${sdName(k)}="${sdValue(r[k])}"`);
  if (kind === 'event' && Array.isArray(r.rules) && r.rules.length) params.push(`rules="${sdValue(r.rules.map((x) => `${x.id}:${x.then}${x.enforced ? '' : '?'}`).join(','))}"`);
  const sd = params.length ? `[clarity@${pen} ${params.join(' ')}]` : '-';
  const text = kind === 'hold' ? `${r.lifted ? 'lifted' : r.what} ${r.by}:${r.who}${r.rule ? ' by rule ' + r.rule : ''}`
    : kind === 'notice' ? `notice ${r.rule}${r.note ? ': ' + r.note : ''}`
      : `${r.outcome}${r.code ? ' ' + r.code : ''} ${r.name ?? '-'}`;
  return `<${pri}>1 ${r.at ?? new Date().toISOString()} ${field(hostname, 255)} ${field(app, 48)} ${field(procid, 128)} ${field(kind, 32)} ${sd} ${text.replace(/[\r\n]+/g, ' ').slice(0, 512)}`;
}

/**
 * A sink that sends to a syslog server (Node): UDP (RFC 5426), TCP (RFC 6587, octet counting) or TLS (RFC 5425).
 * @param {{ host?: string, port?: number, protocol?: 'udp' | 'tcp' | 'tls', facility?: number, app?: string, hostname?: string, pen?: number,
 *   tls?: object, queue?: number, filter?: (r: object) => boolean, onError?: (e: unknown) => void }} [options]
 */
export function syslogSink({ host: to = '127.0.0.1', port, protocol = 'udp', facility = 16, app = 'clarity', hostname = host(), pen = 32473, tls: tlsOptions = {}, queue: maxQueue = 1000, filter = null, onError = () => {} } = {}) {
  if (!['udp', 'tcp', 'tls'].includes(protocol)) throw new TypeError("[sinks] protocol is 'udp', 'tcp' or 'tls'");
  const p = port ?? (protocol === 'tls' ? 6514 : 514);
  const pending = [];
  let dropped = 0, sent = 0;
  let conn = null, connecting = null, closed = false, waitUntil = 0, failures = 0;

  async function open() {
    if (protocol === 'udp') {
      const dgram = await import('node:dgram');
      const s = dgram.createSocket(to.includes(':') ? 'udp6' : 'udp4');
      s.on('error', (e) => onError(e));
      s.unref?.();
      return { send: (m) => new Promise((ok, no) => s.send(Buffer.from(m), p, to, (e) => (e ? no(e) : ok()))), close: () => s.close() };
    }
    const lib = protocol === 'tls' ? await import('node:tls') : await import('node:net');
    return new Promise((ok, no) => {
      const sock = protocol === 'tls' ? lib.connect({ host: to, port: p, servername: to, ...tlsOptions }) : lib.connect({ host: to, port: p });
      const ready = protocol === 'tls' ? 'secureConnect' : 'connect';
      sock.once(ready, () => {
        sock.setNoDelay?.(true);
        sock.unref?.();
        ok({
          send: (m) => new Promise((done, fail) => { const b = Buffer.from(m); sock.write(`${b.length} `); sock.write(b, (e) => (e ? fail(e) : done())); }),
          close: () => sock.end(),
          sock,
        });
      });
      sock.once('error', (e) => { no(e); });
      sock.on('close', () => { if (conn && conn.sock === sock) conn = null; });
    });
  }

  async function pump() {
    if (connecting || closed) return;
    while (pending.length && !closed) {
      if (Date.now() < waitUntil) { setTimeout(pump, waitUntil - Date.now()).unref?.(); return; }
      try {
        if (!conn) { connecting = open(); conn = await connecting; connecting = null; failures = 0; }
        if (dropped) { const n = dropped; dropped = 0; await conn.send(formatSyslog({ kind: 'notice', rule: 'syslog', note: `${n} line(s) were dropped while the syslog could not be reached`, at: new Date().toISOString() }, { facility, app, hostname, pen })); }
        await conn.send(pending[0]);
        pending.shift();
        sent++;
      } catch (e) {
        connecting = null;
        try { conn?.close(); } catch { /* closed */ }
        conn = null;
        failures++;
        waitUntil = Date.now() + Math.min(30_000, 200 * 2 ** failures);
        onError(e);
      }
    }
  }

  function put(r) {
    if (closed || (filter && !filter(r))) return;
    pending.push(formatSyslog(r, { facility, app, hostname, pen }));
    if (pending.length > maxQueue) { pending.shift(); dropped++; }
    queueMicrotask(pump);
  }

  return {
    write: put,
    notice: (n) => put({ kind: 'notice', ...n }),
    hold: (h) => put({ kind: 'hold', at: new Date().toISOString(), ...h }),
    stats: () => ({ sent, waiting: pending.length, dropped }),
    async close() { closed = true; try { conn?.close(); } catch { /* closed */ } conn = null; },
  };
}

// ── a firewall ───────────────────────────────────────────────────────────────

/** The signature header of a notice: `t=<seconds>,v1=<HMAC-SHA256 of "t.body" with the key>`. */
export function signNotice(body, key, now = Date.now()) {
  const t = Math.floor(now / 1000);
  return `t=${t},v1=${hmacSha256(key, `${t}.${body}`)}`;
}

/**
 * Check a notice on the firewall's side: the signature is the key's, and it was made within `tolerance` seconds.
 * @returns {{ ok: true, notice: object, t: number, sig: string } | { ok: false, why: string }}
 */
export function verifyNotice(body, header, key, { tolerance = 300, now = Date.now() } = {}) {
  const m = /^t=(\d{1,12}),v1=([0-9a-f]{64})$/.exec(String(header ?? ''));
  if (!m) return { ok: false, why: 'no signature' };
  const t = Number(m[1]);
  if (Math.abs(now / 1000 - t) > tolerance) return { ok: false, why: 'too old or from the future' };
  if (!timingSafeEqual(m[2], hmacSha256(key, `${t}.${body}`))) return { ok: false, why: 'not signed with the key' };
  let notice;
  try { notice = JSON.parse(body); } catch { return { ok: false, why: 'not JSON' }; }
  if (!notice || notice.v !== 1 || typeof notice.kind !== 'string') return { ok: false, why: 'not a notice' };
  return { ok: true, notice, t, sig: m[2] };
}

/**
 * A sink that tells a firewall, with a signed notice, when a rule blocks an address and when the block is lifted
 * (and, with `send: 'all'`, every notice a rule sends).
 * @param {{ url: string, key: string, send?: 'blocks' | 'all', fetch?: typeof fetch, timeout?: number, retry?: number[], from?: string, onError?: (e: unknown) => void }} options
 */
export function firewallSink({ url, key, send = 'blocks', fetch: fetchFn = (...a) => globalThis.fetch(...a), timeout = 5000, retry = [500, 2000, 8000], from = host(), onError = () => {} } = {}) {
  if (!url || !key) throw new TypeError('[sinks] firewallSink needs { url, key }');
  if (String(key).length < 16) throw new TypeError('[sinks] the key of a firewall sink is 16 characters at least');
  let sent = 0, failed = 0;

  async function post(notice) {
    const body = JSON.stringify({ v: 1, at: new Date().toISOString(), from, ...notice });
    for (let attempt = 0; ; attempt++) {
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = ctl ? setTimeout(() => ctl.abort(), timeout) : null;
      try {
        const r = await fetchFn(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-clarity-signature': signNotice(body, key) }, body, signal: ctl?.signal });
        if (r.ok) { sent++; return true; }
        if (r.status < 500 && r.status !== 429) throw Object.assign(new Error(`[sinks] the firewall refused the notice (${r.status})`), { final: true });
        throw new Error(`[sinks] the firewall answered ${r.status}`);
      } catch (e) {
        if (e.final || attempt >= retry.length) { failed++; onError(e); return false; }
        await new Promise((ok) => setTimeout(ok, retry[attempt]));
      } finally { if (timer) clearTimeout(timer); }
    }
  }

  return {
    write: () => {},
    hold: (h) => (h.by === 'ip' && (h.what === 'block' || h.lifted) ? post({ kind: h.lifted ? 'lift' : 'block', ip: h.who, until: h.until, rule: h.rule, note: h.note ?? null, trace: h.trace ?? null }) : undefined),
    notice: (n) => (send === 'all' ? post({ kind: 'notice', rule: n.rule, note: n.note ?? null, ip: n.ip ?? null, user: n.user ?? null, event: n.event ?? null, code: n.code ?? null, count: n.count ?? null, trace: n.trace ?? null }) : undefined),
    stats: () => ({ sent, failed }),
  };
}

/**
 * The firewall's side: a Web handler that takes signed notices. It refuses a notice whose signature is not the key's,
 * one made too long ago and one it has seen before, then calls you. What to do with an address is yours.
 * @param {{ key: string, onBlock?: (n: object) => unknown, onLift?: (n: object) => unknown, onNotice?: (n: object) => unknown, tolerance?: number, now?: () => number }} options
 */
export function firewallReceiver({ key, onBlock = () => {}, onLift = () => {}, onNotice = () => {}, tolerance = 300, now = Date.now } = {}) {
  if (!key) throw new TypeError('[sinks] firewallReceiver needs { key }');
  const seen = new Map();
  return async function receive(request) {
    if (request.method !== 'POST') return new Response(JSON.stringify({ error: 'method' }), { status: 405, headers: { allow: 'POST' } });
    const text = await request.text();
    if (text.length > 4096) return new Response(JSON.stringify({ error: 'too_large' }), { status: 413 });
    const v = verifyNotice(text, request.headers.get('x-clarity-signature'), key, { tolerance, now: now() });
    if (!v.ok) return new Response(JSON.stringify({ error: 'forbidden', why: v.why }), { status: 403, headers: { 'content-type': 'application/json' } });
    if (seen.has(v.sig)) return new Response(JSON.stringify({ error: 'replayed' }), { status: 409, headers: { 'content-type': 'application/json' } });
    seen.set(v.sig, v.t);
    for (const [s, t] of seen) if (now() / 1000 - t > tolerance * 2) seen.delete(s);
    const n = v.notice;
    if (n.kind === 'block' || n.kind === 'lift') {
      const ip = typeof n.ip === 'string' && /^[0-9a-f:.]{2,45}$/i.test(n.ip) ? n.ip : null;
      if (!ip) return new Response(JSON.stringify({ error: 'bad_notice' }), { status: 400, headers: { 'content-type': 'application/json' } });
      await (n.kind === 'block' ? onBlock : onLift)({ ...n, ip });
    } else await onNotice(n);
    return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
  };
}
