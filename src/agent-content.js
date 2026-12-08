/**
 * Clarity.js: content an AI agent fills — a place on a page whose blocks an agent chooses, and that
 * the app draws with its own components.
 *
 * An agent that writes a page's HTML can write anything into it. Here it cannot: the app names the
 * place (a slot), the kinds of block that may go there and what each block holds, checked as the
 * event line checks an event. The agent sends data — "an offer: this title, this price, this sku" —
 * and the app's own components draw it. No markup, no style, no script, no link the app did not
 * make comes from the agent; a block that is not in the palette, a field that is not declared or a
 * value out of range refuses the whole fill.
 *
 *   // slots/home.js — imported by the page and the server
 *   import { defineSlot } from '@ozsarman/clarityjs/agent-content';
 *   import { text, number, optional, oneOf } from '@ozsarman/clarityjs/events';
 *
 *   export const offers = defineSlot('home/offers', {
 *     about: 'Offers on the home page, chosen for this visitor from what they looked at',
 *     blocks: {
 *       headline: { text: text({ max: 80 }) },
 *       offer: { title: text({ max: 60 }), price: number({ min: 0 }), sku: text({ pattern: /^[A-Z0-9-]{3,20}$/ }), badge: optional(oneOf('new', 'sale')) },
 *     },
 *     max: 6,
 *   });
 *
 *   // in a component: the blocks are data; the app draws them
 *   const shown = useSlot(offers);              // shown.blocks() · shown.by() · shown.at()
 *
 *   // on the server (agent-content-server.js): an agent fills it, the line carries it to the browsers
 *   fillSlot(offers, [{ type: 'headline', text: 'For your next trip' }, { type: 'offer', … }], { to: { user: 42 }, by: 'offers-agent' });
 *
 * What the agent is given is a tool per slot (slotTools()): its name, the slot's `about` and a JSON
 * Schema of the palette, so any model that calls tools — through MCP, an API, @clarity-js/agent —
 * fills it the same way. What it filled is marked as filled by an agent (`by`), so a page can say so.
 *
 * Author: Özdemir Şarman
 */

import { signal } from './runtime.js';
import { defineEvent, shape, list, text, int, isEvent, on as onEvent } from './events.js';

const SLOT_NAME = /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/i;
const TYPE_NAME = /^[a-z][a-z0-9_]{0,39}$/i;
const yes = (value) => ({ ok: true, value });
const no = (why) => ({ ok: false, why });

/**
 * A checker for one block of a palette: `{ type, …fields }`, the fields being those of its type and no other.
 * @param {Record<string, Record<string, import('./events.js').Checker>>} blocks
 */
function blockChecker(blocks) {
  const shapes = new Map(Object.entries(blocks).map(([type, fields]) => [type, shape(fields)]));
  return Object.freeze({
    __check: true, kind: 'block', spec: Object.freeze({ types: Object.freeze([...shapes.keys()]) }),
    check(v) {
      if (v === null || typeof v !== 'object' || Array.isArray(v)) return no('not a block');
      const proto = Object.getPrototypeOf(v);
      if (proto !== Object.prototype && proto !== null) return no('not a plain object');
      const type = v.type;
      if (typeof type !== 'string' || !shapes.has(type)) return no(`not a kind of block this slot takes (${[...shapes.keys()].join(', ')})`);
      const { type: _t, ...rest } = v;
      const c = shapes.get(type).check(rest);
      if (!c.ok) return no(`${type}: ${c.why}`);
      return yes({ type, ...c.value });
    },
  });
}

/**
 * @typedef {object} SlotDefinition
 * @property {true} __slot
 * @property {string} name
 * @property {string} about                     what the slot is for, in words an agent reads
 * @property {Record<string, Record<string, import('./events.js').Checker>>} blocks   the palette
 * @property {number} max                        blocks at most
 * @property {number} min                        blocks at least
 * @property {import('./events.js').EventDefinition} event   the server's event that carries a fill to the browsers
 * @property {(blocks: unknown) => ({ ok: true, value: object[] } | { ok: false, why: string })} check
 */

/**
 * Define a slot: a place an agent fills with blocks from a palette. Import the result on both sides.
 * @param {string} name    e.g. 'home/offers'
 * @param {object} options
 * @param {Record<string, Record<string, import('./events.js').Checker>>} options.blocks  each kind of block and its fields
 * @param {string} [options.about]   what the slot is for (the agent reads it)
 * @param {number} [options.max]     blocks at most (12)
 * @param {number} [options.min]     blocks at least (0: an agent may empty it)
 * @returns {SlotDefinition}
 */
