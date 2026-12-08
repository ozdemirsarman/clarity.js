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
export function runSlotTool(slots: import("./agent-content.js").SlotDefinition[], name: string, input: unknown, { to, by, slots: store }?: {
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
