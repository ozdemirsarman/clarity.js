/**
 * Clarity.js — Security Hardening Toolkit
 * ========================================
 *
 * Dependency-free XSS / CSP / CSRF helpers plus a security audit log.
 *
 * Design goals:
 *  • Works in both browser and server (Node 18+, Deno, Bun, edge) — uses only
 *    `globalThis.crypto` (Web Crypto), no Node-only imports.
 *  • Synchronous, allocation-light primitives so they can run on the hot path
 *    (URL attribute sanitisation runs on every reactive attribute update).
 *  • Opt-in: importing this module does NOT change runtime behaviour. The
 *    runtime ships its own ~8-line inline URL guard so the size budget stays
 *    intact; this module is the richer, server-friendly surface.
 *
 * Positioning: this layer is the natural companion to Clarity's AI permission
 * model — `ai:forbidden` decides *what an agent may touch*; this decides *what
 * untrusted data may become* once it reaches the DOM or an HTTP boundary.
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

// ─── Security audit log ─────────────────────────────────────────────────────
//
// Mirrors the AI audit log (getAIAuditLog) so security events show up in the
// same mental model. Every time a payload is blocked or sanitised we record it.

const _securityAudit = [];
const _securityListeners = new Set();
let _auditCap = 1000;

/** Record a security event. type: 'url-blocked' | 'html-sanitized' | 'csrf-rejected' | 'csp-violation' */
export function _recordSecurityEvent(type, detail = {}) {
  const entry = { type, detail, at: Date.now() };
  _securityAudit.push(entry);
  if (_securityAudit.length > _auditCap) _securityAudit.shift();
  for (const cb of _securityListeners) {
    try { cb(entry); } catch { /* listener errors never break the app */ }
  }
  return entry;
}

/** Read a copy of the security audit log. */
export function getSecurityAuditLog() { return _securityAudit.slice(); }

/** Clear the security audit log. */
export function clearSecurityAuditLog() { _securityAudit.length = 0; }

/** Subscribe to security events. Returns an unsubscribe fn. */
export function onSecurityEvent(cb) {
  _securityListeners.add(cb);
  return () => _securityListeners.delete(cb);
}

/** Set the max number of retained audit entries (default 1000). */
export function setSecurityAuditCap(n) { _auditCap = Math.max(0, n | 0); }

// ─── HTML escaping ──────────────────────────────────────────────────────────

const _HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a string for safe interpolation into HTML text or double-quoted attributes. */
export function escapeHTML(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => _HTML_ESC[c]);
}

/**
 * Serialise a value to JSON that is safe to embed inside an inline <script>.
 *
 * `JSON.stringify` alone is NOT safe in a script context: a string containing
 * `</script>` (or U+2028 / U+2029) breaks out of the tag and enables XSS. We
 * escape the few characters that matter for the HTML/JS lexer while keeping the
 * payload valid JSON.
 */
export function safeJSONForScript(value) {
  return JSON.stringify(value ?? null)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

// ─── URL sanitisation (anti-XSS for href/src/action/…) ──────────────────────

/** Attributes whose values are URLs and must be protocol-checked. */
export const URL_ATTRS = new Set([
  'href', 'src', 'action', 'formaction', 'poster', 'background',
  'cite', 'longdesc', 'usemap', 'xlink:href', 'ping',
]);

const _DANGEROUS_PROTO = /^(javascript|vbscript|data):/i;
const _SAFE_DATA_IMAGE = /^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;
// Browsers ignore leading/embedded control chars and whitespace when resolving
// a protocol (e.g. "java\tscript:alert(1)"), so strip ASCII control chars and
// spaces before testing the scheme.
const _CTRL_WS = /[\u0000-\u0020]+/g;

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
export function sanitizeURL(url, opts = {}) {
  const { allowDataImages = true, attr } = opts;
  if (url == null) return '';
  const str = String(url);
  const normalized = str.replace(_CTRL_WS, '');
  if (_DANGEROUS_PROTO.test(normalized)) {
    if (allowDataImages && _SAFE_DATA_IMAGE.test(normalized)) return str;
    _recordSecurityEvent('url-blocked', { attr, value: str.slice(0, 120) });
    return '';
  }
  return str;
}

/** True if `attr` is a URL-bearing attribute name (case-insensitive). */
export function isURLAttr(attr) {
  return URL_ATTRS.has(String(attr).toLowerCase());
}

// ─── HTML sanitiser (for raw / @html style insertion) ───────────────────────
//
// A small allowlist-free scrubber: it removes the constructs that turn raw HTML
// into script execution. This is intentionally conservative — for full
// untrusted-HTML rendering, pair it with a CSP. It is NOT a full DOMPurify.

const _SCRIPTISH_TAGS = /<\/?\s*(script|style|iframe|object|embed|link|meta|base|form)\b[^>]*>/gi;
const _ON_ATTR = /\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const _JS_URL_ATTR = /\s+(href|src|xlink:href|action|formaction)\s*=\s*("\s*(?:javascript|vbscript|data)\s*:[^"]*"|'\s*(?:javascript|vbscript|data)\s*:[^']*'|\s*(?:javascript|vbscript|data)\s*:[^\s>]+)/gi;

/**
 * Strip script-bearing tags, inline event handlers, and javascript:/vbscript:
 * URLs from a raw HTML string. Records what it changed in the audit log.
 *
 * @param {string} html
 * @returns {string} sanitised HTML
 */
export function sanitizeHTML(html) {
  if (html == null) return '';
  const before = String(html);
  let out = before
    .replace(_SCRIPTISH_TAGS, '')
    .replace(_ON_ATTR, '')
    .replace(_JS_URL_ATTR, '');
  if (out !== before) {
    _recordSecurityEvent('html-sanitized', { removed: before.length - out.length });
  }
  return out;
}

// ─── CSP (Content-Security-Policy) helpers ──────────────────────────────────

function _getWebCrypto() {
  // Web Crypto is global in browsers, Deno, Bun, and Node 18+. We deliberately
  // avoid a `require('node:crypto')` fallback: this is an ES module, so `require`
  // is undefined here, and every supported target already exposes globalThis.crypto.
  if (globalThis.crypto && globalThis.crypto.getRandomValues) return globalThis.crypto;
  throw new Error('[Clarity security] Web Crypto (globalThis.crypto) is unavailable in this environment.');
}

const _b64 = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  if (typeof btoa === 'function') return btoa(s);
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  throw new Error('[Clarity security] No base64 encoder (btoa/Buffer) available.');
};

