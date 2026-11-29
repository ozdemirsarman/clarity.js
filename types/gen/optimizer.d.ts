// Written by scripts/gen-types.mjs from src/optimizer.js. Do not edit: edit the source and run the script.
/** Fold a single expression node (recursively). Pure — returns a new node. */
export function foldExpr(node: any, stats: any): any;
/**
 * Optimize a full Clarity AST. Returns `{ ast, stats }`.
 * `stats` = { folded, pruned }.
 */
export function optimize(ast: any, _options?: {}): {
    ast: any;
    stats: {
        folded: number;
        pruned: number;
    };
};
