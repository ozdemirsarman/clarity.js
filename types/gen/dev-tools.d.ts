// Written by scripts/gen-types.mjs from src/dev-tools.js. Do not edit: edit the source and run the script.
/**
 * Every `.clarity` file under `path` (a file or a folder, from `root`), compiled and linted: what does not
 * compile, and what compiles but is almost surely a mistake. Where the project has a tsconfig.json and
 * TypeScript, the types too (types: false leaves them out).
 * @param {{ root?: string, path?: string, types?: boolean, limit?: number }} [options]
 * @returns {Promise<{ root: string, files: number, errors: number, warnings: number,
 *   problems: { file: string, line: number, column: number, severity: 'error'|'warning', rule: string, message: string }[],
 *   types: { checked: boolean, typescript?: string, why?: string } }>}
 */
export function checkProject({ root, path: target, types, limit }?: {
    root?: string;
    path?: string;
    types?: boolean;
    limit?: number;
}): Promise<{
    root: string;
    files: number;
    errors: number;
    warnings: number;
    problems: {
        file: string;
        line: number;
        column: number;
        severity: "error" | "warning";
        rule: string;
        message: string;
    }[];
    types: {
        checked: boolean;
        typescript?: string;
        why?: string;
    };
}>;
/**
 * The routes of a pages folder, as the Vite plugin makes them: pages/blog/[slug].clarity → /blog/:slug,
 * the most specific first, with the loading, error and not-found files beside them. `dir` is the pages
 * folder from `root`; left out, `pages`, then `src/pages`.
 * @returns {{ dir: string, routes: { pattern: string, file: string, params: string[], catchAll: boolean }[], special: Record<string, string> }}
 */
export function listRoutes({ root, dir }?: {
    root?: any;
}): {
    dir: string;
    routes: {
        pattern: string;
        file: string;
        params: string[];
        catchAll: boolean;
    }[];
    special: Record<string, string>;
};
