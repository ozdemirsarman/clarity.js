// `clarity deploy`: what it decides from a project, what it writes, and which commands it runs, with the commands
// themselves played by the test (wrangler is Cloudflare's, and is not run here).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { plan, deploy, workerName } from '../../src/deploy.js'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const project = (files) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-deploy-'))
  for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text) }
  return dir
}
// commands as the test answers them: `answers(cmd, args, options)` → { code, out, then() }
const player = (answers) => {
  const runs = []
  const spawnImpl = (cmd, args, options) => {
    runs.push({ line: [cmd, ...args].join(' '), stdio: options.stdio, cwd: options.cwd })
    const child = new EventEmitter(); child.stdout = new EventEmitter(); child.stderr = new EventEmitter()
    const a = answers([cmd, ...args].join(' '), options) ?? {}
    setImmediate(() => { a.then?.(); if (a.out) child.stdout.emit('data', a.out); child.emit('close', a.code ?? 0) })
    return child
  }
  return { runs, spawnImpl }
}
const config = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''))

test('deploy, the plan: a page by default, a name Cloudflare takes, the project\'s own wrangler file left alone', () => {
  assert.equal(workerName('@acme/Tea Shop!'), 'tea-shop')
  assert.equal(workerName(''), 'clarity-app')
  assert.equal(workerName('x'.repeat(80)).length, 63)
  const dir = project({ 'package.json': JSON.stringify({ name: '@acme/Tea_Shop', scripts: { build: 'vite build' } }) })
  const p = plan({ root: dir, today: '2026-12-05' })
  assert.deepEqual([p.kind, p.name, p.assets, p.build, p.configFile, p.writes], ['page', 'tea-shop', 'dist', 'npm run build', 'wrangler.jsonc', true])
  assert.deepEqual(p.config, { name: 'tea-shop', compatibility_date: '2026-12-05', assets: { directory: './dist', html_handling: 'drop-trailing-slash', not_found_handling: 'single-page-application' } })
  fs.writeFileSync(path.join(dir, 'wrangler.toml'), 'name = "mine"\n')
  assert.deepEqual([plan({ root: dir }).configFile, plan({ root: dir }).writes], ['wrangler.toml', false])
  // a folder with no build script is built with Vite; a site of prerendered pages answers what is no page with its 404.html
  const bare = project({ 'out/404.html': '<h1>Not here</h1>', 'out/index.html': '<p>hi</p>' })
  const b = plan({ root: bare, dir: 'out' })
  assert.deepEqual([b.build, b.assets, b.config.assets.not_found_handling, b.name], ['npx vite build', 'out', '404-page', 'clarity-app'])
  assert.throws(() => plan({ root: bare, server: 'src/server.js' }), /There is no src\/server\.js/)
  fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(bare, { recursive: true, force: true })
})

test('deploy --dry-run: the build, the file written once, wrangler asked to check and nobody asked to sign in', async () => {
  const dir = project({ 'package.json': JSON.stringify({ name: 'shop', scripts: { build: 'vite build' } }) })
  const { runs, spawnImpl } = player((line) => (line === 'npm run build' ? { then: () => { fs.mkdirSync(path.join(dir, 'dist')); fs.writeFileSync(path.join(dir, 'dist/index.html'), '<p>shop</p>') } } : { out: '--dry-run: exiting now.\n' }))
  const said = []
  const r = await deploy({ root: dir, dryRun: true, env: {}, spawnImpl, log: (l) => said.push(l) })
  assert.deepEqual(runs.map((x) => x.line), ['npm run build', 'npx --yes wrangler deploy --dry-run'])
  assert.deepEqual([r.ok, r.url, r.kind, r.config, r.wrote, r.name], [true, null, 'page', 'wrangler.jsonc', true, 'shop'])
  assert.equal(config(dir).assets.directory, './dist')
  assert.ok(said.some((l) => /Wrote wrangler\.jsonc/.test(l)))
  // again: the file is the project's now, and is not written over
  fs.writeFileSync(path.join(dir, 'wrangler.jsonc'), '{ "name": "renamed", "assets": { "directory": "./dist" } }\n')
  const again = await deploy({ root: dir, dryRun: true, build: false, env: {}, spawnImpl })
  assert.deepEqual([again.wrote, config(dir).name, runs.at(-1).line], [false, 'renamed', 'npx --yes wrangler deploy --dry-run'])
  fs.rmSync(dir, { recursive: true, force: true })
})

