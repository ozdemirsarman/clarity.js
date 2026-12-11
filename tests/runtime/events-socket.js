/**
 * 1.19: the event line over WebSocket. The protocol written for Node's upgrade (frames, masks, control
 * frames, the closing codes); a real server with a real WebSocket client: the same door as a request (origin,
 * the signed cookie, the token in the first message), the same gate and the same log for what travels on it,
 * events down the socket and what a closed socket missed; and the page's client, which takes a socket when
 * the line offers one and goes back to POST and SSE when it cannot be had.
 */

import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, SRC } from './harness.js';

export const tests = [];
// these tests use Node's own WebSocket client and event targets, which need Node's Event: the suite's DOM puts
// jsdom's in its place while it runs, so each test here puts Node's back for its own length
const NodeEvent = globalThis.Event;
const t = (name, fn) => tests.push({ name, fn: async () => { const dom = globalThis.Event; globalThis.Event = NodeEvent; try { return await fn(); } finally { globalThis.Event = dom; } } });
const E = await import(pathToFileURL(path.join(SRC, 'events.js')).href);
const S = await import(pathToFileURL(path.join(SRC, 'events-server.js')).href);
const W = await import(pathToFileURL(path.join(SRC, 'events-socket.js')).href);
const { defineEvent, text, int, number, optional } = E;
const NodeWebSocket = globalThis.WebSocket;     // Node's own client (undici); the page's tests below give it headers
// Node 20 has no WebSocket client of its own (Node 22 brought it): the tests that dial a socket from Node are
// left out there and say so once; the protocol (WS1) and the Web's kind of socket (WS7) run on every Node,
// and the page's own socket is dialled by the real browser run (tests/e2e) on all of them
const dial = (name, fn) => t(name, async () => { if (NodeWebSocket) return fn(); });
if (!NodeWebSocket) console.log(`  note: Node ${process.versions.node} has no WebSocket client, so WS2–WS6 (which dial a socket from Node) are left out here`);

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 3000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) throw new Error('timed out'); await tick(10); } };

const addToCart = defineEvent('cart/add', { data: { productId: text({ max: 40 }), quantity: int({ min: 1, max: 20 }) }, needs: 'session' });
const cartChanged = defineEvent('cart/changed', { from: 'server', data: { count: int({ min: 0 }), total: number({ min: 0 }) } });
const ping = defineEvent('ping', { data: { note: optional(text({ max: 20 })) } });

