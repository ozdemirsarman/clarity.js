/**
 * 1.19 (notes): content an AI agent fills. A slot names the kinds of block that may go in a place and
 * what each holds; an agent's fill is checked against it, then against the app's guards, kept, and sent
 * down the event line to the browsers it is for. The agent sends data, never markup.
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, assertThrows, SRC, flush } from './harness.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const E = await import(pathToFileURL(path.join(SRC, 'events.js')).href);
const S = await import(pathToFileURL(path.join(SRC, 'events-server.js')).href);
const A = await import(pathToFileURL(path.join(SRC, 'agent-content.js')).href);
const AS = await import(pathToFileURL(path.join(SRC, 'agent-content-server.js')).href);
const { text, number, int, bool, oneOf, optional, list } = E;

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const ORIGIN = 'http://app.test';

const offers = A.defineSlot('home/offers', {
  about: 'Offers on the home page, chosen for this visitor',
  blocks: {
    headline: { text: text({ max: 80 }) },
    offer: { title: text({ max: 60 }), price: number({ min: 0 }), sku: text({ pattern: /^[A-Z0-9-]{3,20}$/ }), badge: optional(oneOf('new', 'sale')) },
  },
  max: 4,
});
const good = [{ type: 'headline', text: 'For your next trip' }, { type: 'offer', title: 'Night ferry', price: 42.5, sku: 'FER-1', badge: 'sale' }];

t('AC1: a slot is defined once and checks a fill as the event line checks an event: kinds, fields, ranges, how many; what passes is rebuilt from the palette', () => {
  assertEqual(offers.name, 'home/offers');
  assert(Object.isFrozen(offers) && A.isSlot(offers) && !A.isSlot({ name: 'x' }));
  assertEqual(offers.event.name, 'slot/home/offers');
  assertEqual(offers.event.from, 'server', 'only the server sends a fill');
  const ok = offers.check(good);
  assert(ok.ok, ok.why);
  assertEqual(JSON.stringify(ok.value), JSON.stringify(good));
  const cases = [
    [[{ type: 'script', src: 'x' }], /not a kind of block this slot takes \(headline, offer\)/],
    [[{ text: 'no type' }], /not a kind of block/],
    [[{ type: 'headline', text: 'x', html: '<b>x</b>' }], /a field that is not in the definition: html/],
    [[{ type: 'offer', title: 'x', price: -1, sku: 'ABC' }], /price: not a number in range/],
    [[{ type: 'offer', title: 'x', price: 1, sku: 'abc def' }], /sku: pattern/],
    [[{ type: 'offer', title: 'x', price: 1, sku: 'ABC', badge: 'free' }], /badge: not one of the values/],
    [[1, 2, 3, 4, 5].map(() => good[0]), /not a list of the right length/],
    ['<div>', /not a list/],
    [[Object.assign(Object.create({ evil: 1 }), { type: 'headline', text: 'x' })], /not a plain object/],
  ];
  for (const [blocks, why] of cases) {
    const c = offers.check(blocks);
    assert(!c.ok && why.test(c.why), `${JSON.stringify(blocks).slice(0, 60)} → ${c.why}`);
  }
  assertThrows(() => A.defineSlot('bad name!', { blocks: { a: {} } }), /not a name for a slot/);
  assertThrows(() => A.defineSlot('x', { blocks: {} }), /blocks names each kind/);
  assertThrows(() => A.defineSlot('x', { blocks: { a: { type: text() } } }), /cannot be named "type"/);
  assertThrows(() => A.defineSlot('x', { blocks: { 'a-b': {} } }), /not a name for a kind of block/);
  assertThrows(() => A.defineSlot('x', { blocks: { a: {} }, max: 0 }), /max is a whole number/);
});

t('AC2: an agent is given one tool per slot: its name, what the slot is for and a JSON Schema with one branch per kind of block', () => {
  const [tool] = AS.slotTools([offers]);
  assertEqual(tool.name, 'fill_home_offers');
  assert(tool.description.includes('Offers on the home page, chosen for this visitor') && tool.description.includes('offer (title, price, sku, badge?)') && tool.description.includes('at most 4'), tool.description);
  const s = tool.inputSchema;
  assertEqual(s.required.join(), 'blocks');
  assertEqual(s.additionalProperties, false);
  assertEqual(s.properties.blocks.maxItems, 4);
  const [head, offer] = s.properties.blocks.items.oneOf;
  assertEqual(JSON.stringify(head), JSON.stringify({ type: 'object', properties: { type: { const: 'headline' }, text: { type: 'string', maxLength: 80 } }, required: ['type', 'text'], additionalProperties: false }));
  assertEqual(offer.properties.price.minimum, 0);
  assertEqual(offer.properties.sku.pattern, '^[A-Z0-9-]{3,20}$');
  assertEqual(JSON.stringify(offer.properties.badge), JSON.stringify({ enum: ['new', 'sale'] }));
  assertEqual(offer.required.join(), 'type,title,price,sku', 'an optional field is not required');
  assertEqual(JSON.stringify(A.checkerSchema(list(int({ min: 1, max: 9 }), { max: 3 }))), JSON.stringify({ type: 'array', items: { type: 'integer', minimum: 1, maximum: 9 }, maxItems: 3 }));
  assertEqual(JSON.stringify(A.checkerSchema(bool())), JSON.stringify({ type: 'boolean' }));
});

/** A browser's stream on a line: `heard` fills with the events that come down. */
async function listen(line, headers = {}) {
  const hello = await line.fetch(new Request(ORIGIN + '/_clarity/events/hello', { headers }));
  const cookie = hello.headers.get('set-cookie').split(';')[0];
  const r = await line.fetch(new Request(ORIGIN + '/_clarity/events/stream', { headers: { cookie, ...headers } }));
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  const heard = [];
  let rest = '';
  (async () => {
    for (;;) {
      const { done, value } = await reader.read().catch(() => ({ done: true }));
      if (done) break;
      rest += dec.decode(value, { stream: true });
      let at;
      while ((at = rest.indexOf('\n\n')) >= 0) {
        const block = rest.slice(0, at); rest = rest.slice(at + 2);
        const data = /^data: (.*)$/m.exec(block)?.[1];
        if (data) heard.push(JSON.parse(data));
      }
    }
  })();
  await tick();
  return { heard, close: () => reader.cancel() };
}

