// reef/ui.js — small helpers for the Coral Light component.

import { aiDiscover, getAIAuditLog, clearAIAuditLog } from '../clarity-runtime.js';
import { clock } from '@ozsarman/clarityjs/game-loop';

export function initialQuality() {
  try {
    const q = new URLSearchParams(location.search).get('q');
    if (q === 'low' || q === 'high') return q;
  } catch { /* no location */ }
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  return coarse ? 'low' : 'high';
}

export function initialLang() {
  try {
    const l = new URLSearchParams(location.search).get('lang');
    if (l === 'tr' || l === 'en') return l;
    return (navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en';
  } catch { return 'en'; }
}

export function isTouch() {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

export function reloadWith(key, value) {
  const u = new URL(location.href);
  u.searchParams.set(key, value);
  location.href = u.toString();
}

export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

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
export const toast = (kind, title, text = '', emoji = '') => ({ id: ++toastId, kind, title, text, emoji, born: Date.now() });
