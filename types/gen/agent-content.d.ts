// Written by scripts/gen-types.mjs from src/agent-content.js. Do not edit: edit the source and run the script.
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
export function defineSlot(name: string, { blocks, about, max, min }?: {
    blocks: Record<string, Record<string, import("./events.js").Checker>>;
    about?: string;
    max?: number;
    min?: number;
}): SlotDefinition;
/**
 * The JSON Schema of a checker made with the event line's text(), int(), number(), bool(), oneOf(), list(), shape().
 * @param {import('./events.js').Checker} c
 * @returns {object}
 */
export function checkerSchema(c: import("./events.js").Checker): object;
/**
 * The JSON Schema of a slot's fill: `{ blocks: [ { type: 'offer', … }, … ] }`, one branch per kind of block.
 * @param {SlotDefinition} slot
 */
export function slotSchema(slot: SlotDefinition): {
    type: string;
    properties: {
        blocks: {
            type: string;
            items: {
                type: string;
                properties: {};
                required: string[];
                additionalProperties: boolean;
            } | {
                oneOf: {
                    type: string;
                    properties: {};
                    required: string[];
                    additionalProperties: boolean;
                }[];
            };
            minItems: number;
            maxItems: number;
        };
    };
    required: string[];
    additionalProperties: boolean;
};
/**
 * A slot's content in a component: what the server rendered into the page, then every fill the line brings.
 * A fill the page receives is checked again against the palette before it is shown.
 * @param {SlotDefinition} slot
 * @param {{ initial?: object[], events?: { on: Function } }} [options]  `events`: an event client of your own (createEventClient())
 * @returns {{ blocks: () => object[], by: () => string | null, at: () => number | null, version: () => number, stop: () => void }}
 */
export function useSlot(slot: SlotDefinition, { initial, events }?: {
    initial?: object[];
    events?: {
        on: Function;
    };
}): {
    blocks: () => object[];
    by: () => string | null;
    at: () => number | null;
    version: () => number;
    stop: () => void;
};
export function isSlot(s: any): boolean;
export type SlotDefinition = {
    __slot: true;
    name: string;
    /**
     * what the slot is for, in words an agent reads
     */
    about: string;
    /**
     * the palette
     */
    blocks: Record<string, Record<string, import("./events.js").Checker>>;
    /**
     * blocks at most
     */
    max: number;
    /**
     * blocks at least
     */
    min: number;
    /**
     * the server's event that carries a fill to the browsers
     */
    event: import("./events.js").EventDefinition;
    check: (blocks: unknown) => ({
        ok: true;
        value: object[];
    } | {
        ok: false;
        why: string;
    });
};
