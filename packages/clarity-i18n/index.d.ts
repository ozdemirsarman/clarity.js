import type { createI18n as coreCreateI18n } from '@ozsarman/clarityjs/i18n'

/** The core's i18n instance: locale/dir signals, t, tIn, setLocale, loadLocale, n, currency, d, relative. */
export type I18nInstance = ReturnType<typeof coreCreateI18n>

export { useI18n, t, getLocale, getIsRTL, isRTLLocale, RTL_LOCALES, applyDir, BiDiWrapper } from '@ozsarman/clarityjs/i18n'

export interface CreateI18nOptions {
  locale?: string
  messages?: Record<string, Record<string, unknown>>
  fallbackLocale?: string
  updateHtmlDir?: boolean
  ssr?: boolean
  /** Called when a key has no message in the locale nor the fallback. Return a string to show it instead of the key. */
  onMissing?: (key: string, locale: string) => string | void
}

/** The core's createI18n, with ICU MessageFormat in messages and onMissing. */
export function createI18n(options?: CreateI18nOptions): I18nInstance

/** The keys of a nested message object, dotted. Plural-form objects ({ one, other }) count as one key. */
export function keysOf(messages: Record<string, unknown>, prefix?: string): string[]

export class MessageSyntaxError extends SyntaxError {
  offset: number
}
export type MessageNode = string | { type: string; name?: string; [k: string]: unknown }
/** Parse an ICU message (cached). Throws MessageSyntaxError. */
export function parseMessage(source: string): MessageNode[]
/** Format an ICU message with values in a locale. */
export function formatMessage(message: string, values?: Record<string, unknown>, locale?: string): string
/** The argument names a message uses, sorted. */
export function argumentsOf(message: string): string[]
/** Whether a string has ICU arguments (plural, select, selectordinal, number, date, time). */
export function isICU(message: unknown): boolean
