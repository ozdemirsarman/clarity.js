/**
 * 1.21: where the log goes. Syslog in the format of RFC 5424, over UDP and over TCP with its octet counting, with
 * what could not be sent kept a little and the drops counted; a signed notice to a firewall when a rule blocks an
 * address and when the block is lifted, and the firewall's side that checks signature, time and replay; and the
 * log, live, for the Events tab of the developer tools — shown only to whom the line says.
 */

import dgram from 'node:dgram';
import net from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, assertThrows, SRC, flush } from './harness.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const E = await import(pathToFileURL(path.join(SRC, 'events.js')).href);
const S = await import(pathToFileURL(path.join(SRC, 'events-server.js')).href);
const K = await import(pathToFileURL(path.join(SRC, 'events-sinks.js')).href);
const D = await import(pathToFileURL(path.join(SRC, 'devtools.js')).href);
const { defineEvent, text, int } = E;

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 4000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) throw new Error('timed out'); await tick(10); } };
const ORIGIN = 'http://app.test';
const BASE = '/_clarity/events';
const addToCart = defineEvent('cart/add', { data: { productId: text({ max: 40 }), quantity: int({ min: 1, max: 9 }) } });

function lineWith(more = {}) {
  return S.createEventLine({ secret: 'sinks-secret', onError: () => {}, address: (req) => req.headers.get('x-ip'), session: (req) => (req.headers.get('x-user') ? { userId: req.headers.get('x-user'), roles: (req.headers.get('x-roles') ?? '').split(',') } : null), rate: { connection: { max: 1e6, per: '10s' }, address: { max: 1e6, per: '10s' } }, ...more });
}
async function sender(line, ip = '10.0.0.7', user = 'ada') {
  const h = { origin: ORIGIN, 'x-ip': ip, 'x-user': user };
  const hello = await line.fetch(new Request(ORIGIN + BASE + '/hello', { headers: h }));
  const cookie = hello.headers.get('set-cookie').split(';')[0];
  const { token } = await hello.json();
  let seq = 0;
  return async (name, data) => {
    const r = await line.fetch(new Request(ORIGIN + BASE, { method: 'POST', headers: { ...h, cookie, 'content-type': 'application/json', 'x-clarity-token': token }, body: JSON.stringify({ tab: 'tabSINK01', events: [{ v: 1, name, data, seq: ++seq, id: 'idS' + String(seq).padStart(6, '0') }] }) }));
    const b = await r.json();
    return b.results ? (b.results[0].ok ? 'ok' : b.results[0].code) : b.error;
  };
}

t('SK1: a line of the log in the syslog format of RFC 5424: priority from facility and severity, structured data escaped, one line of text', () => {
  const line = { at: '2026-12-09T03:04:05.000Z', outcome: 'accepted', code: null, name: 'cart/add', stage: 'handler', user: 'a"d]a\\', ip: '10.0.0.1', transport: 'ws', trace: 'ab'.repeat(16), hash: 'cd'.repeat(32) };
  const m = K.formatSyslog(line, { hostname: 'shop-1', procid: 42 });
  assert(m.startsWith('<134>1 2026-12-09T03:04:05.000Z shop-1 clarity 42 event [clarity@32473 '), m);
  assert(m.includes('user="a\\"d\\]a\\\\"'), 'quote, bracket and backslash are escaped: ' + m);
  assert(m.endsWith('] accepted cart/add'));
  assertEqual(K.formatSyslog({ ...line, outcome: 'rejected', code: 'blocked', stage: 'rules' }).slice(0, 5), '<132>', 'a block is a warning');
  assertEqual(K.formatSyslog({ ...line, outcome: 'sent' }).slice(0, 5), '<135>', 'what the server sent is debug');
  const hold = K.formatSyslog({ kind: 'hold', what: 'block', by: 'ip', who: '203.0.113.9', until: '2026-12-09T03:19:05.000Z', rule: 'broken-burst', at: line.at }, { facility: 4, hostname: 'h', procid: 1 });
  assert(hold.startsWith('<36>1 ') && hold.includes(' hold [clarity@32473 what="block" by="ip" who="203.0.113.9"') && hold.endsWith('block ip:203.0.113.9 by rule broken-burst'), hold);
  const notice = K.formatSyslog({ kind: 'notice', rule: 'x', note: 'two\nlines', at: line.at }, { hostname: 'h', procid: 1 });
  assert(notice.endsWith('notice x: two lines'), 'no line break inside a message: ' + notice);
});

