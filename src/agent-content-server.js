/**
 * Clarity.js: content an AI agent fills — the server's side.
 *
 * The agent never reaches a browser. It calls a tool on the server; the fill is checked against the
 * slot's palette, then against the app's own guards (does this sku exist, is this price the real
 * one), kept, and sent down the event line to the browsers it is for. Every fill — taken or refused —
 * is written to the slot's history with who filled it.
 *
 *   import { fillSlot, guardSlot, slotTools, runSlotTool, slotData } from '@ozsarman/clarityjs/agent-content-server';
 *   import { offers } from '../slots/home.js';
 *
 *   guardSlot(offers, async (blocks, ctx) => {
 *     for (const b of blocks) if (b.type === 'offer' && !(await db.products.has(b.sku))) return ctx.reject('no_such_sku');
 *   });
 *
 *   // hand the agent its tools (MCP, an API, @clarity-js/agent): one per slot
 *   const tools = slotTools([offers]);                     // [{ name: 'fill_home_offers', description, inputSchema }]
 *   const answer = await runSlotTool([offers], call.name, call.input, { to: { user: 42 }, by: 'offers-agent' });
 *
 *   // server render: the page starts with what the slot holds for this visitor
 *   state.__slots = slotData([offers], { user: 42 });
 *
 * Author: Özdemir Şarman
 */

import { eventLine } from './events-server.js';
import { isSlot, slotSchema, checkerSchema } from './agent-content.js';
import { shape, duration } from './events.js';

const CODE = /^[a-z0-9_]{1,40}$/;
const REJECT = Symbol('clarity.slots.reject');

/**
 * @typedef {'all' | { user: string | number } | { connection: string }} SlotAudience
 * @typedef {{ blocks: object[], v: number, by: string, at: number }} SlotFill
 * @typedef {{ at: string, slot: string, to: string, by: string, outcome: 'filled' | 'refused', code: string | null, why: string | null, blocks: number, v: number | null, sent: number }} SlotRecord
 */

function keyOf(to) {
  if (to === 'all' || to == null) return 'all';
  if (typeof to === 'object' && typeof to.connection === 'string') return `connection:${to.connection}`;
  if (typeof to === 'object' && to.user != null) return `user:${to.user}`;
  throw new TypeError("[slots] to is 'all', { user } or { connection }");
}

/**
 * Slots kept by one server. `fillSlot()` and the others below use the app's own (on the app's event line);
 * make one of your own for a second line or a test.
 * @param {{ line?: import('./events-server.js').EventLine, history?: number, now?: () => number }} [options]
 */
