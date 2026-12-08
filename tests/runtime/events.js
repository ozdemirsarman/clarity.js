/**
 * 1.18: the event line. One definition for both sides; the five checks of the gate, each with events that
 * pass and events that fall; the door of a request (origin, cookie, token, size); what a handler may do;
 * events to browsers and what a dropped stream is sent again; the browser's client against a real line;
 * and garbage, thrown at the gate by the thousand, that must never be answered with anything but a short code.
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, assertThrows, SRC } from './harness.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const E = await import(pathToFileURL(path.join(SRC, 'events.js')).href);
const S = await import(pathToFileURL(path.join(SRC, 'events-server.js')).href);
const { defineEvent, text, int, number, bool, oneOf, list, optional, shape } = E;

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const ORIGIN = 'http://app.test';
const BASE = '/_clarity/events';

const addToCart = defineEvent('cart/add', { from: 'browser', data: { productId: text({ max: 40 }), quantity: int({ min: 1, max: 20 }) }, needs: 'session', log: ['productId'] });
const cartChanged = defineEvent('cart/changed', { from: 'server', data: { count: int({ min: 0 }), total: number({ min: 0 }) } });
const ping = defineEvent('ping', { data: { note: optional(text({ max: 20 })) } });
const adminOnly = defineEvent('admin/wipe', { needs: ['admin', 'owner'] });
const slowOne = defineEvent('vote', { data: { choice: oneOf('a', 'b') }, rate: { max: 2, per: '1m' } });

/** A browser as the line sees one: it keeps the cookie, greets the line, numbers its events. */
function browser(line, { origin = ORIGIN, headers = {}, platform = undefined } = {}) {
  let cookie = '';
  let token = null;
  let seq = 0;
  let made = 0;
  const call = async (p, init = {}) => {
    const h = new Headers(init.headers ?? {});
    if (cookie && !h.has('cookie')) h.set('cookie', cookie);
    for (const [k, v] of Object.entries(headers)) if (!h.has(k)) h.set(k, v);
    const r = await line.fetch(new Request(origin + p, { ...init, headers: h }), platform);
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return r;
  };
  const b = {
    call, tab: 'tab' + String(Math.random()).slice(2, 10),
    get cookie() { return cookie; }, set cookie(v) { cookie = v; },
    get token() { return token; },
    async hello() { const r = await call(BASE + '/hello'); token = (await r.json()).token; return token; },
    env(name, data, more = {}) { return { v: 1, name, data, seq: ++seq, id: 'evt' + String(++made).padStart(5, '0') + b.tab, ...more }; },
    async send(events, o = {}) {
      token ??= await b.hello();
      const r = await call(BASE, { method: 'POST', headers: { 'content-type': 'application/json', 'x-clarity-token': o.token ?? token, origin, ...(o.headers ?? {}) }, body: typeof events === 'string' ? events : JSON.stringify({ tab: o.tab ?? b.tab, events }) });
      return { status: r.status, body: await r.json() };
    },
    async one(name, data, more) { const r = await b.send([b.env(name, data, more)]); return r.body.results ? r.body.results[0] : r; },
    /** Open the stream; `heard` fills with what arrives. */
    async listen(last) {
      const r = await call(BASE + '/stream?tab=' + b.tab, { headers: last ? { 'last-event-id': String(last) } : {} });
      const heard = [];
      if (r.status !== 200) return { status: r.status, heard, close() {} };
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let rest = '';
      (async () => {
        for (;;) {
          const { done, value } = await reader.read().catch(() => ({ done: true }));
          if (done) break;
          rest += dec.decode(value, { stream: true });
          let at;
          while ((at = rest.indexOf('\n\n')) >= 0) {
            const block = rest.slice(0, at); rest = rest.slice(at + 2);
            const id = /^id: (\d+)$/m.exec(block)?.[1];
            const data = /^data: (.*)$/m.exec(block)?.[1];
            if (data) heard.push({ n: Number(id), ...JSON.parse(data) });
          }
        }
      })();
      await tick();
      return { status: 200, heard, type: r.headers.get('content-type'), close: () => reader.cancel() };
    },
  };
  return b;
}

/** A line with a session read from a header, a clock the test moves, and its errors kept. */
function setup(more = {}) {
  const clock = { t: 1_800_000_000_000 };
  const errors = [];
  const line = S.createEventLine({
    secret: 'test-secret',
    session: (request) => { const u = request.headers.get('x-test-user'); return u ? { userId: u, roles: (request.headers.get('x-test-roles') ?? '').split(',').filter(Boolean) } : null; },
    now: () => clock.t, onError: (e) => errors.push(e), ...more,
  });
  return { line, clock, errors };
}
const user = (line, name = 'u1', roles = '') => browser(line, { headers: { 'x-test-user': name, 'x-test-roles': roles } });

