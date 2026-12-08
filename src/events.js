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
export const EVENTS_PATH = '/_clarity/events';
/** The version of the envelope an event travels in. */
export const ENVELOPE_VERSION = 1;
/** The most one event may weigh, as JSON. */
export const MAX_EVENT_BYTES = 16 * 1024;
/** The most events one request may carry. */
export const MAX_BATCH = 16;

const NAME = /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/i;
const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);
const yes = (value) => ({ ok: true, value });
const no = (why) => ({ ok: false, why });

/**
 * @typedef {{ ok: true, value: any } | { ok: false, why: string }} Checked
 * @typedef {{ __check: true, kind: string, optional?: boolean, spec?: object, fields?: Record<string, any>, check(value: unknown): Checked }} Checker
 *   `spec` is what the checker was made with (min, max, pattern, values, item), for describing it: to an agent as
 *   JSON Schema (agent-content), to a person in an error.
 */

/** @returns {Checker} */
function checker(kind, check, more = {}) {
  return Object.freeze({ __check: true, kind, check, ...more });
}
const isChecker = (c) => !!c && c.__check === true && typeof c.check === 'function';

/**
 * A text. No longer than `max` (1000 unless said), no shorter than `min`, and matching `pattern` when one is given.
 * @param {{ min?: number, max?: number, pattern?: RegExp | null }} [options]
 * @returns {Checker}
 */
export function text({ min = 0, max = 1000, pattern = null } = {}) {
  // a pattern with the g or y flag remembers where it stopped: the test would differ from call to call
  const re = pattern ? new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, '')) : null;
  return checker('text', (v) => {
    if (typeof v !== 'string') return no('not a text');
    if (v.length < min || v.length > max) return no('length');
    if (v.includes('\u0000')) return no('a NUL character');
    if (re && !re.test(v)) return no('pattern');
    return yes(v);
  }, { spec: Object.freeze({ min, max, pattern: re ? re.source : null }) });
}

/**
 * A whole number between `min` and `max`.
 * @param {{ min?: number, max?: number }} [options]
 * @returns {Checker}
 */
export function int({ min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER } = {}) {
  return checker('int', (v) => (typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max ? yes(v) : no('not a whole number in range')), { spec: Object.freeze({ min, max }) });
}

/**
 * A finite number between `min` and `max`.
 * @param {{ min?: number, max?: number }} [options]
 * @returns {Checker}
 */
export function number({ min = -Number.MAX_VALUE, max = Number.MAX_VALUE } = {}) {
  return checker('number', (v) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? yes(v) : no('not a number in range')), { spec: Object.freeze({ min, max }) });
}

/** True or false. @returns {Checker} */
export function bool() {
  return checker('bool', (v) => (typeof v === 'boolean' ? yes(v) : no('not true or false')));
}

/**
 * One of the texts or numbers listed.
 * @param {...(string | number)} values
 * @returns {Checker}
 */
export function oneOf(...values) {
  const set = new Set(values.flat());
  for (const v of set) if (typeof v !== 'string' && typeof v !== 'number') throw new TypeError('[events] oneOf() takes texts and numbers');
  return checker('oneOf', (v) => ((typeof v === 'string' || typeof v === 'number') && set.has(v) ? yes(v) : no('not one of the values')), { spec: Object.freeze({ values: Object.freeze([...set]) }) });
}

/**
 * A list whose every item passes `item`, no longer than `max` (100 unless said).
 * @param {Checker} item
 * @param {{ min?: number, max?: number }} [options]
 * @returns {Checker}
 */
export function list(item, { min = 0, max = 100 } = {}) {
  if (!isChecker(item)) throw new TypeError('[events] list() takes what each item must be, e.g. list(text())');
  return checker('list', (v) => {
    if (!Array.isArray(v) || v.length < min || v.length > max) return no('not a list of the right length');
    const out = [];
    for (let i = 0; i < v.length; i++) {
      const c = item.check(v[i]);
      if (!c.ok) return no(`item ${i}: ${c.why}`);
      out.push(c.value);
    }
    return yes(out);
  }, { spec: Object.freeze({ item, min, max }) });
}

/**
 * A field that may be left out.
 * @param {Checker} inner
 * @returns {Checker}
 */
export function optional(inner) {
  if (!isChecker(inner)) throw new TypeError('[events] optional() takes what the field must be when it is there');
  const { __check, kind, check, ...more } = inner;
  return checker(kind, check, { ...more, optional: true });
}