export function createSlots({ line = null, history = 200, now = Date.now } = {}) {
  /** @type {Map<string, Map<string, SlotFill>>} */
  const held = new Map();
  /** @type {Map<string, Function[]>} */
  const guards = new Map();
  /** @type {SlotRecord[]} */
  const records = [];
  let version = 0;
  const lineOf = () => line ?? eventLine();

  function note(r) {
    records.push(r);
    if (records.length > history) records.splice(0, records.length - history);
  }

  /**
   * Add a check of your own: it runs after the palette's, before anything is kept or sent.
   * Return `ctx.reject('code')` to refuse the fill.
   * @param {import('./agent-content.js').SlotDefinition} slot
   * @param {(blocks: object[], ctx: { slot: object, to: SlotAudience, by: string, reject: (code?: string) => object }) => unknown} fn
   */
  function guard(slot, fn) {
    if (!isSlot(slot)) throw new TypeError('[slots] guardSlot() takes a slot made with defineSlot()');
    if (typeof fn !== 'function') throw new TypeError('[slots] guardSlot() takes a function');
    const list = guards.get(slot.name) ?? [];
    list.push(fn);
    guards.set(slot.name, list);
    return () => { const i = list.indexOf(fn); if (i >= 0) list.splice(i, 1); };
  }

  /**
   * Fill a slot: check the blocks, run the guards, keep the fill and send it to the browsers it is for.
   * @param {import('./agent-content.js').SlotDefinition} slot
   * @param {unknown} blocks
   * @param {{ to?: SlotAudience, by?: string }} [options]
   * @returns {Promise<{ ok: true, v: number, sent: number } | { ok: false, code: string, why: string }>}
   */
  async function fill(slot, blocks, { to = 'all', by = 'agent' } = {}) {
    if (!isSlot(slot)) throw new TypeError('[slots] fillSlot() takes a slot made with defineSlot()');
    const who = String(by).slice(0, 80) || 'agent';
    const key = keyOf(to);
    const at = now();
    const refuse = (code, why) => {
      note({ at: new Date(at).toISOString(), slot: slot.name, to: key, by: who, outcome: 'refused', code, why, blocks: Array.isArray(blocks) ? blocks.length : 0, v: null, sent: 0 });
      return { ok: false, code, why };
    };
    const c = slot.check(blocks);
    if (!c.ok) return refuse('bad_blocks', c.why);
    const ctx = { slot, to, by: who, reject: (code = 'rejected') => ({ [REJECT]: CODE.test(String(code)) ? String(code) : 'rejected' }) };
    for (const g of guards.get(slot.name) ?? []) {
      let r;
      try { r = await g(c.value, ctx); } catch (e) { return refuse('failed', String(e?.message ?? e).slice(0, 200)); }
      if (r && typeof r === 'object' && r[REJECT]) return refuse(r[REJECT], 'a guard refused it');
    }
    const v = ++version;
    const value = { blocks: c.value, v, by: who, at };
    if (!held.has(slot.name)) held.set(slot.name, new Map());
    held.get(slot.name).set(key, value);
    let sent = 0;
    try { sent = lineOf().emit(slot.event, value, to); } catch (e) { return refuse('not_sent', String(e?.message ?? e).slice(0, 200)); }
    note({ at: new Date(at).toISOString(), slot: slot.name, to: key, by: who, outcome: 'filled', code: null, why: null, blocks: c.value.length, v, sent });
    return { ok: true, v, sent };
  }

  /**
   * What a slot holds for a visitor: theirs if an agent filled it for them, else the one for all, else nothing.
   * @param {import('./agent-content.js').SlotDefinition} slot
   * @param {{ user?: string | number, connection?: string }} [who]
   * @returns {SlotFill | null}
   */
  function content(slot, who = {}) {
    const m = held.get(slot.name);
    if (!m) return null;
    return (who.connection && m.get(`connection:${who.connection}`)) || (who.user != null && m.get(`user:${who.user}`)) || m.get('all') || null;
  }

  /** What to put in the page's data as `__slots`, for useSlot() to start from. */
  function data(slots, who = {}) {
    const out = {};
    for (const s of slots) { const c = content(s, who); if (c) out[s.name] = c; }
    return out;
  }

  /** Empty a slot for an audience (or for everyone, all audiences, when `to` is left out). */
  function clear(slot, to) {
    const m = held.get(slot.name);
    if (!m) return;
    if (to === undefined) held.delete(slot.name); else m.delete(keyOf(to));
  }

  return { fill, guard, content, data, clear, history: (n = 50) => records.slice(-n) };
}

let _slots = null;
/** The app's own slots, on the app's event line. */
export function appSlots() { return (_slots ??= createSlots()); }

export const fillSlot = (slot, blocks, options) => appSlots().fill(slot, blocks, options);
export const guardSlot = (slot, fn) => appSlots().guard(slot, fn);
export const slotContent = (slot, who) => appSlots().content(slot, who);
export const slotData = (slots, who) => appSlots().data(slots, who);
export const slotHistory = (n) => appSlots().history(n);

/** A tool's name for a slot: 'home/offers' → 'fill_home_offers'. */
export const toolName = (slot) => `fill_${slot.name.replace(/[^A-Za-z0-9_]+/g, '_')}`.slice(0, 64);

function paletteText(slot) {
  const kinds = Object.entries(slot.blocks).map(([type, fields]) => `${type} (${Object.entries(fields).map(([k, f]) => `${k}${f.optional ? '?' : ''}`).join(', ') || 'no fields'})`);
  return `Blocks it takes: ${kinds.join('; ')}. ${slot.min ? `At least ${slot.min}, ` : ''}at most ${slot.max}.`;
}

/**
 * Tools of your own for an agent, each passing the event line's gate when it is called (1.22): its input checked
 * against the event line's checkers and rebuilt from them, a rate per agent, the rules (`when: { kind: 'agent' }`),
 * and a line in the same log with the agent's name.
 *
 *   const tools = agentTools([
 *     { name: 'refund', about: 'Refund an order that arrived broken', input: { orderId: text({ pattern: /^o_\w{8}$/ }) },
 *       rate: { max: 5, per: '1h' }, run: async ({ orderId }, ctx) => (await shop.refund(orderId)) ?? ctx.reject('no_such_order') },
 *   ], { line });
 *   tools.list()                                          // [{ name, description, inputSchema }] for MCP or an API
 *   await tools.call('refund', { orderId: 'o_12345678' }, { agent: 'support-agent' })
 *
 * @param {{ name: string, about?: string, input?: Record<string, object>, rate?: { max: number, per: number | string }, run: (input: any, ctx: object) => unknown }[]} tools
 * @param {{ line?: import('./events-server.js').EventLine }} [options]
 */
