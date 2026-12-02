# @clarity-js/i18n

Translations for [Clarity.js](https://clarity-js.com). Everything of the core's `@ozsarman/clarityjs/i18n`
(locale and direction as signals, lazy locales, plural objects, `Intl` formatters, RTL) from one import, and on
top of it:

- **ICU MessageFormat** in your messages: `plural` (with `=0`, `#` and `offset`), `select`, `selectordinal`,
  `number`, `date` and `time`, nested, with `''` quoting;
- **onMissing** — know when a key has no translation, and choose what is shown instead;
- **`clarity-i18n check`** — the keys your code uses that a locale lacks, the keys nobody uses, the messages
  whose arguments differ between locales, and the ones that are not valid ICU.

No dependencies. Plural rules, numbers and dates come from the browser's (or Node's) `Intl`.

```sh
npm install @clarity-js/i18n
```

## Use

```js
import { createI18n } from '@clarity-js/i18n'

export const i18n = createI18n({
  locale: 'en',
  fallbackLocale: 'en',
  messages: {
    en: {
      inbox: '{n, plural, =0 {No mail} one {# message} other {# messages}}',
      rank: 'You finished {place, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}',
      greeting: '{who, select, team {Hello, team} other {Hello, {name}}}',
      total: 'Total: {sum, number, ::currency/EUR}',
    },
    tr: { inbox: '{n, plural, =0 {Posta yok} other {# ileti}}' },
  },
  onMissing: (key, locale) => console.warn(`no ${locale} text for ${key}`),
})

i18n.t('inbox', { n: 3 })          // '3 messages'
await i18n.setLocale('tr')
i18n.t('inbox', { n: 3 })          // '3 ileti'
i18n.t('rank', { place: 2 })       // falls back to English: 'You finished 2nd'
```

In a component, `t` reads the locale signal, so the text changes when the locale does:

```html
<script>
  import { t } from '@clarity-js/i18n'
  import { inbox } from './store.js'
</script>

<h1>{ t('inbox', { n: inbox.count.get() }) }</h1>
```

Messages without ICU arguments (`'Hello {name}'`) and the core's plural objects
(`{ one: '{count} apple', other: '{count} apples' }`) work as before, so an app can move to ICU one message at
a time.

### ICU, in short

| Argument | Example |
| --- | --- |
| plain | `Hello {name}` |
| plural | `{n, plural, =0 {none} one {# item} other {# items}}` |
| offset | `{g, plural, offset:1 =1 {{host} alone} other {{host} and # others}}` |
| select | `{role, select, admin {Admin} other {Member}}` |
| selectordinal | `{n, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}` |
| number | `{v, number}` `{v, number, percent}` `{v, number, integer}` `{v, number, ::currency/EUR}` `{v, number, ::compact-short}` `{v, number, ::.00}` `{v, number, ::unit/kilometer}` |
| date / time | `{d, date, long}` `{d, time, short}` (short, medium, long, full) |
| quoting | `It''s` → It's · `'{literal}'` → {literal} · inside plural `'#'` → # |

`formatMessage(message, values, locale)`, `parseMessage(message)` and `argumentsOf(message)` are exported for
use outside `t`.

## Check your locale files

```sh
npx clarity-i18n check --src src --locales locales
```

```
42 keys used in the code · locales: en, de, tr (compared with en)

✗ tr lacks 2: checkout.title, inbox.empty
✗ de inbox.count: arguments {count}, en has {n}

· not used in the code (1): old.banner
```

It reads `t('key')`, `i18n.t('key')` and `tIn('tr', 'key')` with literal keys in `.clarity`, `.js` and `.ts`
files, and the `en.json`, `tr.json`, … (or `.js` modules with a default export) in the locales folder. It
exits with 1 when a locale lacks a key the code uses, when two locales disagree about a message's arguments or
when a message is not valid ICU — put it in CI. `--write` adds the missing keys to the JSON files with the base
locale's text, ready to translate; `--json` prints the report for other tools.

The same check is a function: `import { check } from '@clarity-js/i18n/check'`.

## License

MIT
