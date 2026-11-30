/**
 * Showing and hiding what floats above the page (a menu, a tooltip).
 *
 * Where the browser has the Popover API the element goes to the top layer, above everything,
 * dialogs included, whatever `z-index` or `overflow` its parents have. Where it has not, the
 * stylesheet keeps it above the page with `position: fixed`. Either way `data-open` says whether
 * it is shown, and the stylesheet goes by that.
 */

/** @param {HTMLElement | null | undefined} el */
export function showLayer(el) {
  if (!el) return;
  el.setAttribute('data-open', '');
  if (typeof el.showPopover === 'function' && el.isConnected) { try { el.showPopover(); } catch { /* already shown */ } }
}

/** @param {HTMLElement | null | undefined} el */
export function hideLayer(el) {
  if (!el) return;
  el.removeAttribute('data-open');
  if (typeof el.hidePopover === 'function' && el.isConnected) { try { el.hidePopover(); } catch { /* already hidden */ } }
}

/**
 * Calls `fn` when the page scrolls or the window is resized, at most once a frame.
 * @param {() => void} fn
 * @returns {() => void} call it to stop
 */
export function onReflow(fn) {
  if (typeof window === 'undefined') return () => {};
  let queued = 0;
  const run = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; fn(); }); };
  window.addEventListener('scroll', run, true);
  window.addEventListener('resize', run);
  return () => { window.removeEventListener('scroll', run, true); window.removeEventListener('resize', run); if (queued) cancelAnimationFrame(queued); };
}
