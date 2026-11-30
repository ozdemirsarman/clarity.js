// Written by scripts/gen-types.mjs from src/linter.js. Do not edit: edit the source and run the script.
/**
 * The project's lint settings: `.clarity-lint.json`, `.clarityrc.json`, `.clarityrc`, then
 * package.json "clarity": { "lint": … }; whatever is not set keeps its default.
 * @param {string} [cwd]
 * @returns {Promise<{ rules: Record<string, LintLevel>, format: typeof DEFAULT_FORMAT_OPTIONS, ignore: string[] }>}
 */
export function loadConfig(cwd?: string): Promise<{
    rules: Record<string, LintLevel>;
    format: typeof DEFAULT_FORMAT_OPTIONS;
    ignore: string[];
}>;
/**
 * Lint the source of one `.clarity` file.
 * @param {string} source
 * @param {{ rules?: Record<string, LintLevel|string|number>, fix?: boolean, filename?: string }} [opts]
 * @returns {LintResult}
 */
export function lintCode(source: string, opts?: {
    rules?: Record<string, LintLevel | string | number>;
    fix?: boolean;
    filename?: string;
}): LintResult;
/**
 * Tidy the whitespace of a `.clarity` file. Nothing but whitespace is touched, and the result is
 * checked: when it would compile differently from the original, the original comes back.
 * @param {string} source
 * @param {Partial<typeof DEFAULT_FORMAT_OPTIONS>} [opts]
 * @returns {string}
 */
export function formatCode(source: string, opts?: Partial<typeof DEFAULT_FORMAT_OPTIONS>): string;
/**
 * Format one file.
 * @param {string} filePath
 * @param {{ write?: boolean } & Partial<typeof DEFAULT_FORMAT_OPTIONS>} [opts]  write: false only reports
 * @returns {Promise<{ changed: boolean, content: string, filePath: string }>}
 */
export function formatFile(filePath: string, opts?: {
    write?: boolean;
} & Partial<typeof DEFAULT_FORMAT_OPTIONS>): Promise<{
    changed: boolean;
    content: string;
    filePath: string;
}>;
/**
 * Lint one file.
 * @param {string} filePath
 * @param {{ fix?: boolean, rules?: Record<string, LintLevel|string|number> }} [opts]  fix: write the safe repairs back
 * @returns {Promise<LintResult>}
 */
export function lintFile(filePath: string, opts?: {
    fix?: boolean;
    rules?: Record<string, LintLevel | string | number>;
}): Promise<LintResult>;
/**
 * Every `.clarity` file under a folder: format them or lint them.
 * @param {string} dir
 * @param {'format'|'lint'} [mode]
 * @param {object} [opts]  as for formatFile / lintFile
 * @returns {Promise<any[]>}
 */
export function processDirectory(dir: string, mode?: "format" | "lint", opts?: object): Promise<any[]>;
/**
 * What the linter found, as text for a terminal ('pretty'), one line per finding ('compact') or JSON.
 * @param {LintResult[]} results
 * @param {'pretty'|'compact'|'json'} [format]
 * @param {{ color?: boolean }} [opts]
 * @returns {string}
 */
export function formatLintReport(results: LintResult[], format?: "pretty" | "compact" | "json", opts?: {
    color?: boolean;
}): string;
/** @typedef {'error'|'warn'|'off'} LintLevel */
/**
 * @typedef {object} LintIssue
 * @property {'error'|'warn'} severity
 * @property {string} rule       the rule's name (see RULES)
 * @property {string} message    one sentence, in English
 * @property {number} line       1-based
 * @property {number} column     1-based
 * @property {number} endLine    1-based
 * @property {number} endColumn  1-based, one past the last character
 * @property {boolean} fixable   `--fix` can repair it without changing what the code does
 * @property {{ range: [number, number], text: string } | null} fix  the repair: replace source[range[0] … range[1]) with text
 * @property {{ range: [number, number], text: string, title: string } | null} suggest  a likely repair that needs a person's yes (a name that was probably meant): an editor offers it, --fix does not apply it
 */
/** @typedef {{ issues: LintIssue[], fixedCode: string|null, errorCount: number, warningCount: number, filePath?: string, fixed?: boolean }} LintResult */
/**
 * Every rule: its level when nothing is configured, and what it looks for.
 * `syntax` and `compile` (the file does not parse, or the compiler refuses it) cannot be turned off.
 * @type {Record<string, { level: LintLevel, about: string }>}
 */
export const RULES: Record<string, {
    level: LintLevel;
    about: string;
}>;
/** The level of every rule when nothing is configured. */
export const DEFAULT_LINT_RULES: {
    [k: string]: LintLevel;
};
export namespace DEFAULT_FORMAT_OPTIONS {
    let indent: number;
    let useTabs: boolean;
    let endOfLine: string;
    let maxEmptyLines: number;
}
export type LintLevel = "error" | "warn" | "off";
export type LintIssue = {
    severity: "error" | "warn";
    /**
     * the rule's name (see RULES)
     */
    rule: string;
    /**
     * one sentence, in English
     */
    message: string;
    /**
     * 1-based
     */
    line: number;
    /**
     * 1-based
     */
    column: number;
    /**
     * 1-based
     */
    endLine: number;
    /**
     * 1-based, one past the last character
     */
    endColumn: number;
    /**
     * `--fix` can repair it without changing what the code does
     */
    fixable: boolean;
    /**
     * the repair: replace source[range[0] … range[1]) with text
     */
    fix: {
        range: [number, number];
        text: string;
    } | null;
    /**
     * a likely repair that needs a person's yes (a name that was probably meant): an editor offers it, --fix does not apply it
     */
    suggest: {
        range: [number, number];
        text: string;
        title: string;
    } | null;
};
export type LintResult = {
    issues: LintIssue[];
    fixedCode: string | null;
    errorCount: number;
    warningCount: number;
    filePath?: string;
    fixed?: boolean;
};
