/**
 * Clarity.js — AI Audit Streaming
 * ================================
 *
 * Real-time streaming of the AI audit log (reads / acts / forbidden attempts /
 * batches) to external listeners: a devtools panel, a logging backend, or a
 * monitoring dashboard. Transport-agnostic and dependency-free — it bridges the
 * runtime's `onAIAction` feed to any sink you provide.
 *
 * Positioning: this is the observability half of the AI permission model. The
 * runtime *enforces* `ai:forbidden`; this *streams* every read/act/denied
 * attempt so a human (or another agent) can watch what an AI is doing live.
 *
 *   import { createAuditStream } from '@ozsarman/clarityjs/ai-stream';
 *
 *   // Server: broadcast every audit entry over an existing ws.Server
 *   attachAuditStreamToServer(wss, { replay: true });
 *
 *   // Browser: subscribe to the live feed
 *   const conn = connectAuditStream('ws://localhost:8787', entry => render(entry));
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { onAIAction, getAIAuditLog } from './runtime.js';

/**
 * Bridge the AI audit feed to an arbitrary sink function. This is the core
 * primitive every other helper builds on.
 *
 * @param {(entry: object) => void} send  — called with each audit entry
 * @param {object} [opts]
 * @param {boolean} [opts.replay=false]   — first replay the existing audit log
 * @param {(entry: object) => boolean} [opts.filter] — only forward entries that pass
 * @returns {{ close: () => void }}
 */
export function createAuditStream(send, opts = {}) {
  const { replay = false, filter } = opts;
  const pass = (e) => (typeof filter === 'function' ? filter(e) : true);
  const forward = (e) => { if (pass(e)) { try { send(e); } catch { /* sink errors never break the app */ } } };

  if (replay) for (const e of getAIAuditLog()) forward(e);
  const unsub = onAIAction(forward);
  return { close: unsub };
}

/**
 * Serialise an audit entry to a JSON string safe to send over the wire.
 * Drops non-serialisable values (functions, DOM nodes) defensively.
 */
export function serializeAuditEntry(entry) {
  return JSON.stringify(entry, (_k, v) => {
    if (typeof v === 'function') return '[fn]';
    if (typeof v === 'object' && v && typeof v.nodeType === 'number') return '[node]';
    return v;
  });
}

/**
 * Attach the audit stream to a `ws`-style WebSocketServer (or anything with a
 * `clients` iterable of objects exposing `.send()` and `.readyState`). No hard
 * dependency on the `ws` package — pass your own server instance.
 *
 * @param {{ clients: Iterable<{send: Function, readyState?: number}>, on?: Function }} wss
 * @param {object} [opts]
 * @param {boolean} [opts.replay=false]  — replay existing log to each new connection
 * @returns {{ close: () => void }}
 */
export function attachAuditStreamToServer(wss, opts = {}) {
  const OPEN = 1; // WebSocket.OPEN
  const broadcast = (entry) => {
    const msg = serializeAuditEntry(entry);
    for (const client of wss.clients ?? []) {
      if (client.readyState === undefined || client.readyState === OPEN) {
        try { client.send(msg); } catch { /* dropped client */ }
      }
    }
  };

  // Replay the existing log to each newly-connected client.
  if (opts.replay && typeof wss.on === 'function') {
    wss.on('connection', (socket) => {
      for (const e of getAIAuditLog()) {
        try { socket.send(serializeAuditEntry(e)); } catch { /* ignore */ }
      }
    });
  }

  return createAuditStream(broadcast, { filter: opts.filter });
}

/**
 * Browser-side: connect to an audit stream over WebSocket. Auto-reconnects with
 * backoff unless closed explicitly.
 *
 * @param {string} url
 * @param {(entry: object) => void} onEntry
 * @param {object} [opts]
 * @param {boolean} [opts.reconnect=true]
 * @param {number}  [opts.maxBackoffMs=10000]
 * @param {typeof WebSocket} [opts.WebSocketImpl] — inject for tests / Node
 * @returns {{ close: () => void, get socket(): any }}
 */
export function connectAuditStream(url, onEntry, opts = {}) {
  const { reconnect = true, maxBackoffMs = 10000, WebSocketImpl } = opts;
  const WS = WebSocketImpl ?? (typeof WebSocket !== 'undefined' ? WebSocket : null);
  if (!WS) throw new Error('[Clarity ai-stream] No WebSocket implementation available; pass opts.WebSocketImpl.');

  let socket = null;
  let closed = false;
  let attempt = 0;
  let timer = null;

  const open = () => {
    socket = new WS(url);
    socket.onopen = () => { attempt = 0; };
    socket.onmessage = (ev) => {
      try { onEntry(JSON.parse(typeof ev === 'string' ? ev : ev.data)); }
      catch { /* malformed frame — skip */ }
    };
    socket.onclose = () => {
      if (closed || !reconnect) return;
      const delay = Math.min(maxBackoffMs, 250 * 2 ** attempt++);
      timer = setTimeout(open, delay);
    };
    socket.onerror = () => { try { socket.close(); } catch { /* ignore */ } };
  };
  open();

  return {
    close() { closed = true; if (timer) clearTimeout(timer); try { socket?.close(); } catch { /* ignore */ } },
    get socket() { return socket; },
  };
}
