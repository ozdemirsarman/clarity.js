/**
 * 1.20: rules and a chained log. Rules are data that choose from six actions and are checked whole before they
 * replace the old ones; tried first in a mode that only watches; asked before a handler (reject, slow, allow) and
 * after an outcome (block, flag, notify). Every line of the log names the digest of the one before, and one id
 * ties together the lines of one request and of what its handlers sent.
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, assertThrows, SRC } from './harness.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const E = await import(pathToFileURL(path.join(SRC, 'events.js')).href);
const S = await import(pathToFileURL(path.join(SRC, 'events-server.js')).href);
const R = await import(pathToFileURL(path.join(SRC, 'events-rules.js')).href);
const { defineEvent, text, int, number } = E;

const ORIGIN = 'http://app.test';
const BASE = '/_clarity/events';
const addToCart = defineEvent('cart/add', { data: { productId: text({ max: 40 }), quantity: int({ min: 1, max: 99 }) }, log: ['quantity'] });
const cartChanged = defineEvent('cart/changed', { from: 'server', data: { count: int({ min: 0 }), total: number({ min: 0 }) } });
const wipe = defineEvent('admin/wipe');

function setup(more = {}) {
  const clock = { t: 1_800_000_000_000 };
  const line = S.createEventLine({
    secret: 'rules-secret', now: () => clock.t, onError: () => {},
    session: (req) => { const u = req.headers.get('x-user'); return u ? { userId: u, roles: (req.headers.get('x-roles') ?? '').split(',').filter(Boolean) } : null; },
    address: (req) => req.headers.get('x-ip'),
    rate: { connection: { max: 1e6, per: '10s' }, address: { max: 1e6, per: '10s' } },
    ...more,
  });
  return { line, clock };
}

/** A browser for the line: its cookie, its token, its numbers, and the address and user it says it is. */
function browser(line, { ip = '10.0.0.1', user = null, roles = '' } = {}) {
  let cookie = '', token = null, seq = 0, made = 0;
  const tab = 'tab' + String(Math.random()).slice(2, 10);
  const headers = () => ({ origin: ORIGIN, 'x-ip': ip, ...(user ? { 'x-user': user, 'x-roles': roles } : {}), ...(cookie ? { cookie } : {}) });
  const b = {
    async hello() { const r = await line.fetch(new Request(ORIGIN + BASE + '/hello', { headers: headers() })); const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0]; token = (await r.json()).token; },
    env(name, data) { return { v: 1, name, data, seq: ++seq, id: 'evt' + String(++made).padStart(5, '0') + tab }; },
    async send(events, more = {}) {
      if (!token) await b.hello();
      const r = await line.fetch(new Request(ORIGIN + BASE, { method: 'POST', headers: { 'content-type': 'application/json', 'x-clarity-token': token, ...headers(), ...more }, body: JSON.stringify({ tab, events }) }));
      const body = await r.json();
      return { status: r.status, body, trace: r.headers.get('x-clarity-trace'), codes: body.results ? body.results.map((x) => (x.ok ? 'ok' : x.code)) : [body.error] };
    },
    async one(name, data, more) { return b.send([b.env(name, data)], more); },
  };
  return b;
}

t('RU1: rules are data, checked whole: every problem is named, and a list with one is not taken', () => {
  const ok = R.compileRules([
    { id: 'admins-pass', when: { role: 'admin' }, then: 'allow' },
    { id: 'many-adds', when: { event: 'cart/add', count: { over: 20, per: '1m', by: 'user' } }, then: 'slow', for: '5m', delay: '500ms' },
    { id: 'broken-burst', when: { code: 'bad_data', count: { over: 10, per: '1m', by: 'ip' } }, then: 'block', for: '15m' },
    { id: 'big-order', when: { event: 'cart/*', field: { quantity: { over: 10 } } }, then: 'flag' },
    { id: 'wipes', when: { event: 'admin/wipe' }, then: 'notify', note: 'someone wipes' },
  ]);
  assertEqual(ok.map((r) => r.stage).join(), 'before,before,after,before,before');
  assertEqual(ok[1].span, 300_000);
  assertEqual(ok[2].by, 'ip');
  try {
    R.compileRules([
      { id: 'Bad Id', then: 'allow' },
      { id: 'x', then: 'explode' },
      { id: 'x', then: 'flag' },
      { id: 'late-reject', when: { code: 'bad_data' }, then: 'reject' },
      { id: 'when-typo', when: { evnt: 'a' }, then: 'flag' },
      { id: 'time', then: 'block', for: 'soon' },
      { id: 'test', when: { field: { quantity: { above: 3 } } }, then: 'flag' },
      { id: 'slowpoke', then: 'slow', delay: '1m' },
      { id: 'extra', then: 'flag', run: 'rm -rf /' },
    ]);
    throw new Error('should have thrown');
  } catch (e) {
    const m = e.message;
    for (const part of ['rule 1 (Bad Id): id is', 'rule 2 (x): then is one of allow, reject, slow, block, flag, notify', 'rule 3 (x): two rules have this id', 'reject is decided before the handler runs', 'when has no field evnt', 'for is a length of time', 'when.field.quantity is { over, under, is, in }', 'delay is 10s at most', 'no such field: run']) assert(m.includes(part), `"${part}" in: ${m}`);
  }
});

