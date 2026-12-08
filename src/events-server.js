/**
 * Clarity.js: the event line, the server's side.
 *
 * What a browser sends is a claim. Every event that arrives passes one gate before a handler sees it,
 * and the gate asks five things, the cheap ones first:
 *
 *   1. definition   is this name defined, and may a browser send it?            unknown_event
 *   2. shape        is the envelope whole, and the data what the definition says? bad_data
 *   3. identity     is there a session, and may it send this?                    not_allowed
 *   4. order        is this id new, and its number above the last one?           replayed
 *   5. rate         is this connection, this address, this event within limits?  too_fast
 *
 * An event that fails one stops there. The browser is told the short code and nothing more; which
 * limit it was stays in the log. Nothing in an envelope is run, looked up as a path or trusted to say
 * who sent it: the name is a key into the definitions, the data is rebuilt field by field from the
 * definition, and the sender is read from the session your app gives the line.
 *
 *   // server/cart.js
 *   import { on } from '@ozsarman/clarityjs/events-server';
 *   import { addToCart, cartChanged } from '../events/cart.js';
 *
 *   on(addToCart, async (event, ctx) => {
 *     const product = await db.products.get(event.data.productId);      // the price is read here, not sent
 *     if (!product || product.stock < event.data.quantity) return ctx.reject('out_of_stock');
 *     const cart = await db.carts.add(ctx.session.userId, product.id, event.data.quantity);
 *     ctx.emit(cartChanged, { count: cart.count, total: cart.total });
 *   });
 *
 * The line is a Web handler: `line.fetch(request)`. createHandler() of @clarity-js/ssr mounts it with
 * `events: true`. Events come up with POST and go down with SSE, or travel both ways on a WebSocket
 * (1.19): on Node attach it with attachEventSocket() of '@ozsarman/clarityjs/events-socket'; on Deno and
 * Cloudflare the line upgrades by itself. A socket is let in by the same door (origin, the signed cookie),
 * says the same token in its first message, and every event on it passes the same gate. What the line
 * knows of a connection (its last numbers, the events it missed) is kept in this process's memory: one
 * process is one line.
 *
 * Author: Özdemir Şarman
 */

import { EVENTS_PATH, ENVELOPE_VERSION, MAX_EVENT_BYTES, MAX_BATCH, isEvent, duration } from './events.js';
import { timingSafeEqual } from './security.js';
import { sha256, hmacSha256 } from './digest.js';
import { createRuleBook } from './events-rules.js';

export { compileRules, ACTIONS as RULE_ACTIONS } from './events-rules.js';

/** A record as the chain hashes it: its keys in order, at every depth, and without its own hash. */
export function canonical(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return '[' + v.map((x) => (x === undefined ? 'null' : canonical(x))).join(',') + ']';
  return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
}
const digestOf = (r, key) => { const { hash: _h, ...rest } = r; const text = canonical(rest); return key ? hmacSha256(key, text) : sha256(text); };

/**
 * Check a run of log lines: each line's hash is the digest of the line, and each line names the hash of the one
 * before it. A line changed, taken out or put in breaks the chain there. With a key (the line's `logKey`) the
 * digests are HMACs: whoever can write the log but has not the key cannot make a chain that holds.
 * @param {EventRecord[]} lines   oldest first
 * @param {{ key?: string | null }} [options]
 * @returns {{ ok: true, lines: number } | { ok: false, at: number, why: string }}
 */
export function verifyLog(lines, { key = null } = {}) {
  for (let i = 0; i < lines.length; i++) {
    const r = lines[i];
    if (typeof r?.hash !== 'string') return { ok: false, at: i, why: 'a line without a hash' };
    if (digestOf(r, key) !== r.hash) return { ok: false, at: i, why: 'the line is not what was hashed' };
    if (i > 0 && r.prev !== lines[i - 1].hash) return { ok: false, at: i, why: 'the line does not follow the one before it' };
  }
  return { ok: true, lines: lines.length };
}

/** The trace id of W3C Trace Context's `traceparent`, when the header is well formed. */
function traceOf(request) {
  const m = /^00-([0-9a-f]{32})-[0-9a-f]{16}-[0-9a-f]{2}$/.exec(request.headers.get('traceparent') ?? '');
  return m && !/^0+$/.test(m[1]) ? m[1] : null;
}

/** The codes the gate answers with, in the order of its checks. */
export const GATE_CODES = Object.freeze(['unknown_event', 'bad_data', 'not_allowed', 'replayed', 'too_fast']);

const enc = new TextEncoder();
const ID = /^[A-Za-z0-9_-]{6,64}$/;
const CODE = /^[a-z0-9_]{1,40}$/;
const ENVELOPE_KEYS = new Set(['v', 'name', 'data', 'seq', 'id']);
const REJECT = Symbol('clarity.events.reject');
const REMEMBERED = 512;        // ids a connection's answers are kept for
const TABS = 16;               // tabs of one browser whose numbers are kept
const STREAMS = 8;             // streams one browser may hold open

function randomHex(bytes) {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  let s = '';
  for (let i = 0; i < buf.length; i++) s += buf[i].toString(16).padStart(2, '0');
  return s;
}
function b64url(buffer) {
  let s = '';
  for (const b of new Uint8Array(buffer)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

/** The body as text, or null when it is longer than `max` bytes. It stops reading there. */
async function readLimited(request, max) {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > max) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) { await reader.cancel().catch(() => {}); return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.byteLength; }
  return new TextDecoder().decode(all);
}