test('deploy: nobody signed in → wrangler signs in with the terminal its own, then the upload; the address is read from what it prints', async () => {
  const dir = project({ 'package.json': JSON.stringify({ name: 'shop' }), 'dist/index.html': '<p>shop</p>' })
  const { runs, spawnImpl } = player((line) => (/whoami/.test(line) ? { out: 'You are not authenticated. Please run `wrangler login`.\n' }
    : / deploy/.test(line) ? { out: 'Uploaded shop (1.2 sec)\nDeployed shop triggers\n  https://shop.ada.workers.dev\nCurrent Version ID: 1\nLearn more: https://developers.cloudflare.com/workers/\n' } : {}))
  const r = await deploy({ root: dir, build: false, name: 'Tea Shop', env: {}, spawnImpl })
  assert.deepEqual(runs.map((x) => x.line), ['npx --yes wrangler whoami', 'npx --yes wrangler login', 'npx --yes wrangler deploy --name tea-shop'])
  assert.equal(runs[1].stdio, 'inherit', 'signing in has the terminal: its questions and its browser are wrangler\'s')
  assert.deepEqual([r.ok, r.url, r.name], [true, 'https://shop.ada.workers.dev', 'tea-shop'])

  // with a token in the environment (Cloudflare's own builds, CI) nobody is asked anything
  const ci = player(() => ({ out: 'https://shop.ada.workers.dev\n' }))
  await deploy({ root: dir, build: false, env: { CLOUDFLARE_API_TOKEN: 't' }, spawnImpl: ci.spawnImpl })
  assert.deepEqual(ci.runs.map((x) => x.line), ['npx --yes wrangler deploy'])

  // a sign-in that is given up, and an upload wrangler refuses
  const no = player((line) => (/whoami/.test(line) ? { code: 1 } : /login/.test(line) ? { code: 1 } : {}))
  await assert.rejects(deploy({ root: dir, build: false, env: {}, spawnImpl: no.spawnImpl }), /Signing in to Cloudflare did not finish/)
  const bad = player((line) => (/ deploy/.test(line) ? { code: 1, out: 'A request to the Cloudflare API failed.\n' } : {}))
  const refused = await deploy({ root: dir, build: false, env: { CLOUDFLARE_API_TOKEN: 't' }, spawnImpl: bad.spawnImpl })
  assert.deepEqual([refused.ok, refused.code], [false, 1])
  fs.rmSync(dir, { recursive: true, force: true })
})

test('deploy: a build that leaves no page says where to look; the command line knows one host', async () => {
  const dir = project({ 'package.json': JSON.stringify({ name: 'shop', scripts: { build: 'true' } }) })
  const { spawnImpl } = player(() => ({}))
  await assert.rejects(deploy({ root: dir, dryRun: true, env: {}, spawnImpl }), /There is no dist\/index\.html to serve\. Say where the build puts its files: --dir <folder>/)
  await assert.rejects(deploy({ root: dir, dryRun: true, build: false, env: {}, spawnImpl }), /Build first/)
  const failing = player((line) => (line === 'npm run build' ? { code: 2 } : {}))
  await assert.rejects(deploy({ root: dir, dryRun: true, env: {}, spawnImpl: failing.spawnImpl }), /The build stopped with code 2/)
  assert.ok(!fs.existsSync(path.join(dir, 'wrangler.jsonc')), 'nothing is written for a project that did not build')
  const cli = spawnSync(process.execPath, [path.join(REPO, 'src/cli.js'), 'deploy', 'heroku'], { cwd: dir, encoding: 'utf8' })
  assert.equal(cli.status, 1)
  assert.match(cli.stderr, /clarity deploy puts an app on Cloudflare Workers\. For heroku and other hosts: clarity ship heroku/)
  fs.rmSync(dir, { recursive: true, force: true })
})