export function defineSlot(name, { blocks, about = '', max = 12, min = 0 } = {}) {
  if (typeof name !== 'string' || name.length > 60 || !SLOT_NAME.test(name)) throw new TypeError(`[slots] not a name for a slot: ${JSON.stringify(name)}`);
  if (!blocks || typeof blocks !== 'object' || !Object.keys(blocks).length) throw new TypeError(`[slots] ${name}: blocks names each kind of block and its fields, e.g. { offer: { title: text() } }`);
  for (const [type, fields] of Object.entries(blocks)) {
    if (!TYPE_NAME.test(type)) throw new TypeError(`[slots] ${name}: "${type}" is not a name for a kind of block (letters, digits and _)`);
    if (fields && Object.prototype.hasOwnProperty.call(fields, 'type')) throw new TypeError(`[slots] ${name}: a block's field cannot be named "type" (it says which kind the block is)`);
  }
  if (!Number.isInteger(max) || max < 1 || max > 100) throw new TypeError(`[slots] ${name}: max is a whole number from 1 to 100`);
  if (!Number.isInteger(min) || min < 0 || min > max) throw new TypeError(`[slots] ${name}: min is a whole number from 0 to max`);
  const item = blockChecker(blocks);
  const all = list(item, { min, max });
  const event = defineEvent(`slot/${name}`, {
    from: 'server',
    data: { blocks: all, v: int({ min: 0 }), by: text({ max: 80 }), at: int({ min: 0 }) },
  });
  return Object.freeze({
    __slot: true, name, about: String(about), blocks: Object.freeze({ ...blocks }), max, min, event,
    check: (v) => all.check(v),
  });
}

/** Whether a value is what defineSlot() returns. */
export const isSlot = (s) => !!s && s.__slot === true && typeof s.name === 'string' && isEvent(s.event);

/**
 * The JSON Schema of a checker made with the event line's text(), int(), number(), bool(), oneOf(), list(), shape().
 * @param {import('./events.js').Checker} c
 * @returns {object}
 */
export function checkerSchema(c) {
  const s = c.spec ?? {};
  switch (c.kind) {
    case 'text': {
      const out = { type: 'string' };
      if (s.min) out.minLength = s.min;
      if (s.max != null) out.maxLength = s.max;
      if (s.pattern) out.pattern = s.pattern;
      return out;
    }
    case 'int': case 'number': {
      const out = { type: c.kind === 'int' ? 'integer' : 'number' };
      if (s.min != null && s.min > -Number.MAX_VALUE && s.min > Number.MIN_SAFE_INTEGER) out.minimum = s.min;
      if (s.max != null && s.max < Number.MAX_VALUE && s.max < Number.MAX_SAFE_INTEGER) out.maximum = s.max;
      return out;
    }
    case 'bool': return { type: 'boolean' };
    case 'oneOf': return { enum: [...(s.values ?? [])] };
    case 'list': {
      const out = { type: 'array', items: s.item ? checkerSchema(s.item) : {} };
      if (s.min) out.minItems = s.min;
      if (s.max != null) out.maxItems = s.max;
      return out;
    }
    case 'shape': return fieldsSchema(c.fields ?? {});
    default: return {};
  }
}

function fieldsSchema(fields, extra = {}) {
  const properties = { ...extra };
  const required = Object.keys(extra);
  for (const [k, f] of Object.entries(fields)) {
    properties[k] = checkerSchema(f);
    if (!f.optional) required.push(k);
  }
  return { type: 'object', properties, required, additionalProperties: false };
}

/**
 * The JSON Schema of a slot's fill: `{ blocks: [ { type: 'offer', … }, … ] }`, one branch per kind of block.
 * @param {SlotDefinition} slot
 */
export function slotSchema(slot) {
  const branches = Object.entries(slot.blocks).map(([type, fields]) => fieldsSchema(fields, { type: { const: type } }));
  const items = branches.length === 1 ? branches[0] : { oneOf: branches };
  return {
    type: 'object',
    properties: { blocks: { type: 'array', items, minItems: slot.min, maxItems: slot.max } },
    required: ['blocks'],
    additionalProperties: false,
  };
}

// ─── the page's side ─────────────────────────────────────────────────────────

/** What the server put in the page for a slot (`window.__CLARITY_DATA__.__slots`). */
function fromPage(name) {
  if (typeof window === 'undefined') return null;
  let all = window.__CLARITY_DATA__;
  if (!all && typeof document !== 'undefined') {
    const el = document.getElementById?.('__CLARITY_DATA__');
    try { all = el ? JSON.parse(el.textContent) : null; } catch { all = null; }
  }
  const v = all?.__slots?.[name];
  return v && Array.isArray(v.blocks) ? v : null;
}

/**
 * A slot's content in a component: what the server rendered into the page, then every fill the line brings.
 * A fill the page receives is checked again against the palette before it is shown.
 * @param {SlotDefinition} slot
 * @param {{ initial?: object[], events?: { on: Function } }} [options]  `events`: an event client of your own (createEventClient())
 * @returns {{ blocks: () => object[], by: () => string | null, at: () => number | null, version: () => number, stop: () => void }}
 */
export function useSlot(slot, { initial = [], events = null } = {}) {
  if (!isSlot(slot)) throw new TypeError('[slots] useSlot() takes a slot made with defineSlot()');
  const first = fromPage(slot.name);
  const checked = slot.check(first ? first.blocks : initial);
  const state = signal({ blocks: checked.ok ? checked.value : [], v: first?.v ?? 0, by: first?.by ?? null, at: first?.at ?? null });
  const stop = (events ?? { on: onEvent }).on(slot.event, (data) => {
    if (data.v < state.get().v) return;                       // an older fill that arrived late
    const c = slot.check(data.blocks);
    if (!c.ok) return;
    state.set({ blocks: c.value, v: data.v, by: data.by, at: data.at });
  });
  return {
    blocks: () => state.get().blocks,
    by: () => state.get().by,
    at: () => state.get().at,
    version: () => state.get().v,
    stop: typeof stop === 'function' ? stop : () => {},
  };
}
