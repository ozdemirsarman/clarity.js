// Written by scripts/gen-types.mjs from src/cdp.js. Do not edit: edit the source and run the script.
/**
 * The browser to use: the one named, or the one an environment variable names
 * (CLARITY_CHROME, CHROME_PATH, CLARITY_E2E_CHROME), or one found where browsers are installed.
 * @returns {string|null} its path, or null when there is none
 */
export function findBrowser(named: any): string | null;
/**
 * Start a browser and talk to it.
 * @param {object} [options]
 * @param {string}  [options.browser]    where it is (default: findBrowser())
 * @param {boolean} [options.headed]     with a window (default: none)
 * @param {boolean} [options.software]   draw on the CPU: for a machine with no GPU
 * @param {string[]} [options.args]      more flags for it
 * @returns {Promise<{ path, version, context(), send(method, params?, session?), close() }>}
 */
export function launch({ browser, headed, software, args }?: {
    browser?: string;
    headed?: boolean;
    software?: boolean;
    args?: string[];
}): Promise<{
    path: any;
    version: any;
    context(): any;
    send(method: any, params?: any, session?: any): any;
    close(): any;
}>;
/** What to tell a person who has no browser this can find. */
export const NO_BROWSER: "no Chrome, Chromium or Edge was found on this machine. Install one, or say where it is: --browser /path/to/chrome (or CLARITY_CHROME=/path/to/chrome)";
