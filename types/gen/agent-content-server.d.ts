// Written by scripts/gen-types.mjs from src/agent-content-server.js. Do not edit: edit the source and run the script.
/**
 * Slots kept by one server. `fillSlot()` and the others below use the app's own (on the app's event line);
 * make one of your own for a second line or a test.
 * @param {{ line?: import('./events-server.js').EventLine, history?: number, now?: () => number }} [options]
 */
export function createSlots({ line, history, now }?: {
    line?: import("./events-server.js").EventLine;
    history?: number;
    now?: () => number;
}): {
    fill: (slot: import("./agent-content.js").SlotDefinition, blocks: unknown, { to, by }?: {
        to?: SlotAudience;
        by?: string;
    }) => Promise<{
        ok: true;
        v: number;
        sent: number;
    } | {
        ok: false;
        code: string;
        why: string;
    }>;
    guard: (slot: import("./agent-content.js").SlotDefinition, fn: (blocks: object[], ctx: {
        slot: object;
        to: SlotAudience;
        by: string;
        reject: (code?: string) => object;
    }) => unknown) => () => void;
    content: (slot: import("./agent-content.js").SlotDefinition, who?: {
        user?: string | number;
        connection?: string;
    }) => SlotFill | null;
    data: (slots: any, who?: {}) => {};
    clear: (slot: any, to: any) => void;
    history: (n?: number) => SlotRecord[];
};
/** The app's own slots, on the app's event line. */
export function appSlots(): any;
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
export function agentTools(tools: {
    name: string;
    about?: string;
    input?: Record<string, object>;
    rate?: {
        max: number;
        per: number | string;
    };
    run: (input: any, ctx: object) => unknown;
}[], { line }?: {
    line?: import("./events-server.js").EventLine;
}): {
    /** The tools as an agent is given them: name, what it does, the JSON Schema of its input (MCP's `inputSchema`). */
    list: () => {
        name: string;
        description: string;
        inputSchema: any;
    }[];
    /** Run a call an agent made. It never throws: what was refused comes back with its code, for the agent to read. */
    call(name: any, input: any, { agent, trace }?: {
        agent?: string;
        trace?: any;
    }): Promise<{
        ok: boolean;
        value: unknown;
        text: string;
        code?: undefined;
    } | {
        ok: boolean;
        code: any;
        text: string;
        value?: undefined;
    }>;
};
/**
 * One tool per slot, for an agent: a name, what the slot is for, and the JSON Schema of a fill.
 * The shape is MCP's (`inputSchema`); for an API that calls it `input_schema`, rename the key.
 * @param {import('./agent-content.js').SlotDefinition[]} slots
 */
export function slotTools(slots: import("./agent-content.js").SlotDefinition[]): {
    name: string;
    description: string;
    inputSchema: {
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
}[];
/**
 * Run a tool an agent called: fill the slot it names. What comes back is for the agent to read.
 * @param {import('./agent-content.js').SlotDefinition[]} slots
 * @param {string} name
 * @param {unknown} input   `{ blocks: [...] }`
 * @param {{ to?: SlotAudience, by?: string, slots?: ReturnType<typeof createSlots> }} [options]
 * @returns {Promise<{ ok: boolean, text: string, result: object }>}
 */
export function runSlotTool(slots: import("./agent-content.js").SlotDefinition[], name: string, input: unknown, { to, by, slots: store, line, trace }?: {
    to?: SlotAudience;
    by?: string;
    slots?: ReturnType<typeof createSlots>;
}): Promise<{
    ok: boolean;
    text: string;
    result: object;
}>;
export function fillSlot(slot: any, blocks: any, options: any): any;
export function guardSlot(slot: any, fn: any): any;
export function slotContent(slot: any, who: any): any;
export function slotData(slots: any, who: any): any;
export function slotHistory(n: any): any;
export function toolName(slot: any): string;
export type SlotAudience = "all" | {
    user: string | number;
} | {
    connection: string;
};
export type SlotFill = {
    blocks: object[];
    v: number;
    by: string;
    at: number;
};
export type SlotRecord = {
    at: string;
    slot: string;
    to: string;
    by: string;
    outcome: "filled" | "refused";
    code: string | null;
    why: string | null;
    blocks: number;
    v: number | null;
    sent: number;
};
