// lagoon/ui.js — small helpers for the page: quality, the door for agents, and the one gesture.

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
/** ?ambient: the lagoon as a living picture behind another page. No title, no controls, no sound;
 *  an agent tends it through the contract, and the page around it may read the same contract. */
export function isAmbient() { try { return new URLSearchParams(location.search).has('ambient'); } catch { return false; } }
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
 * Fingers (or the mouse) on the picture, as −1 … 1 across the screen:
 *   on.tap(x, y)            a touch that did not move
 *   on.drag(dx, dy)         one finger moving: slide the view
 *   on.pinch(factor, x, y)  two fingers coming apart (factor > 1) or together, or the wheel, about a point
 */
export function bindView(canvas, on) {
  const touching = new Map();
  let moved = 0, downAt = 0, gap = 0, two = false;
  const where = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)]; };
  const spread = () => { const [a, b] = [...touching.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  canvas.addEventListener('pointerdown', (e) => {
    touching.set(e.pointerId, where(e));
    try { canvas.setPointerCapture(e.pointerId); } catch { /* an old browser */ }
    if (touching.size === 1) { moved = 0; downAt = performance.now(); two = false; } else if (touching.size === 2) { two = true; gap = spread()[0]; }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = touching.get(e.pointerId);
    if (!p) return;
    const q = where(e);
    touching.set(e.pointerId, q);
    if (touching.size === 1) { const dx = q[0] - p[0], dy = q[1] - p[1]; moved += Math.hypot(dx, dy); if (moved > 0.03) on.drag(dx, dy); }
    else if (touching.size === 2) { const [g, x, y] = spread(); if (gap > 0.02 && g > 0.02) on.pinch(g / gap, x, y); gap = g; }
  });
  const up = (e) => {
    const p = touching.get(e.pointerId);
    if (!p) return;
    touching.delete(e.pointerId);
    if (touching.size === 0 && !two && moved <= 0.03 && performance.now() - downAt < 450) on.tap(p[0], p[1]);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = where(e); on.pinch(Math.exp(-e.deltaY * 0.0016), x, y); }, { passive: false });
  canvas.style.touchAction = 'none';
}
