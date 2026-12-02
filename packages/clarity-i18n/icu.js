// ICU MessageFormat, the part apps use: arguments, number / date / time, plural (with =N and #), selectordinal
// and select, nested, and '' quoting. Parsed once per message and cached; formatted with the browser's Intl.

const cache = new Map()
const TYPES = new Set(['number', 'date', 'time', 'plural', 'selectordinal', 'select'])

export class MessageSyntaxError extends SyntaxError {
  constructor(message, source, at) {
    super(`${message} at ${at} in ${JSON.stringify(source)}`)
    this.name = 'MessageSyntaxError'
    this.offset = at
  }
}

/** Parse a message into parts: strings and { arg, type, style, options }. */
export function parseMessage(source) {
  if (cache.has(source)) return cache.get(source)
  let i = 0
  const fail = (m) => { throw new MessageSyntaxError(m, source, i) }

  function text(stopAt) {
    let out = ''
    while (i < source.length) {
      const c = source[i]
      if (c === "'") {
        if (source[i + 1] === "'") { out += "'"; i += 2; continue }
        const next = source[i + 1]
        if (next === '{' || next === '}' || (next === '#' && stopAt.has('#'))) {
          const end = source.indexOf("'", i + 1)
          if (end < 0) { out += source.slice(i + 1); i = source.length; break }
          out += source.slice(i + 1, end).replace(/''/g, "'"); i = end + 1; continue
        }
        out += c; i++; continue
      }
      if (c === '{' || c === '}' || stopAt.has(c)) break
      out += c; i++
    }
    return out
  }
  function space() { while (/\s/.test(source[i] ?? '')) i++ }
  function word() { space(); const m = /^[^\s,{}]+/.exec(source.slice(i)); if (!m) fail('expected a name'); i += m[0].length; space(); return m[0] }

  function parts(inPlural) {
    const out = []
    const stops = new Set(inPlural ? ['#'] : [])
    while (i < source.length && source[i] !== '}') {
      const t = text(stops)
      if (t) out.push(t)
      if (source[i] === '#' && inPlural) { out.push({ pound: true }); i++; continue }
      if (source[i] === '{') out.push(argument(inPlural))
    }
    return out
  }

  function argument(inPlural) {
    i++ // {
    const arg = word()
    if (source[i] === '}') { i++; return { arg } }
    if (source[i] !== ',') fail('expected , or }')
    i++
    const type = word()
    if (!TYPES.has(type)) fail(`unknown argument type "${type}" (number, date, time, plural, selectordinal, select)`)
    if (source[i] === '}') { i++; return { arg, type } }
    if (source[i] !== ',') fail('expected , or }')
    i++
    if (type === 'plural' || type === 'selectordinal' || type === 'select') {
      space()
      let offset = 0
      const off = /^offset:\s*(\d+)/.exec(source.slice(i))
      if (off) { offset = Number(off[1]); i += off[0].length }
      const options = {}
      for (;;) {
        space()
        if (source[i] === '}') { i++; break }
        if (i >= source.length) fail('unclosed {')
        const key = word()
        if (source[i] !== '{') fail(`expected { after ${key}`)
        i++
        options[key] = parts(type !== 'select' || inPlural)
        if (source[i] !== '}') fail('unclosed option')
        i++
      }
      if (!('other' in options)) fail(`"${arg}" needs an "other" option`)
      return { arg, type, offset, options }
    }
    space()
    let style = ''
    while (i < source.length && source[i] !== '}') style += source[i++]
    if (source[i] !== '}') fail('unclosed {')
    i++
    return { arg, type, style: style.trim() }
  }

  const result = parts(false)
  if (i < source.length) fail('unexpected }')
  cache.set(source, result)
  return result
}