t('AC3: a fill is checked, guarded, kept and sent to the browsers it is for; a refused fill shows nothing and says why; every fill is in the history with who made it', async () => {
  const clock = { t: 1_800_000_000_000 };
  const line = S.createEventLine({ secret: 's', now: () => clock.t, session: (req) => (req.headers.get('x-user') ? { userId: req.headers.get('x-user') } : null) });
  const slots = AS.createSlots({ line, now: () => clock.t });
  const ada = await listen(line, { 'x-user': 'ada' });
  const bob = await listen(line, { 'x-user': 'bob' });
  slots.guard(offers, (blocks, ctx) => { if (blocks.some((b) => b.type === 'offer' && b.sku === 'GONE-1')) return ctx.reject('no_such_sku'); });

  const r1 = await slots.fill(offers, good, { to: { user: 'ada' }, by: 'offers-agent' });
  assert(r1.ok && r1.sent === 1, JSON.stringify(r1));
  await tick(5);
  assertEqual(ada.heard.length, 1);
  assertEqual(bob.heard.length, 0, 'a fill for one visitor goes to that visitor only');
  assertEqual(ada.heard[0].name, 'slot/home/offers');
  assertEqual(JSON.stringify(ada.heard[0].data.blocks), JSON.stringify(good));
  assertEqual(ada.heard[0].data.by, 'offers-agent');

  const r2 = await slots.fill(offers, [{ type: 'offer', title: 'x', price: 1, sku: 'GONE-1' }], { by: 'offers-agent' });
  assertEqual(JSON.stringify(r2), JSON.stringify({ ok: false, code: 'no_such_sku', why: 'a guard refused it' }));
  const r3 = await slots.fill(offers, [{ type: 'headline', text: '<img src=x onerror=alert(1)>', style: 'x' }], { by: 'offers-agent' });
  assert(!r3.ok && r3.code === 'bad_blocks' && /style/.test(r3.why));
  await tick(5);
  assertEqual(ada.heard.length + bob.heard.length, 1, 'nothing refused reaches a browser');

  const r4 = await slots.fill(offers, [good[0]], { by: 'news-agent' });
  assert(r4.ok && r4.sent === 2 && r4.v > r1.v);
  assertEqual(JSON.stringify(slots.content(offers, { user: 'ada' }).blocks), JSON.stringify(good), "a visitor's own fill comes before the one for all");
  assertEqual(slots.content(offers, { user: 'carl' }).by, 'news-agent');
  assertEqual(Object.keys(slots.data([offers], { user: 'carl' })).join(), 'home/offers');

  const h = slots.history();
  assertEqual(h.map((x) => `${x.outcome}:${x.code ?? ''}:${x.by}:${x.to}`).join(' | '), 'filled::offers-agent:user:ada | refused:no_such_sku:offers-agent:all | refused:bad_blocks:offers-agent:all | filled::news-agent:all');
  slots.clear(offers, { user: 'ada' });
  assertEqual(slots.content(offers, { user: 'ada' }).by, 'news-agent');
  ada.close(); bob.close(); line.close();
});

