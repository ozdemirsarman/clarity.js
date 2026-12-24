// `npm create clarity -- --mobile` (packages/create-clarity/lib/mobile.js), as far as it can be held without a network:
// the example of @clarity-js/mobile and the template are the same files, the TypeScript one is the JavaScript one with
// types, the two builds take their device from different files, and the page's safe areas are where they stay put.
// That the four templates install, pass their type check and tests and build is scripts/check-scaffold.mjs's.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import module, { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const { buildFiles } = createRequire(import.meta.url)(path.join(REPO, 'packages/create-clarity/lib/templates.js'))
const LIB = path.join(REPO, 'packages/create-clarity/lib/mobile'), EXAMPLE = path.join(REPO, 'packages/clarity-mobile/example')
const read = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8')
const files = (o = {}) => buildFiles({ projectName: 'shop', clarityDep: '^1.0.0', testing: true, mobile: true, ...o })
const ALL = [[false, false], [false, true], [true, false], [true, true]].map(([typescript, router]) => ({ typescript, router }))

test('the template and the package\'s example are the same files', () => {
  for (const f of ['market.js', 'Market.clarity', 'market.css']) assert.equal(read(LIB, f), read(EXAMPLE, f), f)
})

test('market.ts is market.js with types', { skip: !module.stripTypeScriptTypes && 'this Node does not strip types' }, () => {
  const plain = (s) => s.replace(/\s+/g, '')
  assert.equal(plain(module.stripTypeScriptTypes(read(LIB, 'market.ts'))), plain(read(LIB, 'market.js')))
})

test('the web build and the app\'s build take their device from different files; only one knows Capacitor', () => {
  for (const o of ALL) {
    const f = files(o), ext = o.typescript ? 'ts' : 'js', pkg = JSON.parse(f['package.json'])
    assert.deepEqual(pkg.imports, { '#device': { mobile: `./src/native.${ext}`, default: `./src/web.${ext}` } })
    assert.match(f[`vite.config.${ext}`], /mode === 'mobile' \? \{ conditions: \['mobile'\] \} : \{\}/)
    assert.match(pkg.scripts['build:mobile'], /--mode mobile --outDir mobile-dist/)
    assert.equal(JSON.parse(f['capacitor.config.json']).webDir, 'mobile-dist')
    const knows = Object.keys(f).filter((n) => /^(src|pages)\//.test(n) && /@capacitor\//.test(f[n]))
    assert.deepEqual(knows, [`src/native.${ext}`])
    for (const n of ['src/Market.clarity', `src/market.${ext}`]) assert.doesNotMatch(f[n], /capacitor|navigator\.|clarity-js\/mobile\/(browser|capacitor)/i, n)
  }
})

test('one place listens for the back button and for links: the package, not the old listeners as well', () => {
  for (const o of ALL) {
    const all = Object.entries(files(o)).filter(([n]) => /^(src|pages)\//.test(n)).map(([, t]) => t).join('\n')
    assert.doesNotMatch(all, /addListener|backButton|appUrlOpen/)
    assert.equal((all.match(/order: 'router'/g) ?? []).length, o.router ? 1 : 0)
  }
})

test('the safe area is not put on <body>, where it scrolls away; a strip over it stays', () => {
  const css = files()['src/styles.css']
  assert.match(css, /body::before \{[^}]*position: fixed;[^}]*height: env\(safe-area-inset-top/)
  for (const m of css.matchAll(/(?:^|\n)body \{([^}]*)\}/g)) assert.doesNotMatch(m[1], /safe-area|padding/)
  assert.match(files()['index.html'], /viewport-fit=cover/)
  // a field smaller than 16 px makes iOS zoom the page in, and leave it there
  assert.match(read(LIB, 'market.css'), /\.market \{ font: 16px/)
  assert.match(read(LIB, 'market.css'), /\.market button, \.market input \{ font: inherit; min-height: 44px/)
})

test('a template without --mobile has nothing of it, and a server-rendered one never gets it', () => {
  const f = buildFiles({ projectName: 'shop', clarityDep: '^1.0.0', typescript: true, router: true })
  assert.doesNotMatch(Object.values(f).join('\n'), /capacitor|clarity-js\/mobile|#device|safe-area/i)
  assert.equal(JSON.parse(f['package.json']).imports, undefined)
})

test('with --local the package comes from the repository, without it from npm', () => {
  assert.equal(JSON.parse(files({ localRoot: '/repo' })['package.json']).dependencies['@clarity-js/mobile'], 'file:/repo/packages/clarity-mobile')
  assert.equal(JSON.parse(files({ mobileDep: '^0.1.0' })['package.json']).dependencies['@clarity-js/mobile'], '^0.1.0')
})
