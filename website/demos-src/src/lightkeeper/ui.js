// lightkeeper/ui.js — small helpers for the Lightkeeper component.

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

/** The night runs from nine in the evening to six in the morning. */
export function hourOf(progress) {
  const m = Math.round((21 * 60 + progress * 9 * 60) / 5) * 5;
  return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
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

/** Pointer on the picture → a point on the sea. Touches aim a little above the finger, so the light is not under it. */
export function bindPointer(canvas, onPoint) {
  const handle = (e) => {
    const r = canvas.getBoundingClientRect();
    const lift = e.pointerType === 'touch' ? 46 : 0;
    onPoint(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - lift - r.top) / r.height) * 2 - 1), e);
  };
  canvas.addEventListener('pointerdown', handle);
  canvas.addEventListener('pointermove', handle);
  canvas.style.touchAction = 'none';
  return () => { canvas.removeEventListener('pointerdown', handle); canvas.removeEventListener('pointermove', handle); };
}
