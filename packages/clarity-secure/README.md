# @clarity-js/secure

Security passes over the [Clarity.js](https://clarity-js.com) compiler, for builds and CI.

- **check** — an `ai:forbidden` field used in `render()` (the secret would reach the DOM), a field declared both
  forbidden and readable, and dangerous DOM sinks: `innerHTML`/`outerHTML` assignment, `insertAdjacentHTML`,
  `document.write`, `eval`, `new Function`, `javascript:` URLs. With the file and line.
- **build** — compile with those rules; the initial values of `ai:forbidden` state become `"[[REDACTED]]"`, so
  an API key written into a component never reaches the bundle. Optionally mangle the generated names: imports,
  exports, property names, strings and the AI contract are kept.
- **integrity** — a SHA-256 Subresource Integrity value per output file, in `integrity.json`, and a check of a
  folder against it. Put the values in `<script type="module" integrity="…">` and the browser itself refuses a
  changed file.

The rules are the core's (`compile(src, { secure: true })`, `clarity build --secure`); this package adds the CLI
for CI, the redaction report, the mangler with its own `acorn`/`astring`, and the integrity manifest.

```sh
npm install -D @clarity-js/secure
```

## CLI

```sh
npx clarity-secure check src
# src/admin/Keys.clarity:14  ✗ Keys: ai:forbidden 'apiKey' is used in render() — the secret would reach the DOM
# 1 of 38 components break a security rule

npx clarity-secure build src --out dist/secure --mangle short
# ✓ admin/Keys.js  (apiKey redacted)  41 names mangled
# 38 built, 0 blocked · 1 forbidden values kept out · integrity.json written

npx clarity-secure verify dist/secure
# ✗ changed: admin/Keys.js
```

`check` and `build` exit with 1 when a component breaks a rule, `verify` when a file changed or is missing.

## API

```js
import { checkSource, secureCompile, buildManifest, verifyManifest, integrityOf } from '@clarity-js/secure'

checkSource(source, 'Keys.clarity')          // [{ message, line }]
const { code, redacted, integrity } = secureCompile(source, { filename: 'Keys.clarity', mangle: 'opaque' })
// throws SecureBuildError (with .issues) when a rule is broken

const manifest = buildManifest({ 'app.js': code })
verifyManifest(manifest, { 'app.js': fs.readFileSync('dist/app.js') })   // { ok, changed, missing, added }
```

Redaction is a guard against mistakes, not a vault: a secret a component needs at run time belongs on the server.
`ai:forbidden` keeps agents away from a field; `secure` keeps its written value out of what you ship.

`sample/` in the repository has the components the tests use: one that leaks, one with DOM sinks, one that is
clean.

## License

MIT