/**
 * An object with exactly these fields. A field that is not named here fails the whole object, and what
 * passes is a new object built from the named fields: nothing else of what came in is carried over.
 * @param {Record<string, Checker>} fields
 * @returns {Checker}
 */
export function shape(fields) {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw new TypeError('[events] shape() takes an object of fields');
  const names = Object.keys(fields);
  for (const k of names) {
    if (FORBIDDEN.has(k)) throw new TypeError(`[events] a field cannot be named "${k}"`);
    if (!isChecker(fields[k])) throw new TypeError(`[events] the field "${k}" needs a checker: text(), int(), number(), bool(), oneOf(), list() or shape()`);
  }
  const known = new Set(names);
  return checker('shape', (v) => {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return no('not an object');
    const proto = Object.getPrototypeOf(v);
    if (proto !== Object.prototype && proto !== null) return no('not a plain object');
    for (const k of Object.keys(v)) if (!known.has(k)) return no(`a field that is not in the definition: ${k.slice(0, 40).replace(/[^\w.-]/g, '?')}`);
    const out = {};
    for (const k of names) {
      const has = Object.prototype.hasOwnProperty.call(v, k) && v[k] !== undefined;
      if (!has) { if (fields[k].optional) continue; return no(`${k} is missing`); }
      const c = fields[k].check(v[k]);
      if (!c.ok) return no(`${k}: ${c.why}`);
      out[k] = c.value;
    }
    return yes(out);
  }, { fields: Object.freeze({ ...fields }) });
}

/**
 * A length of time as milliseconds: a number, or '250ms', '5s', '1m', '2h'.
 * @param {number | string} d
 * @returns {number}
 */
export function duration(d) {
  if (typeof d === 'number' && Number.isFinite(d) && d >= 0) return d;
  const m = /^(\d+(?:\.\d+)?)(ms|s|m|h)$/.exec(String(d).trim());
  if (!m) throw new TypeError(`[events] not a length of time: ${JSON.stringify(d)} (write 250, '250ms', '5s', '1m' or '2h')`);
  return Number(m[1]) * { ms: 1, s: 1000, m: 60_000, h: 3_600_000 }[m[2]];
}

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
export function defineEvent(name, { from = 'browser', data = {}, needs = 'anyone', rate = null, log = [] } = {}) {
  if (typeof name !== 'string' || name.length > 80 || !NAME.test(name)) {
    throw new TypeError(`[events] not a name for an event: ${JSON.stringify(name)} (letters, digits, . _ - and / between parts, 80 at most)`);
  }
  if (from !== 'browser' && from !== 'server' && from !== 'both') throw new TypeError(`[events] ${name}: from is 'browser', 'server' or 'both'`);
  const roles = [].concat(needs);
  if (!roles.length || roles.some((r) => typeof r !== 'string' || !r)) throw new TypeError(`[events] ${name}: needs is 'anyone', 'session', a role or a list of roles`);
  const fields = shape(data);
  for (const f of log) if (!Object.prototype.hasOwnProperty.call(data, f)) throw new TypeError(`[events] ${name}: log names "${f}", which is not one of its fields`);
  let limit = null;
  if (rate) {
    if (!Number.isInteger(rate.max) || rate.max < 1) throw new TypeError(`[events] ${name}: rate.max is a whole number above zero`);
    limit = Object.freeze({ max: rate.max, per: duration(rate.per) });
  }
  return Object.freeze({ __event: true, name, from, shape: fields, needs: Object.freeze(roles), rate: limit, log: Object.freeze([...log]) });
}

/** Whether a value is what defineEvent() returns. */
export const isEvent = (def) => !!def && def.__event === true && typeof def.name === 'string';

// ─── the browser's side ──────────────────────────────────────────────────────

