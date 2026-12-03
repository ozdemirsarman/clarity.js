// Written by scripts/gen-types.mjs from src/csp-check.js. Do not edit: edit the source and run the script.
/**
 * The findings for one file's text.
 * @param {string} text
 * @param {string} file  its name (the extension says how it is read)
 * @returns {Array<{ file: string, line: number, col: number, rule: string, severity: 'error' | 'warning', message: string }>}
 */
export function checkCSPText(text: string, file: string): Array<{
    file: string;
    line: number;
    col: number;
    rule: string;
    severity: "error" | "warning";
    message: string;
}>;
/**
 * Every finding in a folder (node_modules, dist and the like are skipped) or one file.
 * @param {string} target
 * @returns {{ findings: ReturnType<typeof checkCSPText>, files: number, policy: string }}
 */
export function checkCSP(target?: string): {
    findings: ReturnType<typeof checkCSPText>;
    files: number;
    policy: string;
};
/** The policy a Clarity app can be served with. `{NONCE}`: a new random value per response. */
export const RECOMMENDED_POLICY: string;
