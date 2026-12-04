import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { createI18n, formatMessage, parseMessage, argumentsOf, isICU, MessageSyntaxError, keysOf, useI18n, t } from '@clarity-js/i18n'
import { check } from '@clarity-js/i18n/check'

test('plural with exact matches, # and offset', () => {
  const m = '{n, plural, =0 {No mail} one {# message} other {# messages}}'
  assert.equal(formatMessage(m, { n: 0 }), 'No mail')
  assert.equal(formatMessage(m, { n: 1 }), '1 message')
  assert.equal(formatMessage(m, { n: 1234 }), '1,234 messages')
  assert.equal(formatMessage(m, { n: 1234 }, 'de'), '1.234 messages')
  const guests = '{g, plural, offset:1 =0 {nobody} =1 {{host} alone} one {{host} and # other} other {{host} and # others}}'
  assert.equal(formatMessage(guests, { g: 1, host: 'Ada' }), 'Ada alone')
  assert.equal(formatMessage(guests, { g: 2, host: 'Ada' }), 'Ada and 1 other')
  assert.equal(formatMessage(guests, { g: 5, host: 'Ada' }), 'Ada and 4 others')
})

test('plural rules come from the locale (Arabic, Polish, Turkish)', () => {
  const pl = '{n, plural, one {# plik} few {# pliki} many {# plików} other {# pliku}}'
  assert.equal(formatMessage(pl, { n: 1 }, 'pl'), '1 plik')
  assert.equal(formatMessage(pl, { n: 3 }, 'pl'), '3 pliki')
  assert.equal(formatMessage(pl, { n: 5 }, 'pl'), '5 plików')
  const ar = '{n, plural, zero {لا شيء} one {واحد} two {اثنان} few {قليل} many {كثير} other {أخرى}}'
  assert.equal(formatMessage(ar, { n: 2 }, 'ar'), 'اثنان')
  assert.equal(formatMessage(ar, { n: 11 }, 'ar'), 'كثير')
  assert.equal(formatMessage('{n, plural, other {# dosya}}', { n: 3 }, 'tr'), '3 dosya')
})

test('select, selectordinal, nesting and quoting', () => {
  const m = '{who, select, she {She} he {He} other {They}} finished {place, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}'
  assert.equal(formatMessage(m, { who: 'she', place: 1 }), 'She finished 1st')
  assert.equal(formatMessage(m, { who: 'x', place: 22 }), 'They finished 22nd')
  assert.equal(formatMessage(m, { who: 'he', place: 13 }), 'He finished 13th')
  const nested = '{who, select, team {{n, plural, one {The team has # point} other {The team has # points}}} other {{name} has {n, number} points}}'
  assert.equal(formatMessage(nested, { who: 'team', n: 1 }), 'The team has 1 point')
  assert.equal(formatMessage(nested, { who: 'x', name: 'Ada', n: 1500 }), 'Ada has 1,500 points')
  assert.equal(formatMessage("It''s '{literal}' and '{n, plural, other {#}}'", { n: 2 }), "It's {literal} and {n, plural, other {#}}")
  assert.equal(formatMessage("{n, plural, other {'#' is # here}}", { n: 4 }), '# is 4 here')
})

test('number, date and time arguments with styles and skeletons', () => {
  assert.equal(formatMessage('{p, number, percent}', { p: 0.25 }), '25%')
  assert.equal(formatMessage('{v, number, integer}', { v: 3.7 }), '4')
  assert.equal(formatMessage('{v, number, ::currency/EUR}', { v: 12.5 }, 'en'), '€12.50')
  assert.equal(formatMessage('{v, number, ::compact-short}', { v: 12500 }, 'en'), '13K')
  const d = new Date(Date.UTC(2026, 11, 2, 12))
  assert.match(formatMessage('{d, date, long}', { d }, 'en'), /December 2, 2026/)
  assert.match(formatMessage('{d, date, short}', { d }, 'tr'), /0?2\.12\.2026/)
  assert.match(formatMessage('{d, time, short}', { d }, 'en'), /\d{1,2}:\d{2}/)
})

test('a missing argument stays readable, and bad messages fail with the place', () => {
  assert.equal(formatMessage('Hi {name}', {}), 'Hi {name}')
  assert.throws(() => parseMessage('{n, plural, one {x}'), MessageSyntaxError)
  assert.throws(() => parseMessage('{n, plural, one {x}}'), /other/)
  assert.throws(() => parseMessage('{n, wobble}'), MessageSyntaxError)
  try { parseMessage('ok {n, plural, one {x} other {y}') } catch (err) { assert.equal(typeof err.offset, 'number') }
  assert.deepEqual(argumentsOf('{a} {b, plural, other {{c} #}} {d, select, x {{e}} other {}}'), ['a', 'b', 'c', 'd', 'e'])
  assert.equal(isICU('{n, plural, other {#}}'), true)
  assert.equal(isICU('Hello {name}'), false)
})