export function agentTools(tools, { line = null } = {}) {
  const defs = tools.map((t) => {
    if (!t || typeof t.name !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(t.name)) throw new TypeError('[agent] a tool has a name of letters, digits, _ and - (64 at most)');
    if (typeof t.run !== 'function') throw new TypeError(`[agent] the tool ${t.name} needs run(input, ctx)`);
    const rate = t.rate ? { max: t.rate.max, per: duration(t.rate.per) } : { max: 60, per: 60_000 };
    return { name: t.name, about: String(t.about ?? ''), shape: shape(t.input ?? {}), rate, run: t.run, log: t.log ?? [] };
  });
  const lineOf = () => line ?? eventLine();
  return {
    /** The tools as an agent is given them: name, what it does, the JSON Schema of its input (MCP's `inputSchema`). */
    list: () => defs.map((d) => ({ name: d.name, description: d.about, inputSchema: checkerSchema(d.shape) })),
    /** Run a call an agent made. It never throws: what was refused comes back with its code, for the agent to read. */
    async call(name, input, { agent = 'agent', trace = null } = {}) {
      const l = lineOf();
      const d = defs.find((x) => x.name === name);
      if (!d) { await l.pass('agent', { name: String(name).slice(0, 64), unknown: true }, input, { agent, transport: 'tool', trace }, () => null); return { ok: false, code: 'unknown_tool', text: `There is no tool named ${name}. The tools are: ${defs.map((x) => x.name).join(', ')}.` }; }
      const r = await l.pass('agent', d, input, { agent, transport: 'tool', trace }, (value, ctx) => d.run(value, { ...ctx, reject: l.reject }));
      return r.ok ? { ok: true, value: r.value, text: 'Done.' } : { ok: false, code: r.code, text: `Refused (${r.code})${r.why ? ': ' + r.why : ''}.` };
    },
  };
}

/**
 * One tool per slot, for an agent: a name, what the slot is for, and the JSON Schema of a fill.
 * The shape is MCP's (`inputSchema`); for an API that calls it `input_schema`, rename the key.
 * @param {import('./agent-content.js').SlotDefinition[]} slots
 */
export function slotTools(slots) {
  return slots.map((s) => ({
    name: toolName(s),
    description: `Fill the "${s.name}" area of the page.${s.about ? ' ' + s.about + '.' : ''} ${paletteText(s)} You choose the blocks and their values; the page draws them with its own components. Anything not in the palette is refused.`.replace(/\.\./g, '.'),
    inputSchema: slotSchema(s),
  }));
}

/**
 * Run a tool an agent called: fill the slot it names. What comes back is for the agent to read.
 * @param {import('./agent-content.js').SlotDefinition[]} slots
 * @param {string} name
 * @param {unknown} input   `{ blocks: [...] }`
 * @param {{ to?: SlotAudience, by?: string, slots?: ReturnType<typeof createSlots> }} [options]
 * @returns {Promise<{ ok: boolean, text: string, result: object }>}
 */
export async function runSlotTool(slots, name, input, { to = 'all', by = 'agent', slots: store = appSlots(), line = null, trace = null } = {}) {
  const slot = slots.find((s) => toolName(s) === name);
  if (!slot) {
    if (line) await line.pass('agent', { name, unknown: true }, input, { agent: by, transport: 'tool', trace }, () => null);
    return { ok: false, text: `There is no tool named ${name}. The tools are: ${slots.map(toolName).join(', ')}.`, result: { ok: false, code: 'unknown_tool' } };
  }
  const ok = input && typeof input === 'object' && !Array.isArray(input) && Object.keys(input).every((k) => k === 'blocks');
  if (!ok) return { ok: false, text: 'The input is { "blocks": [ ... ] } and nothing else.', result: { ok: false, code: 'bad_input' } };
  let r;
  if (line) {
    // 1.22: the call passes the line's gate as an agent's (the rules, its rate) and leaves a line in its log
    const passed = await line.pass('agent', { name, shape: null, rate: { max: 30, per: 60_000 } }, input, { agent: by, transport: 'tool', trace }, async () => {
      r = await store.fill(slot, input.blocks, { to, by });
      return r.ok ? r : line.reject(r.code);
    });
    if (!passed.ok && !r) r = { ok: false, code: passed.code, why: 'the gate refused the call' };
  } else r = await store.fill(slot, input.blocks, { to, by });
  return r.ok
    ? { ok: true, text: `Filled ${slot.name} with ${input.blocks.length} block(s); sent to ${r.sent} browser(s).`, result: r }
    : { ok: false, text: `Refused (${r.code}): ${r.why}. Nothing was shown. ${paletteText(slot)}`, result: r };
}
