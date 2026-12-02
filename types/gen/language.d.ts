// Written by scripts/gen-types.mjs from src/language.js. Do not edit: edit the source and run the script.
/**
 * Everything the file declares: components, and inside each its props, states, computeds, refs,
 * actions and locals; imports and stores. Read from the tree when the file parses and from its
 * lines when it does not, so it is there while somebody is in the middle of typing.
 * @param {string} source
 * @param {{ typescript?: object }} [opts]  `typescript`: the module to read a TypeScript component with (1.4)
 * @returns {{ parsed: boolean, components: Array<{ name: string, line: number, column: number, endLine: number, closed: boolean, members: Declared[] }>, imports: Declared[], stores: Declared[] }}  closed: its last brace was found (endLine is that line)
 */
export function outline(source: string, opts?: {
    typescript?: object;
}): {
    parsed: boolean;
    components: Array<{
        name: string;
        line: number;
        column: number;
        endLine: number;
        closed: boolean;
        members: Declared[];
    }>;
    imports: Declared[];
    stores: Declared[];
};
/**
 * What the linter finds in the file: errors and warnings with their places (see lintCode).
 * @param {string} source
 * @param {{ rules?: Record<string, string|number>, filename?: string }} [opts]
 * @returns {import('./linter.js').LintIssue[]}
 */
export function diagnose(source: string, opts?: {
    rules?: Record<string, string | number>;
    filename?: string;
}): import("./linter.js").LintIssue[];
/**
 * What could be written at a place.
 * kind: 'keyword' | 'snippet' | 'tag' | 'component' | 'attribute' | 'event' | 'modifier' | a Declared kind.
 * `snippet` text uses ${1:placeholders} and $0 for where the caret ends up.
 * @param {string} source
 * @param {Place} place
 * `from`: the column where the text to replace begins, when that is not simply the word at the caret (on:cl… holds a colon).
 * @returns {Array<{ label: string, kind: string, detail?: string, documentation?: string, insertText?: string, snippet?: string, from?: number }>}
 */
export function complete(source: string, place: Place, opts?: {}): Array<{
    label: string;
    kind: string;
    detail?: string;
    documentation?: string;
    insertText?: string;
    snippet?: string;
    from?: number;
}>;
/**
 * What the thing under a place is: a declared name (with what it is and whether an agent may
 * see it), a word of the language, a tag, an event with its modifiers.
 * @param {string} source
 * @param {Place} place
 * @returns {{ contents: string, line: number, column: number, endColumn: number } | null}  contents is Markdown
 */
export function hover(source: string, place: Place, opts?: {}): {
    contents: string;
    line: number;
    column: number;
    endColumn: number;
} | null;
/**
 * Where the name under a place is declared: a span of this file, or `source` when it comes
 * from another file (the path as the import writes it).
 * @param {string} source
 * @param {Place} place
 * @returns {(Span & { source?: string }) | null}
 */
export function definition(source: string, place: Place, opts?: {}): (Span & {
    source?: string;
}) | null;
/**
 * The outline of the file, for an editor's symbol list: components, and under each what it declares.
 * @param {string} source
 * @returns {Array<Span & { name: string, kind: string, detail: string, children: Array<Span & { name: string, kind: string, detail: string }> }>}
 */
export function symbols(source: string, opts?: {}): Array<Span & {
    name: string;
    kind: string;
    detail: string;
    children: Array<Span & {
        name: string;
        kind: string;
        detail: string;
    }>;
}>;
/**
 * The repairs on offer at a place: what `--fix` would do there (`safe: true`), and the names
 * that were probably meant (`safe: false`: for a person to accept).
 * @param {string} source
 * @param {Place} place
 * @param {{ rules?: Record<string, string|number> }} [opts]
 * @returns {Array<{ title: string, rule: string, safe: boolean, edit: Span & { text: string } }>}
 */
export function codeActions(source: string, place: Place, opts?: {
    rules?: Record<string, string | number>;
}): Array<{
    title: string;
    rule: string;
    safe: boolean;
    edit: Span & {
        text: string;
    };
}>;
/**
 * The file with its whitespace tidied (see formatCode: the result always compiles to the same program).
 * @param {string} source
 * @param {object} [options]
 * @returns {string}
 */
export function format(source: string, options?: object): string;
/** @typedef {{ line: number, column: number }} Place  both count from 1 */
/** @typedef {{ line: number, column: number, endLine: number, endColumn: number }} Span */
/**
 * @typedef {object} Declared
 * @property {string} name
 * @property {'component'|'prop'|'state'|'async state'|'computed'|'deferred'|'ref'|'action'|'const'|'function'|'import'|'store'} kind
 * @property {number} line
 * @property {number} column
 * @property {string} [component]  the component it belongs to
 * @property {boolean} [rest]      for a prop: the rest parameter (`...rest`), which holds every other attribute
 * @property {string} [source]     for an import: where it comes from
 * @property {string} [text]       the line it is declared on, trimmed
 */
/** What every word of the language means, as shown on hover and beside a completion. */
export const KEYWORDS: {
    component: string;
    state: string;
    'async state': string;
    computed: string;
    deferred: string;
    ref: string;
    action: string;
    effect: string;
    onMount: string;
    beforeMount: string;
    onCleanup: string;
    render: string;
    style: string;
    server: string;
    store: string;
    import: string;
    'ai:readable': string;
    'ai:actionable': string;
    'ai:forbidden': string;
};
export namespace TAGS {
    export let when: string;
    let _else: string;
    export { _else as else };
    export let list: string;
    export let slot: string;
    let _catch: string;
    export { _catch as catch };
    export let fragment: string;
    export let activity: string;
    export let portal: string;
    export let template: string;
    export let Link: string;
    export let Route: string;
    export let Outlet: string;
    export let Provider: string;
    export let Suspense: string;
    export let Component: string;
}
/**
 * both count from 1
 */
export type Place = {
    line: number;
    column: number;
};
export type Span = {
    line: number;
    column: number;
    endLine: number;
    endColumn: number;
};
export type Declared = {
    name: string;
    kind: "component" | "prop" | "state" | "async state" | "computed" | "deferred" | "ref" | "action" | "const" | "function" | "import" | "store";
    line: number;
    column: number;
    /**
     * the component it belongs to
     */
    component?: string;
    /**
     * for a prop: the rest parameter (`...rest`), which holds every other attribute
     */
    rest?: boolean;
    /**
     * for an import: where it comes from
     */
    source?: string;
    /**
     * the line it is declared on, trimmed
     */
    text?: string;
};
