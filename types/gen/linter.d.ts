// Written by scripts/gen-types.mjs from src/linter.js. Do not edit: edit the source and run the script.
/**
 * Proje kök dizininden lint yapılandırmasını yükle.
 *
 * Arama sırası:
 *   1. .clarity-lint.json
 *   2. .clarityrc.json
 *   3. package.json#clarity.lint
 *   4. Varsayılanlar
 *
 * @param {string} [cwd=process.cwd()]
 * @returns {Promise<{ rules: object, format: object, ignore: string[] }>}
 */
export function loadConfig(cwd?: string): Promise<{
    rules: object;
    format: object;
    ignore: string[];
}>;
/**
 * .clarity kaynak kodunu biçimlendir.
 *
 * @param {string} source   – Ham .clarity kodu
 * @param {object} [opts]   – Format seçenekleri (DEFAULT_FORMAT_OPTIONS'ı geçer)
 * @returns {string}  Biçimlendirilmiş kod
 */
export function formatCode(source: string, opts?: object): string;
/**
 * @typedef {object} LintIssue
 * @property {'error'|'warning'|'info'}  severity
 * @property {string}  rule     – Kural adı
 * @property {string}  message  – Kullanıcıya gösterilen mesaj
 * @property {number}  line     – 1-tabanlı satır numarası
 * @property {number}  column   – 1-tabanlı sütun numarası
 * @property {string}  [fix]    – Otomatik düzeltme önerisi (string replacement)
 * @property {boolean} [fixable] – Otomatik düzeltilebilir mi?
 */
/**
 * .clarity kaynak kodunu lintla.
 *
 * @param {string} source   – Ham .clarity kodu
 * @param {object} [opts]
 * @param {object}   [opts.rules]  – Kural overrides
 * @param {boolean}  [opts.fix]   – Otomatik düzeltme (dönen code değişebilir)
 * @returns {{ issues: LintIssue[], fixedCode: string|null, errorCount: number, warningCount: number }}
 */
export function lintCode(source: string, opts?: {
    rules?: object;
    fix?: boolean;
}): {
    issues: LintIssue[];
    fixedCode: string | null;
    errorCount: number;
    warningCount: number;
};
/**
 * Tek bir dosyayı biçimlendir.
 *
 * @param {string}  filePath
 * @param {object}  [opts]
 * @param {boolean} [opts.write=true]  – Değişiklikleri diske yaz
 * @returns {Promise<{ changed: boolean, content: string }>}
 */
export function formatFile(filePath: string, opts?: {
    write?: boolean;
}): Promise<{
    changed: boolean;
    content: string;
}>;
/**
 * Tek bir dosyayı lintle.
 *
 * @param {string}  filePath
 * @param {object}  [opts]
 * @param {boolean} [opts.fix=false]  – Otomatik düzelt ve yaz
 * @returns {Promise<LintResult>}
 */
export function lintFile(filePath: string, opts?: {
    fix?: boolean;
}): Promise<LintResult>;
/**
 * Dizindeki tüm .clarity dosyalarını biçimlendir/lintle.
 *
 * @param {string}  dir
 * @param {'format'|'lint'} mode
 * @param {object}  [opts]
 * @returns {Promise<object[]>}
 */
export function processDirectory(dir: string, mode?: "format" | "lint", opts?: object): Promise<object[]>;
/**
 * Lint sonuçlarını terminale formatla.
 *
 * @param {LintResult[]} results
 * @param {'pretty'|'compact'|'json'} [format='pretty']
 * @returns {string}
 */
export function formatLintReport(results: LintResult[], format?: "pretty" | "compact" | "json"): string;
export namespace DEFAULT_FORMAT_OPTIONS {
    let indent: number;
    let useTabs: boolean;
    let singleQuote: boolean;
    let trailingComma: boolean;
    let printWidth: number;
    let bracketSpacing: boolean;
    let jsxSingleQuote: boolean;
    let endOfLine: string;
}
export const DEFAULT_LINT_RULES: {
    'no-unused-signals': string;
    'no-direct-mutation': string;
    'require-alt': string;
    'component-name-pascal': string;
    'no-missing-key': string;
    'no-duplicate-signals': string;
    'render-block-required': string;
    'no-console': string;
    'prefer-computed': string;
    'no-async-render': string;
    'signal-naming-convention': string;
};
export type LintIssue = {
    severity: "error" | "warning" | "info";
    /**
     * – Kural adı
     */
    rule: string;
    /**
     * – Kullanıcıya gösterilen mesaj
     */
    message: string;
    /**
     * – 1-tabanlı satır numarası
     */
    line: number;
    /**
     * – 1-tabanlı sütun numarası
     */
    column: number;
    /**
     * – Otomatik düzeltme önerisi (string replacement)
     */
    fix?: string;
    /**
     * – Otomatik düzeltilebilir mi?
     */
    fixable?: boolean;
};
/**
 * What the linter found in one file.
 */
export type LintResult = Record<string, any>;