t('RU2: asked before the handler: reject with a code of its own, an allow written first lets admins past, and the handler never runs for what was refused', async () => {
  const { line } = setup({ rules: [
    { id: 'admins-pass', when: { role: 'admin' }, then: 'allow' },
    { id: 'no-wipes', when: { event: 'admin/*' }, then: 'reject', code: 'not_today' },
  ] });
  let ran = 0;
  line.on(wipe, () => { ran++; });
  assertEqual((await browser(line, { user: 'bob' }).one('admin/wipe', {})).codes.join(), 'not_today');
  assertEqual(ran, 0);
  assertEqual((await browser(line, { user: 'ada', roles: 'admin' }).one('admin/wipe', {})).codes.join(), 'ok');
  assertEqual(ran, 1);
  const lines = line.log.recent(10).filter((r) => r.name === 'admin/wipe');
  assertEqual(lines[0].stage, 'rules');
  assertEqual(JSON.stringify(lines[0].rules), JSON.stringify([{ id: 'no-wipes', then: 'reject', enforced: true }]));
  assertEqual(JSON.stringify(lines[1].rules), JSON.stringify([{ id: 'admins-pass', then: 'allow', enforced: true }]));
  assert(!('roles' in lines[1]), 'roles are asked about, not written down');
  line.close();
});

t('RU3: asked after the outcome: broken envelopes by the dozen from one address block it — at the door of a request and of a socket — until the time is up or it is lifted', async () => {
  const { line, clock } = setup({ rules: [{ id: 'broken-burst', when: { code: 'bad_data', count: { over: 3, per: '1m', by: 'ip' } }, then: 'block', for: '15m' }] });
  line.on(addToCart, () => {});
  const bad = browser(line, { ip: '203.0.113.9' });
  for (let i = 0; i < 3; i++) assertEqual((await bad.one('cart/add', { productId: 'p', quantity: 0 })).codes.join(), 'bad_data');
  assertEqual((await bad.one('cart/add', { productId: 'p', quantity: 0 })).codes.join(), 'bad_data', 'the fourth is still answered: it is what crosses the line');
  const after = await bad.one('cart/add', { productId: 'p', quantity: 1 });
  assertEqual(after.status, 429);
  assertEqual(after.codes.join(), 'blocked', 'now even a good event from that address is refused at the door');
  const sock = await line.acceptSocket(new Request(ORIGIN + BASE + '/socket', { headers: { origin: ORIGIN, 'x-ip': '203.0.113.9' } }));
  assertEqual(sock.ok ? 'open' : sock.error, 'blocked', 'and a socket from it');
  assertEqual((await browser(line, { ip: '198.51.100.1' }).one('cart/add', { productId: 'p', quantity: 1 })).codes.join(), 'ok', 'another address is not touched');
  assertEqual(line.rules.held()[0].who, 'ip:203.0.113.9');
  clock.t += 16 * 60_000;
  assertEqual((await bad.one('cart/add', { productId: 'p', quantity: 1 })).codes.join(), 'ok', 'fifteen minutes later it may send again');
  for (let i = 0; i < 4; i++) await bad.one('cart/add', { productId: 'p', quantity: 0 });
  assertEqual((await bad.one('cart/add', { productId: 'p', quantity: 1 })).codes.join(), 'blocked');
  line.rules.lift({ ip: '203.0.113.9' });
  assertEqual((await bad.one('cart/add', { productId: 'p', quantity: 1 })).codes.join(), 'ok', 'lifted by hand');
  line.close();
});