t('WS1: the protocol: the handshake key of the RFC; frames read whole, in pieces and byte by byte; a ping is answered; each broken rule closes with its own code', () => {
  assertEqual(W.acceptKey('dGhlIHNhbXBsZSBub25jZQ=='), 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=', 'the example of RFC 6455');
  const read = (bytes, max = 1000) => {
    const got = { messages: [], pings: [], fail: null, close: null };
    const r = W.createFrameReader({ maxMessage: max }, { message: (m) => got.messages.push(m), ping: (p) => got.pings.push(p.toString()), pong: () => {}, close: (c) => { got.close = c; }, fail: (c, why) => { got.fail = [c, why]; } });
    r.push(Buffer.isBuffer(bytes) ? bytes : Buffer.concat(bytes));
    return got;
  };
  assertEqual(read(W.clientFrame(1, 'héllo')).messages.join(), 'héllo');
  const two = Buffer.concat([W.clientFrame(1, 'a'), W.clientFrame(9, 'p'), W.clientFrame(1, 'b'.repeat(300))]);
  const g = read(two);
  assertEqual(g.messages.length, 2);
  assertEqual(g.messages[1].length, 300, 'a 16-bit length');
  assertEqual(g.pings.join(), 'p');
  // byte by byte
  const one = { messages: [] };
  const r = W.createFrameReader({ maxMessage: 1000 }, { message: (m) => one.messages.push(m), ping() {}, pong() {}, close() {}, fail() { throw new Error('should not fail'); } });
  for (const b of two) r.push(Buffer.from([b]));
  assertEqual(one.messages.length, 2);
  // a message in three frames, with a ping between two of them (control frames may come in the middle)
  const parts = read([W.clientFrame(1, 'one ', { fin: false }), W.clientFrame(9, 'x'), W.clientFrame(0, 'two ', { fin: false }), W.clientFrame(0, 'three')]);
  assertEqual(parts.messages.join(), 'one two three');
  assertEqual(read(W.clientFrame(8, Buffer.from([0x03, 0xe8]))).close, 1000);
  const broken = [
    [W.clientFrame(1, 'x', { mask: false }), 1002, /masked/],
    [W.clientFrame(1, 'x', { rsv: 4 }), 1002, /reserved/],
    [W.clientFrame(2, 'x'), 1003, /text/],
    [W.clientFrame(1, 'x'.repeat(1001)), 1009, /large/],
    [W.clientFrame(1, Buffer.from([0xff, 0xfe])), 1007, /UTF-8/],
    [W.clientFrame(9, 'x'.repeat(126)), 1002, /control/],
    [W.clientFrame(9, 'x', { fin: false }), 1002, /control/],
    [W.clientFrame(0, 'x'), 1002, /continuation/],
    [Buffer.concat([W.clientFrame(1, 'a', { fin: false }), W.clientFrame(1, 'b')]), 1002, /new message/],
    [W.clientFrame(5, 'x'), 1002, /opcode/],
    [W.clientFrame(8, Buffer.from([0x03])), 1002, /one byte/],
    [Buffer.concat([W.clientFrame(1, 'a'.repeat(600), { fin: false }), W.clientFrame(0, 'b'.repeat(600))]), 1009, /large/],
  ];
  for (const [bytes, code, why] of broken) {
    const x = read(bytes);
    assert(x.fail && x.fail[0] === code && why.test(x.fail[1]), `${why}: ${JSON.stringify(x.fail)}`);
  }
  // a header that claims a length of 2^62: refused at once, before anything waits for the bytes
  const huge = Buffer.from([0x81, 0xff, 0x40, 0, 0, 0, 0, 0, 0, 0]);
  assertEqual(read(huge).fail?.[0], 1009);
});

/** A Node server for the line: the line's fetch for requests, attachEventSocket() for upgrades. */
async function serve(line, { attach = true } = {}) {
  const server = http.createServer(async (req, res) => {
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(', ') : String(v));
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const r = await line.fetch(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body: req.method === 'GET' ? undefined : body }), { req });
    res.statusCode = r.status;
    r.headers.forEach((v, k) => res.setHeader(k, v));
    if (!r.body) return res.end();
    const reader = r.body.getReader();
    req.on('close', () => reader.cancel().catch(() => {}));
    for (;;) { const { done, value } = await reader.read().catch(() => ({ done: true })); if (done) break; res.write(value); }
    res.end();
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const detach = attach ? W.attachEventSocket(server, line) : () => {};
  const base = `http://127.0.0.1:${server.address().port}`;
  return { server, base, close: () => { detach(); server.closeAllConnections?.(); server.close(); } };
}

/** A visitor: a cookie jar, a greeting, and sockets opened with that cookie and the page's origin. */
function visitor(base, { user = null, origin = base } = {}) {
  let cookie = '';
  const v = {
    get cookie() { return cookie; },
    async hello() {
      const r = await fetch(base + '/_clarity/events/hello', { headers: { ...(cookie ? { cookie } : {}), ...(user ? { 'x-test-user': user } : {}) } });
      const set = r.headers.get('set-cookie');
      if (set) cookie = set.split(';')[0];
      return r.json();
    },
    /** A raw socket: messages it heard, and how it closed. */
    open(more = {}) {
      const headers = { ...(cookie ? { cookie } : {}), ...(origin ? { origin } : {}), ...(user ? { 'x-test-user': user } : {}), ...more };
      const ws = new NodeWebSocket(base.replace('http', 'ws') + '/_clarity/events/socket', { headers });
      const got = { ws, heard: [], closed: null, opened: false, refused: false };
      ws.onopen = () => { got.opened = true; };
      ws.onmessage = (e) => got.heard.push(JSON.parse(e.data));
      ws.onclose = (e) => { got.closed = e.code; };
      ws.onerror = () => { if (!got.opened) got.refused = true; };     // refused at the handshake (a browser then closes with 1006)
      got.ready = () => until(() => got.opened || got.closed !== null || got.refused);
      got.next = (pred) => until(() => got.heard.find(pred));
      return got;
    },
  };
  return v;
}

