/**
 * Toasts: short messages that appear at the edge of the page and leave by themselves.
 *
 *   import { toast } from '@clarity-js/ui'
 *   toast('Saved')
 *   toast.success('Published', { title: 'Done' })
 *   toast.error('Could not save', { action: { label: 'Try again', onClick: save } })
 *
 * One `<Toaster />` somewhere on the page draws them.
 */

import { signal } from '@ozsarman/clarityjs/runtime';

/** @typedef {'neutral' | 'success' | 'error' | 'warning'} ToastTone */
/**
 * @typedef {object} ToastOptions
 * @property {string} [title]     a first line in heavier type
 * @property {ToastTone} [tone]   default 'neutral'
 * @property {number} [duration]  milliseconds before it leaves; 0 keeps it until it is closed (default 5000, an error 8000)
 * @property {{ label: string, onClick: () => void }} [action]  one button inside the toast
 */
/** @typedef {{ id: number, message: string, title?: string, tone: ToastTone, duration: number, action?: { label: string, onClick: () => void } }} Toast */

/** The toasts on the page now, oldest first. A signal: `<Toaster />` follows it. */
export const toasts = signal(/** @type {Toast[]} */ ([]));

const timers = new Map();   // id → { handle, left, since }
let last = 0, held = false;

function arm(id, ms) {
  if (!(ms > 0) || typeof setTimeout !== 'function') return;
  const t = { handle: null, left: ms, since: Date.now() };
  if (!held) t.handle = setTimeout(() => dismiss(id), ms);
  timers.set(id, t);
}

/**
 * Shows a toast.
 * @param {string} message
 * @param {ToastOptions} [options]
 * @returns {number} its id, for `dismiss(id)`
 */
export function toast(message, options = {}) {
  const tone = options.tone ?? 'neutral';
  const item = { id: ++last, message: String(message ?? ''), title: options.title, tone, duration: options.duration ?? (tone === 'error' ? 8000 : 5000), action: options.action };
  toasts.set([...toasts.peek(), item]);
  arm(item.id, item.duration);
  return item.id;
}
toast.success = (message, options) => toast(message, { ...options, tone: 'success' });
toast.error = (message, options) => toast(message, { ...options, tone: 'error' });
toast.warning = (message, options) => toast(message, { ...options, tone: 'warning' });

/**
 * Takes a toast away. With no id, all of them.
 * @param {number} [id]
 */
export function dismiss(id) {
  for (const [key, t] of timers) if (id === undefined || key === id) { clearTimeout(t.handle); timers.delete(key); }
  toasts.set(id === undefined ? [] : toasts.peek().filter((t) => t.id !== id));
}

/** Stops the clocks (the pointer is over the toasts, or the keyboard is in them). */
export function holdToasts() {
  if (held) return;
  held = true;
  for (const t of timers.values()) { clearTimeout(t.handle); t.handle = null; t.left = Math.max(1000, t.left - (Date.now() - t.since)); }
}

/** Starts the clocks again, each with the time it had left (never less than a second). */
export function releaseToasts() {
  if (!held) return;
  held = false;
  for (const [id, t] of timers) { t.since = Date.now(); t.handle = setTimeout(() => dismiss(id), t.left); }
}
