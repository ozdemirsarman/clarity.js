/**
 * A tamper-evident audit log for what agents do in a page.
 *
 * Every entry is hashed with the hash of the one before it (SHA-256), so editing, reordering or deleting a past
 * entry — an agent hiding a forbidden-field attempt — breaks verification from that point on. With a key the
 * hashes are HMAC-SHA256: then nobody without the key can rebuild a valid chain after changing it. Keep the key
 * on the server (verify there), or in the page only when the threat is an agent, not the page's owner.
 *
 *   import { attachSignedAudit } from '@clarity-js/ai'
 *   const audit = attachSignedAudit({ key: serverIssuedKey })
 *   …
 *   audit.verify()            // { ok: true, brokenAt: -1, length }
 *   await fetch('/audit', { method: 'POST', body: JSON.stringify(audit.export()) })
 */

import { onAIAction } from '@ozsarman/clarityjs/runtime'
import { appendEntry, verifyChain, CHAIN_VERSION } from './verify.js'

export { appendEntry, buildChain, verifyChain, canonical, setHasher, CHAIN_VERSION } from './verify.js'

/**
 * Keep a running chain of the page's AI audit entries (reads, actions, forbidden attempts).
 * @param {{ key?: string | Uint8Array, subscribe?: (fn) => () => void, onEntry?: (entry) => void }} [options]
 *   subscribe defaults to the runtime's onAIAction; a function passed instead of options is taken as subscribe
 *   (the 0.x signature).
 */
export function attachSignedAudit(options = {}) {
  const o = typeof options === 'function' ? { subscribe: options } : options
  const { key, subscribe = onAIAction, onEntry } = o
  let chain = []
  const stop = subscribe((entry) => {
    chain = appendEntry(chain, entry, { key })
    onEntry?.(chain[chain.length - 1])
  })
  return {
    get: () => chain,
    verify: () => verifyChain(chain, { key }),
    /** What to send to the server or save: { version, algorithm, head, entries } */
    export: () => ({ version: CHAIN_VERSION, algorithm: key ? 'HMAC-SHA256' : 'SHA-256', head: chain.length ? chain[chain.length - 1].h : 'genesis', entries: chain }),
    stop: () => (typeof stop === 'function' ? stop() : undefined),
  }
}