t('SK2: to a syslog over UDP and over TCP; while it is down, lines wait, the oldest past the limit are dropped and counted, and it is said when it is back', async () => {
  // UDP
  const udp = dgram.createSocket('udp4');
  const got = [];
  udp.on('message', (m) => got.push(m.toString()));
  await new Promise((ok) => udp.bind(0, '127.0.0.1', ok));
  const line = lineWith({ sinks: [K.syslogSink({ host: '127.0.0.1', port: udp.address().port, protocol: 'udp', hostname: 'shop-1' })] });
  line.on(addToCart, () => {});
  const send = await sender(line);
  assertEqual(await send('cart/add', { productId: 'p', quantity: 1 }), 'ok');
  assertEqual(await send('cart/add', { productId: 'p', quantity: 99 }), 'bad_data');
  await until(() => got.length >= 2);
  assert(got.some((m) => m.startsWith('<134>1 ') && m.includes('outcome="accepted"') && m.endsWith('accepted cart/add')));
  assert(got.some((m) => m.startsWith('<132>1 ') && m.includes('code="bad_data"')));
  udp.close(); line.close();
  // TCP: octet counting, and a server that is not there at first
  const port = await new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  const sink = K.syslogSink({ host: '127.0.0.1', port, protocol: 'tcp', queue: 3 });
  for (let i = 1; i <= 5; i++) sink.write({ at: new Date().toISOString(), outcome: 'accepted', name: 'n' + i, stage: 'handler' });
  await tick(300);
  assertEqual(sink.stats().waiting, 3, 'the server is down: the last three wait');
  assertEqual(sink.stats().dropped, 2, 'and two are dropped, counted');
  const frames = [];
  const server = net.createServer((c) => {
    let buf = '';
    c.on('data', (d) => { buf += d; for (;;) { const sp = buf.indexOf(' '); if (sp < 0) break; const n = Number(buf.slice(0, sp)); if (buf.length < sp + 1 + n) break; frames.push(buf.slice(sp + 1, sp + 1 + n)); buf = buf.slice(sp + 1 + n); } });
  });
  await new Promise((ok) => server.listen(port, '127.0.0.1', ok));
  await until(() => frames.length >= 4, 6000);
  assert(frames[0].includes('2 line(s) were dropped'), 'first it says what was lost: ' + frames[0]);
  assertEqual(frames.slice(1).map((f) => f.split(' ').at(-1)).join(), 'n3,n4,n5', 'then the lines that waited, in order');
  assertEqual(sink.stats().waiting, 0);
  await sink.close();
  server.close();
});

