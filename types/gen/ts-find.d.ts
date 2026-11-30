// Written by scripts/gen-types.mjs from src/ts-find.js. Do not edit: edit the source and run the script.
/**
 * The project a file belongs to, as far as TypeScript goes.
 * @param {string} file  a path (it need not exist)
 * @returns {{ typescript: object | null, tsconfig: string | null, typescriptPath: string | null, without: string | null }}
 *   tsconfig: the nearest tsconfig.json at or above the file's folder; typescript: the module
 *   loaded from there, or null (no tsconfig.json, or no `typescript` with an API is installed);
 *   typescriptPath: the file that module was loaded from (to load it again in another thread);
 *   without: the version of a `typescript` that is installed and has no API ('7.0.2'), when no
 *   other was found
 */
export function typescriptProject(file: string): {
    typescript: object | null;
    tsconfig: string | null;
    typescriptPath: string | null;
    without: string | null;
};
/**
 * What to read a component with.
 * @param {string} file
 * @param {object | boolean | null} [asked]  a `typescript` module to use; `false` for "this is JavaScript";
 *                                           nothing to go by the file's project
 * @returns {object | null} the `typescript` module, or null for JavaScript
 */
export function typescriptFor(file: string, asked?: object | boolean | null): object | null;
/** Forget what was found (a test, or a project that installed TypeScript while a server runs). */
export function forgetTypescriptProjects(): void;
export function hasCompilerApi(ts: any): boolean;
export function WITHOUT_API(version: any): string;