// A count over a window of time. The window starts at the first hit and is forgotten when it ends, so
// a sender may fit up to twice the limit across the edge of two windows: a limit here is a brake, not a meter.
function hit(map, key, per, now, by = 1) {
  let w = map.get(key);
  if (!w || now - w.start >= per) { w = { start: now, count: 0 }; map.set(key, w); }
  w.count += by;
  return w.count;
}
const counted = (map, key, per, now) => { const w = map.get(key); return w && now - w.start < per ? w.count : 0; };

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
 * @property {'action' | 'agent'} [kind]             a server action or an agent's call (1.22); an event's line has none
 * @property {string | null} trace                    one id for every line of one request (or socket message) and of what its handlers sent
 * @property {{ id: string, then: string, enforced: boolean }[]} [rules]   the rules that matched
 * @property {string | null} prev                     the hash of the line before
 * @property {string} hash                            the digest of this line (an HMAC with `logKey`)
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
 * @param {object[]} [options.rules]       the rules the line starts with (see events-rules.js), changed later with line.rules.set()
 * @param {'watch' | 'enforce'} [options.rulesMode]   'watch': rules only say in the log what they would do (default 'enforce')
 * @param {string} [options.logKey]         makes the log's chain of digests HMACs with this key
 * @param {boolean | { allow: (session: EventSession | null, request: Request) => boolean | Promise<boolean> }} [options.devtools]
 *   serve the log live at '/_clarity/events/log' for the Events tab of the developer tools. `true`: to a page of the
 *   app's own origin opened on this machine (127.0.0.1, ::1) — for a dev server. `{ allow }`: to whom it says (an admin
 *   in production). Off unless set.
 * @param {Array<(line: EventRecord) => void>} [options.sinks]   where every line of the log goes as well (syslogSink(),
 *   firewallSink() of '@ozsarman/clarityjs/events-sinks', or a function of your own)
 * @param {boolean} [options.debug]          print a line for every record
 * @param {(error: unknown) => void} [options.onError]
 * @param {() => number} [options.now]
 */
