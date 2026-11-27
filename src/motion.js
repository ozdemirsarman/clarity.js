/**
 * Clarity.js — reduced motion
 *
 * Follows the user's `prefers-reduced-motion` setting as a signal, with an app
 * override (e.g. a "Reduce motion" toggle in your settings page).
 *
 *   import { reducedMotion, prefersReducedMotion, setReducedMotion } from '@ozsarman/clarityjs/motion';
 *
 *   reducedMotion.get()        // reactive boolean
 *   prefersReducedMotion()     // non-reactive read
 *   setReducedMotion(true)     // force on; false forces off; null follows the OS again
 *
 * <Transition> and <TransitionGroup> skip their animations while it is on.
 *
 * Author: Özdemir Şarman
 */

import { signal, computed } from './runtime.js';

const QUERY = '(prefers-reduced-motion: reduce)';
const _system = signal(false);
const _override = signal(null);
let _watching = false;

function _watch() {
  if (_watching) return;
  _watching = true;
  if (typeof globalThis.matchMedia !== 'function') return;
  try {
    const mq = globalThis.matchMedia(QUERY);
    _system.set(!!mq.matches);
    const onChange = (e) => _system.set(!!e.matches);
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onChange);
    else if (typeof mq.addListener === 'function') mq.addListener(onChange);
  } catch { /* no media queries (SSR, old engines) */ }
}

const _value = computed(() => {
  _watch();
  const o = _override.get();
  return o === null ? _system.get() : o;
});

/** Reactive: true when animations should be skipped. */
export const reducedMotion = { get: () => _value.get(), peek: () => _value.peek(), _type: 'computed' };

/** Non-reactive read of the current setting. */
export function prefersReducedMotion() {
  _watch();
  const o = _override.peek();
  return o === null ? _system.peek() : o;
}

/** Override the OS setting: true / false, or null to follow the OS again. */
export function setReducedMotion(value) {
  _override.set(value === null || value === undefined ? null : !!value);
}

/** @internal — tests: forget the cached media query. */
export function _resetMotion() {
  _watching = false;
  _system.set(false);
  _override.set(null);
}
