// serpentine/env.js — where the page is running.

/** Quality from the hash (#high / #low) — some hosts drop query strings — or ?q=;
 *  otherwise the full-quality version, on phones too. */
export function startQuality() {
  try {
    const h = location.hash.slice(1);
    if (h === 'high' || h === 'low') return h;
    const q = new URLSearchParams(location.search).get('q');
    if (q === 'high' || q === 'low') return q;
  } catch { /* no location */ }
  return 'high';
}

/** Pixel-ratio cap: phones get 1.5 at high quality (sharp, and the lens pass stays affordable). */
export function maxDpr(quality) {
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  if (quality === 'high') return coarse ? 1.5 : 1.75;
  return coarse ? 1.25 : 1.5;
}

/** Downloads (the photo button) only work in a top-level page, not inside a sandboxed frame. */
export function topLevel() {
  try { return window.top === window.self; } catch { return false; }
}