function lineFor(more = {}) {
  return S.createEventLine({ secret: 'socket-secret', session: (req) => { const u = req.headers.get('x-test-user'); return u ? { userId: u, roles: [] } : null; }, onError: () => {}, ...more });
}

dial('WS2: a socket comes in by the door a request comes in by: no origin, another origin, no cookie or a changed one is refused before the handshake; the first message must say the token', async () => {
  const line = lineFor();
  const before = await (async () => { const s0 = await serve(line, { attach: false }); const h = await visitor(s0.base).hello(); s0.close(); return h; })();
  assertEqual(before.socket, false, 'a line with nothing that takes upgrades offers no socket');
  const srv = await serve(line);
  try {
    const ada = visitor(srv.base, { user: 'ada' });
    const hello = await ada.hello();
    assertEqual(hello.socket, true, 'once attached, the line offers one');
    const refusedWith = async (v, more) => { const s = v.open(more); await s.ready(); return s.opened ? 'opened' : 'refused'; };
    assertEqual(await refusedWith(visitor(srv.base, { user: 'ada' })), 'refused', 'no cookie: refused at the door (401), the socket never opens');
    assertEqual(await refusedWith(ada, { origin: 'http://evil.test' }), 'refused', 'another site\'s page, with the visitor\'s cookie: refused');
    assertEqual(await refusedWith(ada, { cookie: ada.cookie.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a')) }), 'refused', 'a cookie someone changed: refused');
    const noOrigin = visitor(srv.base, { user: 'ada', origin: null });
    await noOrigin.hello();
    assertEqual(await refusedWith(noOrigin), 'refused', 'no origin at all: refused (a browser always says one)');
    // the door's refusals are in the log
    assert(line.log.recent(20).filter((r) => r.transport === 'ws' && r.outcome === 'rejected').length >= 4);

    const s = ada.open();
    await s.ready();
    assert(s.opened);
    s.ws.send(JSON.stringify({ t: 'hello', token: 'not-the-token', tab: 'tab12345' }));
    await until(() => s.closed !== null);
    assertEqual(s.closed, 1008, 'a wrong token in the first message closes it');
    const s2 = ada.open();
    await s2.ready();
    s2.ws.send(JSON.stringify({ t: 'events', ref: 'r1', events: [] }));
    await until(() => s2.closed !== null);
    assertEqual(s2.closed, 1008, 'anything before the greeting closes it');
  } finally { srv.close(); line.close(); }
});

dial('WS3: on the socket the same gate answers with the same codes, a handler\'s emit comes down the same socket, garbage is answered with a short code, and the log says ws', async () => {
  const line = lineFor();
  line.on(addToCart, (e, ctx) => { if (e.data.productId === 'gone') return ctx.reject('out_of_stock'); ctx.emit(cartChanged, { count: e.data.quantity, total: 9.5 }); });
  line.on(ping, () => {});
  const srv = await serve(line);
  try {
    const ada = visitor(srv.base, { user: 'ada' });
    const { token } = await ada.hello();
    const s = ada.open();
    await s.ready();
    s.ws.send(JSON.stringify({ t: 'hello', token, tab: 'tabAAAA1' }));
    await s.next((m) => m.t === 'ready');
    const env = (name, data, seq, id) => ({ v: 1, name, data, seq, id });
    s.ws.send(JSON.stringify({ t: 'events', ref: 'r1', events: [env('cart/add', { productId: 'p-1', quantity: 2 }, 1, 'idA00001'), env('cart/add', { productId: 'gone', quantity: 1 }, 2, 'idA00002'), env('nope', {}, 3, 'idA00003'), env('ping', { note: 5 }, 4, 'idA00004')] }));
    const res = await s.next((m) => m.t === 'results' && m.ref === 'r1');
    assertEqual(JSON.stringify(res.results.map((x) => x.ok || x.code)), JSON.stringify([true, 'out_of_stock', 'unknown_event', 'bad_data']));
    const down = await s.next((m) => m.t === 'event');
    assertEqual(JSON.stringify([down.name, down.data, down.n]), JSON.stringify(['cart/changed', { count: 2, total: 9.5 }, 1]));
    // the same id again is answered the same way, a lower number is replayed
    s.ws.send(JSON.stringify({ t: 'events', ref: 'r2', events: [env('cart/add', { productId: 'p-1', quantity: 2 }, 1, 'idA00001'), env('ping', {}, 1, 'idA00005')] }));
    const again = await s.next((m) => m.t === 'results' && m.ref === 'r2');
    assertEqual(JSON.stringify(again.results.map((x) => x.ok || x.code)), JSON.stringify([true, 'replayed']));
    // garbage: answered, never thrown
    for (const junk of ['not json', '[]', '5', JSON.stringify({ t: 'what' }), JSON.stringify({ t: 'events', ref: 'r3', events: 'x' }), JSON.stringify({ t: 'events', ref: 'r4', events: [], admin: true })]) s.ws.send(junk);
    await until(() => s.heard.filter((m) => m.t === 'error').length === 6);
    assert(s.heard.filter((m) => m.t === 'error').every((m) => m.error === 'bad_request'));
    const log = line.log.recent(30);
    assert(log.some((r) => r.transport === 'ws' && r.outcome === 'accepted' && r.name === 'cart/add'), 'the log says the event came by socket');
    assert(log.some((r) => r.transport === 'ws' && r.code === 'out_of_stock'));
    // a binary message and a message larger than the line allows close the socket
    s.ws.send(new Uint8Array([1, 2, 3]));
    await until(() => s.closed !== null);
    assertEqual(s.closed, 1003);
    const s2 = ada.open();
    await s2.ready();
    s2.ws.send(JSON.stringify({ t: 'hello', token, tab: 'tabAAAA2' }));
    await s2.next((m) => m.t === 'ready');
    s2.ws.send('x'.repeat(16 * 16 * 1024 + 2048));
    await until(() => s2.closed !== null);
    assertEqual(s2.closed, 1009);
  } finally { srv.close(); line.close(); }
});

dial('WS4: events to a visitor reach their socket and their SSE stream alike; a socket that opens again with the last number it heard is sent what it missed', async () => {
  const line = lineFor();
  const srv = await serve(line);
  try {
    const ada = visitor(srv.base, { user: 'ada' });
    const { token } = await ada.hello();
    const s = ada.open();
    await s.ready();
    s.ws.send(JSON.stringify({ t: 'hello', token, tab: 'tabBBBB1' }));
    await s.next((m) => m.t === 'ready');
    assertEqual(line.emit(cartChanged, { count: 1, total: 1 }, { user: 'ada' }), 1);
    const first = await s.next((m) => m.t === 'event');
    s.ws.close(1000);
    await until(() => s.closed !== null);
    line.emit(cartChanged, { count: 2, total: 2 }, { user: 'ada' });
    line.emit(cartChanged, { count: 3, total: 3 }, { user: 'ada' });
    const back = ada.open();
    await back.ready();
    back.ws.send(JSON.stringify({ t: 'hello', token, tab: 'tabBBBB1', last: first.n }));
    await until(() => back.heard.filter((m) => m.t === 'event').length === 2);
    assertEqual(back.heard.filter((m) => m.t === 'event').map((m) => m.data.count).join(), '2,3', 'what it missed, in order');
    assertEqual(line.stats().streams, 1);
    back.ws.close(1000);
    await until(() => line.stats().streams === 0);
  } finally { srv.close(); line.close(); }
});

/** The page's client, with Node's fetch and WebSocket carrying the visitor's cookie and the page's origin. */
function pageClient(base, { user = 'ada', origin = base, transport = 'auto', onError = () => {} } = {}) {
  let cookie = '';
  const fetchFn = async (url, init = {}) => {
    const r = await fetch(url, { ...init, headers: { ...(init.headers ?? {}), ...(cookie ? { cookie } : {}), 'x-test-user': user, origin } });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return r;
  };
  class PageSocket extends NodeWebSocket { constructor(u) { super(u, { headers: { cookie, origin, 'x-test-user': user } }); } }
  return E.createEventClient({ url: base + '/_clarity/events', fetch: fetchFn, WebSocket: PageSocket, transport, retry: [5, 5], onError });
}

dial('WS5: the page\'s client takes the socket the line offers: emit() answers what the gate said, on() hears the server, both on one socket; when the socket closes it opens again and nothing is lost', async () => {
  const line = lineFor();
  line.on(addToCart, (e, ctx) => { if (e.data.productId === 'gone') return ctx.reject('out_of_stock'); ctx.emit(cartChanged, { count: e.data.quantity, total: 3 }); });
  line.on(ping, () => {});
  const srv = await serve(line);
  const client = pageClient(srv.base);
  try {
    const heard = [];
    client.on(cartChanged, (d) => heard.push(d.count));
    const [a, b] = await Promise.all([client.emit(addToCart, { productId: 'p-1', quantity: 4 }), client.emit(addToCart, { productId: 'gone', quantity: 1 })]);
    assertEqual(JSON.stringify([a, b]), JSON.stringify([{ ok: true }, { ok: false, code: 'out_of_stock' }]));
    assertEqual(client.via(), 'websocket');
    await until(() => heard.length === 1);
    assertEqual(heard.join(), '4');
    assert(line.log.recent(10).filter((r) => r.name === 'cart/add').every((r) => r.transport === 'ws'), 'they came by socket, not POST');
    // the server lets the browser go (it signed out): the client greets the line again and carries on
    line.disconnect({ user: 'ada' });
    await tick(50);
    line.emit(cartChanged, { count: 7, total: 1 }, 'all');
    assertEqual(JSON.stringify(await client.emit(ping)), JSON.stringify({ ok: true }), 'an event sent while the socket was down arrives once it is open again');
    await until(() => heard.includes(7) || line.stats().streams === 1);
    line.emit(cartChanged, { count: 8, total: 1 }, 'all');
    await until(() => heard.includes(8));
  } finally { client.close(); srv.close(); line.close(); }
});

dial('WS6: where the socket cannot be had the client goes by POST and SSE: a line that offers none, and a socket refused at the door twice — the events still arrive', async () => {
  const line = lineFor();
  line.on(ping, () => {});
  const plain = await serve(line, { attach: false });
  const c1 = pageClient(plain.base);
  try {
    assertEqual(JSON.stringify(await c1.emit(ping)), JSON.stringify({ ok: true }));
    assertEqual(c1.via(), 'post+sse');
  } finally { c1.close(); plain.close(); }
  // the line offers a socket, but this page's socket is refused (its origin is not the page's): it falls back
  const srv = await serve(line);
  const errors = [];
  const c2 = pageClient(srv.base, { onError: (e) => errors.push(e) });
  // POST takes the page's own origin; the socket alone is sent from elsewhere
  const Bad = class extends NodeWebSocket { constructor(u) { super(u, { headers: { origin: 'http://evil.test' } }); } };
  const c3 = E.createEventClient({ url: srv.base + '/_clarity/events', fetch: async (u, i = {}) => { const r = await fetch(u, { ...i, headers: { ...(i.headers ?? {}), origin: srv.base, ...(c3cookie ? { cookie: c3cookie } : {}) } }); const set = r.headers.get('set-cookie'); if (set) c3cookie = set.split(';')[0]; return r; }, WebSocket: Bad, retry: [5, 5], onError: (e) => errors.push(e) });
  let c3cookie = '';
  try {
    assertEqual(JSON.stringify(await c3.emit(ping)), JSON.stringify({ ok: true }), 'the event arrived all the same');
    assertEqual(c3.via(), 'post+sse');
    assert(errors.some((e) => /socket could not be opened/.test(e.message)), 'and the app was told why');
    // transport: 'websocket' never falls back
    const strict = E.createEventClient({ url: plain.base + '/_clarity/events', fetch: async () => new Response(JSON.stringify({ v: 1, token: 't', socket: false }), { headers: { 'content-type': 'application/json' } }), transport: 'websocket', retry: [1] });
    assertEqual((await strict.emit(ping)).code, 'offline', 'a line with no socket, and a client that takes only a socket: offline');
    strict.close();
  } finally { c2.close(); c3.close(); srv.close(); line.close(); }
});

t('WS7: on Deno and Cloudflare the line upgrades in its own fetch(): a socket of the Web\'s kind is wired to the same gate', async () => {
  const line = lineFor();
  line.on(ping, () => {});
  // Cloudflare's WebSocketPair, as a pair of event targets
  class FakeSocket extends EventTarget {
    constructor() { super(); this.sent = []; this.bufferedAmount = 0; this.closedWith = null; }
    accept() { this.accepted = true; }
    send(t) { this.sent.push(JSON.parse(t)); }
    close(code) { this.closedWith = code; this.dispatchEvent(new Event('close')); }
    deliver(data) { const e = new Event('message'); e.data = data; this.dispatchEvent(e); }
  }
  let server = null;
  globalThis.WebSocketPair = function () { server = new FakeSocket(); return { 0: new FakeSocket(), 1: server }; };
  try {
    const helloR = await line.fetch(new Request('http://app.test/_clarity/events/hello'));
    const cookie = helloR.headers.get('set-cookie').split(';')[0];
    const { token, socket } = await helloR.json();
    assertEqual(socket, true, 'where the runtime can upgrade, the line offers a socket by itself');
    const noUp = await line.fetch(new Request('http://app.test/_clarity/events/socket', { headers: { cookie, origin: 'http://app.test' } }));
    assertEqual(noUp.status, 426);
    let r;
    try { r = await line.fetch(new Request('http://app.test/_clarity/events/socket', { headers: { cookie, origin: 'http://app.test', upgrade: 'websocket' } })); }
    catch (e) { if (!/status/.test(e.message)) throw e; r = null; }     // Node's Response refuses status 101; Cloudflare's takes it
    assert(server && server.accepted, 'the server side of the pair was accepted');
    server.deliver(JSON.stringify({ t: 'hello', token, tab: 'tabCCCC1' }));
    await until(() => server.sent.some((m) => m.t === 'ready'));
    server.deliver(JSON.stringify({ t: 'events', ref: 'r1', events: [{ v: 1, name: 'ping', data: {}, seq: 1, id: 'idC00001' }] }));
    await until(() => server.sent.some((m) => m.t === 'results'));
    assertEqual(server.sent.find((m) => m.t === 'results').results[0].ok, true);
    const evil = await line.fetch(new Request('http://app.test/_clarity/events/socket', { headers: { cookie, origin: 'http://evil.test', upgrade: 'websocket' } }));
    assertEqual(evil.status, 403, 'the door is the same');
    void r;
  } finally { delete globalThis.WebSocketPair; line.close(); }
});