export function createEventLine(options = {}) {
  const o = {
    path: EVENTS_PATH, session: null, secret: null, origins: [], address: null,
    rate: { connection: { max: 60, per: 10_000 }, address: { max: 300, per: 10_000 } },
    buffer: { size: 100, age: 30_000 },
    maxBatch: MAX_BATCH, maxEventBytes: MAX_EVENT_BYTES, logSize: 1000, maxConnections: 50_000,
    cookie: '__clarity_line', keepAlive: 25_000, debug: false, rules: null, rulesMode: null, logKey: null, devtools: false, sinks: [],
    onError: (e) => console.error('[events]', e), now: Date.now,
  };
  let key = null;

  /** @type {Map<string, { def: EventDefinition, handlers: Function[] }>} */
  const registry = new Map();
  const conns = new Map();
  const addresses = new Map();
  /** @type {EventRecord[]} */
  const lines = [];
  const watchers = new Set();
  let beat = null;
  let streams = 0;
  let head = null;           // the hash of the last line of the log
  const book = createRuleBook({ now: () => o.now(), onError: (e) => o.onError(e), onHold: (h) => { for (const sink of o.sinks) { if (typeof sink?.hold === 'function') { try { const p = sink.hold(h); if (p && typeof p.catch === 'function') p.catch((e) => o.onError(e)); } catch (e) { o.onError(e); } } } } });
  book.onNotice((n) => { for (const sink of o.sinks) { if (typeof sink?.notice === 'function') { try { const p = sink.notice(n); if (p && typeof p.catch === 'function') p.catch((e) => o.onError(e)); } catch (e) { o.onError(e); } } } });

  function configure(more = {}) {
    for (const k of Object.keys(more)) if (!(k in o)) throw new TypeError(`[events] no such option: ${k}`);
    const next = { ...more };
    if (next.rate) {
      next.rate = {
        connection: next.rate.connection ? { max: next.rate.connection.max, per: duration(next.rate.connection.per) } : o.rate.connection,
        address: next.rate.address ? { max: next.rate.address.max, per: duration(next.rate.address.per) } : o.rate.address,
      };
    }
    if (next.buffer) next.buffer = { size: next.buffer.size ?? o.buffer.size, age: next.buffer.age == null ? o.buffer.age : duration(next.buffer.age) };
    if (next.keepAlive != null) next.keepAlive = duration(next.keepAlive);
    if (next.origins) next.origins = [...next.origins];
    if ('secret' in next && next.secret !== o.secret) key = null;
    if (next.rules) book.set(next.rules, next.rulesMode ? { mode: next.rulesMode } : {});
    else if (next.rulesMode) book.setMode(next.rulesMode);
    Object.assign(o, next);
    return line;
  }

  async function sign(text) {
    o.secret ??= randomHex(32);
    key ??= await globalThis.crypto.subtle.importKey('raw', enc.encode(o.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return b64url(await globalThis.crypto.subtle.sign('HMAC', key, enc.encode(text)));
  }

  // ── the log ────────────────────────────────────────────────────────────────

  function record(r) {
    r.trace ??= null;
    // rules that look at the outcome: they may block what comes next, flag this line, notify
    if (r.outcome === 'accepted' || r.outcome === 'rejected') {
      const a = book.ask('after', { name: r.name, kind: r.kind ?? 'event', outcome: r.outcome, code: r.code, user: r.user, roles: r.roles, ip: r.ip, connection: r.connection, transport: r.transport, data: r.data ?? null, trace: r.trace });
      if (a.matched.length) r.rules = [...(r.rules ?? []), ...a.matched];
    }
    delete r.roles;
    r.prev = head;
    r.hash = digestOf(r, o.logKey);
    head = r.hash;
    lines.push(r);
    if (lines.length > o.logSize) lines.splice(0, lines.length - o.logSize);
    if (o.debug) console.log(`[events] ${r.outcome}${r.code ? ' ' + r.code : ''} ${r.name ?? '-'} (${r.stage}, ${r.ms}ms${r.connection ? ', ' + r.connection : ''})`);
    for (const w of watchers) { try { w(r); } catch (e) { o.onError(e); } }
    // where the log goes (1.21): a sink that throws or is slow does not hold the line up
    for (const sink of o.sinks) { try { const p = (typeof sink === 'function' ? sink : sink.write)(r); if (p && typeof p.catch === 'function') p.catch((e) => o.onError(e)); } catch (e) { o.onError(e); } }
  }

  // ── connections ────────────────────────────────────────────────────────────

  function sweep(now) {
    const idle = Math.max(o.buffer.age * 2, 60_000);
    for (const [cid, c] of conns) if (!c.streams.size && now - c.seen > idle) conns.delete(cid);
    for (const [a, w] of addresses) if (now - w.start >= o.rate.address.per) addresses.delete(a);
  }

  function connection(cid, now) {
    let c = conns.get(cid);
    if (!c) {
      if (conns.size >= o.maxConnections) sweep(now);
      if (conns.size >= o.maxConnections) return null;
      c = { cid, streams: new Set(), buffer: [], n: 0, tabs: new Map(), ids: new Map(), user: null, seen: now, all: new Map(), events: new Map() };
      conns.set(cid, c);
    }
    c.seen = now;
    return c;
  }

  /** The connection id in the line's cookie, when the cookie is one this line signed. */
  async function identify(request) {
    const all = request.headers.get('cookie') ?? '';
    for (const part of all.split(';')) {
      const eq = part.indexOf('=');
      if (eq < 0 || part.slice(0, eq).trim() !== o.cookie) continue;
      const [cid, sig] = part.slice(eq + 1).trim().split('.');
      if (!cid || !sig || !/^[a-f0-9]{32}$/.test(cid)) return null;
      return timingSafeEqual(sig, await sign(cid)) ? cid : null;
    }
    return null;
  }

  function originOk(request) {
    const origin = request.headers.get('origin');
    if (origin !== null) return origin === new URL(request.url).origin || o.origins.includes(origin);
    const site = request.headers.get('sec-fetch-site');
    if (site !== null) return site === 'same-origin' || site === 'none';
    return true;     // not a browser: the cookie and the token still have to be right
  }

  const addressOf = (request, platform) => {
    // Node (and Express): the socket's. Fastify: what it worked out (its own trustProxy setting decides)
    try { return (o.address ? o.address(request, platform) : platform?.req?.socket?.remoteAddress ?? platform?.request?.ip) ?? null; } catch { return null; }
  };
  async function sessionOf(request, platform) {
    if (!o.session) return null;
    try { return (await o.session(request, platform)) ?? null; } catch (e) { o.onError(e); return null; }
  }

  // ── events to browsers ─────────────────────────────────────────────────────

  function write(c, s, text) {
    try {
      // a browser that does not read: let it go; it opens the stream again and is sent what it missed
      if (s.controller.desiredSize !== null && s.controller.desiredSize < -256) throw new Error('slow');
      s.controller.enqueue(enc.encode(text));
    } catch { drop(c, s); }
  }
  /** One event down one stream: an SSE stream or a socket. */
  function deliver(c, s, n, payload) {
    if (s.kind !== 'ws') return write(c, s, `id: ${n}\ndata: ${payload}\n\n`);
    try {
      if (s.socket.buffered > o.maxBatch * o.maxEventBytes * 4) throw new Error('slow');
      s.socket.send(`{"t":"event","n":${n},${payload.slice(1)}`);
    } catch { drop(c, s); }
  }
  function drop(c, s) {
    if (!c.streams.delete(s)) return;
    streams--;
    if (s.kind === 'ws') { if (!s.closed) { s.closed = true; try { s.socket.close(1000, 'bye'); } catch { /* already closed */ } } }
    else { try { s.controller.close(); } catch { /* already closed */ } }
    if (!streams && beat) { clearInterval(beat); beat = null; }
  }
  function startBeat() {
    beat ??= setInterval(() => {
      for (const x of conns.values()) for (const y of [...x.streams]) { if (y.kind === 'ws') { try { y.socket.ping(); } catch { drop(x, y); } } else write(x, y, ': ping\n\n'); }
    }, o.keepAlive);
    beat.unref?.();
  }
  function push(c, payload, now) {
    const n = ++c.n;
    c.buffer.push({ n, payload, at: now });
    while (c.buffer.length > o.buffer.size || (c.buffer.length && now - c.buffer[0].at > o.buffer.age)) c.buffer.shift();
    for (const s of [...c.streams]) deliver(c, s, n, payload);
  }

  /**
   * Send an event to browsers: all of them, those of one user, or one connection.
   * @param {EventDefinition} def
   * @param {object} [data]
   * @param {EventTarget_} [to]
   * @returns {number} how many browsers it was sent to
   */
  function emit(def, data = {}, to = 'all', { trace = null } = {}) {
    if (!isEvent(def)) throw new TypeError('[events] emit() takes an event made with defineEvent()');
    if (def.from === 'browser') throw new TypeError(`[events] ${def.name} is the browser's to send (from: 'browser')`);
    const c = def.shape.check(data);
    if (!c.ok) throw new TypeError(`[events] ${def.name}: ${c.why}`);
    const payload = JSON.stringify({ name: def.name, data: c.value });
    if (enc.encode(payload).length > o.maxEventBytes) throw new RangeError(`[events] ${def.name} is larger than an event may be`);
    const now = o.now();
    let targets;
    if (to === 'all') targets = [...conns.values()];
    else if (to && typeof to === 'object' && typeof to.connection === 'string') targets = conns.has(to.connection) ? [conns.get(to.connection)] : [];
    else if (to && typeof to === 'object' && to.user != null) targets = [...conns.values()].filter((x) => x.user === to.user);
    else throw new TypeError("[events] emit(): to is 'all', { user } or { connection }");
    for (const t of targets) push(t, payload, now);
    record({ at: new Date(now).toISOString(), id: null, name: def.name, outcome: 'sent', code: null, stage: 'server', connection: targets.length === 1 ? targets[0].cid.slice(0, 8) : null, user: to?.user ?? null, ip: null, transport: 'sse', trace: typeof trace === 'string' && /^[0-9a-f]{32}$/.test(trace) ? trace : null, ms: 0, to: targets.length });
    return targets.length;
  }

  // ── the gate ───────────────────────────────────────────────────────────────

  const allowed = (needs, session) => {
    if (needs.includes('anyone')) return true;
    if (!session) return false;
    if (needs.includes('session')) return true;
    const roles = Array.isArray(session.roles) ? session.roles : [];
    return needs.some((r) => roles.includes(r));
  };

  async function take(raw, c, tab, session, meta) {
    const t0 = o.now();
    const isObject = raw !== null && typeof raw === 'object' && !Array.isArray(raw);
    const id = isObject && typeof raw.id === 'string' && ID.test(raw.id) ? raw.id : null;
    const name = isObject && typeof raw.name === 'string' && raw.name.length <= 80 ? raw.name : null;
    const all = hit(c.all, 'all', o.rate.connection.per, t0);       // what fails the gate is counted too
    const done = (outcome, code, stage, more = null) => {
      record({ at: new Date(t0).toISOString(), id, name, outcome, code, stage, connection: c.cid.slice(0, 8), user: session?.userId ?? null, roles: Array.isArray(session?.roles) ? session.roles : [], ip: meta.ip, transport: meta.transport ?? 'post', trace: meta.trace ?? null, ms: o.now() - t0, ...more });
      return code ? { id, ok: false, code } : { id, ok: true };
    };

    // 1. definition: the name is a key into what is defined, nothing else
    const entry = name === null ? null : registry.get(name);
    if (!entry) return done('rejected', 'unknown_event', 'gate');
    const def = entry.def;

    // 2. shape: the envelope has its five fields and no other, and the data is what the definition says
    if (Object.getPrototypeOf(raw) !== Object.prototype) return done('rejected', 'bad_data', 'gate');
    for (const k of Object.keys(raw)) if (!ENVELOPE_KEYS.has(k)) return done('rejected', 'bad_data', 'gate', { why: 'a field the envelope does not have' });
    if (raw.v !== ENVELOPE_VERSION || id === null || !Number.isSafeInteger(raw.seq) || raw.seq < 1) return done('rejected', 'bad_data', 'gate', { why: 'the envelope' });
    let size;
    try { size = enc.encode(JSON.stringify(raw)).length; } catch { return done('rejected', 'bad_data', 'gate', { why: 'nested too deep' }); }
    if (size > o.maxEventBytes) return done('rejected', 'bad_data', 'gate', { why: 'too large', size });
    const checked = def.shape.check(raw.data === undefined ? {} : raw.data);
    if (!checked.ok) return done('rejected', 'bad_data', 'gate', { why: checked.why, size });
    const about = { size, fields: Object.keys(checked.value) };
    if (def.log.length) about.data = Object.fromEntries(def.log.filter((f) => f in checked.value).map((f) => [f, checked.value[f]]));

    // 3. identity: who sends is what the session says, and the definition says who may
    if (!allowed(def.needs, session)) return done('rejected', 'not_allowed', 'gate', about);

    // 4. order: an id answered before is answered the same way and not handled again; an old number is refused
    const before = c.ids.get(id);
    if (before) {
      if (before.seq !== raw.seq || before.tab !== tab || before.name !== name) return done('rejected', 'replayed', 'gate', about);
      const same = await before.result;
      return done(same.ok ? 'accepted' : 'rejected', same.ok ? null : same.code, before.stage ?? 'gate', { ...about, again: true });
    }
    if (raw.seq <= (c.tabs.get(tab) ?? 0)) return done('rejected', 'replayed', 'gate', about);
    c.tabs.delete(tab);
    c.tabs.set(tab, raw.seq);
    if (c.tabs.size > TABS) c.tabs.delete(c.tabs.keys().next().value);
    let settle;
    const memo = { seq: raw.seq, tab, name, stage: 'gate', result: new Promise((r) => { settle = r; }) };
    c.ids.set(id, memo);
    if (c.ids.size > REMEMBERED) c.ids.delete(c.ids.keys().next().value);
    const finish = (outcome, code, stage) => { memo.stage = stage; const r = done(outcome, code, stage, about); settle(r); return r; };

    // 5. rate: this connection, this address, this event
    const fast = all > o.rate.connection.max
      || (meta.ip !== null && counted(addresses, meta.ip, o.rate.address.per, t0) > o.rate.address.max)
      || (def.rate !== null && hit(c.events, name, def.rate.per, t0) > def.rate.max);
    if (fast) return finish('rejected', 'too_fast', 'gate');

    // 6. the rules (1.20): a block that still holds, then the rules asked before a handler runs
    const facts = { name, user: session?.userId ?? null, roles: Array.isArray(session?.roles) ? session.roles : [], ip: meta.ip, connection: c.cid.slice(0, 8), transport: meta.transport ?? 'post', data: checked.value, trace: meta.trace ?? null };
    const standing = book.standing(facts);
    if (standing.block) { about.rules = [{ id: standing.block.rule, then: 'block', enforced: true }]; return finish('rejected', 'blocked', 'rules'); }
    const b = book.ask('before', facts);
    if (b.matched.length) about.rules = b.matched;
    if (b.reject) return finish('rejected', b.reject, 'rules');
    const wait = Math.max(standing.delay, b.delay);
    if (wait) { about.waited = wait; await new Promise((r) => setTimeout(r, wait)); }

    // the handlers: the first that refuses ends it
    const event = Object.freeze({ name, data: Object.freeze(checked.value), id, session, at: t0, transport: meta.transport ?? 'post', ip: meta.ip, trace: meta.trace ?? null });
    const ctx = {
      session, request: meta.request, platform: meta.platform, trace: meta.trace ?? null,
      emit: (d, data, to) => emit(d, data, to ?? { connection: c.cid }, { trace: meta.trace ?? null }),
      reject: (code = 'rejected') => ({ [REJECT]: CODE.test(String(code)) ? String(code) : 'rejected' }),
    };
    try {
      for (const h of entry.handlers) {
        const r = await h(event, ctx);
        if (r && typeof r === 'object' && r[REJECT]) return finish('rejected', r[REJECT], 'handler');
      }
    } catch (e) {
      o.onError(e);
      return finish('rejected', 'failed', 'handler');
    }
    return finish('accepted', null, 'handler');
  }

  // ── the three addresses ────────────────────────────────────────────────────

  const refuse = (request, meta, status, error, t0) => {
    record({ at: new Date(t0).toISOString(), id: null, name: null, outcome: 'rejected', code: error, stage: error === 'blocked' ? 'rules' : 'gate', connection: null, user: null, ip: meta.ip, transport: 'post', trace: meta.trace ?? null, ms: o.now() - t0 });
    return json({ error }, status, meta.trace ? { 'x-clarity-trace': meta.trace } : {});
  };
  /** A block that still holds for this address, user or connection. */
  const blockedNow = (ip, user = null, cid = null) => book.standing({ ip, user, connection: cid ? cid.slice(0, 8) : null }).block;

  async function hello(request, platform) {
    let cid = await identify(request);
    const headers = {};
    if (!cid) {
      cid = randomHex(16);
      const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
      headers['set-cookie'] = `${o.cookie}=${cid}.${await sign(cid)}; Path=/; HttpOnly; SameSite=Lax${secure}`;
    }
    return json({ v: ENVELOPE_VERSION, token: await sign(cid + '|token'), socket: socketsAvailable() }, 200, headers);
  }

  async function stream(request, platform, url) {
    const now = o.now();
    const cid = await identify(request);
    if (!cid) return json({ error: 'hello' }, 401);
    const c = connection(cid, now);
    if (!c) return json({ error: 'busy' }, 503);
    c.user = (await sessionOf(request, platform))?.userId ?? null;
    // a stream that opens again says the last number it heard and is sent what came after; a new one starts from now
    const said = request.headers.get('last-event-id') ?? url.searchParams.get('last');
    let last = said === null ? c.n : Number(said) || 0;
    if (last > c.n) last = 0;        // a number from before this process started: send all that is kept
    // the request is kept with the stream: its signal tells that the browser left only while the Request is held
    const s = { kind: 'sse', controller: null, request };
    const body = new ReadableStream({
      start(controller) {
        s.controller = controller;
        c.streams.add(s);
        streams++;
        if (c.streams.size > STREAMS) drop(c, c.streams.values().next().value);
        // the number the browser is to start from, should the stream drop before any event is sent
        controller.enqueue(enc.encode(`retry: 2000\nid: ${last}\n\n`));
        for (const b of c.buffer) if (b.n > last && now - b.at <= o.buffer.age) controller.enqueue(enc.encode(`id: ${b.n}\ndata: ${b.payload}\n\n`));
        startBeat();
      },
      cancel() { drop(c, s); },
    });
    request.signal?.addEventListener('abort', () => drop(c, s), { once: true });
    return new Response(body, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' } });
  }

  async function receive(request, platform) {
    const t0 = o.now();
    // one id for every line this request leaves, and the lines of what its handlers send: from the proxy's traceparent, or new
    const meta = { ip: addressOf(request, platform), request, platform, trace: traceOf(request) ?? randomHex(16) };
    if (addresses.size > 100_000) sweep(t0);
    if (meta.ip !== null && hit(addresses, meta.ip, o.rate.address.per, t0) > o.rate.address.max) return refuse(request, meta, 429, 'too_fast', t0);
    if (blockedNow(meta.ip)) return refuse(request, meta, 429, 'blocked', t0);
    if (!originOk(request)) return refuse(request, meta, 403, 'forbidden', t0);
    const cid = await identify(request);
    if (!cid || !timingSafeEqual(request.headers.get('x-clarity-token') ?? '', await sign(cid + '|token'))) return refuse(request, meta, 403, 'forbidden', t0);
    const text = await readLimited(request, o.maxBatch * o.maxEventBytes + 1024).catch(() => undefined);
    if (text === null) return refuse(request, meta, 413, 'too_large', t0);
    let body = null;
    try { body = JSON.parse(text); } catch { /* not JSON */ }
    const good = body !== null && typeof body === 'object' && !Array.isArray(body)
      && typeof body.tab === 'string' && ID.test(body.tab) && body.tab.length <= 32
      && Array.isArray(body.events) && body.events.length >= 1 && body.events.length <= o.maxBatch;
    if (!good) return refuse(request, meta, 400, 'bad_request', t0);
    const c = connection(cid, t0);
    if (!c) return refuse(request, meta, 503, 'busy', t0);
    if (meta.ip !== null && body.events.length > 1) hit(addresses, meta.ip, o.rate.address.per, t0, body.events.length - 1);
    const session = await sessionOf(request, platform);
    c.user = session?.userId ?? null;
    if (blockedNow(meta.ip, c.user, cid)) return refuse(request, meta, 429, 'blocked', t0);
    const results = [];
    for (const raw of body.events) results.push(await take(raw, c, body.tab, session, meta));     // one after the other: their order is theirs
    return json({ results }, 200, { 'x-clarity-trace': meta.trace });
  }

  // ── sockets (1.19) ─────────────────────────────────────────────────────────

  let held = false;
  const socketsAvailable = () => held || typeof globalThis.WebSocketPair === 'function' || typeof globalThis.Deno?.upgradeWebSocket === 'function';
  const maxMessage = () => o.maxBatch * o.maxEventBytes + 1024;

  /**
   * The door of a socket: the same as a request's (origin, address, the signed cookie). An adapter calls it with
   * the upgrade's request before it answers the handshake, then `open()` with the socket once it is open.
   * @param {Request} request
   * @param {unknown} [platform]
   * @returns {Promise<{ ok: false, status: number, error: string } | { ok: true, maxMessage: number, open: (socket: SocketApi) => { message: (text: string) => void, closed: () => void } }>}
   */
  async function acceptSocket(request, platform) {
    const t0 = o.now();
    const ip = addressOf(request, platform);
    const no = (status, error) => {
      record({ at: new Date(t0).toISOString(), id: null, name: null, outcome: 'rejected', code: error, stage: 'gate', connection: null, user: null, ip, transport: 'ws', ms: o.now() - t0 });
      return { ok: false, status, error };
    };
    if (ip !== null && hit(addresses, ip, o.rate.address.per, t0) > o.rate.address.max) return no(429, 'too_fast');
    if (blockedNow(ip)) return no(429, 'blocked');
    // a page of another site may open a socket to any address, with the visitor's cookie: the origin is the one check that stops it
    if (!originOk(request) || request.headers.get('origin') === null) return no(403, 'forbidden');
    const cid = await identify(request);
    if (!cid) return no(401, 'hello');
    const c = connection(cid, t0);
    if (!c) return no(503, 'busy');
    const session = await sessionOf(request, platform);
    if (blockedNow(ip, session?.userId ?? null, cid)) return no(429, 'blocked');
    const meta = { ip, request, platform, transport: 'ws' };
    return { ok: true, maxMessage: maxMessage(), open: (socket) => openSocket(c, session, meta, socket) };
  }

  function openSocket(c, session, meta, socket) {
    let tab = null;
    let s = null;
    let chain = Promise.resolve();
    const reply = (body) => { try { socket.send(JSON.stringify(body)); } catch { /* gone */ } };
    const refuseMessage = (error, why = null) => {
      const now = o.now();
      record({ at: new Date(now).toISOString(), id: null, name: null, outcome: 'rejected', code: error, stage: 'gate', connection: c.cid.slice(0, 8), user: session?.userId ?? null, ip: meta.ip, transport: 'ws', ms: 0, ...(why ? { why } : null) });
    };

    async function handle(text) {
      const t0 = o.now();
      // every message counts against the address, as every request does
      if (meta.ip !== null && hit(addresses, meta.ip, o.rate.address.per, t0) > o.rate.address.max) { refuseMessage('too_fast'); return socket.close(1008, 'too_fast'); }
      let m = null;
      try { m = JSON.parse(text); } catch { /* not JSON */ }
      if (m === null || typeof m !== 'object' || Array.isArray(m)) { refuseMessage('bad_request', 'not an object'); return reply({ t: 'error', error: 'bad_request' }); }
      if (!s) {
        // the first message says the token the line gave this browser, and which tab it is
        const good = m.t === 'hello' && typeof m.token === 'string' && typeof m.tab === 'string' && ID.test(m.tab) && m.tab.length <= 32
          && timingSafeEqual(m.token, await sign(c.cid + '|token'));
        if (!good) { refuseMessage('forbidden', 'hello'); return socket.close(1008, 'hello'); }
        tab = m.tab;
        c.user = session?.userId ?? null;
        s = { kind: 'ws', socket, closed: false };
        c.streams.add(s);
        streams++;
        if (c.streams.size > STREAMS) drop(c, c.streams.values().next().value);
        const said = Number.isSafeInteger(m.last) && m.last >= 0 ? m.last : null;
        let last = said === null ? c.n : said;
        if (last > c.n) last = 0;
        reply({ t: 'ready', n: last });
        const now = o.now();
        for (const b of c.buffer) if (b.n > last && now - b.at <= o.buffer.age) deliver(c, s, b.n, b.payload);
        startBeat();
        return;
      }
      if (m.t !== 'events') { refuseMessage('bad_request', 'what kind of message'); return reply({ t: 'error', error: 'bad_request' }); }
      const ref = typeof m.ref === 'string' && m.ref.length <= 40 ? m.ref : null;
      const good = ref !== null && Array.isArray(m.events) && m.events.length >= 1 && m.events.length <= o.maxBatch && Object.keys(m).every((k) => k === 't' || k === 'ref' || k === 'events');
      if (!good) { refuseMessage('bad_request', 'the batch'); return reply({ t: 'error', ref, error: 'bad_request' }); }
      if (meta.ip !== null && m.events.length > 1) hit(addresses, meta.ip, o.rate.address.per, t0, m.events.length - 1);
      if (blockedNow(meta.ip, session?.userId ?? null, c.cid)) { refuseMessage('blocked'); return socket.close(1008, 'blocked'); }
      const trace = randomHex(16);          // one id for the lines of this message, as for one request
      const results = [];
      for (const raw of m.events) results.push(await take(raw, c, tab, session, { ...meta, trace }));
      reply({ t: 'results', ref, results, trace });
    }

    return {
      // one message after the other: their order is theirs, as in a request
      message(text) {
        if (enc.encode(text).length > maxMessage()) { refuseMessage('too_large'); return socket.close(1009, 'too_large'); }
        chain = chain.then(() => handle(text)).catch((e) => o.onError(e));
      },
      closed() { if (s) { s.closed = true; drop(c, s); } },
    };
  }

  /** A WebSocket of the Web's kind (Deno, Cloudflare): wired to what acceptSocket() let in. */
  function wireWeb(ws, accepted) {
    const handlers = accepted.open({
      send: (t) => ws.send(t),
      close: (code, reason) => { try { ws.close(code, reason); } catch { /* closed */ } },
      ping: () => {},          // these runtimes answer the protocol's pings themselves
      get buffered() { return ws.bufferedAmount ?? 0; },
    });
    ws.addEventListener('message', (e) => (typeof e.data === 'string' ? handlers.message(e.data) : ws.close(1003, 'text')));
    ws.addEventListener('close', () => handlers.closed());
    ws.addEventListener('error', () => handlers.closed());
  }

  async function upgrade(request, platform) {
    if ((request.headers.get('upgrade') ?? '').toLowerCase() !== 'websocket') return json({ error: 'upgrade' }, 426, { upgrade: 'websocket' });
    const canPair = typeof globalThis.WebSocketPair === 'function';
    const canDeno = typeof globalThis.Deno?.upgradeWebSocket === 'function';
    if (!canPair && !canDeno) return json({ error: 'no_socket' }, 426);     // Node: attachEventSocket() takes upgrades before they get here
    const a = await acceptSocket(request, platform);
    if (!a.ok) return json({ error: a.error }, a.status);
    if (canPair) {
      const [client, server] = Object.values(new globalThis.WebSocketPair());
      server.accept();
      wireWeb(server, a);
      return new Response(null, { status: 101, webSocket: client });
    }
    const { socket, response } = globalThis.Deno.upgradeWebSocket(request);
    wireWeb(socket, a);
    return response;
  }

  // ── one gate for all (1.22): server actions and what an agent calls ─────────

  /** @type {Map<string, { seen: number, result: Promise<object> }>} */
  const once = new Map();
  const callCounts = new Map();

  /**
   * The door of a call that is not an event (a server action): the same origin check and the same blocks.
   * @returns {Promise<{ ok: true, session: EventSession | null, ip: string | null, connection: string | null, trace: string } | { ok: false, status: number, code: string, trace: string }>}
   */
  async function door(request, platform) {
    const t0 = o.now();
    const ip = addressOf(request, platform);
    const trace = traceOf(request) ?? randomHex(16);
    const no = (status, code) => {
      record({ at: new Date(t0).toISOString(), kind: 'action', id: null, name: null, outcome: 'rejected', code, stage: code === 'blocked' ? 'rules' : 'gate', connection: null, user: null, ip, transport: 'post', trace, ms: o.now() - t0 });
      return { ok: false, status, code, trace };
    };
    if (ip !== null && hit(addresses, ip, o.rate.address.per, t0) > o.rate.address.max) return no(429, 'too_fast');
    if (blockedNow(ip)) return no(429, 'blocked');
    if (!originOk(request)) return no(403, 'forbidden');
    // a page of another site can post a form, but not JSON: what it may send without asking first is refused here
    if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return no(415, 'forbidden');
    const session = await sessionOf(request, platform);
    const cid = await identify(request);
    if (blockedNow(ip, session?.userId ?? null, cid)) return no(429, 'blocked');
    return { ok: true, session, ip, connection: cid ? cid.slice(0, 8) : null, trace };
  }

  /**
   * Pass a call through the gate the events pass: its shape, who may make it, the same call twice, its rate, the rules
   * — then run it, and leave a line in the same log, with the same chain and the same trace.
   * @param {'action' | 'agent'} kind
   * @param {{ name: string, shape?: object | null, needs?: string[], rate?: { max: number, per: number } | null, log?: string[] }} def
   * @param {unknown} input
   * @param {{ session?: EventSession | null, agent?: string | null, ip?: string | null, connection?: string | null, transport?: string, trace?: string | null, key?: string | null }} who
   * @param {(value: any, ctx: { session: EventSession | null, trace: string | null, agent: string | null }) => unknown} run
   * @returns {Promise<{ ok: true, value: unknown } | { ok: false, code: string, why?: string }>}
   */
  async function pass(kind, def, input, who, run) {
    const t0 = o.now();
    const name = String(def?.name ?? '');
    const session = who.session ?? null;
    const actor = who.agent != null ? `agent:${String(who.agent).slice(0, 60)}` : session?.userId ?? null;
    const trace = who.trace ?? randomHex(16);
    const about = {};
    const done = (outcome, code, stage, why) => {
      record({ at: new Date(t0).toISOString(), kind, id: who.key ?? null, name, outcome, code, stage, connection: who.connection ?? null, user: actor, roles: Array.isArray(session?.roles) ? session.roles : [], ip: who.ip ?? null, transport: who.transport ?? (kind === 'agent' ? 'tool' : 'post'), trace, ms: o.now() - t0, ...about, ...(why ? { why } : null) });
      return code ? { ok: false, code, ...(why ? { why } : null) } : null;
    };
    if (!name || def.unknown) return done('rejected', 'unknown_event', 'gate');
    // shape: when the call has a shape, what passes is rebuilt from it
    let value = input;
    if (def.shape) {
      const c = def.shape.check(input === undefined ? {} : input);
      if (!c.ok) return done('rejected', 'bad_data', 'gate', c.why);
      value = c.value;
      if (def.log?.length) about.data = Object.fromEntries(def.log.filter((f) => f in value).map((f) => [f, value[f]]));
    }
    // identity: an agent's call is allowed by the tools it was given; a page's by the session
    const needs = def.needs ?? ['anyone'];
    if (kind !== 'agent' && !allowed(needs, session)) return done('rejected', 'not_allowed', 'gate');
    // order: the same key twice answers what the first answered, and is not run again
    const k = who.key && /^[A-Za-z0-9_-]{8,64}$/.test(who.key) ? `${actor ?? who.connection ?? who.ip ?? '-'}|${name}|${who.key}` : null;
    if (k && once.has(k)) { const before = await once.get(k).result; about.again = true; done(before.ok ? 'accepted' : 'rejected', before.ok ? null : before.code, 'gate'); return before; }
    // rate: of this name, by who calls
    if (def.rate) {
      const rk = `${kind}|${name}|${actor ?? who.connection ?? who.ip ?? '-'}`;
      if (callCounts.size > 50_000) for (const [ck, w] of callCounts) if (t0 - w.start >= w.per) callCounts.delete(ck);
      let w = callCounts.get(rk);
      if (!w || t0 - w.start >= def.rate.per) { w = { start: t0, count: 0, per: def.rate.per }; callCounts.set(rk, w); }
      if (++w.count > def.rate.max) return done('rejected', 'too_fast', 'gate');
    }
    // the rules, as for an event
    const facts = { name, user: actor, roles: Array.isArray(session?.roles) ? session.roles : [], ip: who.ip ?? null, connection: who.connection ?? null, transport: who.transport ?? (kind === 'agent' ? 'tool' : 'post'), data: value, trace, kind };
    const standing = book.standing(facts);
    if (standing.block) { about.rules = [{ id: standing.block.rule, then: 'block', enforced: true }]; return done('rejected', 'blocked', 'rules'); }
    const b = book.ask('before', facts);
    if (b.matched.length) about.rules = b.matched;
    if (b.reject) return done('rejected', b.reject, 'rules');
    const wait = Math.max(standing.delay, b.delay);
    if (wait) { about.waited = wait; await new Promise((r) => setTimeout(r, wait)); }
    let settle;
    const result = new Promise((r) => { settle = r; });
    if (k) { once.set(k, { seen: t0, result }); if (once.size > 5000) once.delete(once.keys().next().value); }
    try {
      const out = await run(value, { session, trace, agent: who.agent ?? null });
      if (out && typeof out === 'object' && out[REJECT]) { const r = done('rejected', out[REJECT], 'handler'); settle(r); return r; }
      done('accepted', null, 'handler');
      const r = { ok: true, value: out };
      settle(r);
      return r;
    } catch (e) {
      o.onError(e);
      const r = done('rejected', 'failed', 'handler');
      settle(r);
      return r;
    }
  }
  /** What a handler returns to refuse a call with a short code of its own. */
  const reject = (code = 'rejected') => ({ [REJECT]: CODE.test(String(code)) ? String(code) : 'rejected' });

  // ── the log, live, for the developer tools (1.21) ──────────────────────────

  let feeds = 0;
  const loopback = (ip) => ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  async function logFeed(request, platform) {
    if (!o.devtools) return json({ error: 'not_found' }, 404);
    const ip = addressOf(request, platform);
    const session = await sessionOf(request, platform);
    let ok = false;
    try { ok = typeof o.devtools === 'object' && typeof o.devtools.allow === 'function' ? !!(await o.devtools.allow(session, request)) : loopback(ip); } catch (e) { o.onError(e); }
    if (!ok) return json({ error: 'forbidden' }, 403);
    if (feeds >= 8) return json({ error: 'busy' }, 503);
    let stop = null, timer = null;
    const body = new ReadableStream({
      start(controller) {
        feeds++;
        const send = (event, value) => { try { controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(value)}\n\n`)); } catch { /* gone */ } };
        send('state', { head, chain: verifyLog(lines, { key: o.logKey }), mode: book.mode, rules: book.list(), held: book.held(), streams });
        for (const r of lines.slice(-200)) send('line', r);
        stop = line.log.subscribe((r) => send('line', r));
        timer = setInterval(() => send('state', { head, chain: verifyLog(lines.slice(-200), { key: o.logKey }), mode: book.mode, rules: book.list(), held: book.held(), streams }), 5000);
        timer.unref?.();
      },
      cancel() { stop?.(); clearInterval(timer); feeds--; },
    });
    request.signal?.addEventListener('abort', () => { if (stop) { stop(); stop = null; clearInterval(timer); feeds--; } }, { once: true });
    return new Response(body, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' } });
  }

  /**
   * The line as a Web handler. Mount it where its path is ('/_clarity/events' and below).
   * @param {Request} request
   * @param {unknown} [platform]
   * @returns {Promise<Response>}
   */
  async function fetch(request, platform) {
    const url = new URL(request.url);
    const at = url.pathname.indexOf(o.path);
    if (at < 0) return json({ error: 'not_found' }, 404);
    const sub = url.pathname.slice(at + o.path.length).replace(/\/$/, '');
    const method = request.method.toUpperCase();
    try {
      if (sub === '') return method === 'POST' ? await receive(request, platform) : json({ error: 'method' }, 405, { allow: 'POST' });
      if (sub === '/log') return method === 'GET' && originOk(request) ? await logFeed(request, platform) : json({ error: method === 'GET' ? 'forbidden' : 'method' }, method === 'GET' ? 403 : 405);
      if (sub === '/socket') return request.method.toUpperCase() === 'GET' ? await upgrade(request, platform) : json({ error: 'method' }, 405, { allow: 'GET' });
      if (sub === '/hello' || sub === '/stream') {
        if (method !== 'GET') return json({ error: 'method' }, 405, { allow: 'GET' });
        if (!originOk(request)) return json({ error: 'forbidden' }, 403);
        // greetings and streams count against the address too: making connections is not free for the server
        const ip = addressOf(request, platform);
        if (ip !== null && hit(addresses, ip, o.rate.address.per, o.now()) > o.rate.address.max) return json({ error: 'too_fast' }, 429);
        return sub === '/hello' ? await hello(request, platform) : await stream(request, platform, url);
      }
      return json({ error: 'not_found' }, 404);
    } catch (e) {
      o.onError(e);
      return json({ error: 'failed' }, 500);
    }
  }

  // ── what an app calls ──────────────────────────────────────────────────────

  function register(def) {
    if (!isEvent(def)) throw new TypeError('[events] takes an event made with defineEvent()');
    if (def.from === 'server') throw new TypeError(`[events] ${def.name} is the server's to send (from: 'server'): a browser cannot send it, so there is nothing to hear`);
    const had = registry.get(def.name);
    if (had && had.def !== def) throw new TypeError(`[events] two different events are named ${def.name}`);
    if (!had) registry.set(def.name, { def, handlers: [] });
    return registry.get(def.name);
  }

  /**
   * Handle an event browsers send. The handler runs only for events that passed the gate.
   * @param {EventDefinition} def
   * @param {(event: ServerEvent, ctx: EventContext) => unknown} handler
   * @returns {() => void} stops handling it
   */
  function on(def, handler) {
    if (typeof handler !== 'function') throw new TypeError('[events] on() takes a function to call');
    const entry = register(def);
    entry.handlers.push(handler);
    return () => { const i = entry.handlers.indexOf(handler); if (i >= 0) entry.handlers.splice(i, 1); };
  }

  /**
   * Let a visitor's browsers go (they signed out): their streams are closed and the line no longer takes them for
   * that user. A browser that opens its stream again is asked who it is anew.
   * @param {{ user: string | number } | { connection: string }} who
   * @returns {number} how many connections were let go
   */
  function disconnect(who) {
    const targets = who && typeof who.connection === 'string' ? [conns.get(who.connection)].filter(Boolean)
      : who && who.user != null ? [...conns.values()].filter((x) => x.user === who.user) : null;
    if (!targets) throw new TypeError('[events] disconnect(): { user } or { connection }');
    for (const c of targets) { c.user = null; c.buffer.length = 0; for (const s of [...c.streams]) drop(c, s); }
    return targets.length;
  }

  /** Let an event through the gate without a handler of its own (it is still checked and logged). */
  function accept(...defs) { for (const d of defs.flat()) register(d); return line; }

  const line = {
    on, accept, emit, disconnect, fetch, configure, acceptSocket,
    /** 1.22: the door of a call that is not an event, and the gate it passes. */
    door, pass, reject,
    /** Where sockets are opened: '/_clarity/events/socket'. */
    socketPath: () => o.path + '/socket',
    /** An adapter says it takes upgrades for this line (attachEventSocket() does): the line then offers sockets to pages. */
    socketsHeld: (yes = true) => { held = !!yes; return line; },
    /** The rules (1.20): set(list, { mode }), list(), setMode(), lift(who), held(), onNotice(fn). */
    rules: {
      set: (list, opts) => book.set(list, opts),
      list: () => book.list(),
      get mode() { return book.mode; },
      setMode: (m) => book.setMode(m),
      lift: (who) => book.lift(who),
      held: () => book.held(),
      onNotice: (fn) => book.onNotice(fn),
    },
    log: {
      /** The last `n` lines, oldest first. @param {number} [n] @returns {EventRecord[]} */
      recent: (n = 50) => lines.slice(-n),
      /** The hash of the last line: keep it elsewhere, and the lines before it cannot be changed unseen. */
      head: () => head,
      /** Check the chain of the lines kept (or of `lines`). */
      verify: (some) => verifyLog(some ?? lines, { key: o.logKey }),
      /** Call `fn` with every new line. @param {(r: EventRecord) => void} fn @returns {() => void} */
      subscribe: (fn) => { watchers.add(fn); return () => watchers.delete(fn); },
      clear: () => { lines.length = 0; },
    },
    /** How much the line holds. */
    stats: () => ({ events: registry.size, connections: conns.size, streams }),
    /** Close every stream and forget every connection. */
    close() {
      if (beat) { clearInterval(beat); beat = null; }
      for (const c of conns.values()) for (const s of [...c.streams]) drop(c, s);
      conns.clear();
      addresses.clear();
    },
  };
  return configure(options);
}

let _line = null;

/** The app's own line: the one `on()` and `emit()` below use, and createHandler({ events: true }) mounts. @returns {EventLine} */
export function eventLine() {
  return (_line ??= createEventLine());
}

/**
 * Handle an event browsers send, on the app's line.
 * @param {EventDefinition} def
 * @param {(event: ServerEvent, ctx: EventContext) => unknown} handler
 * @returns {() => void}
 */
export function on(def, handler) {
  return eventLine().on(def, handler);
}

/**
 * Send an event to browsers, on the app's line.
 * @param {EventDefinition} def
 * @param {object} [data]
 * @param {EventTarget_} [to]   'all' (default), { user } or { connection }
 * @returns {number}
 */
export function emit(def, data, to) {
  return eventLine().emit(def, data, to);
}
