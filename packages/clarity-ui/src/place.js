/**
 * Where a floating thing goes: a menu under its button, a tooltip above what it describes.
 *
 * The floating element is laid out in the viewport's own coordinates (`position: fixed`), on the
 * side asked for when there is room there, on the opposite side when there is not, and pushed
 * back inside the viewport when it would stick out. Nothing is measured until this is called,
 * so call it when the element is shown (and again when the page scrolls or is resized).
 */

/**
 * @param {HTMLElement} floating  the element to place (already displayed, so it has a size)
 * @param {Element} anchor        the element it belongs to
 * @param {object} [options]
 * @param {'top' | 'bottom' | 'left' | 'right'} [options.side]  default 'bottom'
 * @param {'start' | 'center' | 'end'} [options.align]            default 'start'
 * @param {number} [options.gap]     pixels between the two (default 8)
 * @param {number} [options.margin]  pixels kept free at the viewport's edges (default 8)
 * @returns {'top' | 'bottom' | 'left' | 'right'} the side it ended up on (also written to `data-side`)
 */
export function place(floating, anchor, { side = 'bottom', align = 'start', gap = 8, margin = 8 } = {}) {
  const a = anchor.getBoundingClientRect(), f = floating.getBoundingClientRect();
  const root = floating.ownerDocument.documentElement;
  const vw = root.clientWidth || globalThis.innerWidth || 0, vh = root.clientHeight || globalThis.innerHeight || 0;
  const room = { top: a.top, bottom: vh - a.bottom, left: a.left, right: vw - a.right };
  const need = side === 'top' || side === 'bottom' ? f.height + gap + margin : f.width + gap + margin;
  const other = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[side];
  const used = room[side] >= need || room[side] >= room[other] ? side : other;

  const along = (from, size, mine) => (align === 'center' ? from + (size - mine) / 2 : align === 'end' ? from + size - mine : from);
  let x, y;
  if (used === 'top' || used === 'bottom') {
    x = along(a.left, a.width, f.width);
    y = used === 'bottom' ? a.bottom + gap : a.top - gap - f.height;
  } else {
    y = along(a.top, a.height, f.height);
    x = used === 'right' ? a.right + gap : a.left - gap - f.width;
  }
  if (vw) x = Math.max(margin, Math.min(x, vw - f.width - margin));
  if (vh) y = Math.max(margin, Math.min(y, vh - f.height - margin));
  floating.style.left = `${Math.round(x)}px`;
  floating.style.top = `${Math.round(y)}px`;
  floating.setAttribute('data-side', used);
  return used;
}
