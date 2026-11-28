// teastorm/ui.js — small helpers for the page: quality, the door for agents, and the one gesture.

import { aiDiscover, getAIAuditLog, clearAIAuditLog } from '../clarity-runtime.js';
import { clock } from '@ozsarman/clarityjs/game-loop';

/** Full quality everywhere, phones included; #low (or ?q=low) for old devices. */
export function startQuality() {
  try {
    const h = location.hash.slice(1);
    if (h === 'high' || h === 'low') return h;
    const q = new URLSearchParams(location.search).get('q');
    if (q === 'high' || q === 'low') return q;
  } catch { /* no location */ }
  return 'high';
}
export const isTouch = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
export function maxDpr(quality) { return quality === 'high' ? (isTouch() ? 1.5 : 1.75) : (isTouch() ? 1.1 : 1.25); }
export function reloadWith(key, value) { const u = new URL(location.href); u.hash = ''; u.searchParams.set(key, value); location.href = u.toString(); }
export function trimAudit(max = 800) { if (getAIAuditLog().length > max) clearAIAuditLog(); }

/** window.clarity — the door for agents outside the page. */
export function exposeBridge(component, extra = {}) {
  globalThis.clarity = { aiDiscover, getAIAuditLog, clock, game: () => aiDiscover().find((c) => c.component === component) ?? null, ...extra };
}

let toastId = 0;
export const toast = (kind, text) => ({ id: ++toastId, kind, text, born: Date.now() });

/**
 * One thumb (or the mouse) on the picture. Going round `centre()` (where the glass is on the
 * screen, −1 … 1) is stirring: `turn` is how fast, in radians a second, and which way. A short
 * touch that does not move is a tap: onTap(x, y). `x` is where the pointer is, for the camera.
 */
export function bindStir(canvas, centre, onTap) {
  const g = { turn: 0, live: false, x: 0 };
  let last = null, downAt = 0, moved = 0, id = -1;
  const where = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1), r.width / r.height]; };
  canvas.addEventListener('pointerdown', (e) => {
    id = e.pointerId; g.live = true; moved = 0; downAt = performance.now(); last = null; g.turn = 0;
    try { canvas.setPointerCapture(id); } catch { /* an old browser */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    const [x, y, aspect] = where(e);
    g.x = x;
    if (!g.live || e.pointerId !== id) return;
    const c = centre(), dx = (x - c[0]) * aspect, dy = y - c[1], now = performance.now();
    if (Math.hypot(dx, dy) > 0.06) {
      const a = Math.atan2(-dy, dx);
      if (last) {
        let d = a - last.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const dt = Math.max(0.004, (now - last.t) / 1000);
        g.turn += (d / dt - g.turn) * 0.35; moved += Math.abs(d);
      }
      last = { a, t: now };
    }
  });
  const up = (e) => {
    if (e.pointerId !== id) return;
    if (g.live && moved < 0.25 && performance.now() - downAt < 350) { const [x, y] = where(e); onTap(x, y); }
    g.live = false; g.turn = 0; last = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.style.touchAction = 'none';
  /** Call every frame: a thumb that has stopped moving is no longer stirring. */
  g.settle = () => { if (last && performance.now() - last.t > 140) g.turn *= 0.6; };
  return g;
}
