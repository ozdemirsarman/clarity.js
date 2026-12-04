// `clarity build --adapter`: a small shop (a server component in a <defer> hole, with an island; a page
// without holes) built with the project's own Vite for each platform, and each output run as the platform
// runs it: Node's server, Vercel's function behind node:http, Netlify's function, Cloudflare's worker.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')
const VITE = path.join(REPO, 'website/node_modules/vite')
const skip = !fs.existsSync(VITE) && 'Vite is not installed here (website/node_modules)'

// A project as it would be installed: Vite and Clarity linked in, @clarity-js/ssr copied in (its imports
// of Clarity then resolve from the project, as they do from an npm install).
function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-build-'))
  fs.cpSync(path.join(HERE, 'fixtures/tea-shop'), dir, { recursive: true })
  fs.mkdirSync(path.join(dir, 'node_modules/@ozsarman'), { recursive: true })
  fs.mkdirSync(path.join(dir, 'node_modules/@clarity-js'), { recursive: true })
  fs.symlinkSync(VITE, path.join(dir, 'node_modules/vite'), 'junction')
  fs.symlinkSync(REPO, path.join(dir, 'node_modules/@ozsarman/clarityjs'), 'junction')
  fs.cpSync(path.join(REPO, 'packages/clarity-ssr'), path.join(dir, 'node_modules/@clarity-js/ssr'), { recursive: true })
  return fs.realpathSync(dir)          // what the build reports its files under (/tmp is a link on a Mac)
}
// (the build itself from this repository: the tests' resolve hooks make `@clarity-js/ssr` this repository's too)
const builder = async () => (await import(pathToFileURL(path.join(REPO, 'packages/clarity-ssr/build.js')).href)).build
const req = (p, headers = {}) => new Request('http://shop.test' + p, { headers })
const files = (d) => fs.readdirSync(d, { recursive: true }).map(String).sort()