test('createI18n formats ICU messages, keeps the core plural objects, falls back and reports missing keys', async () => {
  const missing = []
  const i18n = createI18n({
    locale: 'en', fallbackLocale: 'en', ssr: true,
    messages: {
      en: { inbox: '{n, plural, =0 {No mail} one {# message} other {# messages}}', hello: 'Hello {name}', apples: { one: '{count} apple', other: '{count} apples' }, only: 'Only in English' },
      tr: { inbox: '{n, plural, =0 {Posta yok} other {# ileti}}', hello: 'Merhaba {name}' },
    },
    onMissing: (key, locale) => { missing.push(`${locale}:${key}`) },
  })
  assert.equal(i18n.t('inbox', { n: 0 }), 'No mail')
  assert.equal(i18n.t('inbox', { n: 2 }), '2 messages')
  assert.equal(i18n.t('hello', { name: 'Ada' }), 'Hello Ada')
  assert.equal(i18n.t('apples', { count: 1 }), '1 apple', 'the core plural objects still work')
  await i18n.setLocale('tr')
  assert.equal(i18n.t('inbox', { n: 3 }), '3 ileti')
  assert.equal(i18n.t('only'), 'Only in English', 'falls back')
  assert.deepEqual(missing, [])
  assert.equal(i18n.t('nope.key'), 'nope.key')
  assert.deepEqual(missing, ['tr:nope.key'])
  assert.equal(i18n.tIn('en', 'inbox', { n: 1 }), '1 message')
  assert.equal(useI18n(), i18n, 'it is the global instance the core helpers use')
  assert.equal(t('hello', { name: 'Can' }), 'Merhaba Can')
  const { t: bare } = i18n
  assert.equal(bare('inbox', { n: 0 }), 'Posta yok', 'the methods keep their instance')
  const shown = createI18n({ locale: 'en', ssr: true, messages: { en: {} }, onMissing: (key) => `⟨${key}⟩` })
  assert.equal(shown.t('x.y'), '⟨x.y⟩')
})

test('keysOf flattens nested messages and keeps plural objects whole', () => {
  assert.deepEqual(keysOf({ a: 'x', b: { c: 'y', d: { one: '1', other: 'n' } }, e: { '=0': 'none', other: 'n' } }), ['a', 'b.c', 'b.d', 'e'])
})

test('check finds missing keys, unused keys, argument mismatches and syntax errors; --write fills them in', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-i18n-'))
  fs.mkdirSync(path.join(dir, 'src'))
  fs.mkdirSync(path.join(dir, 'locales'))
  fs.writeFileSync(path.join(dir, 'src', 'Inbox.clarity'), `<script>\n  import { t } from '@clarity-js/i18n'\n</script>\n<h1>{ t('inbox.title') }</h1>\n<p>{ t("inbox.count", { n }) }</p>\n<button>{ i18n.t('actions.send') }</button>\n`)
  fs.writeFileSync(path.join(dir, 'src', 'menu.js'), `export const label = () => tIn('tr', 'menu.open')\nconst notThis = format('menu.close')\n`)
  fs.writeFileSync(path.join(dir, 'locales', 'en.json'), JSON.stringify({ inbox: { title: 'Inbox', count: '{n, plural, one {# new} other {# new}}' }, actions: { send: 'Send' }, menu: { open: 'Open' }, old: 'Old' }))
  fs.writeFileSync(path.join(dir, 'locales', 'tr.json'), JSON.stringify({ inbox: { title: 'Gelen kutusu', count: '{count, plural, other {# yeni}}' }, menu: { open: 'Aç {x, plural, other {#}' } }))
  const report = await check({ src: path.join(dir, 'src'), locales: path.join(dir, 'locales') })
  assert.equal(report.base, 'en')
  assert.equal(report.used, 4)
  assert.deepEqual(report.missing, { en: [], tr: ['actions.send'] })
  assert.deepEqual(report.unused, ['old'])
  assert.deepEqual(report.mismatched.map((m) => `${m.locale} ${m.key} ${m.found}/${m.expected}`), ['tr inbox.count count/n', 'tr menu.open <syntax error>/'])
  assert.equal(report.errors.length, 1)
  assert.equal(report.errors[0].key, 'menu.open')
  assert.equal(report.ok, false)
  const cli = path.resolve('packages/clarity-i18n/cli.js')
  let out = ''
  try { execFileSync(process.execPath, ['--import', pathToFileURL(path.resolve('tests/packages/register.mjs')).href, cli, 'check', '--src', path.join(dir, 'src'), '--locales', path.join(dir, 'locales'), '--write'], { encoding: 'utf8' }) } catch (err) { out = err.stdout; assert.equal(err.status, 1) }
  assert.match(out, /tr lacks 1: actions\.send \(added\)/)
  assert.match(out, /arguments \{count\}, en has \{n\}/)
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'locales', 'tr.json'), 'utf8')).actions.send, 'Send', 'the base text goes in, to translate')
  fs.rmSync(dir, { recursive: true })
})
