// dustup/ui.js — small helpers for the Dustup component.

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

export function reloadWith(key, value) {
  const u = new URL(location.href);
  u.hash = ''; u.searchParams.set(key, value);
  location.href = u.toString();
}

export function trimAudit(max = 800) { if (getAIAuditLog().length > max) clearAIAuditLog(); }

/** window.clarity — the door for agents outside the page. */
export function exposeBridge(component, extra = {}) {
  globalThis.clarity = {
    aiDiscover, getAIAuditLog, clock,
    game: () => aiDiscover().find((c) => c.component === component) ?? null,
    ...extra,
  };
}

let toastId = 0;
export const toast = (kind, text) => ({ id: ++toastId, kind, text, born: Date.now() });

/** "1:42" from seconds. */
export const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

/**
 * One thumb (or the mouse): where it is on the picture, and whether it is still there. The
 * car heads for that spot; the camera moves, so the component asks again every frame.
 */
export function bindThumb(canvas) {
  const thumb = { x: 0, y: 0, live: false, moved: false };
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    thumb.x = ((e.clientX - r.left) / r.width) * 2 - 1; thumb.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    thumb.live = true; thumb.moved = true;
  };
  const up = (e) => { if (e.pointerType !== 'mouse') thumb.live = false; };
  canvas.addEventListener('pointerdown', at);
  canvas.addEventListener('pointermove', at);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', up);
  canvas.style.touchAction = 'none';
  return thumb;
}

/** ← → (or A D): −1, 0 or 1. */
export function bindKeys() {
  const down = new Set();
  const key = (e, on) => {
    const k = e.code;
    if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'KeyA' && k !== 'KeyD') return;
    if (on) down.add(k); else down.delete(k);
    e.preventDefault();
  };
  addEventListener('keydown', (e) => key(e, true));
  addEventListener('keyup', (e) => key(e, false));
  addEventListener('blur', () => down.clear());
  return { axis: () => (down.has('ArrowLeft') || down.has('KeyA') ? 1 : 0) - (down.has('ArrowRight') || down.has('KeyD') ? 1 : 0) };
}
