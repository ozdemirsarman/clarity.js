// Written by scripts/gen-types.mjs from src/ts-check.js. Do not edit: edit the source and run the script.
/**
 * @typedef {object} TypeProblem
 * @property {string | null} file     the file it is in (a `.clarity` or a `.ts` file); null: about the project
 * @property {number} line            1-based
 * @property {number} col             1-based
 * @property {number} endLine
 * @property {number} endCol
 * @property {string} message
 * @property {string} code            'TS2322', or 'clarity' for a file that does not compile
 * @property {'error' | 'warning' | 'info'} severity
 */
/**
 * @typedef {object} TypeCheckOptions
 * @property {string} [cwd]          where to look for the project from (default: the working folder)
 * @property {string} [tsconfig]     the project's tsconfig.json (default: the nearest one at or above `cwd`)
 * @property {object} [typescript]   the `typescript` module (default: the project's own)
 */
/**
 * @typedef {object} TypeCheckRun
 * @property {Record<string, string>} [sources]  the text of files that are not as on disk (an editor's unsaved ones), by path
 * @property {string[]} [only]                   look at, and say, only what is in these files (an editor asks about the ones it shows)
 */
/**
 * @typedef {object} TypeCheckResult
 * @property {TypeProblem[]} problems
 * @property {number} files          the project's own files that were read (stand-ins among them)
 * @property {number} components     `.clarity` files read
 * @property {string} tsconfig
 * @property {string | null} typescript   the version of TypeScript that did the check
 */
/**
 * A type check that can be asked again: what it read stays read while the file has not changed, so
 * the second question costs what changed (an editor asks after every pause in typing).
 *
 * @param {TypeCheckOptions} [options]
 * @returns {{ check: (run?: TypeCheckRun) => TypeCheckResult, tsconfig: string, typescript: string | null }}
 * @throws when there is no tsconfig.json, or no `typescript` to read it with
 */
export function createTypeCheck(options?: TypeCheckOptions): {
    check: (run?: TypeCheckRun) => TypeCheckResult;
    tsconfig: string;
    typescript: string | null;
};
/**
 * Checks the types of a project, once.
 *
 * @param {TypeCheckOptions & TypeCheckRun} [options]
 * @returns {TypeCheckResult}
 * @throws when there is no tsconfig.json, or no `typescript` to read it with
 */
export function checkTypes(options?: TypeCheckOptions & TypeCheckRun): TypeCheckResult;
/**
 * The type check in a thread of its own, for a program that must stay free meanwhile (an editor).
 * Each question names its project; of two questions about the same files that wait, only the
 * later one is answered (the earlier one gets `null`: it was about text that is gone).
 *
 * @param {{ worker?: string | URL }} [options]   `worker`: the file to run as the thread (a tool that packs this module into one file says where the thread's file went)
 * @returns {{
 *   check: (question: { tsconfig: string, typescriptPath: string } & TypeCheckRun) => Promise<TypeCheckResult | null>,
 *   stop: () => Promise<void>,
 * }}
 */
export function startTypeCheck(options?: {
    worker?: string | URL;
}): {
    check: (question: {
        tsconfig: string;
        typescriptPath: string;
    } & TypeCheckRun) => Promise<TypeCheckResult | null>;
    stop: () => Promise<void>;
};
/**
 * The problems as lines of text, the way a compiler prints them: `file:line:col - error TS2322: …`.
 * @param {TypeProblem[]} problems
 * @param {{ cwd?: string }} [options]   paths are shown from here
 * @returns {string}
 */
export function formatTypeProblems(problems: TypeProblem[], options?: {
    cwd?: string;
}): string;
export { shadowOf };
export type TypeProblem = {
    /**
     * the file it is in (a `.clarity` or a `.ts` file); null: about the project
     */
    file: string | null;
    /**
     * 1-based
     */
    line: number;
    /**
     * 1-based
     */
    col: number;
    endLine: number;
    endCol: number;
    message: string;
    /**
     * 'TS2322', or 'clarity' for a file that does not compile
     */
    code: string;
    severity: "error" | "warning" | "info";
};
export type TypeCheckOptions = {
    /**
     * where to look for the project from (default: the working folder)
     */
    cwd?: string;
    /**
     * the project's tsconfig.json (default: the nearest one at or above `cwd`)
     */
    tsconfig?: string;
    /**
     * the `typescript` module (default: the project's own)
     */
    typescript?: object;
};
export type TypeCheckRun = {
    /**
     * the text of files that are not as on disk (an editor's unsaved ones), by path
     */
    sources?: Record<string, string>;
    /**
     * look at, and say, only what is in these files (an editor asks about the ones it shows)
     */
    only?: string[];
};
export type TypeCheckResult = {
    problems: TypeProblem[];
    /**
     * the project's own files that were read (stand-ins among them)
     */
    files: number;
    /**
     * `.clarity` files read
     */
    components: number;
    tsconfig: string;
    /**
     * the version of TypeScript that did the check
     */
    typescript: string | null;
};
import { shadowOf } from './ts-shadow.js';
