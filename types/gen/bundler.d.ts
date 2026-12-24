// Written by scripts/gen-types.mjs from src/bundler.js. Do not edit: edit the source and run the script.
/**
 * One `.clarity` file → one JavaScript module.
 *
 * @param {string} source   the file as written, `<style>` blocks and all
 * @param {string} id       its absolute path (it names the component in errors and scopes its CSS)
 * @param {object} [options]
 * @param {string}  [options.runtimePath]  what the module imports the runtime from
 * @param {string}  [options.routerPath]   what it imports the router from
 * @param {boolean} [options.sourceMap]    also return a source map
 * @param {boolean} [options.hmr]          compile for hot replacement (Vite's dev server)
 * @param {boolean} [options.types]        also return a `.d.ts`
 * @param {string} [options.root]        the project's root (Vite's); left out, the nearest folder above the
 *                                         file with a package.json. Scoped class names are made from the
 *                                         file's path from there, so a build is the same on every machine (1.11)
 * @param {object|false} [options.typescript]  the `typescript` module to read the file with, or `false` for
 *                                         "it is JavaScript". Left out, it goes by the file's project: a
 *                                         tsconfig.json at or above it, with `typescript` installed (1.4)
 * @param {boolean} [options.partNames]  stamp each element with its part name (data-part), for an export build
 * @returns {{ code: string, map: object|null, css: string, styles: Record<string,string>|null, dts: string|null, scopeId: string, scopeKey: string }}
 *   code: the module (with `export const styles` when the file has `<style module>`).
 *   css: everything from its `<style>` blocks, scoped and ready for a page; '' when it has none.
 *   Throws what the compiler throws: an Error with `line`, `col` and `frame`.
 */
export function transformComponent(source: string, id: string, { runtimePath, routerPath, sourceMap, hmr, types, typescript, root, serverComponents, partNames }?: {
    runtimePath?: string;
    routerPath?: string;
    sourceMap?: boolean;
    hmr?: boolean;
    types?: boolean;
    root?: string;
    typescript?: object | false;
    partNames?: boolean;
}): {
    code: string;
    map: object | null;
    css: string;
    styles: Record<string, string> | null;
    dts: string | null;
    scopeId: string;
    scopeKey: string;
};
/**
 * A file's path from its project's root, with forward slashes: what scoped class names and style
 * keys are made from, so the same project gives the same build on any machine and in any folder
 * (1.11). The root is `root` when given (Vite's), otherwise the nearest folder above the file that
 * has a package.json. A path that is not absolute (a virtual module) is returned as it is.
 * @param {string} id      the file
 * @param {string} [root]  the project's root, when the tool knows it
 * @returns {string}
 */
export function projectPath(id: string, root?: string): string;
/**
 * JavaScript that puts a component's CSS on the page: append it to the module when the bundler has
 * no CSS pipeline of its own (or you do not want one). One `<style data-clarity="…">` per file:
 * a module that runs twice, or is replaced while you work, rewrites its own tag and adds no second.
 * Does nothing where there is no document (a server render).
 * @returns {string} '' when there is no CSS
 */
export function injectCss(css: any, id?: string): string;
/**
 * The shader texts a module marks with a glsl comment before a template (/* glsl *\/`…`), piece by piece:
 * [[text, line], …], one for every stretch between the `${ … }` of a template, with the line of
 * the file it begins on. A tool that is told "line 14 of the fragment shader" finds the file and
 * the line from these (clarity gpu-check). A piece with a backslash in it is left out: what the
 * page holds of it is not what the file says, letter for letter.
 */
export function markedShaders(source: any): any[];
/** Is this file in a pages folder something other than a route (loading, error, not-found, _anything)? */
export function isSpecialPageFile(file: any): any;
/** Every page file under a folder (`.clarity`, `.js`, `.mjs`), folders beginning with `_` left out. → absolute paths */
export function pageFiles(dir: any, files?: any[]): any[];
/**
 * The source of the pages module for a folder: a table of routes, each loaded when it is first
 * visited (so each becomes its own chunk), and a `Routes` component ready to mount.
 * `loading`, `error` and `not-found` files at the top of the folder are wired in.
 * @param {string} pagesAbs  the folder, absolute
 * @param {string} [pagesRouterPath]  what the module imports `createPagesRouter` from
 * @returns {string}
 */
export function pagesModule(pagesAbs: string, pagesRouterPath?: string): string;
/**
 * Where an import of the framework lives on disk: `@ozsarman/clarityjs/runtime` → `/…/src/runtime.js`.
 * For a bundler that does not look in node_modules by itself (Rollup without a resolve plugin).
 * @param {string} spec
 * @param {string[]} [conditions]  tried in this order (a page wants the browser's entry first)
 * @returns {string|null} null for anything that is not this package, or not one of its entries
 */
export function resolveEntry(spec: string, conditions?: string[]): string | null;
/** The module a page folder is imported as: `import Routes from 'virtual:clarity-pages'`. */
export const VIRTUAL_PAGES_ID: "virtual:clarity-pages";
/** Files that are shader source: imported, they are a string. */
export const SHADER_FILE: RegExp;
export function shaderModule(source: any): string;
export { typescriptFor, typescriptProject, forgetTypescriptProjects } from "./ts-find.js";