t('RU4: slow makes whoever sends too much wait before each event, for a while; the log says how long', async () => {
  const realNow = Date.now;
  const { line } = setup({ now: () => realNow(), rules: [{ id: 'many-adds', when: { event: 'cart/add', count: { over: 2, per: '1m', by: 'user' } }, then: 'slow', for: '1m', delay: '60ms' }] });
  line.on(addToCart, () => {});
  const ada = browser(line, { user: 'ada' });
  for (let i = 0; i < 2; i++) await ada.one('cart/add', { productId: 'p', quantity: 1 });
  const t0 = Date.now();
  assertEqual((await ada.one('cart/add', { productId: 'p', quantity: 1 })).codes.join(), 'ok', 'slowed, not refused');
  assert(Date.now() - t0 >= 55, `it waited (${Date.now() - t0}ms)`);
  const t1 = Date.now();
  await browser(line, { user: 'bob' }).one('cart/add', { productId: 'p', quantity: 1 });
  assert(Date.now() - t1 < 50, 'another user is not slowed');
  assertEqual(line.log.recent(5).filter((r) => r.user === 'ada' && r.waited === 60).length, 1);
  line.close();
});

t('RU5: watch first: the same rules only say what they would do; set to enforce, they do it; a list with a problem changes nothing', async () => {
  const { line } = setup({ rules: [{ id: 'no-big', when: { event: 'cart/add', field: { quantity: { over: 10 } } }, then: 'reject' }], rulesMode: 'watch' });
  line.on(addToCart, () => {});
  const b = browser(line, { user: 'ada' });
  assertEqual((await b.one('cart/add', { productId: 'p', quantity: 50 })).codes.join(), 'ok', 'watched, not enforced');
  assertEqual(JSON.stringify(line.log.recent(1)[0].rules), JSON.stringify([{ id: 'no-big', then: 'reject', enforced: false }]));
  line.rules.setMode('enforce');
  assertEqual((await b.one('cart/add', { productId: 'p', quantity: 50 })).codes.join(), 'rejected');
  assertEqual((await b.one('cart/add', { productId: 'p', quantity: 5 })).codes.join(), 'ok');
  await assertThrows(() => line.rules.set([{ id: 'oops', then: 'nope' }]), /then is one of/);
  assertEqual(line.rules.list().map((r) => r.id).join(), 'no-big', 'the old rules stay');
  line.rules.set([{ id: 'one-rule-in-watch', when: { event: 'cart/add' }, then: 'reject', mode: 'watch' }]);
  assertEqual((await b.one('cart/add', { productId: 'p', quantity: 50 })).codes.join(), 'ok', 'a rule may watch while the others enforce');
  line.close();
});

t('RU6: flag marks the line; notify tells whoever listens, once when a count is crossed, with what happened and no data', async () => {
  const { line } = setup({ rules: [
    { id: 'big-order', when: { event: 'cart/add', field: { quantity: { over: 10 } } }, then: 'flag' },
    { id: 'refused-a-lot', when: { outcome: 'rejected', count: { over: 2, per: '1m', by: 'user' } }, then: 'notify', note: 'a user refused again and again' },
  ] });
  line.on(addToCart, (e, ctx) => (e.data.productId === 'gone' ? ctx.reject('out_of_stock') : undefined));
  const notices = [];
  line.rules.onNotice((n) => notices.push(n));
  const b = browser(line, { user: 'ada' });
  await b.one('cart/add', { productId: 'p', quantity: 20 });
  assertEqual(JSON.stringify(line.log.recent(1)[0].rules), JSON.stringify([{ id: 'big-order', then: 'flag', enforced: true }]));
  for (let i = 0; i < 5; i++) await b.one('cart/add', { productId: 'gone', quantity: 1 });
  assertEqual(notices.length, 1, 'once, when the count went over');
  assertEqual(notices[0].rule, 'refused-a-lot');
  assertEqual(notices[0].user, 'ada');
  assertEqual(notices[0].code, 'out_of_stock');
  assertEqual(notices[0].count, 3);
  assert(!('data' in notices[0]), 'no data in a notice');
  line.close();
});

