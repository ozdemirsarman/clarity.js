/**
 * @clarity-js/i18n — Clarity's i18n with ICU messages, a missing-key hook and a checker for translation files.
 *
 * Everything of `@ozsarman/clarityjs/i18n` (locale and dir as signals, plural objects, lazy locales, Intl
 * formatters, RTL) from one import, and on top of it:
 *   - ICU MessageFormat in messages: '{count, plural, =0 {No mail} one {# message} other {# messages}}',
 *     select, selectordinal, number, date and time arguments;
 *   - onMissing(key, locale): know when a key has no translation;
 *   - `clarity-i18n check`: which keys the code uses that a locale lacks, which keys nobody uses, and where two
 *     locales disagree about a message's arguments.
 *
 *   import { createI18n } from '@clarity-js/i18n'
 *   const i18n = createI18n({ locale: 'en', messages: { en: { inbox: '{n, plural, =0 {No mail} one {# message} other {# messages}}' } } })
 *   i18n.t('inbox', { n: 3 })   // '3 messages'
 */

import * as core from '@ozsarman/clarityjs/i18n'
import { formatMessage, isICU } from './icu.js'

export { formatMessage, parseMessage, argumentsOf, isICU, MessageSyntaxError } from './icu.js'
export const { useI18n, t, getLocale, getIsRTL, isRTLLocale, RTL_LOCALES, applyDir, BiDiWrapper } = core

/**
 * createI18n of the core, with ICU messages and onMissing.
 * @param {object} config  the core's ({ locale, messages, fallbackLocale, updateHtmlDir, ssr }) and
 *   onMissing?: (key, locale) => string | void — its return value, if any, is shown instead of the key
 */
export function createI18n({ onMissing, ...config } = {}) {
  const i18n = core.createI18n(config)
  if (typeof i18n._resolve !== 'function') throw new Error('[i18n] this version of @ozsarman/clarityjs is too old (needs 1.10 or later)')
  const plain = i18n._resolve.bind(i18n)
  i18n._resolve = (code, key, vars = {}) => {
    const raw = lookup(i18n._messages[code], key)
    if (isICU(raw)) {
      try { return formatMessage(raw, vars, code) } catch (err) { console.error(`[i18n] ${key} (${code}): ${err.message}`); return raw }
    }
    return plain(code, key, vars)
  }
  if (onMissing) {
    const t = i18n.t, tIn = i18n.tIn
    const check = (code, key, out) => (out === key && lookup(i18n._messages[code], key) == null && (!i18n._fallback || lookup(i18n._messages[i18n._fallback], key) == null) ? (onMissing(key, code) ?? key) : out)
    i18n.t = (key, vars) => check(i18n.locale.get(), key, t(key, vars))
    i18n.tIn = (code, key, vars) => check(code, key, tIn(code, key, vars))
  }
  return i18n
}

function lookup(messages, key) {
  let node = messages
  for (const part of String(key).split('.')) {
    if (node == null || typeof node !== 'object') return undefined
    node = node[part]
  }
  return node
}

/** The keys of a nested message object, dotted: { a: { b: 'x' } } → ['a.b']. Plural objects count as one key. */
export function keysOf(messages, prefix = '') {
  const out = []
  for (const [k, v] of Object.entries(messages ?? {})) {
    const key = prefix ? prefix + '.' + k : k
    if (v && typeof v === 'object' && !isPluralForms(v)) out.push(...keysOf(v, key))
    else out.push(key)
  }
  return out
}
const PLURAL = new Set(['zero', 'one', 'two', 'few', 'many', 'other'])
const isPluralForms = (o) => Object.keys(o).length > 0 && Object.keys(o).every((k) => PLURAL.has(k) || /^=\d+$/.test(k))
