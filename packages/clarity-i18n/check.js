// The checker behind `clarity-i18n check`: the keys the code asks for, against the keys each locale has.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { keysOf } from './index.js'
import { argumentsOf } from './icu.js'

const CODE = /\.(clarity|[cm]?[jt]sx?)$/
const SKIP = new Set(['node_modules', 'dist', 'build', '.git', '.vite', 'coverage'])
// t('key'), t("key"), i18n.t(`key`), tIn('tr', 'key') — literal keys only
const CALL2 = /(?:^|[^\w$.])(?:i18n\.)?t\(\s*(['"`])([A-Za-z0-9_.-]+)\1/g
const CALL3 = /\btIn\(\s*(['"`])[^'"`]+\1\s*,\s*(['"`])([A-Za-z0-9_.-]+)\2/g

export function usedKeys(dirs) {
  const used = new Map() // key → [file:line]
  const walk = (p) => {
    const st = fs.statSync(p)
    if (st.isDirectory()) { for (const e of fs.readdirSync(p)) if (!SKIP.has(e)) walk(path.join(p, e)); return }
    if (!CODE.test(p)) return
    const src = fs.readFileSync(p, 'utf8')
    const lines = src.split('\n')
    lines.forEach((line, n) => {
      for (const re of [CALL2, CALL3]) {
        re.lastIndex = 0
        for (let m; (m = re.exec(line));) {
          const key = re === CALL2 ? m[2] : m[3]
          if (!used.has(key)) used.set(key, [])
          used.get(key).push(`${p}:${n + 1}`)
        }
      }
    })
  }
  for (const d of dirs) walk(d)
  return used
}

export async function readLocales(dir) {
  const locales = {}
  for (const f of fs.readdirSync(dir).sort()) {
    const m = /^([A-Za-z]{2,3}(?:[-_][A-Za-z0-9]+)*)\.(json|m?js)$/.exec(f)
    if (!m) continue
    const file = path.join(dir, f)
    locales[m[1]] = { file, messages: m[2] === 'json' ? JSON.parse(fs.readFileSync(file, 'utf8')) : (await import(pathToFileURL(file).href)).default }
  }
  return locales
}

function get(messages, key) { return key.split('.').reduce((n, k) => (n && typeof n === 'object' ? n[k] : undefined), messages) }
function set(messages, key, value) {
  const parts = key.split('.')
  let n = messages
  for (const p of parts.slice(0, -1)) { if (!n[p] || typeof n[p] !== 'object') n[p] = {}; n = n[p] }
  n[parts.at(-1)] = value
}
function args(message) {
  if (typeof message === 'string') { try { return argumentsOf(message) } catch { return ['<syntax error>'] } }
  if (message && typeof message === 'object') return [...new Set(Object.values(message).flatMap(args))].sort()
  return []
}

/**
 * Compare the code with the locales. Returns { missing: {locale: [key]}, unused: [key], mismatched: [...], errors: [...] }.
 */
export async function check({ src, locales: dir, base, write = false }) {
  const used = usedKeys([].concat(src))
  const locales = await readLocales(dir)
  const names = Object.keys(locales)
  if (!names.length) throw new Error(`no locale files (en.json, tr.json, …) in ${dir}`)
  base ??= names.includes('en') ? 'en' : names[0]
  const report = { base, locales: names, used: used.size, missing: {}, unused: [], mismatched: [], errors: [] }
  const all = new Set(names.flatMap((n) => keysOf(locales[n].messages)))
  for (const name of names) {
    const messages = locales[name].messages
    report.missing[name] = [...used.keys()].filter((k) => get(messages, k) == null).sort()
    for (const k of keysOf(messages)) {
      const v = get(messages, k)
      if (typeof v === 'string') { try { argumentsOf(v) } catch (err) { report.errors.push({ locale: name, key: k, message: err.message }) } }
    }
  }
  report.unused = [...all].filter((k) => !used.has(k)).sort()
  const baseMessages = locales[base].messages
  for (const k of keysOf(baseMessages)) {
    const want = args(get(baseMessages, k)).join(',')
    for (const name of names) {
      if (name === base) continue
      const v = get(locales[name].messages, k)
      if (v == null) continue
      const have = args(v).join(',')
      if (have !== want) report.mismatched.push({ key: k, locale: name, expected: want, found: have })
    }
  }
  if (write) {
    for (const name of names) {
      const { file, messages } = locales[name]
      if (!file.endsWith('.json') || !report.missing[name].length) continue
      for (const k of report.missing[name]) set(messages, k, name === base ? '' : (get(baseMessages, k) ?? ''))
      fs.writeFileSync(file, JSON.stringify(messages, null, 2) + '\n')
    }
  }
  report.ok = Object.values(report.missing).every((m) => !m.length) && !report.mismatched.length && !report.errors.length
  return report
}