const fmtCache = new Map()
function intl(Kind, locale, options) {
  const key = Kind.name + locale + JSON.stringify(options)
  if (!fmtCache.has(key)) fmtCache.set(key, new Kind(locale, options))
  return fmtCache.get(key)
}
const DATE = { short: { dateStyle: 'short' }, medium: { dateStyle: 'medium' }, long: { dateStyle: 'long' }, full: { dateStyle: 'full' } }
const TIME = { short: { timeStyle: 'short' }, medium: { timeStyle: 'medium' }, long: { timeStyle: 'long' }, full: { timeStyle: 'full' } }
function numberOptions(style) {
  if (!style) return {}
  if (style === 'integer') return { maximumFractionDigits: 0 }
  if (style === 'percent') return { style: 'percent' }
  const cur = /^currency(?:\/(\w{3}))?$/.exec(style)
  if (cur) return { style: 'currency', currency: cur[1] || 'USD' }
  const skeleton = /^::\s*(.+)$/.exec(style)
  if (skeleton) {
    const o = {}
    for (const token of skeleton[1].split(/\s+/)) {
      if (token === 'percent') o.style = 'percent'
      else if (token.startsWith('currency/')) { o.style = 'currency'; o.currency = token.slice(9) }
      else if (/^\.0+$/.test(token)) o.minimumFractionDigits = o.maximumFractionDigits = token.length - 1
      else if (/^\.0*#+$/.test(token)) { o.minimumFractionDigits = (token.match(/0/g) || []).length; o.maximumFractionDigits = token.length - 1 }
      else if (token === 'compact-short') o.notation = 'compact'
      else if (token === 'compact-long') { o.notation = 'compact'; o.compactDisplay = 'long' }
      else if (token.startsWith('unit/')) { o.style = 'unit'; o.unit = token.slice(5) }
    }
    return o
  }
  return {}
}

function run(parts, values, locale, pound) {
  let out = ''
  for (const p of parts) {
    if (typeof p === 'string') { out += p; continue }
    if (p.pound) { out += pound === undefined ? '#' : intl(Intl.NumberFormat, locale, {}).format(pound); continue }
    const v = values?.[p.arg]
    switch (p.type) {
      case undefined: out += v ?? `{${p.arg}}`; break
      case 'number': out += intl(Intl.NumberFormat, locale, numberOptions(p.style)).format(Number(v)); break
      case 'date': out += intl(Intl.DateTimeFormat, locale, DATE[p.style] ?? DATE.medium).format(new Date(v)); break
      case 'time': out += intl(Intl.DateTimeFormat, locale, TIME[p.style] ?? TIME.short).format(new Date(v)); break
      case 'plural':
      case 'selectordinal': {
        const n = Number(v) - p.offset
        const exact = p.options['=' + Number(v)]
        const rule = exact ? null : intl(Intl.PluralRules, locale, { type: p.type === 'plural' ? 'cardinal' : 'ordinal' }).select(n)
        out += run(exact ?? p.options[rule] ?? p.options.other, values, locale, n)
        break
      }
      case 'select': out += run(p.options[String(v)] ?? p.options.other, values, locale, pound); break
      default: out += v ?? ''
    }
  }
  return out
}

/**
 * Format an ICU message:
 *   formatMessage('{count, plural, =0 {No items} one {# item} other {# items}}', { count: 3 }, 'en') → '3 items'
 */
export function formatMessage(message, values = {}, locale = 'en') {
  return run(parseMessage(String(message)), values, locale)
}

/** The argument names a message uses (for checking two locales against each other). */
export function argumentsOf(message) {
  const names = new Set()
  const walk = (parts) => {
    for (const p of parts) {
      if (typeof p === 'string' || p.pound) continue
      names.add(p.arg)
      if (p.options) for (const opt of Object.values(p.options)) walk(opt)
    }
  }
  walk(parseMessage(String(message)))
  return [...names].sort()
}

/** True when a string uses ICU arguments with a type (plural, select, number…) rather than plain {name}. */
export const isICU = (s) => typeof s === 'string' && /\{\s*[^\s,{}]+\s*,\s*(plural|selectordinal|select|number|date|time)\b/.test(s)