t('EV1: an event is defined once: its name, its direction, its fields and who may send it are checked when it is defined, and the definition cannot be changed afterwards', async () => {
  assertEqual(addToCart.name, 'cart/add');
  assertEqual(addToCart.from, 'browser');
  assert(Object.isFrozen(addToCart) && Object.isFrozen(addToCart.needs) && E.isEvent(addToCart) && !E.isEvent({ name: 'cart/add' }), 'frozen, and known for what it is');
  for (const bad of ['', '/cart', 'cart/', 'cart//add', 'cart add', '../etc', 'a'.repeat(81), 7, null, '__proto__/x x']) {
    await assertThrows(() => defineEvent(bad), /not a name for an event/, `name ${JSON.stringify(bad)}`);
  }
  await assertThrows(() => defineEvent('x', { from: 'client' }), /from is/);
  await assertThrows(() => defineEvent('x', { data: { a: 'string' } }), /needs a checker/);
  await assertThrows(() => defineEvent('x', { data: JSON.parse('{"__proto__":1}') }), /cannot be named/);
  await assertThrows(() => defineEvent('x', { data: { constructor: text() } }), /cannot be named/);
  await assertThrows(() => defineEvent('x', { data: { a: text() }, log: ['b'] }), /not one of its fields/);
  await assertThrows(() => defineEvent('x', { rate: { max: 0, per: '1m' } }), /rate\.max/);
  await assertThrows(() => defineEvent('x', { rate: { max: 3, per: 'soon' } }), /not a length of time/);
  await assertThrows(() => defineEvent('x', { needs: [] }), /needs is/);
  assertEqual(defineEvent('x', { rate: { max: 3, per: '2m' } }).rate.per, 120_000);
  assertEqual(E.duration('250ms') + E.duration('5s') + E.duration('1h') + E.duration(7), 250 + 5000 + 3_600_000 + 7);
});

t('EV2: the checkers: what passes is rebuilt from the definition, and a field that is not named, a wrong kind or a value out of range fails the whole of it', () => {
  const ok = (c, v) => { const r = c.check(v); assert(r.ok, `${JSON.stringify(v)} should pass: ${r.why}`); return r.value; };
  const fail = (c, v) => assert(!c.check(v).ok, `${JSON.stringify(v)} should fail`);
  ok(text(), 'hello'); fail(text(), 5); fail(text({ max: 3 }), 'four'); fail(text({ min: 2 }), 'a'); fail(text(), 'a\u0000b'); fail(text(), null);
  const slug = text({ pattern: /^[a-z-]+$/g });
  ok(slug, 'a-b'); ok(slug, 'a-b'); fail(slug, 'A b');                 // a pattern with the g flag does not remember
  ok(int(), 5); fail(int(), 5.5); fail(int(), '5'); fail(int(), NaN); fail(int(), 2 ** 60); fail(int({ min: 1 }), 0); fail(int({ max: 3 }), 4);
  ok(number(), 0.5); fail(number(), Infinity); fail(number(), NaN); fail(number({ min: 0 }), -1); fail(number(), '1');
  ok(bool(), false); fail(bool(), 0); fail(bool(), 'true');
  ok(oneOf('a', 'b'), 'b'); fail(oneOf('a', 'b'), 'c'); fail(oneOf('a'), ['a']); fail(oneOf(1, 2), '1');
  assertEqual(JSON.stringify(ok(list(int()), [1, 2])), '[1,2]'); fail(list(int()), [1, 'x']); fail(list(int(), { max: 2 }), [1, 2, 3]); fail(list(int()), { 0: 1, length: 1 });
  const s = shape({ a: text(), b: optional(int()), c: shape({ d: bool() }) });
  const sent = { a: 'x', c: { d: true } };
  const got = ok(s, sent);
  assert(got !== sent && got.c !== sent.c && !('b' in got), 'a new object, and what was left out is left out');
  fail(s, { a: 'x', c: { d: true }, e: 1 });                           // a field that is not named
  fail(s, { a: 'x', c: { d: true, x: 1 } });
  fail(s, { c: { d: true } });                                         // a field that is missing
  fail(s, [ 'x' ]); fail(s, null); fail(s, 'x');
  fail(s, JSON.parse('{"a":"x","c":{"d":true},"__proto__":{"admin":true}}'));
  fail(s, JSON.parse('{"a":"x","c":{"d":true},"constructor":1}'));
  fail(s, new (class Thing { a = 'x'; c = { d: true }; })());          // not a plain object
  fail(s, Object.assign(Object.create({ a: 'x' }), { c: { d: true } }));   // a field it only inherits
  assert(!({}).admin, 'and nothing reached Object.prototype');
});