t('AC4: a tool call is run and answered in words an agent reads; a wrong tool or a wrong input is answered, not thrown', async () => {
  const line = S.createEventLine({ secret: 's' });
  const slots = AS.createSlots({ line });
  const ok = await AS.runSlotTool([offers], 'fill_home_offers', { blocks: good }, { by: 'a1', slots });
  assert(ok.ok && /Filled home\/offers with 2 block\(s\)/.test(ok.text), ok.text);
  const bad = await AS.runSlotTool([offers], 'fill_home_offers', { blocks: [{ type: 'banner' }] }, { slots });
  assert(!bad.ok && /Refused \(bad_blocks\)/.test(bad.text) && /Blocks it takes: headline \(text\); offer/.test(bad.text), bad.text);
  assertEqual((await AS.runSlotTool([offers], 'fill_nowhere', {}, { slots })).result.code, 'unknown_tool');
  assertEqual((await AS.runSlotTool([offers], 'fill_home_offers', { blocks: [], extra: 1 }, { slots })).result.code, 'bad_input');
  line.close();
});

t('AC5: in the page, useSlot() starts from what the server rendered, takes each newer fill, and checks it again before showing it', async () => {
  const handlers = [];
  const events = { on: (def, fn) => { handlers.push({ def, fn }); return () => {}; } };
  globalThis.window.__CLARITY_DATA__ = { __slots: { 'home/offers': { blocks: [good[0]], v: 3, by: 'news-agent', at: 1 } } };
  try {
    const s = A.useSlot(offers, { events });
    assertEqual(s.blocks().length, 1);
    assertEqual(s.by(), 'news-agent');
    assertEqual(handlers[0].def, offers.event);
    handlers[0].fn({ blocks: good, v: 5, by: 'offers-agent', at: 2 });
    await flush();
    assertEqual(s.blocks().length, 2);
    assertEqual(s.version(), 5);
    handlers[0].fn({ blocks: [], v: 4, by: 'late', at: 3 });
    assertEqual(s.by(), 'offers-agent', 'an older fill that arrives late is not shown');
    handlers[0].fn({ blocks: [{ type: 'iframe', src: 'x' }], v: 9, by: 'x', at: 4 });
    assertEqual(s.blocks().length, 2, 'what the palette does not take is not shown, even from the server');
  } finally { delete globalThis.window.__CLARITY_DATA__; }
});
