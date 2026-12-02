#!/usr/bin/env node
// clarity-i18n check [--src src] [--locales locales] [--base en] [--write] [--json]
import { check } from './check.js'

const argv = process.argv.slice(2)
const flag = (name, otherwise) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : otherwise }
const has = (name) => argv.includes('--' + name)
const command = argv[0]

if (command !== 'check' || has('help')) {
  console.log(`clarity-i18n check — the translation keys your code uses, against your locale files

  --src <dir>       where the code is (default: src); give it more than once for more folders
  --locales <dir>   the folder of en.json, tr.json, … (default: locales)
  --base <code>     the locale the others are compared with (default: en, or the first)
  --write           add the missing keys to the JSON files (the base locale's text, to translate)
  --json            print the report as JSON

It fails (exit 1) when a locale lacks a key the code uses, when two locales disagree about a message's
arguments, or when a message is not valid ICU.`)
  process.exit(command === 'check' || has('help') ? 0 : 1)
}

const src = argv.flatMap((a, i) => (argv[i - 1] === '--src' ? [a] : []))
const report = await check({ src: src.length ? src : ['src'], locales: flag('locales', 'locales'), base: flag('base'), write: has('write') })
if (has('json')) { console.log(JSON.stringify(report, null, 2)); process.exit(report.ok ? 0 : 1) }

console.log(`${report.used} keys used in the code · locales: ${report.locales.join(', ')} (compared with ${report.base})`)
for (const [locale, keys] of Object.entries(report.missing)) if (keys.length) console.log(`\n✗ ${locale} lacks ${keys.length}: ${keys.join(', ')}${has('write') ? ' (added)' : ''}`)
for (const m of report.mismatched) console.log(`✗ ${m.locale} ${m.key}: arguments {${m.found}}, ${report.base} has {${m.expected}}`)
for (const e of report.errors) console.log(`✗ ${e.locale} ${e.key}: ${e.message}`)
if (report.unused.length) console.log(`\n· not used in the code (${report.unused.length}): ${report.unused.join(', ')}`)
console.log(report.ok ? '\n✓ every locale has every key the code uses' : '')
process.exit(report.ok ? 0 : 1)
