/**
 * @clarity-js/ai — Tamper-evident signed audit log.
 *
 * Extends the AI audit log (getAIAuditLog) with a hash chain: each entry's hash
 * includes the previous entry's hash, so editing or deleting any past entry —
 * e.g. an agent trying to hide a forbidden-access attempt — breaks verification.
 *
 *   import { attachSignedAudit, verifyChain } from 'clarity-ai/signed-audit';
 *   const audit = attachSignedAudit(onAIAction);
 *   // …later…
 *   const { ok, brokenAt } = audit.verify();
 *
 * NOTE: FNV-1a is used here for a dependency-free default. For real integrity
 * guarantees, pass a crypto signer (e.g. HMAC-SHA256 with a server-held key).
 */

function fnv(s) {
  let h = 0x811c9dc5 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}

function core(e) {
  return JSON.stringify({ type: e.type, component: e.component, field: e.field || null, action: e.action || null, t: e.t ?? e.timestamp ?? 0 });
}

/** Hash function used by the chain. Override via setHasher() for crypto signing. */
let _hash = (prevH, entry) => fnv(prevH + core(entry));
export function setHasher(fn) { _hash = fn; }

export function appendEntry(chain, entry) {
  const prevH = chain.length ? chain[chain.length - 1].h : 'genesis';
  return [...chain, { ...entry, prevH, h: _hash(prevH, entry) }];
}

export function buildChain(entries) {
  let c = [];
  for (const e of entries) c = appendEntry(c, e);
  return c;
}

export function verifyChain(chain) {
  let prevH = 'genesis';
  for (let i = 0; i < chain.length; i++) {
    const e = chain[i];
    if (e.prevH !== prevH || e.h !== _hash(prevH, e)) return { ok: false, brokenAt: i };
    prevH = e.h;
  }
  return { ok: true, brokenAt: -1 };
}

/**
 * Subscribe to onAIAction and keep a running, tamper-evident chain.
 * @param {(cb: (entry: object) => void) => void} onAIAction  from clarity-ai
 */
export function attachSignedAudit(onAIAction) {
  let chain = [];
  onAIAction(entry => { chain = appendEntry(chain, entry); });
  return { get: () => chain, verify: () => verifyChain(chain) };
}
