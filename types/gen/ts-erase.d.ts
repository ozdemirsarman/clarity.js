// Written by scripts/gen-types.mjs from src/ts-erase.js. Do not edit: edit the source and run the script.
/**
 * @typedef {'statement' | 'expression' | 'block' | 'function'} PieceKind
 *   statement:  one statement (a declaration, an import)
 *   expression: one expression (commas allowed, as in `on:click={ a = 1, b = 2 }`)
 *   block:      `{ … }` holding statements (`return` and `await` allowed in it)
 *   function:   `(params): ReturnType { … }`: what follows an action's name
 */
/**
 * Blanks the types of the one piece of code that starts at `start`, and says where the piece ends.
 * What comes after the piece may be anything (the rest of a .clarity file): it is not looked at.
 *
 * @param {object} ts          the `typescript` module
 * @param {string} source      the whole text
 * @param {number} start       where the piece begins
 * @param {PieceKind} kind
 * @returns {{ code: string, end: number, changed: boolean, empty: boolean }}
 *   code: the whole text with the piece's types blanked (same length); end: where the piece ends;
 *   empty: the piece was nothing but types (an `interface`, an `import type`)
 */
export function eraseTypesAt(ts: object, source: string, start: number, kind?: PieceKind): {
    code: string;
    end: number;
    changed: boolean;
    empty: boolean;
};
/**
 * A type written after a name at a place the compiler itself reads (`state n: number = 0`,
 * `ref el: HTMLInputElement`): where it ends, and what it says.
 *
 * @param {object} ts
 * @param {string} source
 * @param {number} colon   where the colon is
 * @returns {{ text: string, start: number, end: number } | null}  null when there is no type there
 */
export function typeAt(ts: object, source: string, colon: number): {
    text: string;
    start: number;
    end: number;
} | null;
/**
 * A parameter list the compiler itself reads (a component's): each parameter's name, whether it
 * is the rest, whether it may be left out, its type as written, and where its default value is.
 * The types are blanked; a default stays, to be read as JavaScript.
 *
 * @param {object} ts
 * @param {string} source
 * @param {number} paren   where the opening parenthesis is
 * @returns {{ code: string, end: number, params: Array<{ name: string, at: number, rest: boolean, optional: boolean, type: string | null, default: [number, number] | null }> }}
 *   end: just after the closing parenthesis
 */
export function paramsAt(ts: object, source: string, paren: number): {
    code: string;
    end: number;
    params: Array<{
        name: string;
        at: number;
        rest: boolean;
        optional: boolean;
        type: string | null;
        default: [number, number] | null;
    }>;
};
/**
 * The same for a text that is one whole piece (a test, a tool): its types blanked.
 * @param {object} ts
 * @param {string} text
 * @param {PieceKind} [kind]
 * @returns {string}
 */
export function eraseTypes(ts: object, text: string, kind?: PieceKind): string;
/**
 * Clarity.js — taking TypeScript's types out of a piece of JavaScript, in place.
 *
 * A component may be written in TypeScript (1.4). The compiler does not learn TypeScript's grammar:
 * the types are blanked (every character of a type becomes a space, line breaks stay), and what is
 * left is JavaScript of exactly the same length, which the compiler reads as it always has. Nothing
 * moves, so a line, a column, a source map and an error message are as right as they were.
 *
 * Reading TypeScript is TypeScript's own business: this needs the `typescript` package, which is
 * handed in (the framework does not depend on it; a project that writes TypeScript has it).
 *
 * Only what is *just a type* can be blanked. What also makes code (an `enum`, a `namespace` with
 * values, a constructor's parameter properties, decorators) is refused with its place.
 *
 * Author: Özdemir Şarman
 */
/** An error with the place in the text it was found at. */
export class TypeEraseError extends Error {
    constructor(message: any, pos: any);
    pos: any;
}
/**
 * statement:  one statement (a declaration, an import)
 * expression: one expression (commas allowed, as in `on:click={ a = 1, b = 2 }`)
 * block:      `{ … }` holding statements (`return` and `await` allowed in it)
 * function:   `(params): ReturnType { … }`: what follows an action's name
 */
export type PieceKind = "statement" | "expression" | "block" | "function";