t('SK3: a firewall is told, with a signed notice, when a rule blocks an address and when it is lifted; its side refuses a changed notice, an old one and one sent twice', async () => {
  const key = 'a-key-of-sixteen-characters';
  const blocked = [], lifted = [];
  const receiver = K.firewallReceiver({ key, onBlock: (n) => blocked.push(n), onLift: (n) => lifted.push(n) });
  const posts = [];
  const sink = K.firewallSink({ url: 'https://fw.test/clarity', key, from: 'shop-1', fetch: async (url, init) => { posts.push(init); return receiver(new Request(url, init)); } });
  const line = lineWith({ sinks: [sink], rules: [{ id: 'broken-burst', when: { code: 'bad_data', count: { over: 2, per: '1m', by: 'ip' } }, then: 'block', for: '15m', note: 'broken envelopes' }] });
  line.on(addToCart, () => {});
  const send = await sender(line, '203.0.113.9');
  for (let i = 0; i < 3; i++) await send('cart/add', { productId: 'p', quantity: 0 });
  assertEqual(await send('cart/add', { productId: 'p', quantity: 1 }), 'blocked');
  await until(() => blocked.length === 1);
  assertEqual(blocked[0].ip, '203.0.113.9');
  assertEqual(blocked[0].rule, 'broken-burst');
  assertEqual(blocked[0].from, 'shop-1');
  assert(!('data' in blocked[0]) && !blocked[0].productId, 'no event data in a notice');
  await send('cart/add', { productId: 'p', quantity: 0 });
  await tick(20);
  assertEqual(blocked.length, 1, 'a block that keeps holding is told once');
  line.rules.lift({ ip: '203.0.113.9' });
  await until(() => lifted.length === 1);
  assertEqual(lifted[0].ip, '203.0.113.9');
  // the firewall's side
  const sent = posts[0];
  const again = await receiver(new Request('https://fw.test/clarity', { method: 'POST', headers: sent.headers, body: sent.body }));
  assertEqual(again.status, 409, 'the same notice twice is refused');
  const changed = await receiver(new Request('https://fw.test/clarity', { method: 'POST', headers: sent.headers, body: sent.body.replace('203.0.113.9', '198.51.100.1') }));
  assertEqual(changed.status, 403, 'a notice changed on the way is refused');
  const old = JSON.stringify({ v: 1, kind: 'block', ip: '198.51.100.2' });
  const late = await receiver(new Request('https://fw.test/clarity', { method: 'POST', headers: { 'x-clarity-signature': K.signNotice(old, key, Date.now() - 3_600_000) }, body: old }));
  assertEqual(late.status, 403, 'an hour-old notice is refused');
  const wrongKey = await receiver(new Request('https://fw.test/clarity', { method: 'POST', headers: { 'x-clarity-signature': K.signNotice(old, 'another-key-of-16chars') }, body: old }));
  assertEqual(wrongKey.status, 403);
  assertEqual(blocked.length, 1, 'nothing refused reached onBlock');
  await assertThrows(() => K.firewallSink({ url: 'x', key: 'short' }), /16 characters/);
  line.close();
});

