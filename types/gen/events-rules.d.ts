// Written by scripts/gen-types.mjs from src/events-rules.js. Do not edit: edit the source and run the script.
/**
 * Check a list of rules and make them ready to ask. Every problem is named; none is let through.
 * @param {object[]} rules
 * @returns {object[]}
 */
export function compileRules(rules: object[]): object[];
/**
 * The rules a line asks, and what they decided that still holds (blocks and slow-downs).
 * @param {{ now?: () => number, onError?: (e: unknown) => void }} [options]
 */
export function createRuleBook({ now, onError, onHold }?: {
    now?: () => number;
    onError?: (e: unknown) => void;
}): {
    /** Replace the rules: the whole list is checked first; on a problem nothing changes. */
    set(next: any, { mode: m }?: {}): number;
    list: () => {
        id: any;
        then: any;
        stage: any;
        mode: any;
    }[];
    readonly mode: string;
    setMode(m: any): void;
    ask: (stage: "before" | "after", f: {
        name?: string | null;
        outcome?: string;
        code?: string | null;
        user?: any;
        roles?: string[];
        ip?: string | null;
        connection?: string | null;
        transport?: string;
        data?: object | null;
        trace?: string | null;
    }) => {
        reject: string | null;
        delay: number;
        matched: {
            id: string;
            then: string;
            enforced: boolean;
        }[];
    };
    standing: (f: any) => {
        block: any;
        delay: number;
    };
    /** Lift a block or a slow-down by hand: { ip } / { user } / { connection }, or everything. */
    lift(who: any): number;
    held: () => {
        what: any;
        who: any;
        until: string;
        rule: any;
    }[];
    onNotice(fn: any): () => boolean;
};
export const ACTIONS: readonly string[];