t('EV3: check 1, definition: a name that is not defined is not handled, whatever it looks like, and an event that is the server\'s to send cannot come from a browser', async () => {
  const { line } = setup();
  const seen = [];
  line.on(ping, (e) => { seen.push(e.name); });
  const b = user(line);
  assertEqual((await b.one('ping', {})).ok, true);
  for (const name of ['nope', 'cart/changed', '__proto__', 'constructor', 'toString', 'hasOwnProperty', 'PING', 'ping ', '', 'x'.repeat(200)]) {
    const r = await b.one(name, {});
    assert(r.ok === false && r.code === 'unknown_event', `${JSON.stringify(name.slice(0, 20))}: ${JSON.stringify(r)}`);
  }
  for (const name of [7, null, { a: 1 }, ['ping'], true]) assertEqual((await b.one(name, {})).code, 'unknown_event');
  const r = await b.send([null, 'ping', 7, ['ping']]);                 // things that are not envelopes at all
  assert(r.status === 200 && r.body.results.every((x) => x.code === 'unknown_event'), JSON.stringify(r.body));
  await assertThrows(() => line.on(cartChanged, () => {}), /server's to send/);
  await assertThrows(() => line.on(defineEvent('ping'), () => {}), /two different events/);
  assertEqual(seen.length, 1);
});

t('EV4: check 2, shape: an envelope with a field of its own invention (who sends, when), a wrong version, number or id, or data that is not what the definition says falls, and the handler is not called', async () => {
  const { line } = setup();
  const seen = [];
  line.on(addToCart, (e) => { seen.push(e); });
  const b = user(line);
  const good = { productId: 'p-204', quantity: 1 };
  const bad = async (env, why) => { const r = (await b.send([env])).body.results[0]; assert(r.ok === false && r.code === 'bad_data', `${why}: ${JSON.stringify(r)}`); };
  await bad(b.env('cart/add', good, { session: { userId: 'admin' } }), 'a session in the envelope');
  await bad(b.env('cart/add', good, { userId: 'admin' }), 'a user in the envelope');
  await bad(b.env('cart/add', good, { at: 1 }), 'a time in the envelope');
  await bad(b.env('cart/add', good, { ip: '10.0.0.1' }), 'an address in the envelope');
  await bad(b.env('cart/add', good, { v: 2 }), 'another version');
  await bad(b.env('cart/add', good, { seq: 0 }), 'number zero');
  await bad(b.env('cart/add', good, { seq: 1.5 }), 'a number that is not whole');
  await bad(b.env('cart/add', good, { seq: '5' }), 'a number as text');
  await bad(b.env('cart/add', good, { id: 'x' }), 'an id too short');
  await bad(b.env('cart/add', good, { id: 'a b c d e f' }), 'an id with spaces');
  await bad(b.env('cart/add', good, { id: 12345678 }), 'an id that is not text');
  await bad(b.env('cart/add', { ...good, price: 0 }), 'a field that is not in the definition');
  await bad(b.env('cart/add', { productId: 'p-204' }), 'a field missing');
  await bad(b.env('cart/add', { productId: 'p-204', quantity: 21 }), 'out of range');
  await bad(b.env('cart/add', { productId: 'p-204', quantity: '1' }), 'the wrong kind');
  await bad(b.env('cart/add', { productId: 'x'.repeat(41), quantity: 1 }), 'too long');
  await bad(b.env('cart/add', [good]), 'a list for an object');
  await bad(b.env('cart/add', null), 'nothing for an object');
  await bad(JSON.parse(`{"v":1,"name":"cart/add","seq":900,"id":"proto-id-1","data":{"productId":"p","quantity":1,"__proto__":{"admin":true}}}`), '__proto__ in the data');
  await bad(JSON.parse(`{"v":1,"name":"cart/add","seq":901,"id":"proto-id-2","data":{"productId":"p","quantity":1},"__proto__":{"admin":true}}`), '__proto__ in the envelope');
  assertEqual(seen.length, 0);
  assert(!({}).admin, 'nothing reached Object.prototype');
  const ok = await b.one('cart/add', good);
  assertEqual(ok.ok, true);
  assert(seen.length === 1 && Object.isFrozen(seen[0]) && Object.isFrozen(seen[0].data) && JSON.stringify(seen[0].data) === JSON.stringify(good), 'the handler gets the data, rebuilt and frozen');

  // an event may weigh 16 KB and no more
  const small = S.createEventLine({ secret: 's', maxEventBytes: 300 });
  const big = defineEvent('note', { data: { body: text({ max: 5000 }) } });
  small.accept(big);
  const c = browser(small);
  assertEqual((await c.one('note', { body: 'a'.repeat(100) })).ok, true);
  assertEqual((await c.one('note', { body: 'a'.repeat(400) })).code, 'bad_data');
});

t('EV5: check 3, identity: who sends is what the app\'s session says, never the envelope; an event that needs a session or a role falls without one', async () => {
  const { line } = setup();
  const who = [];
  line.on(addToCart, (e, ctx) => { who.push([e.session?.userId, ctx.session?.userId]); });
  line.on(adminOnly, () => {});
  line.on(ping, (e) => { who.push([e.session?.userId ?? null]); });
  const nobody = browser(line);
  assertEqual((await nobody.one('cart/add', { productId: 'p', quantity: 1 })).code, 'not_allowed');
  assertEqual((await nobody.one('ping', {})).ok, true);                // 'anyone' passes without a session
  const ada = user(line, 'ada');
  assertEqual((await ada.one('cart/add', { productId: 'p', quantity: 1 })).ok, true);
  assertEqual((await ada.one('admin/wipe', {})).code, 'not_allowed');
  assertEqual((await user(line, 'root', 'editor,owner').one('admin/wipe', {})).ok, true);
  assertEqual((await user(line, 'eve', 'administrator').one('admin/wipe', {})).code, 'not_allowed');   // a role is a whole word
  assertEqual(JSON.stringify(who), JSON.stringify([[null], ['ada', 'ada']]));
  // a session hook that throws is nobody, and the error is reported, not sent
  const errors = [];
  const broken = S.createEventLine({ secret: 's', session: () => { throw new Error('db down'); }, onError: (e) => errors.push(e) });
  broken.on(addToCart, () => {});
  assertEqual((await browser(broken).one('cart/add', { productId: 'p', quantity: 1 })).code, 'not_allowed');
  assert(errors.length === 1 && /db down/.test(errors[0].message), 'reported');
});

t('EV6: check 4, order: the same event sent twice is handled once and answered the same; an id used again for something else and a number that is not above the last are refused; each tab has its own numbers', async () => {
  const { line } = setup();
  let ran = 0;
  line.on(ping, async (e, ctx) => { ran++; if (e.data.note === 'no') return ctx.reject('nope'); });
  const b = user(line);
  const first = b.env('ping', {});
  assertEqual((await b.send([first])).body.results[0].ok, true);
  assertEqual((await b.send([first])).body.results[0].ok, true);       // the answer got lost and it is sent again
  assertEqual(ran, 1);
  const refused = b.env('ping', { note: 'no' });
  assertEqual((await b.send([refused])).body.results[0].code, 'nope');
  assertEqual((await b.send([refused])).body.results[0].code, 'nope');
  assertEqual(ran, 2);
  assertEqual((await b.send([{ ...first, seq: 50 }])).body.results[0].code, 'replayed');            // the id again, as something else
  assertEqual((await b.send([{ ...first, data: { note: 'x' } }])).body.results[0].ok, true);        // same id and number: the first answer, the new data is not looked at
  assertEqual(ran, 2);
  const late = b.env('ping', {}); const later = b.env('ping', {});
  assertEqual((await b.send([later])).body.results[0].ok, true);
  assertEqual((await b.send([late])).body.results[0].code, 'replayed');                             // a number below the last
  assertEqual((await b.send([{ ...b.env('ping', {}), seq: later.seq }])).body.results[0].code, 'replayed');   // the last number again under a new id
  // another tab of the same browser starts from one
  const other = { v: 1, name: 'ping', data: {}, seq: 1, id: 'other-tab-1' };
  assertEqual((await b.send([other], { tab: 'another-tab' })).body.results[0].ok, true);
  assertEqual((await b.send([{ ...other, id: 'other-tab-2' }], { tab: 'another-tab' })).body.results[0].code, 'replayed');
  // two requests at once with the same event: one run, one answer
  let slow = 0;
  const wait = defineEvent('wait');
  line.on(wait, async () => { slow++; await tick(20); });
  const twice = b.env('wait', {});
  const [x, y] = await Promise.all([b.send([twice]), b.send([twice])]);
  assert(x.body.results[0].ok && y.body.results[0].ok && slow === 1, 'handled once');
});

t('EV7: check 5, rate: a connection, an address and one kind of event each have a limit; what fails the gate counts too; when the window ends, events pass again', async () => {
  const { line, clock } = setup({ rate: { connection: { max: 5, per: '10s' }, address: { max: 12, per: '10s' } }, address: (request) => request.headers.get('x-test-ip') });
  let ran = 0;
  line.on(ping, () => { ran++; });
  line.on(slowOne, () => { ran++; });
  const at = (ip, name) => browser(line, { headers: { 'x-test-ip': ip, 'x-test-user': name } });
  const a = at('10.0.0.1', 'a');
  for (let i = 0; i < 3; i++) assertEqual((await a.one('ping', {})).ok, true);
  assertEqual((await a.one('nope', {})).code, 'unknown_event');        // counted
  assertEqual((await a.one('ping', {})).ok, true);                     // the fifth
  assertEqual((await a.one('ping', {})).code, 'too_fast');
  assertEqual(ran, 4);
  const b = at('10.0.0.1', 'b');                                       // another browser at the same address has its own count
  assertEqual((await b.one('ping', {})).ok, true);
  clock.t += 10_000;
  assertEqual((await a.one('ping', {})).ok, true);                     // a new window
  // one kind of event: two votes a minute
  const c = at('10.0.0.2', 'c');
  assertEqual((await c.one('vote', { choice: 'a' })).ok, true);
  assertEqual((await c.one('vote', { choice: 'b' })).ok, true);
  assertEqual((await c.one('vote', { choice: 'a' })).code, 'too_fast');
  assertEqual((await c.one('ping', {})).ok, true);                     // other events still pass
  clock.t += 60_000;
  assertEqual((await c.one('vote', { choice: 'a' })).ok, true);
  // an address: many browsers behind it share its limit, and the request is refused before it is read
  clock.t += 60_000;
  let last = null;
  for (let i = 0; i < 14; i++) last = await at('10.0.0.9', 'n' + i).send([{ v: 1, name: 'ping', data: {}, seq: 1, id: 'flood-' + i + '-xx' }]);
  assert(last.status === 429 && last.body.error === 'too_fast', JSON.stringify(last));
  assertEqual((await at('10.0.0.10', 'z').one('ping', {})).ok, true);  // another address is not held back
});

t('EV8: the door of a request: without the line\'s cookie, with a cookie someone changed, without the token, from another site, too large, not JSON, too many at once or by the wrong method, nothing reaches the gate', async () => {
  const { line } = setup();
  let ran = 0;
  line.on(ping, () => { ran++; });
  const b = user(line);
  await b.hello();
  const env = () => [b.env('ping', {})];
  const refused = async (r, status, error, why) => assert(r.status === status && r.body.error === error, `${why}: ${JSON.stringify(r)}`);
  const cookie = b.cookie;
  b.cookie = ''; await refused(await b.send(env()), 403, 'forbidden', 'no cookie'); b.cookie = cookie;
  b.cookie = cookie.replace(/=(.)/, (m, ch) => '=' + (ch === 'a' ? 'b' : 'a')); await refused(await b.send(env()), 403, 'forbidden', 'another id under the same signature'); b.cookie = cookie;
  b.cookie = cookie.slice(0, -1) + (cookie.endsWith('A') ? 'B' : 'A'); await refused(await b.send(env()), 403, 'forbidden', 'a changed signature'); b.cookie = cookie;
  b.cookie = cookie.split('.')[0]; await refused(await b.send(env()), 403, 'forbidden', 'no signature'); b.cookie = cookie;
  await refused(await b.send(env(), { token: '' }), 403, 'forbidden', 'no token');
  await refused(await b.send(env(), { token: 'x'.repeat(43) }), 403, 'forbidden', 'a wrong token');
  const stranger = user(line); await stranger.hello();
  await refused(await b.send(env(), { token: stranger.token }), 403, 'forbidden', "another browser's token");
  await refused(await b.send(env(), { headers: { origin: 'http://evil.test' } }), 403, 'forbidden', 'another origin');
  await refused(await b.send(env(), { headers: { origin: 'null' } }), 403, 'forbidden', 'origin null');
  const noOrigin = async (site) => { const r = await b.call(BASE, { method: 'POST', headers: { 'content-type': 'application/json', 'x-clarity-token': b.token, 'sec-fetch-site': site }, body: JSON.stringify({ tab: b.tab, events: env() }) }); return { status: r.status, body: await r.json() }; };
  await refused(await noOrigin('cross-site'), 403, 'forbidden', 'cross-site by sec-fetch-site');
  await refused(await noOrigin('same-site'), 403, 'forbidden', 'a sister site');
  assertEqual(ran, 0);
  assertEqual((await noOrigin('same-origin')).body.results[0].ok, true);
  await refused(await b.send('{"tab":"' + b.tab + '","events":[' + '{"v":1},'.repeat(40000) + '{}]}'), 413, 'too_large', 'too large');
  await refused(await b.send('not json'), 400, 'bad_request', 'not JSON');
  await refused(await b.send('[]'), 400, 'bad_request', 'a list');
  await refused(await b.send('null'), 400, 'bad_request', 'null');
  await refused(await b.send(JSON.stringify({ tab: b.tab, events: [] })), 400, 'bad_request', 'no events');
  await refused(await b.send(JSON.stringify({ tab: b.tab, events: Array.from({ length: 17 }, () => ({})) })), 400, 'bad_request', 'seventeen at once');
  await refused(await b.send(JSON.stringify({ tab: '../x', events: env() })), 400, 'bad_request', 'a tab that is not an id');
  await refused(await b.send(JSON.stringify({ events: env() })), 400, 'bad_request', 'no tab');
  for (const [p, method] of [[BASE, 'GET'], [BASE, 'PUT'], [BASE + '/hello', 'POST'], [BASE + '/stream', 'DELETE']]) assertEqual((await b.call(p, { method })).status, 405);
  assertEqual((await b.call(BASE + '/nope')).status, 404);
  assertEqual((await b.call(BASE + '/stream', { headers: { cookie: 'x=1' } })).status, 401);         // a stream needs a greeting first
  assertEqual((await b.call(BASE + '/hello', { headers: { origin: 'http://evil.test' } })).status, 403);
  // the line's cookie is one a page's script cannot read, and it is not sent from another site
  const fresh = await line.fetch(new Request('https://app.test' + BASE + '/hello'));
  const set = fresh.headers.get('set-cookie');
  assert(/HttpOnly/.test(set) && /SameSite=Lax/.test(set) && /Secure/.test(set) && /Path=\//.test(set), set);
  assertEqual(fresh.headers.get('cache-control'), 'no-store');
  // an origin the app names may talk to the line (a proxy in front)
  const proxied = S.createEventLine({ secret: 's', origins: ['https://shop.example'] });
  proxied.accept(ping);
  const p = browser(proxied); await p.hello();
  assertEqual((await p.send([p.env('ping', {})], { headers: { origin: 'https://shop.example' } })).body.results[0].ok, true);
  assertEqual(ran, 1);
});

t('EV9: a handler: it may refuse with a short code of its own, an error it throws is reported and the browser hears only "failed", what it emits goes to the sender\'s browser, and the log tells every step without the data', async () => {
  const { line, errors } = setup();
  line.on(addToCart, async (event, ctx) => {
    if (event.data.productId === 'gone') return ctx.reject('out_of_stock');
    if (event.data.productId === 'weird') return ctx.reject('No Such Code!');
    if (event.data.productId === 'boom') throw new Error('the secret database password is hunter2');
    assert(event.transport === 'post' && typeof event.at === 'number' && ctx.request instanceof Request, 'what the handler is given');
    ctx.emit(cartChanged, { count: event.data.quantity, total: 9.5 * event.data.quantity });
  });
  const a = user(line, 'ada'); const b = user(line, 'bob');
  await a.hello(); await b.hello();
  const sa = await a.listen(); const sb = await b.listen();
  assertEqual(sa.type, 'text/event-stream; charset=utf-8');
  assertEqual((await a.one('cart/add', { productId: 'p-1', quantity: 2 })).ok, true);
  assertEqual((await a.one('cart/add', { productId: 'gone', quantity: 1 })).code, 'out_of_stock');
  assertEqual((await a.one('cart/add', { productId: 'weird', quantity: 1 })).code, 'rejected');
  const boom = await a.send([a.env('cart/add', { productId: 'boom', quantity: 1 })]);
  assert(boom.body.results[0].code === 'failed' && !/hunter2/.test(JSON.stringify(boom.body)), 'the error is not sent');
  assert(errors.length === 1 && /hunter2/.test(errors[0].message), 'it is reported to the app');
  await tick();
  assertEqual(JSON.stringify(sa.heard), JSON.stringify([{ n: 1, name: 'cart/changed', data: { count: 2, total: 19 } }]));
  assertEqual(sb.heard.length, 0);                                     // not to another browser
  // a handler that emits what the definition does not allow fails, and nothing is sent
  const liar = defineEvent('liar');
  line.on(liar, (e, ctx) => { ctx.emit(cartChanged, { count: -1, total: 0 }); });
  assertEqual((await a.one('liar', {})).code, 'failed');
  await tick();
  assertEqual(sa.heard.length, 1);
  // several handlers: in order, and the first that refuses ends it
  const steps = [];
  const two = defineEvent('two', { data: { stop: bool() } });
  line.on(two, (e, ctx) => { steps.push(1); if (e.data.stop) return ctx.reject('stopped'); });
  const off = line.on(two, () => { steps.push(2); });
  assertEqual((await a.one('two', { stop: false })).ok, true);
  assertEqual((await a.one('two', { stop: true })).code, 'stopped');
  off();
  assertEqual((await a.one('two', { stop: false })).ok, true);
  assertEqual(steps.join(''), '1211');
  // the log
  const log = line.log.recent(100).filter((r) => r.name === 'cart/add');
  assertEqual(log.map((r) => `${r.outcome}:${r.code}:${r.stage}`).join(' '), 'accepted:null:handler rejected:out_of_stock:handler rejected:rejected:handler rejected:failed:handler');
  const one = log[0];
  assert(one.user === 'ada' && one.transport === 'post' && /^\d{4}-/.test(one.at) && one.connection.length === 8 && typeof one.ms === 'number' && one.id.startsWith('evt'), JSON.stringify(one));
  assert(JSON.stringify(one.fields) === '["productId","quantity"]' && JSON.stringify(one.data) === '{"productId":"p-1"}' && !('quantity' in one.data), 'only the fields the definition names are kept');
  assert(!a.cookie.includes(one.connection + one.connection) && a.cookie.includes(one.connection), 'the log has the start of the connection id, not the whole');
  const sent = line.log.recent(100).find((r) => r.outcome === 'sent');
  assert(sent.name === 'cart/changed' && sent.stage === 'server' && sent.to === 1, JSON.stringify(sent));
  const heard = []; const stop = line.log.subscribe((r) => heard.push(r.code));
  await a.one('nope', {}); stop(); await a.one('nope', {});
  assertEqual(heard.join(), 'unknown_event');
  const gate = line.log.recent(1)[0];
  assert(gate.stage === 'gate' && gate.outcome === 'rejected' && gate.name === 'nope', JSON.stringify(gate));
  sa.close(); sb.close();
});

t('EV10: events to browsers: to all, to one user, to one connection; a stream that dropped is sent what it missed, by number; what is too old or too many is not kept; the server cannot send what is the browser\'s to send', async () => {
  const { line, clock } = setup({ buffer: { size: 3, age: '30s' } });
  line.accept(ping);
  const news = defineEvent('news', { from: 'server', data: { n: int() } });
  const a = user(line, 'ada'); const a2 = user(line, 'ada'); const b = user(line, 'bob');
  for (const x of [a, a2, b]) { await x.hello(); await x.one('ping', {}); }
  let sa = await a.listen(); const sa2 = await a2.listen(); const sb = await b.listen();
  assertEqual(line.stats().streams, 3);
  assertEqual(line.emit(news, { n: 1 }), 3);
  assertEqual(line.emit(news, { n: 2 }, { user: 'ada' }), 2);
  assertEqual(S.createEventLine().emit(news, { n: 0 }), 0);
  await tick();
  assertEqual(sa.heard.map((m) => m.data.n).join(), '1,2');
  assertEqual(sa2.heard.map((m) => m.data.n).join(), '1,2');
  assertEqual(sb.heard.map((m) => m.data.n).join(), '1');
  // ada's stream drops; three more events; it opens again from the last number it heard
  sa.close(); await tick();
  assertEqual(line.stats().streams, 2);
  for (const n of [3, 4]) line.emit(news, { n }, { user: 'ada' });
  sa = await a.listen(2);
  assertEqual(sa.heard.map((m) => `${m.n}:${m.data.n}`).join(), '3:3,4:4');
  // a stream that is new, not one opened again, starts from now: it is not sent what was said before it came
  const fresh = await a.listen();
  assertEqual(fresh.heard.length, 0);
  fresh.close(); await tick();
  // only the last three are kept
  sa.close(); await tick();
  for (const n of [5, 6, 7, 8]) line.emit(news, { n }, { user: 'ada' });
  sa = await a.listen(4);
  assertEqual(sa.heard.map((m) => m.data.n).join(), '6,7,8');
  // and nothing older than thirty seconds
  sa.close(); await tick();
  line.emit(news, { n: 9 }, { user: 'ada' });
  clock.t += 31_000;
  sa = await a.listen(8);
  assertEqual(sa.heard.length, 0);
  // a number from before the server started again: all that is kept is sent
  line.emit(news, { n: 10 }, { user: 'ada' });
  sa.close(); await tick();
  sa = await a.listen(99999);
  assertEqual(sa.heard.map((m) => m.data.n).join(), '10');
  await assertThrows(() => line.emit(ping, {}), /browser's to send/);
  await assertThrows(() => line.emit(news, { n: 'x' }), /news: n/);
  await assertThrows(() => line.emit(news, { n: 1 }, 'everyone'), /to is/);
  await assertThrows(() => line.emit({ name: 'news' }, {}), /defineEvent/);
  // a visitor who signs out is let go: the streams close, and what is said to that user no longer reaches them
  assertEqual(line.disconnect({ user: 'ada' }), 2);
  await tick();
  assertEqual(line.stats().streams, 1);
  assertEqual(line.emit(news, { n: 11 }, { user: 'ada' }), 0);
  await assertThrows(() => line.disconnect('ada'), /user.*connection/);
  sa = await a.listen(); const again2 = await a2.listen();             // they come back and are asked who they are anew
  assertEqual(line.emit(news, { n: 12 }, { user: 'ada' }), 2);
  await tick();
  assertEqual(sa.heard.map((m) => m.data.n).join() + '|' + again2.heard.map((m) => m.data.n).join(), '12|12');
  // one browser holds eight streams at most: the ninth closes the oldest
  const many = [];
  for (let i = 0; i < 9; i++) many.push(await b.listen());               // with the one bob has, ten
  assertEqual(line.stats().streams, 2 + 8);                            // ada's two, and bob's eight of ten
  line.close();
  assertEqual(JSON.stringify(line.stats()), JSON.stringify({ events: 1, connections: 0, streams: 0 }));
});

/** An EventSource over a function that fetches: what a browser's does, as much as the client needs. */
function fakeEventSource(fetchFn) {
  return class {
    constructor(url) {
      this.readyState = 0;
      fetchFn(url, { headers: { accept: 'text/event-stream' } }).then(async (r) => {
        if (r.status !== 200) { this.readyState = 2; this.onerror?.({}); return; }
        this.readyState = 1; this.onopen?.({});
        this.reader = r.body.getReader();
        const dec = new TextDecoder();
        let rest = '';
        for (;;) {
          const { done, value } = await this.reader.read().catch(() => ({ done: true }));
          if (done) break;
          rest += dec.decode(value, { stream: true });
          let at;
          while ((at = rest.indexOf('\n\n')) >= 0) {
            const block = rest.slice(0, at); rest = rest.slice(at + 2);
            const data = /^data: (.*)$/m.exec(block)?.[1];
            if (data) this.onmessage?.({ data, lastEventId: /^id: (\d+)$/m.exec(block)?.[1] ?? '' });
          }
        }
      });
    }
    close() { this.readyState = 2; this.reader?.cancel(); }
  };
}

t('EV11: the browser\'s client against a line: emit() tells what the server said; events of one turn travel in one request; on() hears the server; data that is not what the definition says is not sent; an event that cannot be sent answers "offline" and nothing throws', async () => {
  const { line } = setup();
  line.on(addToCart, (event, ctx) => { if (event.data.productId === 'gone') return ctx.reject('out_of_stock'); ctx.emit(cartChanged, { count: event.data.quantity, total: 5 }); });
  line.on(ping, () => {});
  const b = user(line, 'ada');
  let posts = 0; let hellos = 0; let down = false;
  const fetchFn = async (url, init = {}) => {
    if (down) throw new TypeError('fetch failed');
    if (init.method === 'POST') posts++;
    if (String(url).endsWith('/hello')) hellos++;
    const headers = { ...(init.headers ?? {}) };
    if (init.method === 'POST') headers.origin = ORIGIN;
    return b.call(String(url), { ...init, headers });
  };
  const reported = [];
  const client = E.createEventClient({ fetch: fetchFn, EventSource: fakeEventSource(fetchFn), retry: [1, 1], onError: (e) => reported.push(e) });
  const heard = [];
  const off = client.on(cartChanged, (data, about) => heard.push([data.count, data.total, about.name, about.n]));
  const [r1, r2, r3] = await Promise.all([client.emit(addToCart, { productId: 'p-1', quantity: 3 }), client.emit(addToCart, { productId: 'gone', quantity: 1 }), client.emit(ping)]);
  assertEqual(JSON.stringify([r1, r2, r3]), JSON.stringify([{ ok: true }, { ok: false, code: 'out_of_stock' }, { ok: true }]));
  assert(posts === 1 && hellos === 1, `one request for the three, one greeting (${posts}, ${hellos})`);
  await tick(5);
  assertEqual(JSON.stringify(heard), JSON.stringify([[3, 5, 'cart/changed', 1]]));
  // what is not what the definition says never leaves, and what is not the browser's to send is a mistake in the code
  assertEqual(JSON.stringify(await client.emit(addToCart, { productId: 'p-1', quantity: 0 })), JSON.stringify({ ok: false, code: 'bad_data' }));
  assert(posts === 1 && reported.length === 1 && /quantity/.test(reported[0].message), 'not sent, and said why to the app');
  await assertThrows(() => client.emit(cartChanged, { count: 1, total: 1 }), /server's to send/);
  await assertThrows(() => client.on(addToCart, () => {}), /browser's to send/);
  await assertThrows(() => client.emit({ name: 'ping' }), /defineEvent/);
  // the server forgets this browser's token (its secret changed): the client greets it again and the event still arrives
  line.configure({ secret: 'another-secret' });
  assertEqual(JSON.stringify(await client.emit(ping)), JSON.stringify({ ok: true }));
  assert(hellos === 2, 'greeted again');
  // a listener that throws does not stop the others, and after off() nothing is heard
  client.on(cartChanged, () => { throw new Error('listener broke'); });
  const more = [];
  client.on(cartChanged, (d) => more.push(d.count));
  await tick(5);
  await client.emit(addToCart, { productId: 'p-2', quantity: 4 });
  await tick(10);
  assert(more.join() === '4' && reported.some((e) => /listener broke/.test(e.message)), `heard ${more.join()}`);
  off();
  // the network is gone: after its tries the client answers offline
  down = true;
  assertEqual(JSON.stringify(await client.emit(ping)), JSON.stringify({ ok: false, code: 'offline' }));
  down = false;
  assertEqual(JSON.stringify(await client.emit(ping)), JSON.stringify({ ok: true }));
  client.close();
  assertEqual(JSON.stringify(await client.emit(ping)), JSON.stringify({ ok: false, code: 'offline' }));
  await assertThrows(() => E.createEventClient({ transport: 'pigeon' }), /transport is 'auto', 'post\+sse' or 'websocket'/);
  assertEqual(client.via(), 'post+sse', 'a line that offers no socket is reached by POST and SSE');
  // where there is no page (a server drawing one) emit() answers offline and on() hears nothing
  const none = E.createEventClient();
  assertEqual(typeof document === 'undefined' ? (await none.emit(ping)).code : 'offline', 'offline');
  line.close();
});

t('EV12: garbage at the gate: thousands of broken envelopes and broken requests are each answered with a short code, never an error, and no handler ever sees data that is not what its definition says', async () => {
  let seed = 20261206;
  const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  const errors = [];
  const line = S.createEventLine({ secret: 's', onError: (e) => errors.push(e), rate: { connection: { max: 1e9, per: '10s' }, address: { max: 1e9, per: '10s' } }, session: () => (rnd() < 0.5 ? { userId: 'u', roles: [] } : null) });
  let handled = 0;
  line.on(addToCart, (e) => { handled++; const d = e.data; if (typeof d.productId !== 'string' || d.productId.length > 40 || !Number.isInteger(d.quantity) || d.quantity < 1 || d.quantity > 20 || Object.keys(d).length !== 2) throw new Error('bad data reached a handler: ' + JSON.stringify(d)); });
  line.on(ping, (e) => { handled++; if (Object.keys(e.data).some((k) => k !== 'note')) throw new Error('bad data reached a handler'); });
  const b = browser(line); await b.hello();
  const junk = () => pick([null, undefined, true, 0, -1, 1.5, 1e308, NaN, '', 'x', 'cart/add', '__proto__', 'constructor', [], [1], {}, { a: 1 }, { __proto__: null }, { toString: 1 }, 'a'.repeat(50), { productId: 'p', quantity: 1 }, { productId: 'p', quantity: 1, admin: true }, { note: 'hi' }, { note: 5 }]);
  let count = 0;
  // a whole envelope, then most often one thing wrong with it: so that every check is reached, not only the first
  const envelope = () => {
    const cart = rnd() < 0.5;
    const e = { v: 1, name: cart ? 'cart/add' : 'ping', data: cart ? { productId: 'p-' + Math.floor(rnd() * 9), quantity: 1 + Math.floor(rnd() * 20) } : rnd() < 0.5 ? {} : { note: 'n' }, seq: ++count, id: 'fuzz' + count + 'x' + Math.floor(rnd() * 1e6) };
    const m = rnd();
    if (m < 0.35) return e;
    if (m < 0.43) return junk();
    const field = pick(['v', 'name', 'data', 'seq', 'id']);
    if (m < 0.7) e[field] = junk();
    else if (m < 0.8) delete e[field];
    else if (m < 0.9) e[pick(['session', 'userId', 'at', 'ip', 'transport', 'constructor', 'extra'])] = junk();
    else e.seq = Math.floor(rnd() * count);
    if (cart && rnd() < 0.2 && e.data && typeof e.data === 'object' && !Array.isArray(e.data)) e.data.quantity = pick([0, 21, 1.5, '1', null]);
    return e;
  };
  const codes = new Map();
  let accepted = 0;
  for (let i = 0; i < 400; i++) {
    const r = await b.send(Array.from({ length: 1 + Math.floor(rnd() * 8) }, envelope));
    assertEqual(r.status, 200);
    for (const x of r.body.results) {
      assert(x && (x.ok === true || (x.ok === false && /^[a-z_]{1,40}$/.test(x.code))) && Object.keys(x).every((k) => ['id', 'ok', 'code'].includes(k)), 'a short answer: ' + JSON.stringify(x));
      if (x.ok) accepted++; else codes.set(x.code, (codes.get(x.code) ?? 0) + 1);
    }
  }
  // broken requests: the body is anything
  const bodies = ['', '{', '[]', 'null', '"x"', '{"tab":1}', '{"events":{}}', '{"tab":"abcdef","events":"x"}', '\u0000\u0001', '{"tab":"abcdef","events":[' + '[],'.repeat(40) + '[]]}', JSON.stringify({ tab: 'abcdef', events: [{ v: 1, name: 'ping', seq: 1e7, id: 'deep-one-1', data: JSON.parse('{"a":'.repeat(500) + '1' + '}'.repeat(500)) }] }),
    '{"tab":"abcdef","events":[{"v":1,"name":"ping","seq":20000001,"id":"deep-two-2","data":{"note":' + '['.repeat(20000) + ']'.repeat(20000) + '}}]}',
    '{"tab":"abcdef","events":[{"v":1,"name":"ping","seq":20000002,"id":"deep-three","data":' + '{"a":'.repeat(20000) + '1' + '}'.repeat(20000) + '}]}',
    '['.repeat(100000), '{"tab":"abcdef","events":' + '['.repeat(60000) + ']'.repeat(60000) + '}'];
  for (let i = 0; i < 200; i++) {
    const body = rnd() < 0.5 ? pick(bodies) : Array.from({ length: Math.floor(rnd() * 200) }, () => String.fromCharCode(Math.floor(rnd() * 128))).join('');
    const r = await b.send(body);
    assert([200, 400, 413].includes(r.status), `status ${r.status} for ${JSON.stringify(body.slice(0, 40))}`);
    if (r.status !== 200) assert(typeof r.body.error === 'string' && Object.keys(r.body).length === 1, JSON.stringify(r.body));
  }
  if (process.env.EV_DEBUG) console.log('fuzz:', accepted, 'accepted,', handled, 'handled,', JSON.stringify([...codes]));
  assertEqual(errors.length, 0);
  assert(accepted > 300 && handled === accepted, `handled what passed and only that (${handled} of ${accepted})`);
  for (const c of codes.keys()) assert(S.GATE_CODES.includes(c), 'a code of the gate: ' + c);
  assert(['unknown_event', 'bad_data', 'not_allowed', 'replayed'].every((c) => codes.get(c) > 50), 'every check was reached: ' + JSON.stringify([...codes]));
  assert(!({}).admin && !({}).extra, 'nothing reached Object.prototype');
});

t('EV13: the app\'s own line: on() and emit() of the server entry use one line, and options that are not options are refused', async () => {
  const line = S.eventLine();
  assert(line === S.eventLine(), 'one line');
  const hi = defineEvent('ev13/hi');
  const off = S.on(hi, () => {});
  assertEqual((await browser(line).one('ev13/hi', {})).ok, true);
  off();
  assertEqual(S.emit(defineEvent('ev13/out', { from: 'server' })), line.stats().connections);
  await assertThrows(() => S.createEventLine({ sesion: () => null }), /no such option: sesion/);
  await assertThrows(() => line.on(hi, 'not a function'), /function to call/);
  line.close();
});