const hex = (bytes) => {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  let s = '';
  for (let i = 0; i < buf.length; i++) s += buf[i].toString(16).padStart(2, '0');
  return s;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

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
export function createEventClient({ url = EVENTS_PATH, transport = 'auto', fetch: fetchFn, EventSource: Source, WebSocket: Ws, retry = [300, 1000, 3000], onError = null } = {}) {
  if (transport !== 'auto' && transport !== 'post+sse' && transport !== 'websocket') throw new TypeError(`[events] transport is 'auto', 'post+sse' or 'websocket', not ${JSON.stringify(transport)}`);
  // on a server that renders a page there is nobody to talk to: emit() answers offline and on() hears nothing
  const live = !!fetchFn || typeof document !== 'undefined';
  const doFetch = fetchFn ?? ((...a) => globalThis.fetch(...a));
  const tab = live ? hex(6) : '';
  let seq = 0;
  let token = null;        // a promise of what /hello said: { token, socket }
  let sending = false;
  let source = null;
  let refused = 0;         // how many times in a row the server refused the stream
  let closed = false;
  // the socket: 'unknown' until /hello answers, then 'off' (POST and SSE), 'opening', 'open' or 'waiting' (to open again)
  let sock = null;
  let mode = transport === 'post+sse' ? 'off' : 'unknown';
  let opened = null;       // a promise that settles when the socket opens (true) or cannot (false)
  let failures = 0;
  let lastN = null;        // the number of the last event heard, to be sent what came after when a socket opens again
  let refs = 0;
  /** @type {Map<string, { batch: { envelope: object, resolve: Function }[] }>} */
  const pending = new Map();
  /** @type {{ envelope: object, resolve: (r: EmitResult) => void }[]} */
  const queue = [];
  /** @type {Map<string, Set<{ def: EventDefinition, fn: Function }>>} */
  const listeners = new Map();
  const report = (e) => { try { onError?.(e); } catch { /* the reporter's own trouble is not ours */ } };

  function hello(again = false) {
    if (again) {
      token = null;
      // the server no longer knows this browser: the stream it holds belongs to who it was. Open a new one
      if (source) { source.close(); source = null; queueMicrotask(listen); }
    }
    token ??= (async () => {
      const r = await doFetch(url + '/hello', { credentials: 'same-origin', headers: { accept: 'application/json' } });
      if (!r.ok) throw new Error(`[events] the line did not answer (${r.status})`);
      const body = await r.json();
      if (typeof body?.token !== 'string') throw new Error('[events] the line gave no token');
      return { token: body.token, socket: body.socket === true };
    })();
    token.catch(() => { token = null; });
    return token;
  }
  const tokenOf = async (again) => (await hello(again)).token;

  // ── the socket ─────────────────────────────────────────────────────────────

  function socketUrl() {
    const base = typeof location !== 'undefined' ? location.href : 'http://localhost/';
    const u = new URL(url + '/socket', base);
    u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
    return u.href;
  }

  /** Settle what mode the client is in, once /hello has said whether the server offers a socket. */
  async function decide() {
    if (mode !== 'unknown') return mode;
    const h = await hello();
    const Sock = Ws ?? globalThis.WebSocket;
    if (mode === 'unknown') mode = h.socket && typeof Sock === 'function' ? 'waiting' : transport === 'websocket' ? 'none' : 'off';
    return mode;
  }

  function giveUpSocket() {
    if (transport === 'websocket') { mode = 'waiting'; return; }
    mode = 'off';
    // what was on its way goes by POST; the server knows each event by its id and does not handle one twice
    for (const [ref, p] of pending) { pending.delete(ref); queue.unshift(...p.batch); }
    queueMicrotask(flush);
    if (listeners.size) listen();
  }

  function openSocket() {
    if (closed || mode === 'opening' || mode === 'open') return opened ?? Promise.resolve(false);
    const Sock = Ws ?? globalThis.WebSocket;
    mode = 'opening';
    let ready = false;
    opened = new Promise((settle) => {
      tokenOf().then((t) => {
        if (closed) return settle(false);
        const ws = new Sock(socketUrl());
        sock = ws;
        ws.onopen = () => { ws.send(JSON.stringify({ t: 'hello', token: t, tab, last: lastN })); };
        ws.onmessage = (e) => {
          let m;
          try { m = JSON.parse(e.data); } catch { return; }
          if (m?.t === 'ready') {
            ready = true; failures = 0; mode = 'open';
            if (lastN === null && Number.isSafeInteger(m.n)) lastN = m.n;
            settle(true);
            // what was sent and not answered before the last socket closed is sent again: the ids keep it from being handled twice
            for (const [ref, p] of pending) ws.send(JSON.stringify({ t: 'events', ref, events: p.batch.map((b) => b.envelope) }));
            queueMicrotask(flush);
          } else if (m?.t === 'results' && typeof m.ref === 'string') {
            const p = pending.get(m.ref);
            if (!p) return;
            pending.delete(m.ref);
            const by = new Map((Array.isArray(m.results) ? m.results : []).map((x) => [x?.id, x]));
            p.batch.forEach((b) => { const x = by.get(b.envelope.id); b.resolve(x?.ok === true ? { ok: true } : { ok: false, code: typeof x?.code === 'string' ? x.code : 'rejected' }); });
          } else if (m?.t === 'error' && typeof m.ref === 'string') {
            const p = pending.get(m.ref);
            if (p) { pending.delete(m.ref); p.batch.forEach((b) => b.resolve({ ok: false, code: m.error === 'bad_request' ? 'bad_data' : 'rejected' })); }
          } else if (m?.t === 'event') {
            if (Number.isSafeInteger(m.n)) lastN = m.n;
            hear({ data: JSON.stringify({ name: m.name, data: m.data }), lastEventId: String(m.n) });
          }
        };
        const ended = (e) => {
          if (sock !== ws) return;
          sock = null;
          if (!ready) settle(false);
          if (closed) return;
          // refused at the door or by its first message (the cookie or the token is old): greet the line again
          const again = !ready || e?.code === 1008;
          if (!ready) failures++;
          if (transport === 'auto' && failures >= 2) { report(new Error('[events] the socket could not be opened: events go by POST and SSE')); return giveUpSocket(); }
          mode = 'waiting';
          const later = Math.min(30_000, 300 * 2 ** Math.max(0, failures - 1));
          setTimeout(() => {
            if (closed || mode !== 'waiting') return;
            (again ? hello(true) : Promise.resolve()).then(() => { if (listeners.size || pending.size || queue.length) openSocket(); }, report);
          }, later);
        };
        ws.onclose = ended;
        // a socket refused at the handshake: browsers say error, then close; some clients say only error
        ws.onerror = () => { if (!ready && sock === ws) { ended({ code: 1006 }); try { ws.close(); } catch { /* not open */ } } };
      }, (e) => { report(e); settle(false); mode = transport === 'websocket' ? 'waiting' : 'off'; if (mode === 'off') { queueMicrotask(flush); if (listeners.size) listen(); } });
    });
    return opened;
  }

  // ── POST and SSE ───────────────────────────────────────────────────────────

  async function post(batch) {
    let fresh = false;
    for (let attempt = 0; ; attempt++) {
      try {
        const r = await doFetch(url, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json', 'x-clarity-token': await tokenOf(fresh) },
          body: JSON.stringify({ tab, events: batch.map((b) => b.envelope) }),
        });
        fresh = false;
        if (r.status === 403 && attempt < retry.length) { fresh = true; continue; }   // the token is old: ask again, once more
        if (r.status >= 500) throw new Error(`[events] ${r.status}`);
        const body = await r.json().catch(() => null);
        if (!r.ok || !Array.isArray(body?.results)) return batch.map(() => ({ ok: false, code: typeof body?.error === 'string' ? body.error : 'rejected' }));
        const by = new Map(body.results.map((x) => [x?.id, x]));
        return batch.map((b) => { const x = by.get(b.envelope.id); return x?.ok === true ? { ok: true } : { ok: false, code: typeof x?.code === 'string' ? x.code : 'rejected' }; });
      } catch (e) {
        if (closed || attempt >= retry.length) { report(e); return batch.map(() => ({ ok: false, code: 'offline' })); }
        await wait(retry[attempt]);
      }
    }
  }

  async function flush() {
    if (sending) return;
    sending = true;
    try {
      while (queue.length && !closed) {
        let m;
        try { m = await decide(); } catch (e) { report(e); m = transport === 'websocket' ? 'none' : 'off'; if (m === 'off') mode = 'off'; }
        if (m === 'none') { for (const q of queue.splice(0)) q.resolve({ ok: false, code: 'offline' }); break; }
        if (m === 'waiting' || m === 'opening') {
          const ok = await openSocket();
          if (!ok) { if (mode === 'off') continue; await wait(retry[0] ?? 300); if (closed) break; continue; }
        }
        if (mode === 'open' && sock) {
          const batch = queue.splice(0, MAX_BATCH);
          const ref = 'r' + (++refs);
          pending.set(ref, { batch });
          try { sock.send(JSON.stringify({ t: 'events', ref, events: batch.map((b) => b.envelope) })); } catch { /* the socket closes; pending is sent again */ }
          continue;
        }
        const batch = queue.splice(0, MAX_BATCH);
        const results = await post(batch);
        batch.forEach((b, i) => b.resolve(results[i]));
      }
    } finally { sending = false; }
  }

  function emit(def, data = {}) {
    if (!isEvent(def)) throw new TypeError('[events] emit() takes an event made with defineEvent()');
    if (def.from === 'server') throw new TypeError(`[events] ${def.name} is the server's to send (from: 'server')`);
    const c = def.shape.check(data);
    if (!c.ok) { report(new TypeError(`[events] ${def.name}: ${c.why}`)); return Promise.resolve({ ok: false, code: 'bad_data' }); }
    if (!live || closed) return Promise.resolve({ ok: false, code: 'offline' });
    return new Promise((resolve) => {
      queue.push({ envelope: { v: ENVELOPE_VERSION, name: def.name, data: c.value, seq: ++seq, id: hex(9) }, resolve });
      queueMicrotask(flush);     // events sent in the same turn travel in one request
    });
  }

  function hear(message) {
    let m;
    try { m = JSON.parse(message.data); } catch { return; }
    const set = listeners.get(m?.name);
    if (!set) return;
    for (const { def, fn } of [...set]) {
      const c = def.shape.check(m.data ?? {});
      if (!c.ok) { report(new TypeError(`[events] ${def.name} from the server: ${c.why}`)); continue; }
      try { fn(c.value, { name: def.name, n: Number(message.lastEventId) || 0 }); } catch (e) { report(e); }
    }
  }

  function listen() {
    if (closed || !live) return;
    decide().then((m) => {
      if (closed || !listeners.size) return;
      if (m !== 'off') { if (m === 'waiting') openSocket(); return; }
      if (source) return;
      const Es = Source ?? globalThis.EventSource;
      if (typeof Es !== 'function') { report(new Error('[events] this browser has no EventSource: events from the server cannot be heard')); return; }
      source = new Es(url + '/stream?tab=' + tab);
      source.onmessage = hear;
      source.onopen = () => { refused = 0; };
      // a stream that only dropped is opened again by the browser, from the last event it heard. One the
      // server refused (the cookie is gone) stays closed: greet the line again and open a new one, each
      // time after a longer wait so that a server that keeps refusing is not hammered
      source.onerror = () => {
        if (!source || source.readyState !== 2) return;
        source = null;
        setTimeout(() => { if (!closed && listeners.size) hello(true).then(listen, report); }, Math.min(30_000, 500 * 2 ** refused++));
      };
    }, report);
  }

  function on(def, fn) {
    if (!isEvent(def)) throw new TypeError('[events] on() takes an event made with defineEvent()');
    if (def.from === 'browser') throw new TypeError(`[events] ${def.name} is the browser's to send (from: 'browser'): the server hears it, not the page`);
    if (typeof fn !== 'function') throw new TypeError('[events] on() takes a function to call');
    const entry = { def, fn };
    if (!listeners.has(def.name)) listeners.set(def.name, new Set());
    listeners.get(def.name).add(entry);
    listen();
    return () => {
      const set = listeners.get(def.name);
      set?.delete(entry);
      if (set && !set.size) listeners.delete(def.name);
      if (!listeners.size && source) { source.close(); source = null; }
    };
  }

  function close() {
    closed = true;
    source?.close();
    source = null;
    try { sock?.close(1000, 'bye'); } catch { /* closed */ }
    sock = null;
    listeners.clear();
    for (const q of queue.splice(0)) q.resolve({ ok: false, code: 'offline' });
    for (const [ref, p] of pending) { pending.delete(ref); p.batch.forEach((b) => b.resolve({ ok: false, code: 'offline' })); }
  }

  /** How events travel now: 'websocket', 'post+sse', or 'unknown' before the line has answered. */
  const via = () => (mode === 'open' || mode === 'opening' || mode === 'waiting' ? 'websocket' : mode === 'off' ? 'post+sse' : mode === 'none' ? 'none' : 'unknown');

  return { emit, on, close, via };
}

let _client = null;

/**
 * Set how this page reaches the line (another address, your own fetch). Without a call, the first
 * emit() or on() connects to '/_clarity/events' on the page's own server.
 * @param {Parameters<typeof createEventClient>[0]} [options]
 * @returns {EventClient}
 */
export function connectEvents(options = {}) {
  _client?.close();
  _client = createEventClient(options);
  return _client;
}

/** Close the page's connection to the line. */
export function disconnectEvents() {
  _client?.close();
  _client = null;
}

/**
 * Send an event to the server. The promise tells what the server said: `{ ok: true }`, or `{ ok: false, code }`.
 * It does not reject: an event that could not be sent answers `{ ok: false, code: 'offline' }`.
 * @param {EventDefinition} def
 * @param {object} [data]
 * @returns {Promise<EmitResult>}
 */
export function emit(def, data) {
  return (_client ??= createEventClient()).emit(def, data);
}

/**
 * Hear an event the server sends. Returns the function that stops hearing it (return it from onMount).
 * @param {EventDefinition} def
 * @param {(data: any, about: { name: string, n: number }) => void} fn
 * @returns {() => void}
 */
export function on(def, fn) {
  return (_client ??= createEventClient()).on(def, fn);
}