test('build --adapter node: the server serves the built files, prerendered pages, and the shell with its holes filled per request', { skip, timeout: 120000 }, async () => {
  const dir = project()
  const r = await (await builder(dir))({ adapter: 'node', root: dir })
  assert.deepEqual(r.shells, ['/'], 'the page with a hole is a shell')
  assert.deepEqual(r.written.map((f) => path.relative(dir, f)), [path.join('dist/client/about/index.html')])
  assert.equal(r.next, 'node dist/server/index.mjs')
  assert.equal(r.assets.scripts.length, 1)
  const client = files(path.join(dir, 'dist/client'))
  assert.ok(!client.includes('index.html'), 'Vite\'s page for a client-only app is not served in front of the server')
  assert.ok(!client.some((f) => f.startsWith('.vite')), 'the manifest is read, not published')
  for (const f of client.filter((f) => f.endsWith('.js'))) {
    const js = fs.readFileSync(path.join(dir, 'dist/client', f), 'utf8')
    assert.doesNotMatch(js, /db-password-123|secret\(/, `${f}: nothing of the server component's code reaches the browser`)
  }
  process.env.CLARITY_NO_LISTEN = '1'
  const { fetch: serve } = await import(pathToFileURL(path.join(dir, 'dist/server/index.mjs')).href)
  delete process.env.CLARITY_NO_LISTEN
  const page = await serve(req('/', { cookie: 'user=ada' }))
  const html = await page.text()
  assert.match(html, /<p class="wait">Finding your basket…<\/p>/, 'the shell')
  assert.match(html, /<template data-clarity-fill="[^"]+"><!--cs:[^>]+--><div class="basket"><p>ada: 3 items<\/p><!--ci:p-0--><button class="like">3<\/button>/, 'and the fill, for this request')
  assert.match(html, new RegExp(`<script type="module" src="${r.assets.scripts[0]}"></script>`), 'the browser entry from Vite\'s manifest')
  assert.match(await (await serve(req('/about'))).text(), /<h1>About tea<\/h1>/)
  const js = await serve(req(r.assets.scripts[0]))
  assert.equal(js.headers.get('cache-control'), 'public, max-age=31536000, immutable')
  assert.equal((await serve(req('/..%2f..%2fpackage.json'))).status, 404)
  fs.rmSync(dir, { recursive: true, force: true })
})

test('build --adapter vercel | netlify | cloudflare: each output answers as its platform calls it, bundled whole', { skip, timeout: 180000 }, async () => {
  const dir = project()
  const build = await builder(dir)
  const v = await build({ adapter: 'vercel', root: dir })
  assert.equal(v.next, 'vercel deploy --prebuilt')
  const out = path.join(dir, '.vercel/output')
  assert.equal(JSON.parse(fs.readFileSync(path.join(out, 'config.json'), 'utf8')).version, 3)
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'functions/index.func/.vc-config.json'), 'utf8')).launcherType, 'Nodejs')
  assert.ok(fs.existsSync(path.join(out, 'static/about/index.html')))
  assert.deepEqual(fs.readdirSync(path.join(out, 'functions/index.func')).sort(), ['.vc-config.json', 'index.mjs', 'package.json'], 'one file: no node_modules needed')
  const fn = (await import(pathToFileURL(path.join(out, 'functions/index.func/index.mjs')).href)).default
  const srv = http.createServer(fn).listen(0)
  await new Promise((ok) => srv.once('listening', ok))
  const got = await fetch(`http://127.0.0.1:${srv.address().port}/`, { headers: { cookie: 'user=ada' } })
  assert.match(await got.text(), /ada: 3 items/)
  srv.close()

  const n = await build({ adapter: 'netlify', root: dir })
  assert.match(n.next, /publish directory is dist\/client/)
  const nf = await import(pathToFileURL(path.join(dir, '.netlify/v1/functions/clarity-ssr.mjs')).href)
  assert.deepEqual(nf.config, { path: '/*', preferStatic: true })
  assert.match(await (await nf.default(req('/', { cookie: 'user=ada' }), {})).text(), /ada: 3 items/)

  const c = await build({ adapter: 'cloudflare', root: dir })
  assert.equal(c.next, 'wrangler deploy -c dist/wrangler.json')
  const wrangler = JSON.parse(fs.readFileSync(path.join(dir, 'dist/wrangler.json'), 'utf8'))
  assert.equal(wrangler.name, 'tea-shop')
  assert.deepEqual(wrangler.assets, { directory: 'client', binding: 'ASSETS', html_handling: 'drop-trailing-slash' })
  const worker = fs.readFileSync(path.join(dir, 'dist/worker/index.js'), 'utf8')
  assert.doesNotMatch(worker, /\bfrom\s*["']|import\(["']node:|require\(/, 'a worker of one file, without Node')
  const w = (await import(pathToFileURL(path.join(dir, 'dist/worker/index.js')).href)).default
  const page = await (await w.fetch(req('/', { cookie: 'user=bo' }), {}, {})).text()
  assert.match(page, /bo: 0 items/)
  const id = page.match(/cs:([^:]+:Basket)/)[1]
  const again = await w.fetch(req(`/_clarity/server?c=${encodeURIComponent(id)}&p={}`), {}, {})
  assert.match((await again.json()).html, /guest: 0 items/, 'the browser can ask the worker for a server component')
  fs.rmSync(dir, { recursive: true, force: true })
})

test('build --adapter static: every page prerendered whole — a static host has no one to fill a hole (and a project reached through a link builds: /tmp is one on a Mac)', { skip, timeout: 120000 }, async () => {
  const dir = project()
  const link = dir + '-link'
  fs.symlinkSync(dir, link, 'junction')
  const logs = []
  const r = await (await builder(dir))({ adapter: 'static', root: link, log: (l) => logs.push(l) })
  fs.unlinkSync(link)
  assert.ok(logs.some((l) => /ppr: a static host cannot fill holes/.test(l)))
  assert.deepEqual(r.shells, [])
  assert.deepEqual(r.written.map((f) => path.relative(path.join(dir, 'dist/client'), f).split(path.sep).join('/')).sort(), ['about/index.html', 'index.html'])
  assert.match(fs.readFileSync(path.join(dir, 'dist/client/index.html'), 'utf8'), /guest: 0 items/, 'the hole filled at build, as anyone would see it')
  assert.ok(!fs.existsSync(path.join(dir, 'dist/server')))
  fs.rmSync(dir, { recursive: true, force: true })
})

test('build --adapter: what is missing is said', { skip, timeout: 30000 }, async () => {
  const dir = project()
  const build = await builder(dir)
  await assert.rejects(build({ adapter: 'heroku', root: dir }), /--adapter is one of node, static, vercel, netlify, cloudflare/)
  await assert.rejects(build({ adapter: 'node', root: dir, server: 'src/nope.js' }), /no server entry at src\/nope\.js/)
  fs.rmSync(dir, { recursive: true, force: true })
})
