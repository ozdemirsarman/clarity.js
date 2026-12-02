// The audit chain itself — hashing, appending, verifying — without the page runtime, so a server (or the
// clarity-ai CLI) can check a chain an app sent it: import { verifyChain } from '@clarity-js/ai/verify'.
import { sha256, hmacSha256 } from './sha256.js'

export const CHAIN_VERSION = 'clarity-audit/1'

/** The entry as it is hashed: every field but the chain's own, keys sorted, so nothing in it can change unseen. */
export function canonical(value) {
  if (value === undefined) return 'null'
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) return 'null'
    if (typeof value === 'function' || typeof value === 'symbol') return 'null'
    if (typeof value === 'bigint') return JSON.stringify(String(value))
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']'
  if (typeof value.toJSON === 'function') return canonical(value.toJSON())
  const keys = Object.keys(value).filter((k) => k !== 'h' && k !== 'prevH' && value[k] !== undefined && typeof value[k] !== 'function').sort()
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}'
}

let _custom = null
/** Replace the hash: fn(prevHash, entry) → string. Pass null to go back to SHA-256 / HMAC-SHA256. */
export function setHasher(fn) { _custom = typeof fn === 'function' ? fn : null }

function hasher(key) {
  if (_custom) return _custom
  return key ? (prevH, entry) => hmacSha256(key, prevH + '\n' + canonical(entry)) : (prevH, entry) => sha256(prevH + '\n' + canonical(entry))
}

const plain = (entry) => {
  const { h: _h, prevH: _p, ...rest } = entry
  return JSON.parse(canonical(rest)) // a copy that is exactly what was hashed (no functions, no undefined)
}

/** A new chain with the entry added. */
export function appendEntry(chain, entry, { key } = {}) {
  const prevH = chain.length ? chain[chain.length - 1].h : 'genesis'
  const e = plain(entry)
  return [...chain, { ...e, prevH, h: hasher(key)(prevH, e) }]
}

export function buildChain(entries, opts) {
  let c = []
  for (const e of entries) c = appendEntry(c, e, opts)
  return c
}

/** { ok, brokenAt (the first entry that does not match, or -1), length } */
export function verifyChain(chain, { key } = {}) {
  const list = Array.isArray(chain) ? chain : chain?.entries
  if (!Array.isArray(list)) return { ok: false, brokenAt: 0, length: 0 }
  const hash = hasher(key)
  let prevH = 'genesis'
  for (let i = 0; i < list.length; i++) {
    const e = list[i]
    if (e.prevH !== prevH || e.h !== hash(prevH, e)) return { ok: false, brokenAt: i, length: list.length }
    prevH = e.h
  }
  if (!Array.isArray(chain) && chain.head && chain.head !== prevH) return { ok: false, brokenAt: list.length, length: list.length }
  return { ok: true, brokenAt: -1, length: list.length }
}

