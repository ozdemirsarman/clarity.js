/**
 * 1.22: one gate for all. A server action called through a router given the line, and a tool an agent calls, pass
 * the gate the events pass — the door, the shape, who may, the same call twice, the rate, the rules — and leave a
 * line in the same log, in the same chain, with the same trace.
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, SRC } from './harness.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const E = await import(pathToFileURL(path.join(SRC, 'events.js')).href);
const S = await import(pathToFileURL(path.join(SRC, 'events-server.js')).href);
const A = await import(pathToFileURL(path.join(SRC, 'server-actions.js')).href);
const AC = await import(pathToFileURL(path.join(SRC, 'agent-content.js')).href);
const AS = await import(pathToFileURL(path.join(SRC, 'agent-content-server.js')).href);
const { text, int, defineEvent } = E;

const ORIGIN = 'http://app.test';
const lineFor = (more = {}) => S.createEventLine({
  secret: 'gate-secret', onError: () => {}, address: (req) => req.headers.get('x-ip') ?? '10.0.0.1',
  session: (req) => (req.headers.get('x-user') ? { userId: req.headers.get('x-user'), roles: (req.headers.get('x-roles') ?? '').split(',').filter(Boolean) } : null),
  ...more,
});
const call = (handler, name, input, headers = {}) => handler(new Request(`${ORIGIN}/_clarity/actions/${encodeURIComponent(name)}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN, ...headers }, body: JSON.stringify({ input }) }));
const answer = async (r) => ({ status: r.status, ...(await r.json()), trace: r.headers.get('x-clarity-trace') });

t('GA1: a server action through a router given the line: its input checked and rebuilt, who may call it, its rate, the same call twice, a code of its own — each refused before or after, each a line in the log', async () => {
  const line = lineFor();
  let ran = 0;
  const refund = A.defineServerAction('gate-test/refund', async ({ orderId, amount }, ctx) => {
    ran++;
    if (orderId === 'o_gone0000') return ctx.reject('no_such_order');
    return { refunded: amount, by: ctx.session.userId, trace: ctx.trace };
  }, { input: { orderId: text({ pattern: /^o_[a-z0-9]{8}$/ }), amount: int({ min: 1, max: 500 }) }, needs: 'support', rate: { max: 3, per: '1m' }, log: ['orderId'] });
  const router = A.createActionRouter({ refund }).fetch({ line });
  const support = { 'x-user': 'sam', 'x-roles': 'support' };

  const ok = await answer(await call(router, 'gate-test/refund', { orderId: 'o_12345678', amount: 20 }, support));
  assertEqual(ok.status, 200);
  assertEqual(JSON.stringify(ok.data), JSON.stringify({ refunded: 20, by: 'sam', trace: ok.trace }), 'the handler had the session and the trace');
  const cases = [
    [{ orderId: 'o_12345678', amount: 20, admin: true }, support, 400, 'bad_data', 'a field the input does not have'],
    [{ orderId: '1; DROP TABLE', amount: 20 }, support, 400, 'bad_data', 'not the pattern'],
    [{ orderId: 'o_12345678', amount: 20 }, { 'x-user': 'eve' }, 403, 'not_allowed', 'not support'],
    [{ orderId: 'o_gone0000', amount: 5 }, support, 422, 'no_such_order', 'the handler\'s own code'],
  ];
  for (const [input, headers, status, code, why] of cases) {
    const r = await answer(await call(router, 'gate-test/refund', input, headers));
    assertEqual(`${r.status} ${r.error}`, `${status} ${code}`, why);
  }
  assertEqual(ran, 2, 'the handler ran for the good call and for the one it refused itself, never for what the gate refused');
  assertEqual((await answer(await call(router, 'gate-test/refund', { orderId: 'o_12345679', amount: 20 }, support))).status, 200, 'the third that reached the rate');
  assertEqual((await answer(await call(router, 'gate-test/refund', { orderId: 'o_12345678', amount: 20 }, support))).error, 'too_fast', 'the fourth in a minute');
  assertEqual((await answer(await call(router, 'gate-test/nowhere', {}, support))).status, 404);
  // the door
  assertEqual((await answer(await call(router, 'gate-test/refund', {}, { ...support, origin: 'http://evil.test' }))).error, 'forbidden', 'another site');
  const form = await router(new Request(`${ORIGIN}/_clarity/actions/gate-test%2Frefund`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN, ...support }, body: 'input=x' }));
  assertEqual(form.status, 415, 'a form, which another site may post without asking first, is refused');
  // the log: the same lines as events', in the same chain
  const lines = line.log.recent(20).filter((r) => r.kind === 'action');
  assertEqual(lines.map((r) => `${r.outcome}:${r.code ?? ''}:${r.stage}`).join(' | '), 'accepted::handler | rejected:bad_data:gate | rejected:bad_data:gate | rejected:not_allowed:gate | rejected:no_such_order:handler | accepted::handler | rejected:too_fast:gate | rejected:unknown_event:gate | rejected:forbidden:gate | rejected:forbidden:gate');
  assertEqual(lines[0].trace, ok.trace);
  assertEqual(JSON.stringify(lines[0].data), JSON.stringify({ orderId: 'o_12345678' }), 'only the field the definition lets the log keep');
  assert(line.log.verify().ok, 'one chain');
  line.close();
});

t('GA2: the same call twice (an idempotency key) is answered as the first and not run again; the rules see actions too (when: { kind }), and a block from events stops actions', async () => {
  const line = lineFor({ rules: [{ id: 'no-night-refunds', when: { kind: 'action', event: 'gate-test2/*' }, then: 'reject', code: 'not_now' }], rulesMode: 'watch' });
  let ran = 0;
  const pay = A.defineServerAction('gate-test2/pay', async ({ cents }) => { ran++; return { paid: cents, n: ran }; }, { input: { cents: int({ min: 1 }) } });
  const router = A.createActionRouter({ pay }).fetch({ line });
  const a = await answer(await call(router, 'gate-test2/pay', { cents: 100 }, { 'idempotency-key': 'pay-0001-abcd' }));
  const b = await answer(await call(router, 'gate-test2/pay', { cents: 100 }, { 'idempotency-key': 'pay-0001-abcd' }));
  assertEqual(JSON.stringify([a.data, b.data]), JSON.stringify([{ paid: 100, n: 1 }, { paid: 100, n: 1 }]), 'the second answer is the first');
  assertEqual(ran, 1, 'paid once');
  assert(line.log.recent(1)[0].again === true);
  assertEqual(JSON.stringify(line.log.recent(3).find((r) => r.kind === 'action').rules), JSON.stringify([{ id: 'no-night-refunds', then: 'reject', enforced: false }]), 'watched first');
  line.rules.setMode('enforce');
  assertEqual((await answer(await call(router, 'gate-test2/pay', { cents: 5 }))).error, 'not_now');
  // a rule on events blocks an address; its actions are refused at the door as well
  line.rules.set([{ id: 'burst', when: { code: 'bad_data', count: { over: 1, per: '1m', by: 'ip' } }, then: 'block' }]);
  await answer(await call(router, 'gate-test2/pay', { cents: -1 }, { 'x-ip': '203.0.113.5' }));
  await answer(await call(router, 'gate-test2/pay', { cents: -1 }, { 'x-ip': '203.0.113.5' }));
  const c = await answer(await call(router, 'gate-test2/pay', { cents: 5 }, { 'x-ip': '203.0.113.5' }));
  assertEqual(`${c.status} ${c.error}`, '429 blocked');
  line.close();
});

t('GA3: a router without a line is as it was, but an action that says its input still refuses what does not fit it', async () => {
  const echo = A.defineServerAction('gate-test3/echo', async ({ word }) => ({ word }), { input: { word: text({ max: 5 }) } });
  const plain = A.defineServerAction('gate-test3/plain', async (x) => x);
  const router = A.createActionRouter({ echo, plain }).fetch();
  assertEqual(JSON.stringify((await answer(await call(router, 'gate-test3/echo', { word: 'hi' }))).data), JSON.stringify({ word: 'hi' }));
  const bad = await answer(await call(router, 'gate-test3/echo', { word: 'far too long' }));
  assertEqual(bad.status, 400);
  assert(/bad_data/.test(bad.error));
  assertEqual(JSON.stringify((await answer(await call(router, 'gate-test3/plain', { any: [1, 2] }))).data), JSON.stringify({ any: [1, 2] }), 'an action without a spec takes what it is given, as before');
});

t('GA4: an agent\'s tools pass the same gate: their input checked, a rate per agent, the rules (kind: agent), a line with the agent\'s name; a call never throws', async () => {
  const line = lineFor({ rules: [{ id: 'no-big-refunds', when: { kind: 'agent', event: 'refund', field: { amount: { over: 100 } } }, then: 'reject', code: 'ask_a_human' }] });
  const done = [];
  const tools = AS.agentTools([
    { name: 'refund', about: 'Refund an order that arrived broken', input: { orderId: text({ pattern: /^o_\w{8}$/ }), amount: int({ min: 1 }) }, rate: { max: 3, per: '1h' }, run: async (x, ctx) => { done.push([x, ctx.agent]); return x.orderId === 'o_nothere1' ? ctx.reject('no_such_order') : { refunded: x.amount }; } },
  ], { line });
  const [def] = tools.list();
  assertEqual(def.name, 'refund');
  assertEqual(def.inputSchema.properties.orderId.pattern, '^o_\\w{8}$');
  assertEqual(JSON.stringify(await tools.call('refund', { orderId: 'o_12345678', amount: 30 }, { agent: 'support-bot' })), JSON.stringify({ ok: true, value: { refunded: 30 }, text: 'Done.' }));
  assertEqual((await tools.call('refund', { orderId: 'o_12345678', amount: 900 }, { agent: 'support-bot' })).code, 'ask_a_human', 'a rule sends the big one to a person');
  assertEqual((await tools.call('refund', { orderId: 'x', amount: 1 }, { agent: 'support-bot' })).code, 'bad_data');
  assertEqual((await tools.call('refund', { orderId: 'o_nothere1', amount: 1 }, { agent: 'support-bot' })).code, 'no_such_order');
  assertEqual((await tools.call('refund', { orderId: 'o_12345678', amount: 1 }, { agent: 'support-bot' })).code, 'too_fast', 'three in an hour for this agent (a refused one counts once it reached the rate)');
  assertEqual((await tools.call('refund', { orderId: 'o_12345678', amount: 1 }, { agent: 'other-bot' })).ok, true, 'another agent has its own count');
  assertEqual((await tools.call('wire_money', {}, { agent: 'support-bot' })).code, 'unknown_tool');
  assertEqual(done.length, 3);
  const lines = line.log.recent(20).filter((r) => r.kind === 'agent');
  assertEqual(lines.map((r) => `${r.user}:${r.outcome}:${r.code ?? ''}`).join(' | '), 'agent:support-bot:accepted: | agent:support-bot:rejected:ask_a_human | agent:support-bot:rejected:bad_data | agent:support-bot:rejected:no_such_order | agent:support-bot:rejected:too_fast | agent:other-bot:accepted: | agent:support-bot:rejected:unknown_event');
  assert(lines.every((r) => r.transport === 'tool'));
  line.close();
});

t('GA5: an agent filling a slot with a line passes the gate too: the line log has the call, taken or refused, beside the slot\'s own history', async () => {
  const line = lineFor();
  const slot = AC.defineSlot('gate/news', { blocks: { note: { text: text({ max: 40 }) } }, max: 2 });
  const store = AS.createSlots({ line });
  const ok = await AS.runSlotTool([slot], 'fill_gate_news', { blocks: [{ type: 'note', text: 'hello' }] }, { by: 'news-agent', slots: store, line });
  assert(ok.ok, ok.text);
  const bad = await AS.runSlotTool([slot], 'fill_gate_news', { blocks: [{ type: 'script' }] }, { by: 'news-agent', slots: store, line });
  assert(!bad.ok && /bad_blocks/.test(bad.text));
  await AS.runSlotTool([slot], 'fill_nowhere', { blocks: [] }, { by: 'news-agent', slots: store, line });
  const lines = line.log.recent(20).filter((r) => r.kind === 'agent');
  assertEqual(lines.map((r) => `${r.name}:${r.outcome}:${r.code ?? ''}`).join(' | '), 'fill_gate_news:accepted: | fill_gate_news:rejected:bad_blocks | fill_nowhere:rejected:unknown_event');
  assertEqual(store.history().length, 2, 'and the slot keeps its own history');
  line.close();
});