t('SK4: the log, live, for the developer tools: only when the line says so, only to this machine or to whom `allow` says; the chain\'s state first, then each line', async () => {
  const read = async (r, n = 3) => { const reader = r.body.getReader(); let out = ''; for (let i = 0; i < 20 && (out.match(/\n\n/g) ?? []).length < n; i++) { const { value, done } = await Promise.race([reader.read(), tick(500).then(() => ({ done: true }))]); if (done) break; out += new TextDecoder().decode(value); } reader.cancel(); return out; };
  const off = lineWith();
  assertEqual((await off.fetch(new Request(ORIGIN + BASE + '/log', { headers: { 'x-ip': '127.0.0.1' } }))).status, 404, 'off unless set');
  const line = lineWith({ devtools: true });
  line.on(addToCart, () => {});
  const send = await sender(line);
  await send('cart/add', { productId: 'p', quantity: 1 });
  assertEqual((await line.fetch(new Request(ORIGIN + BASE + '/log', { headers: { 'x-ip': '10.0.0.7' } }))).status, 403, 'not to another machine');
  assertEqual((await line.fetch(new Request(ORIGIN + BASE + '/log', { headers: { 'x-ip': '127.0.0.1', origin: 'http://evil.test' } }))).status, 403, 'not to another site\'s page');
  const r = await line.fetch(new Request(ORIGIN + BASE + '/log', { headers: { 'x-ip': '127.0.0.1' } }));
  assertEqual(r.headers.get('content-type'), 'text/event-stream; charset=utf-8');
  const text = await read(r);
  assert(/^event: state\ndata: \{"head":"[0-9a-f]{64}","chain":\{"ok":true,"lines":\d+\}/.test(text), text.slice(0, 200));
  assert(text.includes('event: line\ndata: {') && text.includes('"name":"cart/add"'));
  const admins = lineWith({ devtools: { allow: (session) => (session?.roles ?? []).includes('admin') } });
  assertEqual((await admins.fetch(new Request(ORIGIN + BASE + '/log', { headers: { 'x-ip': '10.0.0.7', 'x-user': 'bob' } }))).status, 403);
  assertEqual((await admins.fetch(new Request(ORIGIN + BASE + '/log', { headers: { 'x-ip': '10.0.0.7', 'x-user': 'ada', 'x-roles': 'admin' } }))).status, 200, 'to an admin, from anywhere');
  off.close(); line.close(); admins.close();
});

t('SK5: the Events tab: it opens the feed when it is shown and closes it when it is left; lines appear newest first, grouped by request; a server that does not show its log is told how', async () => {
  const made = [];
  class FakeSource {
    constructor(url) { this.url = url; this.readyState = 0; this.listeners = {}; this.closed = false; made.push(this); }
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
    emit(type, value) { for (const fn of this.listeners[type] ?? []) fn({ data: JSON.stringify(value) }); }
    close() { this.closed = true; this.readyState = 2; }
  }
  const had = globalThis.EventSource;
  globalThis.EventSource = FakeSource;
  const tools = D.initDevtools({ open: true });
  try {
    const host = document.querySelector('[data-clarity-devtools]');
    const root = host.shadowRoot ?? host;
    root.querySelector('[data-tab="events"]').click();
    assertEqual(made.length, 1);
    assertEqual(made[0].url, '/_clarity/events/log');
    assert(root.querySelector('.content').textContent.includes('Asking the server for its log'));
    made[0].emit('state', { head: 'h', chain: { ok: true, lines: 3 }, mode: 'watch', rules: [{ id: 'r1' }], held: [{ what: 'block', who: 'ip:203.0.113.9', until: '2026-12-09T03:19:05.000Z', rule: 'broken-burst' }], streams: 2 });
    made[0].emit('line', { at: '2026-12-09T03:04:05.000Z', outcome: 'accepted', name: 'cart/add', user: 'ada', transport: 'ws', stage: 'handler', trace: 'aa'.repeat(16) });
    made[0].emit('line', { at: '2026-12-09T03:04:05.100Z', outcome: 'sent', name: 'cart/changed', stage: 'server', trace: 'aa'.repeat(16) });
    made[0].emit('line', { at: '2026-12-09T03:04:06.000Z', outcome: 'rejected', code: 'bad_data', name: 'cart/add', stage: 'gate', trace: 'bb'.repeat(16), rules: [{ id: 'broken-burst', then: 'block', enforced: false }] });
    await tick(200); await flush();
    const text = root.querySelector('.content').textContent;
    assert(text.includes('holds (3 lines)') && text.includes('1, watching only') && text.includes('block ip:203.0.113.9 until 03:19:05 (rule broken-burst)'), text.slice(0, 300));
    const rows = [...root.querySelectorAll('.content li.ev')].map((li) => li.textContent);
    assertEqual(rows.length, 3);
    assert(rows[0].includes('rejected · bad_data') && rows[0].includes('rules broken-burst?'), 'newest first, with the rule that would have blocked: ' + rows[0]);
    assertEqual(root.querySelectorAll('.content li.ev-gap').length, 1, 'one line between two requests, none inside one');
    root.querySelector('[data-tab="signals"]').click();
    assert(made[0].closed, 'leaving the tab closes the feed');
    root.querySelector('[data-tab="events"]').click();
    assertEqual(made.length, 2, 'coming back opens it again');
    made[1].readyState = 2;
    made[1].onerror();
    await tick(200); await flush();
    assert(root.querySelector('.content').textContent.includes('createEventLine({ devtools: true })'), 'and a server that does not show it is told how');
  } finally { tools.dispose(); globalThis.EventSource = had; }
});
