// `npm run scaffold:check` (scripts/check-scaffold.mjs): which templates a run tries. What needs no network is held
// here: a filter that selects no template is a failure that says so (it used to try none and report that every
// template passes), and the mobile templates are in the matrix. The templates themselves are scaffolded, installed
// and built by the script, before a release and in CI.
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scripts/check-scaffold.mjs')
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 20000 })

test('scaffold:check: a filter that selects no template fails, and says which templates there are', () => {
  const r = run('__no_such_template__')
  const said = r.stdout + r.stderr
  assert.equal(r.status, 2, said)
  assert.match(said, /no template's name holds "__no_such_template__"/)
  assert.match(said, /selected 0 of \d+/)
  assert.match(said, /mobile-ts-router/)
  assert.doesNotMatch(said, /every template passes/)
})

test('scaffold:check --list: "mobile" selects the four mobile templates, each a single-page app with the add-on', () => {
  const r = run('mobile', '--list')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const lines = r.stdout.trim().split('\n')
  const rows = lines.slice(0, -1).map((l) => l.trim().split(/\s+/))
  assert.deepEqual(rows.map((x) => x[0]), ['mobile-js', 'mobile-js-router', 'mobile-ts', 'mobile-ts-router'])
  for (const [name, ...flags] of rows) {
    assert.ok(flags.includes('--spa') && flags.includes('--mobile'), name)
    assert.equal(flags.includes('--ts'), name.includes('-ts'), name)
    assert.equal(flags.includes('--router'), name.includes('-router'), name)
    assert.ok(!flags.includes('--ssr'), name)
  }
  assert.match(lines.at(-1), /^selected 4 of \d+$/)
})

test('scaffold:check --list: no filter selects every template, and an unknown flag is a mistake', () => {
  const all = run('--list')
  assert.equal(all.status, 0, all.stdout + all.stderr)
  const total = Number(/selected (\d+) of (\d+)/.exec(all.stdout)[2])
  assert.equal(all.stdout.trim().split('\n').length - 1, total)
  assert.ok(total >= 13)
  const bad = run('--lst')
  assert.equal(bad.status, 2, bad.stdout + bad.stderr)
  assert.match(bad.stdout + bad.stderr, /--lst/)
})
