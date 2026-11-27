// serpentine/env.js — where the page is running.

import { initialQuality } from '../reef/ui.js';

/** Quality from the hash (#high / #low) — some hosts drop query strings — or ?q=, or the device. */
export function startQuality() {
  try {
    const h = location.hash.slice(1);
    if (h === 'high' || h === 'low') return h;
  } catch { /* no location */ }
  return initialQuality();
}

/** Downloads (the photo button) only work in a top-level page, not inside a sandboxed frame. */
export function topLevel() {
  try { return window.top === window.self; } catch { return false; }
}
