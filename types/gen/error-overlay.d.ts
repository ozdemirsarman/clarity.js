// Written by scripts/gen-types.mjs from src/error-overlay.js. Do not edit: edit the source and run the script.
/**
 * Mount the error overlay. Safe to call multiple times — only one instance
 * is created.
 *
 * @param {object} [options]
 * @param {boolean} [options.catchRuntime=true]   Listen for window.onerror / unhandledrejection
 * @param {boolean} [options.catchHMR=true]       Listen for Vite HMR error events
 * @returns {{ dismiss: () => void, show: _overlayShowError }}
 */
export function initErrorOverlay({ catchRuntime, catchHMR }?: {
    catchRuntime?: boolean;
    catchHMR?: boolean;
}): {
    dismiss: () => void;
    show: typeof _overlayShowError;
};
/**
 * Programmatically show an error in the overlay.
 *
 * @param {object} err
 * @param {string}  err.message   - Human-readable error message
 * @param {'compiler'|'runtime'|'network'} [err.type='runtime']
 * @param {string}  [err.file]    - Source file path
 * @param {number}  [err.line]    - 1-based line number
 * @param {number}  [err.col]     - 1-based column number
 * @param {string}  [err.frame]   - Code frame snippet (pre-formatted)
 * @param {string}  [err.stack]   - Error stack trace string
 * @param {string}  [err.plugin]  - Plugin/module name that produced the error
 */
export function _overlayShowError(err: {
    message: string;
    type?: "compiler" | "runtime" | "network";
    file?: string;
    line?: number;
    col?: number;
    frame?: string;
    stack?: string;
    plugin?: string;
}): void;
/**
 * Dismiss the overlay (same as clicking the close button).
 */
export function _overlayDismiss(): void;
