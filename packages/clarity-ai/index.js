/**
 * @clarity-js/ai — the agent's side of Clarity's AI contracts, in the page.
 *
 * Components declare what agents may read (ai:readable), call (ai:actionable) and never touch (ai:forbidden);
 * the runtime enforces it and records every attempt. This package is the programmatic way in: find the
 * components, read and act through their contracts, group actions, follow the audit as it happens, stream it,
 * and keep it as a tamper-evident chain (SHA-256, or HMAC-SHA256 with a key) that a server can verify.
 *
 * Quick start:
 *
 *   import { ClarityAI } from '@clarity-js/ai';
 *
 *   const ai = new ClarityAI();
 *
 *   // Discover all live components with AI contracts
 *   const components = ai.discover();
 *
 *   // Read state from a specific component
 *   const cart = ai.query(document.getElementById('cart'));
 *   console.log(cart.snapshot());       // { items: [...], total: 99.90 }
 *
 *   // Call a declared action
 *   cart.act('addItem', { name: 'Widget', price: 9.99 });
 *
 *   // Batch multiple actions (single audit entry)
 *   ai.batch(() => {
 *     cart.act('clearCart');
 *     cart.act('addItem', { name: 'Widget', price: 9.99 });
 *   });
 *
 *   // Subscribe to audit events
 *   const unsub = ai.onAction(entry => console.log(entry));
 *

 */

import {
  aiQuery    as _runtimeQuery,
  aiDiscover as _runtimeDiscover,
  getAIAuditLog,
  clearAIAuditLog,
  onAIAction  as _runtimeOnAIAction,
} from '@ozsarman/clarityjs/runtime';
import {
  createAuditStream,
  connectAuditStream,
  attachAuditStreamToServer,
} from '@ozsarman/clarityjs/ai-stream';

// ─── ClarityAI ────────────────────────────────────────────────────────────────

/**
 * Main entry point for AI agents interacting with Clarity.js components.
 *
 * Each instance maintains its own subscription list; multiple ClarityAI
 * instances can coexist (e.g. one per AI agent in a multi-agent setup).
 */
export class ClarityAI {
  /** @type {Set<Function>} */
  #listeners = new Set();
  /** @type {Function | null} global unsubscribe fn */
  #globalUnsub = null;
  /** @type {boolean} */
  #inBatch = false;
  /** @type {Array<object>} entries accumulated during a batch */
  #batchEntries = [];