/** Generate a cryptographically random CSP nonce (base64, ~22 chars). */
export function createNonce(bytes = 16) {
  const buf = new Uint8Array(bytes);
  _getWebCrypto().getRandomValues(buf);
  return _b64(buf).replace(/=+$/, '');
}

/**
 * Build a Content-Security-Policy header value from a directive object.
 *
 *   buildCSP({ 'default-src': ["'self'"], 'script-src': ["'self'", `'nonce-${n}'`] })
 *   → "default-src 'self'; script-src 'self' 'nonce-...'"
 *
 * Array values are space-joined; `true` emits a bare directive (e.g.
 * `upgrade-insecure-requests`).
 */
export function buildCSP(directives = {}) {
  return Object.entries(directives)
    .map(([k, v]) => {
      if (v === true) return k;
      const list = Array.isArray(v) ? v : [v];
      return `${k} ${list.join(' ')}`;
    })
    .join('; ');
}

/**
 * Convenience: a sensible strict-ish default policy bound to a nonce.
 * Callers can spread/override via `extra`.
 */
export function createCSP({ nonce = createNonce(), extra = {} } = {}) {
  const directives = {
    'default-src': ["'self'"],
    'script-src': ["'self'", `'nonce-${nonce}'`],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'https:'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'frame-ancestors': ["'self'"],
    ...extra,
  };
  return { nonce, header: buildCSP(directives), directives };
}

// ─── CSRF (double-submit token pattern) ─────────────────────────────────────
//
// Stateless double-submit: issue a random token, send it both as a cookie and
// as a form field / header, then compare the two on the server with a
// timing-safe equality check. No server-side session storage required.

/** Generate a random CSRF token (hex). */
export function createCSRFToken(bytes = 32) {
  const buf = new Uint8Array(bytes);
  _getWebCrypto().getRandomValues(buf);
  let hex = '';
  for (let i = 0; i < buf.length; i++) hex += buf[i].toString(16).padStart(2, '0');
  return hex;
}

/** Timing-safe string comparison (constant time for equal-length inputs). */
export function timingSafeEqual(a, b) {
  const sa = String(a ?? ''), sb = String(b ?? '');
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

/**
 * Validate a submitted CSRF token against the expected (cookie) token.
 * Returns true only when both are present, non-empty, and equal.
 */
export function validateCSRFToken(submitted, expected) {
  if (!submitted || !expected) {
    _recordSecurityEvent('csrf-rejected', { reason: 'missing' });
    return false;
  }
  const ok = timingSafeEqual(submitted, expected);
  if (!ok) _recordSecurityEvent('csrf-rejected', { reason: 'mismatch' });
  return ok;
}

/** Render a hidden CSRF input field for embedding in a server-rendered form. */
export function csrfField(token, name = '_csrf') {
  return `<input type="hidden" name="${escapeHTML(name)}" value="${escapeHTML(token)}">`;
}

/**
 * Wrap a server-action handler so it rejects requests without a valid CSRF
 * token. Designed to compose with `createActionRouter` middleware.
 *
 * @param {Function} handler — (input, ctx) => result
 * @param {object} opts
 * @param {Function} [opts.getSubmitted] — (input, ctx) => string  (from header/field)
 * @param {Function} [opts.getExpected]  — (input, ctx) => string  (from cookie/session)
 */
export function withCSRFProtection(handler, { getSubmitted, getExpected } = {}) {
  return async function csrfGuardedAction(input, ctx) {
    const submitted = getSubmitted ? getSubmitted(input, ctx) : input?._csrf;
    const expected = getExpected ? getExpected(input, ctx) : ctx?.csrfToken;
    if (!validateCSRFToken(submitted, expected)) {
      const err = new Error('CSRF token validation failed');
      err.code = 'CSRF_REJECTED';
      err.status = 403;
      throw err;
    }
    return handler(input, ctx);
  };
}
