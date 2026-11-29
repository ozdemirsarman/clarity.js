// Written by scripts/gen-types.mjs from src/pages-router.js. Do not edit: edit the source and run the script.
/**
 * Convert a page file path (relative to the pages dir) into a route pattern.
 *
 * @param {string} relPath  e.g. 'blog/[slug].clarity', 'index.js'
 * @returns {string}        e.g. '/blog/:slug', '/'
 */
export function filePathToRoutePattern(relPath: string): string;
/**
 * Specificity score for a route pattern — higher = more specific.
 * Static segments outrank dynamic params, which outrank catch-all wildcards.
 * Used to decide which route wins when several could match.
 *
 * @param {string} pattern
 * @returns {number}
 */
export function routeScore(pattern: string): number;
/**
 * Return a new array of routes sorted most-specific first.
 * @param {Array<{pattern: string}>} routes
 */
export function sortRoutes(routes: Array<{
    pattern: string;
}>): {
    pattern: string;
}[];
/**
 * Select the best-matching route for a path.
 * @param {Array<{pattern: string}>} routes
 * @param {string} path
 * @returns {{ route: object, params: Record<string,string> } | null}
 */
export function selectRoute(routes: Array<{
    pattern: string;
}>, path: string): {
    route: object;
    params: Record<string, string>;
} | null;
/**
 * Build a sorted route table from a list of page file paths.
 * @param {string[]} files       page file paths (relative to pages dir)
 * @param {(file: string) => any} [loaderFor]  optional: returns a lazy loader per file
 * @returns {Array<{ pattern: string, file: string, load?: Function }>}
 */
export function buildRouteTable(files: string[], loaderFor?: (file: string) => any): Array<{
    pattern: string;
    file: string;
    load?: Function;
}>;
/**
 * Create a file-based pages router component.
 *
 * @param {object} options
 * @param {Array<{ pattern, file, load }>} options.routes  route table (each `load` returns Promise<module>)
 * @param {Function} [options.loading]   component shown while a page chunk loads
 * @param {Function} [options.notFound]  component shown when no route matches
 * @param {Function} [options.error]     component shown when a chunk fails to load — receives { error }
 * @returns {Function} a Clarity component
 */
export function createPagesRouter(options?: {
    routes: Array<{
        pattern: any;
        file: any;
        load: any;
    }>;
    loading?: Function;
    notFound?: Function;
    error?: Function;
}): Function;
