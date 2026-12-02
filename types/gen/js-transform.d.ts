// Written by scripts/gen-types.mjs from src/js-transform.js. Do not edit: edit the source and run the script.
/** Names bound by a pattern (Identifier, ObjectPattern, ArrayPattern, …). */
export function patternNames(p: any, out?: any[]): any[];
/**
 * Transform + print one expression.
 * @param {object} node  ESTree expression
 * @param {Scope}  scope
 * @param {object} [opts]
 * @param {boolean} [opts.raw]  top-level signal/prop identifiers are passed as-is (by reference)
 * @returns {{ code: string, reactive: boolean, dynamic: boolean, used: Set<string>, isFunction: boolean, hasAwait: boolean }}
 *   reactive — a signal/prop is read somewhere in the expression
 *   dynamic  — reactive, or a call happens outside nested functions (may read signals indirectly)
 */
export function compileExpr(node: object, scope: Scope, opts?: {
    raw?: boolean;
}): {
    code: string;
    reactive: boolean;
    dynamic: boolean;
    used: Set<string>;
    isFunction: boolean;
    hasAwait: boolean;
};
/**
 * Transform + print a list of statements (a block body).
 * @returns {{ code: string, lines: string[], reactive: boolean, used: Set<string>, hasAwait: boolean }}
 */
export function compileStatements(stmts: any, scope: any, opts?: {}): {
    code: string;
    lines: string[];
    reactive: boolean;
    used: Set<string>;
    hasAwait: boolean;
};
/** Print an ESTree node verbatim (no transform). */
export function printJS(node: any): string;
/** Free identifier references in an expression/statement, honouring local scopes. */
export function freeIdentifiers(node: any, declared?: Set<any>): any[];
export class Scope {
    constructor(parent?: any, bindings?: any);
    parent: any;
    bindings: Map<any, any>;
    lookup(name: any): any;
    declare(name: any, kind?: string): void;
    child(bindings: any): Scope;
    /** Does the parameter `name` (as seen from here) have a default value? Then a read falls back to it. */
    defaulted(name: any): boolean;
    /** Is `name` a `deferred` (a computed with a `pending` beside its value)? */
    isDeferred(name: any): boolean;
    /** Is `name` a `ref` (it holds an element, not data)? */
    holdsElement(name: any): boolean;
}
export class TransformError extends Error {
    constructor(message: any, node: any);
    node: any;
}