t('RU7: the log is a chain: each line names the digest of the one before; a line changed, taken out or put in breaks it there; with a key, a chain made without it does not hold', async () => {
  const { line } = setup({ logKey: 'log-key' });
  line.on(addToCart, (e, ctx) => { ctx.emit(cartChanged, { count: 1, total: 1 }); });
  const b = browser(line, { user: 'ada' });
  for (let i = 0; i < 4; i++) await b.one('cart/add', { productId: 'p' + i, quantity: 1 });
  await b.one('nope', {});
  const lines = line.log.recent(100).map((r) => JSON.parse(JSON.stringify(r)));
  assert(lines.length >= 9);
  assertEqual(lines[0].prev, null);
  assert(lines.slice(1).every((r, i) => r.prev === lines[i].hash), 'each names the one before');
  assertEqual(line.log.head(), lines.at(-1).hash);
  assertEqual(JSON.stringify(line.log.verify()), JSON.stringify({ ok: true, lines: lines.length }));
  const changed = lines.map((r) => ({ ...r }));
  changed[3].code = 'nothing_happened';
  assertEqual(S.verifyLog(changed, { key: 'log-key' }).at, 3);
  const gone = lines.filter((_, i) => i !== 4);
  assertEqual(S.verifyLog(gone, { key: 'log-key' }).at, 4);
  assertEqual(S.verifyLog(lines, { key: 'another-key' }).ok, false, 'checked with another key it does not hold');
  // someone with the log but not the key rebuilds the chain after changing a line: it does not hold either
  const forged = lines.map((r) => ({ ...r }));
  forged[2].user = 'mallory';
  for (let i = 2; i < forged.length; i++) { forged[i].prev = i ? forged[i - 1].hash : null; const { hash, ...rest } = forged[i]; forged[i].hash = (await import(pathToFileURL(path.join(SRC, 'digest.js')).href)).sha256(S.canonical(rest)); }
  assertEqual(S.verifyLog(forged, { key: 'log-key' }).ok, false);
  assertEqual(S.canonical({ b: 1, a: [{ d: 2, c: undefined }, null] }), '{"a":[{"d":2},null],"b":1}');
  line.close();
});

t('RU8: one id ties the lines of one request together — the events in it, what their handlers sent, a refusal at the door — and the page is told it; a proxy\'s traceparent is kept', async () => {
  const { line } = setup();
  let seen = null;
  line.on(addToCart, (e, ctx) => { seen = [e.trace, ctx.trace]; ctx.emit(cartChanged, { count: 1, total: 2 }); });
  const b = browser(line, { user: 'ada' });
  const r = await b.send([b.env('cart/add', { productId: 'a', quantity: 1 }), b.env('nope', {})]);
  assert(/^[0-9a-f]{32}$/.test(r.trace), 'the answer says the id: ' + r.trace);
  assertEqual(seen.join(), `${r.trace},${r.trace}`, 'the handler has it, to put in its own logs');
  const mine = line.log.recent(10).filter((x) => x.trace === r.trace);
  assertEqual(mine.map((x) => `${x.outcome}:${x.name}`).join(), 'sent:cart/changed,accepted:cart/add,rejected:nope', 'the event, what its handler sent and the event refused beside it');
  const tp = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';
  const r2 = await b.one('cart/add', { productId: 'b', quantity: 1 }, { traceparent: tp });
  assertEqual(r2.trace, '4bf92f3577b34da6a3ce929d0e0e4736', 'a well-formed traceparent from a proxy is kept');
  const r3 = await b.one('cart/add', { productId: 'c', quantity: 1 }, { traceparent: '00-zzz-1-01' });
  assert(r3.trace !== 'zzz' && /^[0-9a-f]{32}$/.test(r3.trace), 'a malformed one is not');
  const refused = await b.one('cart/add', { productId: 'd', quantity: 1 }, { 'x-clarity-token': 'wrong' });
  assertEqual(refused.status, 403);
  assertEqual(line.log.recent(1)[0].trace, refused.trace, 'a refusal at the door has its id too');
  line.close();
});