  constructor() {
    // Forward all runtime audit events to this instance's listeners
    this.#globalUnsub = _runtimeOnAIAction(entry => {
      if (this.#inBatch) {
        this.#batchEntries.push(entry);
      } else {
        this.#emit(entry);
      }
    });
  }

  // ── Component discovery ────────────────────────────────────────────────────

  /**
   * Returns all currently-mounted Clarity components that have an AI contract.
   * @returns {AIContract[]}
   */
  discover() {
    return _runtimeDiscover();
  }

  /**
   * Returns the AI contract for the given DOM element (or its nearest Clarity ancestor).
   * @param {Element} element
   * @returns {AIContract | null}
   */
  query(element) {
    return _runtimeQuery(element) ?? null;
  }

  /**
   * Returns the first live component whose name matches (case-insensitive).
   * Useful in tests and scripts when you know the component name.
   * @param {string} name
   * @returns {AIContract | null}
   */
  find(name) {
    const lower = name.toLowerCase();
    return this.discover().find(c => c.component.toLowerCase() === lower) ?? null;
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  /**
   * Executes multiple actions as a single logical batch.
   * All audit entries generated during the callback are grouped under one
   * "batch" entry with a `children` array.
   *
   * @param {(ai: ClarityAI) => void} fn
   * @returns {object}  the batch audit entry
   */
  batch(fn) {
    this.#inBatch     = true;
    this.#batchEntries = [];
    let result;
    try {
      result = fn(this);
    } finally {
      this.#inBatch = false;
    }
    const batchEntry = Object.freeze({
      type:      'batch',
      children:  [...this.#batchEntries],
      timestamp: Date.now(),
    });
    this.#batchEntries = [];
    this.#emit(batchEntry);
    return batchEntry;
  }

  // ── Audit log ─────────────────────────────────────────────────────────────

  /**
   * Subscribe to real-time AI audit events (reads, acts, forbidden attempts, batches).
   * @param {(entry: AuditEntry) => void} fn
   * @returns {() => void}  unsubscribe function
   */
  onAction(fn) {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  /**
   * Returns a snapshot of the complete audit log (immutable copies).
   * @returns {ReadonlyArray<AuditEntry>}
   */
  getLog() {
    return getAIAuditLog();
  }

  /**
   * Stream audit events to an arbitrary sink (logger, dashboard, socket).
   * @param {(entry: AuditEntry) => void} send
   * @param {{ replay?: boolean, filter?: (e: AuditEntry) => boolean }} [opts]
   * @returns {{ close: () => void }}
   */
  stream(send, opts) {
    return createAuditStream(send, opts);
  }

  /**
   * Connect to a remote audit stream over WebSocket (browser side).
   * @param {string} url
   * @param {(entry: AuditEntry) => void} onEntry
   * @param {object} [opts]
   * @returns {{ close: () => void, socket: any }}
   */
  connect(url, onEntry, opts) {
    return connectAuditStream(url, onEntry, opts);
  }

  /**
   * Clears the audit log.
   */
  clearLog() {
    clearAIAuditLog();
  }

  // ── Cleanup ───────────────────────────────────────────────────────────────

  /**
   * Detach all event listeners. Call when the AI agent is done.
   */
  destroy() {
    if (this.#globalUnsub) {
      this.#globalUnsub();
      this.#globalUnsub = null;
    }
    this.#listeners.clear();
  }

  // ── Private ───────────────────────────────────────────────────────────────

  #emit(entry) {
    this.#listeners.forEach(fn => {
      try { fn(entry); } catch { /* never throw from listener */ }
    });
  }
}

// ─── Convenience re-exports ───────────────────────────────────────────────────

export { getAIAuditLog, clearAIAuditLog };
export { createAuditStream, connectAuditStream, attachAuditStreamToServer };

/**
 * Creates a ClarityAI instance, calls the callback, then destroys it.
 * Useful for one-shot scripts or server-side data extraction.
 *
 * @param {(ai: ClarityAI) => T} fn
 * @returns {T}
 */
export function withAI(fn) {
  const ai = new ClarityAI();
  try {
    return fn(ai);
  } finally {
    ai.destroy();
  }
}

// ─── JSDoc types (for tooling / IDE support) ──────────────────────────────────

/**
 * @typedef {object} AIContract
 * @property {string}                          component   — component name
 * @property {Record<string, () => unknown>}   readable    — audited field getters
 * @property {() => Record<string, unknown>}   snapshot    — all readable state at once
 * @property {Record<string, Function>}        actionable  — callable action functions
 * @property {(name: string, ...args: any[]) => unknown} act — call action by name
 * @property {(fn: Function) => unknown}       batch       — batch actions
 * @property {string[]}                        forbidden   — off-limits field names
 */

/**
 * @typedef {object} AuditEntry
 * @property {'read'|'snapshot'|'act'|'batch'|'forbidden_write'|'unknown_action'} type
 * @property {string}       component
 * @property {string}       [field]
 * @property {string}       [action]
 * @property {unknown}      [value]
 * @property {unknown[]}    [args]
 * @property {AuditEntry[]} [children]   — populated for batch entries
 * @property {number}       timestamp
 */

// ── Tamper-evident signed audit (hash-chained) ───────────────────────────────
export { appendEntry, buildChain, verifyChain, attachSignedAudit, setHasher, canonical, CHAIN_VERSION } from './signed-audit.js';
export { sha256, hmacSha256 } from './sha256.js';
