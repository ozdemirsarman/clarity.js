// Written by scripts/gen-types.mjs from src/security.js. Do not edit: edit the source and run the script.
/** Record a security event. type: 'url-blocked' | 'html-sanitized' | 'csrf-rejected' | 'csp-violation' */
export function _recordSecurityEvent(type: any, detail?: {}): {
    type: any;
    detail: {};
    at: number;
};
/** Read a copy of the security audit log. */
export function getSecurityAuditLog(): any[];
/** Clear the security audit log. */
export function clearSecurityAuditLog(): void;
/** Subscribe to security events. Returns an unsubscribe fn. */
export function onSecurityEvent(cb: any): () => boolean;
/** Set the max number of retained audit entries (default 1000). */
export function setSecurityAuditCap(n: any): void;
/** Escape a string for safe interpolation into HTML text or double-quoted attributes. */
export function escapeHTML(s: any): string;
/**
 * Serialise a value to JSON that is safe to embed inside an inline <script>.
 *
 * `JSON.stringify` alone is NOT safe in a script context: a string containing
 * `</script>` (or U+2028 / U+2029) breaks out of the tag and enables XSS. We
 * escape the few characters that matter for the HTML/JS lexer while keeping the
 * payload valid JSON.
 */
export function safeJSONForScript(value: any): string;
/**
 * Return a safe version of a URL, or '' (and an audit record) if the protocol
 * is dangerous. `data:image/*` URLs are allowed by default since they are a
 * common, low-risk pattern for inline images.
 *
 * @param {string} url
 * @param {object} [opts]
 * @param {boolean} [opts.allowDataImages=true]
 * @param {string}  [opts.attr] — attribute name, for the audit record
 */
export function sanitizeURL(url: string, opts?: {
    allowDataImages?: boolean;
    attr?: string;
}): string;
/** True if `attr` is a URL-bearing attribute name (case-insensitive). */
export function isURLAttr(attr: any): boolean;
/**
 * Strip script-bearing tags, inline event handlers, and javascript:/vbscript:
 * URLs from a raw HTML string. Records what it changed in the audit log.
 *
 * @param {string} html
 * @returns {string} sanitised HTML
 */
export function sanitizeHTML(html: string): string;
/** Generate a cryptographically random CSP nonce (base64, ~22 chars). */
export function createNonce(bytes?: number): any;
/**
 * Build a Content-Security-Policy header value from a directive object.
 *
 *   buildCSP({ 'default-src': ["'self'"], 'script-src': ["'self'", `'nonce-${n}'`] })
 *   → "default-src 'self'; script-src 'self' 'nonce-...'"
 *
 * Array values are space-joined; `true` emits a bare directive (e.g.
 * `upgrade-insecure-requests`).
 */
export function buildCSP(directives?: {}): string;
/**
 * Convenience: a sensible strict-ish default policy bound to a nonce.
 * Callers can spread/override via `extra`.
 */
export function createCSP({ nonce, extra }?: {
    nonce?: any;
    extra?: {};
}): {
    nonce: any;
    header: string;
    directives: {
        'default-src': string[];
        'script-src': string[];
        'style-src': string[];
        'img-src': string[];
        'object-src': string[];
        'base-uri': string[];
        'frame-ancestors': string[];
    };
};
/** Generate a random CSRF token (hex). */
export function createCSRFToken(bytes?: number): string;
/** Timing-safe string comparison (constant time for equal-length inputs). */
export function timingSafeEqual(a: any, b: any): boolean;
/**
 * Validate a submitted CSRF token against the expected (cookie) token.
 * Returns true only when both are present, non-empty, and equal.
 */
export function validateCSRFToken(submitted: any, expected: any): boolean;
/** Render a hidden CSRF input field for embedding in a server-rendered form. */
export function csrfField(token: any, name?: string): string;
/**
 * Wrap a server-action handler so it rejects requests without a valid CSRF
 * token. Designed to compose with `createActionRouter` middleware.
 *
 * @param {Function} handler — (input, ctx) => result
 * @param {object} opts
 * @param {Function} [opts.getSubmitted] — (input, ctx) => string  (from header/field)
 * @param {Function} [opts.getExpected]  — (input, ctx) => string  (from cookie/session)
 */
export function withCSRFProtection(handler: Function, { getSubmitted, getExpected }?: {
    getSubmitted?: Function;
    getExpected?: Function;
}): (input: any, ctx: any) => Promise<any>;
/** Attributes whose values are URLs and must be protocol-checked. */
export const URL_ATTRS: Set<string>;
