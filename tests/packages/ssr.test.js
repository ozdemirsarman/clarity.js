import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { pathToFileURL } from 'node:url'
import { createHandler, renderPage, streamPage, redirect, notFound, httpError } from '@clarity-js/ssr'
import { toNodeHandler, scanRoutes, prerender, staticPaths, serve } from '@clarity-js/ssr/node'
import { createExpressMiddleware } from '@clarity-js/ssr/express'
import { useServerData } from '@ozsarman/clarityjs/server-data'
import { useHead } from '@ozsarman/clarityjs/head'
import { currentPath } from '@ozsarman/clarityjs/router'
import { compileAndLoad } from './dom.mjs'

const el = (tag, text, attrs = {}) => { const e = document.createElement(tag); if (text != null) e.textContent = text; for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e }
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms))

function Post({ params, data }) {
  useHead({ title: data.title, meta: [{ name: 'description', content: `About ${data.title}` }] })
  const views = useServerData('views:' + params.slug, async (ctx) => { await tick(2); return ctx.locals.views[params.slug] })
  const box = el('article')
  box.append(el('h1', data.title), el('p', `${views.data() ?? '…'} views`), el('small', currentPath.get()))
  return box
}
const routes = [
  { pattern: '/', component: () => el('h1', 'Home') },
  { pattern: '/blog/:slug', load: async () => ({
    default: Post,
    loader: async (ctx) => {
      if (ctx.params.slug === 'old') throw redirect('/blog/new', 301)
      if (ctx.params.slug === 'secret' && !ctx.cookies.session) throw httpError(403, 'No entry')
      if (!['new', 'secret'].includes(ctx.params.slug)) throw notFound()
      ctx.setHeader('cache-control', 'max-age=60')
      return { title: ctx.params.slug === 'new' ? 'A new post' : 'Secret <post>' }
    },
  }) },
  { pattern: '/api/posts/:slug', module: {
    GET: (request, ctx) => ({ slug: ctx.params.slug, q: ctx.query.q ?? null }),
    POST: async (request, ctx) => { ctx.setStatus(201); return { got: await request.json() } },
  } },
  { pattern: '/boom', component: () => { throw new Error('kaboom') } },
]
const handler = createHandler({
  routes,
  locals: () => ({ views: { new: 1200, secret: 7 } }),
  notFound: ({ path }) => el('h1', `Nothing at ${path}`),
  error: ({ error }) => el('h1', `Broke: ${error.message}`),
  document: { title: 'Site', titleTemplate: '%s · Site', lang: 'en', clientScript: '/assets/app.js', stylesheets: ['/assets/app.css'], nonce: () => 'n0nce' },
  onError: () => {},
})
const get = (p, init) => handler(new Request('http://x.test' + p, init))

test('a page renders with its loader data, server data, head tags, router path, headers and hydration state', async () => {
  const res = await get('/blog/new')
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('cache-control'), 'max-age=60')
  assert.match(res.headers.get('content-type'), /text\/html/)
  const html = await res.text()
  assert.match(html, /<title>A new post · Site<\/title>/)
  assert.match(html, /<meta name="description" content="About A new post">/)
  assert.match(html, /<h1>A new post<\/h1><p>1200 views<\/p><small>\/blog\/new<\/small>/)
  assert.match(html, /window\.__CLARITY_DATA__=\{.*"__serverData":\{"views:new":1200\}/)
  assert.match(html, /<link rel="modulepreload" href="\/assets\/app.js">/)
  assert.match(html, /<script type="module" src="\/assets\/app.js" nonce="n0nce"><\/script>/)
  assert.match(html, /<script nonce="n0nce">window.__CLARITY_DATA__/)
  assert.match(html, /<link rel="stylesheet" href="\/assets\/app.css">/)
  const home = await (await get('/')).text()
  assert.match(home, /<title>Site · Site<\/title>|<title>Site<\/title>/)
})

test('loaders redirect, refuse and 404; unknown paths get the 404 page; a crash gets the error page', async () => {
  const moved = await get('/blog/old')
  assert.equal(moved.status, 301)
  assert.equal(moved.headers.get('location'), '/blog/new')
  const no = await get('/blog/secret')
  assert.equal(no.status, 403)
  assert.equal(await no.text(), 'No entry')
  const yes = await get('/blog/secret', { headers: { cookie: 'session=abc' } })
  assert.equal(yes.status, 200)
  assert.match(await yes.text(), /Secret &lt;post&gt;/, 'loader data is escaped')
  const missing = await get('/blog/nope')
  assert.equal(missing.status, 404)
  assert.match(await missing.text(), /Nothing at \/blog\/nope/)
  const lost = await get('/no/such/page')
  assert.equal(lost.status, 404)
  assert.match(await lost.text(), /Nothing at \/no\/such\/page/)
  const boom = await get('/boom')
  assert.equal(boom.status, 500)
  assert.match(await boom.text(), /Broke: kaboom/)
})

test('API routes answer JSON, take bodies, refuse other methods; pages refuse POST', async () => {
  assert.deepEqual(await (await get('/api/posts/new?q=x')).json(), { slug: 'new', q: 'x' })
  const made = await get('/api/posts/new', { method: 'POST', body: JSON.stringify({ a: 1 }), headers: { 'content-type': 'application/json' } })
  assert.equal(made.status, 201)
  assert.deepEqual(await made.json(), { got: { a: 1 } })
  const del = await get('/api/posts/new', { method: 'DELETE' })
  assert.equal(del.status, 405)
  assert.equal(del.headers.get('allow'), 'GET, POST')
  assert.equal((await get('/blog/new', { method: 'POST' })).status, 405)
  const head = await get('/blog/new', { method: 'HEAD' })
  assert.equal(head.status, 200)
  assert.equal(await head.text(), '')
})

test('concurrent requests keep their own head and data', async () => {
  const [a, b] = await Promise.all([get('/blog/new'), get('/blog/secret', { headers: { cookie: 'session=1' } })])
  const [ha, hb] = [await a.text(), await b.text()]
  assert.match(ha, /<title>A new post · Site<\/title>/)
  assert.match(ha, /1200 views/)
  assert.doesNotMatch(ha, /Secret/)
  assert.match(hb, /<title>Secret &lt;post&gt; · Site<\/title>/)
  assert.match(hb, /7 views/)
})

test('streaming sends the head start before the data arrives, and turns a late redirect into a refresh', async () => {
  let release
  const gate = new Promise((r) => { release = r })
  function Slow() { const d = useServerData('slow', async () => { await gate; return 'ready' }); return el('p', d.data() ?? 'waiting') }
  const { status, body } = streamPage({ component: Slow, clientScript: '/app.js', url: '/' })
  assert.equal(status, 200)
  const reader = body.getReader()
  const dec = new TextDecoder()
  const first = dec.decode((await reader.read()).value)
  assert.match(first, /<link rel="modulepreload" href="\/app.js">/)
  assert.doesNotMatch(first, /<\/head>/)
  release()
  let rest = ''
  for (let r; !(r = await reader.read()).done;) rest += dec.decode(r.value)
  assert.match(rest, /<p>ready<\/p>/)
  assert.match(rest, /<\/html>$/)
  function Gone() { useServerData('x', async () => { throw redirect('/login') }); return el('p') }
  const s = await new Response(streamPage({ component: Gone }).body).text()
  assert.match(s, /http-equiv="refresh" content="0;url=\/login"/)
  assert.match(s, /location\.replace\("\/login"\)/)
  const app = createHandler({ routes, stream: true, locals: () => ({ views: { new: 3 } }) })
  assert.match(await (await app(new Request('http://x/blog/new'))).text(), /<p>3 views<\/p>/)
})

test('a compiled .clarity component renders through renderPage', async () => {
  const mod = await compileAndLoad(`component Greeting(name) {\n  state n = 2\n  render {\n    <main><h1>Hello { name }</h1><p>{ n * 21 }</p></main>\n  }\n}`)
  const r = await renderPage({ component: mod.Greeting ?? mod.default, props: { name: 'Ada' }, title: 'Hi' })
  assert.equal(r.status, 200)
  assert.match(r.html, /<h1>Hello Ada<\/h1><p>42<\/p>/)
  assert.match(r.html, /<title>Hi<\/title>/)
})

test('basePath, server actions and an app component that routes itself', async () => {
  const { defineServerAction } = await import('@ozsarman/clarityjs/server-actions')
  const add = defineServerAction('math/add', async ({ a, b }) => a + b)
  const app = createHandler({ basePath: '/shop', app: () => el('p', 'at ' + currentPath.get()), actions: { add } })
  assert.match(await (await app(new Request('http://x/shop/cart?x=1'))).text(), /<p>at \/cart<\/p>/)
  assert.equal((await app(new Request('http://x/elsewhere'))).status, 404)
  const r = await app(new Request('http://x/shop/_clarity/actions/math%2Fadd', { method: 'POST', body: JSON.stringify({ input: { a: 2, b: 3 } }) }))
  assert.deepEqual(await r.json(), { data: 5 })
})

test('on node:http and Express: requests, bodies, cookies, streaming and passthrough', async () => {
  const server = http.createServer(toNodeHandler(createHandler({
    routes: [...routes, { pattern: '/set', module: { GET: () => { const h = new Headers({ 'content-type': 'text/plain' }); h.append('set-cookie', 'a=1'); h.append('set-cookie', 'b=2'); return new Response('ok', { headers: h }) } } }],
    locals: () => ({ views: { new: 5 } }),
  })))
  await new Promise((r) => server.listen(0, r))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const page = await fetch(base + '/blog/new')
    assert.equal(page.status, 200)
    assert.match(await page.text(), /5 views/)
    const post = await fetch(base + '/api/posts/new', { method: 'POST', body: '{"b":2}', headers: { 'content-type': 'application/json' } })
    assert.deepEqual(await post.json(), { got: { b: 2 } })
    const set = await fetch(base + '/set')
    assert.deepEqual(set.headers.getSetCookie(), ['a=1', 'b=2'])
    const moved = await fetch(base + '/blog/old', { redirect: 'manual' })
    assert.equal(moved.status, 301)
  } finally { server.close() }

  // Express-shaped: next() for what the app does not know, req.body already parsed
  const mw = createExpressMiddleware({ routes })
  const calls = []
  const fakeRes = () => { const chunks = []; return { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v }, write(c) { chunks.push(Buffer.from(c)); return true }, end() { this.body = Buffer.concat(chunks).toString(); this.done = true }, once() {}, flushHeaders() {}, get headersSent() { return false } } }
  const req = (url, extra = {}) => Object.assign({ method: 'GET', url, headers: { host: 'x.test' }, socket: {}, on() {} }, extra)
  await mw(req('/unknown'), fakeRes(), () => calls.push('next'))
  assert.deepEqual(calls, ['next'])
  const res = fakeRes()
  await mw(req('/api/posts/new', { method: 'POST', body: { c: 3 }, headers: { host: 'x.test', 'content-type': 'application/json', 'content-length': '7' } }), res, () => calls.push('next2'))
  assert.equal(res.statusCode, 201)
  assert.deepEqual(JSON.parse(res.body), { got: { c: 3 } })
})

test('scanRoutes reads a pages folder; prerender writes the pages the server would send', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-ssr-'))
  const pages = path.join(dir, 'pages')
  fs.mkdirSync(path.join(pages, 'blog'), { recursive: true })
  fs.mkdirSync(path.join(pages, 'api'), { recursive: true })
  const runtime = new URL('../../src/ssr.js', import.meta.url).href
  void runtime
  fs.writeFileSync(path.join(pages, 'index.js'), `export default function Home() { const h = document.createElement('h1'); h.textContent = 'Home'; return h }\nexport const head = { title: 'Welcome' }\n`)
  fs.writeFileSync(path.join(pages, 'about.js'), `export default function About() { const h = document.createElement('h1'); h.textContent = 'About us'; return h }\n`)
  fs.writeFileSync(path.join(pages, 'blog', '[slug].js'), `export default function P({ params, data }) { const h = document.createElement('h1'); h.textContent = data.t + ' ' + params.slug; return h }\nexport const loader = () => ({ t: 'Post' })\n`)
  fs.writeFileSync(path.join(pages, 'api', 'feed.xml.js'), `export const GET = () => new Response('<rss/>', { headers: { 'content-type': 'application/xml' } })\n`)
  fs.writeFileSync(path.join(pages, '_draft.js'), `export default () => null\n`)
  const table = await scanRoutes(pages)
  assert.deepEqual(table.map((r) => r.pattern).sort(), ['/', '/about', '/api/feed.xml', '/blog/:slug'])
  assert.deepEqual(staticPaths(table).sort(), ['/', '/about', '/api/feed.xml'])
  const h = createHandler({ routes: table, document: { title: 'S', head: '<meta name="generator" content="clarity">' } })
  const out = path.join(dir, 'dist')
  const { written, failed } = await prerender({ handler: h, paths: [...staticPaths(table), '/blog/hello', '/missing'], outDir: out })
  assert.deepEqual(failed.map((f) => [f.path, f.status]), [['/missing', 404]])
  assert.deepEqual(written.map((f) => path.relative(out, f).split(path.sep).join('/')).sort(), ['about/index.html', 'api/feed.xml', 'blog/hello/index.html', 'index.html'])
  const index = fs.readFileSync(path.join(out, 'index.html'), 'utf8')
  assert.match(index, /<title>Welcome<\/title>[\s\S]*<h1>Home<\/h1>/)
  assert.match(index, /<meta name="generator" content="clarity">/)
  assert.doesNotMatch(index, /object Object/)
  assert.match(fs.readFileSync(path.join(out, 'blog/hello/index.html'), 'utf8'), /<h1>Post hello<\/h1>/)
  assert.equal(fs.readFileSync(path.join(out, 'api/feed.xml'), 'utf8'), '<rss/>')
  fs.rmSync(dir, { recursive: true })
  void serve
})

test('server components: a page that is one waits for it and lists its islands; /_clarity/server answers the browser', async () => {
  const { compile } = await import('@ozsarman/clarityjs')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-sc-'))
  const write = (name, src) => { const f = path.join(dir, name); fs.writeFileSync(f, compile(src, { filename: name.replace(/\.js$/, '.clarity'), scopeKey: name, runtimePath: '@ozsarman/clarityjs/runtime', serverComponents: 'server' }).code); return f }
  write('Like.js', 'component Like(n = 0) { state count = n\n render { <button on:click={ count++ }>{ count }</button> } }')
  const f = write('Shelf.js', `import Like from './Like.js'
import { serverContext } from '@ozsarman/clarityjs/server-components'
export server component Shelf(kind) {
  const req = serverContext()
  if (kind === 'none') throw new Error('nothing of that kind')
  const books = await Promise.resolve([kind + ' A', kind + ' B'])
  req.setHeader('x-shelf', kind)
  render { <section><h1>{ kind }</h1><list items={ books }><p>{ item }</p></list><Like n={ books.length } /></section> }
}`)
  const mod = await import(pathToFileURL(f).href)
  const { id } = mod.Shelf.__clarity_server_component__
  const h = createHandler({ routes: [{ pattern: '/shelf/:kind', load: async () => ({ default: ({ params }) => mod.Shelf({ kind: params.kind }) }) }], document: { title: 'S' }, onError: () => {} })
  const page = await h(new Request('http://x.test/shelf/maps'))
  const html = await page.text()
  assert.equal(page.status, 200)
  assert.equal(page.headers.get('x-shelf'), 'maps', 'serverContext() is the request')
  assert.match(html, /<h1>maps<\/h1><!--clarity:list--><p>maps A<\/p><p>maps B<\/p><!--\/clarity:list--><!--ci:0--><button>2<\/button><!--\/ci:0-->/)
  assert.match(html, /"__islands":\{"0":\{"c":"[0-9a-f-]+:Like","p":\{"n":2\}\}\}/)
  const again = await h(new Request(`http://x.test/_clarity/server?c=${encodeURIComponent(id)}&p=${encodeURIComponent('{"kind":"poems"}')}&ns=f1-`))
  assert.equal(again.status, 200)
  assert.equal(again.headers.get('cache-control'), 'private, no-store')
  const got = await again.json()
  assert.match(got.html, /<h1>poems<\/h1>[\s\S]*<!--ci:f1-0--><button>2<\/button><!--\/ci:f1-0-->/)
  assert.deepEqual(Object.keys(got.islands), ['f1-0'])
  assert.equal((await h(new Request('http://x.test/_clarity/server?c=nope:X&p={}'))).status, 404)
  assert.equal((await h(new Request(`http://x.test/_clarity/server?c=${encodeURIComponent(id)}&p=[1]`))).status, 400)
  assert.equal((await h(new Request(`http://x.test/_clarity/server?c=${encodeURIComponent(id)}&p={}`, { method: 'POST' }))).status, 405)
  const broke = await h(new Request(`http://x.test/_clarity/server?c=${encodeURIComponent(id)}&p=${encodeURIComponent('{"kind":"none"}')}`))
  assert.equal(broke.status, 500)
  fs.rmSync(dir, { recursive: true })
})

test('partial prerendering: prerender({ ppr }) makes the shell; the server answers with it and fills its holes per request, with no inline script', async () => {
  const { compile } = await import('@ozsarman/clarityjs')
  const { pprShells } = await import('@clarity-js/ssr/node')
  const { JSDOM } = await import('jsdom')
  const { applyFills } = await import('@ozsarman/clarityjs/ppr')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-ppr-'))
  const write = (name, src) => { const f = path.join(dir, name); fs.writeFileSync(f, compile(src, { filename: name.replace(/\.js$/, '.clarity'), scopeKey: name, runtimePath: '@ozsarman/clarityjs/runtime', serverComponents: 'server' }).code); return f }
  write('Basket.js', `import { serverContext } from '@ozsarman/clarityjs/server-components'
export server component Basket() {
  const req = serverContext()
  const who = req.cookies.user ?? 'guest'
  const items = await Promise.resolve(who === 'ada' ? 3 : 0)
  render { <p class="basket">{ who }: { items } items</p> }
}`)
  let built = 0
  write('Catalog.js', `import { count } from './count.js'
export server component Catalog() {
  const n = await count()
  render { <ul class="catalog"><li>{ n } teas</li></ul> }
}`)
  fs.writeFileSync(path.join(dir, 'count.js'), 'export let made = 0; export const count = async () => { made++; return 12 }\n')
  const page = write('Shop.js', `import { Basket } from './Basket.js'
import { Catalog } from './Catalog.js'
component Shop() {
  render { <main><h1>Tea shop</h1><Catalog /><defer><p slot="fallback" class="wait">…</p><Basket /></defer></main> }
}`)
  const { Shop } = await import(pathToFileURL(page).href)
  const counter = await import(pathToFileURL(path.join(dir, 'count.js')).href)
  const routes = [{ pattern: '/', component: Shop }, { pattern: '/about', component: () => { const h = document.createElement('h1'); h.textContent = 'About'; return h } }]
  const doc = { title: 'Tea', clientScript: '/assets/app.js', nonce: () => 'r4nd0m' }
  const out = path.join(dir, 'dist')
  const res = await prerender({ handler: createHandler({ routes, document: doc }), paths: ['/', '/about'], outDir: out, ppr: true })
  built = counter.made
  assert.deepEqual(res.failed, [])
  assert.deepEqual(res.written.map((f) => path.relative(out, f).split(path.sep).join('/')), ['about/index.html'], 'a page without holes is a page')
  assert.deepEqual(res.shells.map((f) => path.relative(out, f)), [path.join('_ppr', 'index.html')])
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, '_ppr', 'manifest.json'), 'utf8')), { '/': 'index.html' })
  const shell = fs.readFileSync(path.join(out, '_ppr', 'index.html'), 'utf8')
  assert.match(shell, /<ul class="catalog"><li>12 teas<\/li><\/ul><!--\/cs--><!--ppr:[^>]+--><p class="wait">…<\/p><!--\/ppr:[^>]+-->/, 'the shell: what is the same for everyone, and the hole')
  assert.doesNotMatch(shell, /basket/)
  assert.match(shell, /<script src="\/_clarity\/fill\.js" async nonce="__CLARITY_NONCE__"><\/script>/)
  assert.doesNotMatch(shell, /<script(?![^>]*\bsrc=)(?![^>]*type="application\/json")[^>]*>/, 'no script that runs inline')
  assert.equal(built, 1)

  const h = createHandler({ routes, document: doc, ppr: pprShells(path.join(out, '_ppr')) })
  const r = await h(new Request('http://x.test/', { headers: { cookie: 'user=ada' } }))
  assert.equal(r.status, 200)
  const html = await r.text()
  const at = (s) => html.indexOf(s)
  assert.ok(at('<p class="wait">') < at('<template data-clarity-fill='), 'the shell first, then the fill')
  assert.match(html, /<template data-clarity-fill="[^"]+"><!--cs:[^>]+--><p class="basket">ada: 3 items<\/p><!--\/cs--><\/template>/)
  assert.match(html, /<script type="application\/json" data-clarity-fill-data>\{\}<\/script>\n<\/body>\n<\/html>$/)
  assert.match(html, /<script type="module" src="\/assets\/app\.js" nonce="r4nd0m"><\/script>/, 'the request\'s own nonce')
  assert.doesNotMatch(html, /__CLARITY_NONCE__/)
  const dom = new JSDOM(html)
  applyFills(dom.window.document, true)
  assert.equal(dom.window.document.querySelector('.basket').textContent, 'ada: 3 items')
  assert.equal(dom.window.document.querySelector('.wait'), null, 'the fallback is gone')
  const guest = await (await h(new Request('http://x.test/'))).text()
  assert.match(guest, /guest: 0 items/, 'each request its own')
  const fill = await h(new Request('http://x.test/_clarity/fill.js'))
  assert.equal(fill.headers.get('content-type'), 'text/javascript; charset=utf-8')
  assert.match(await fill.text(), /^\(function\(\)\{var applyFills=/)
  assert.match(await (await h(new Request('http://x.test/about'))).text(), /<h1>About<\/h1>/, 'a page without a shell is rendered as before')
  fs.rmSync(dir, { recursive: true })
})

test('the event line on a real server: createHandler({ events }) mounts it; an event goes up with POST, is checked, and its answer comes down an SSE stream that is not held back; the stream ends when the browser leaves', async () => {
  const { defineEvent, text, int } = await import('@ozsarman/clarityjs/events')
  const { createEventLine, eventLine, on } = await import('@ozsarman/clarityjs/events-server')
  const say = defineEvent('chat/say', { data: { words: text({ max: 80 }) }, needs: 'session' })
  const said = defineEvent('chat/said', { from: 'server', data: { by: text(), words: text(), n: int() } })
  const line = createEventLine({ secret: 'k', session: (request) => { const u = /(?:^|; )user=(\w+)/.exec(request.headers.get('cookie') ?? '')?.[1]; return u ? { userId: u } : null } })
  let n = 0
  line.on(say, (event, ctx) => { line.emit(said, { by: String(ctx.session.userId), words: event.data.words, n: ++n }) })
  const server = http.createServer(toNodeHandler(createHandler({ routes: [{ pattern: '/', component: () => el('h1', 'Chat') }], events: line, basePath: '/app' })))
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const at = `http://127.0.0.1:${server.address().port}`
  const base = at + '/app/_clarity/events'
  try {
    assert.match(await (await fetch(at + '/app/')).text(), /<h1>Chat<\/h1>/, 'pages are served as before')
    const browser = async (name) => {
      const hello = await fetch(base + '/hello')
      const cookie = hello.headers.getSetCookie()[0].split(';')[0] + (name ? `; user=${name}` : '')
      const { token } = await hello.json()
      let seq = 0
      return {
        cookie, token,
        post: async (words, more = {}) => {
          const r = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json', 'x-clarity-token': token, origin: at, cookie, ...more }, body: JSON.stringify({ tab: 'tab-' + (name ?? 'guest'), events: [{ v: 1, name: 'chat/say', data: { words }, seq: ++seq, id: `msg-${name}-${seq}` }] }) })
          return { status: r.status, body: await r.json() }
        },
        listen: async () => {
          const stop = new AbortController()
          const r = await fetch(base + '/stream', { headers: { cookie }, signal: stop.signal })
          const heard = []
          const reader = r.body.getReader()
          const dec = new TextDecoder()
          ;(async () => { for (;;) { const { done, value } = await reader.read().catch(() => ({ done: true })); if (done) break; for (const m of dec.decode(value, { stream: true }).matchAll(/^data: (.*)$/gm)) heard.push(JSON.parse(m[1]).data) } })()
          return { status: r.status, type: r.headers.get('content-type'), heard, stop: () => stop.abort() }
        },
      }
    }
    const ada = await browser('ada'), bob = await browser('bob'), guest = await browser(null)
    const sa = await ada.listen(), sb = await bob.listen()
    assert.equal(sa.status, 200)
    assert.equal(sa.type, 'text/event-stream; charset=utf-8')
    assert.deepEqual((await ada.post('hello')).body, { results: [{ id: 'msg-ada-1', ok: true }] })
    for (let i = 0; i < 50 && sb.heard.length < 1; i++) await tick(10)
    assert.deepEqual(sa.heard, [{ by: 'ada', words: 'hello', n: 1 }], 'heard while the stream is still open')
    assert.deepEqual(sb.heard, [{ by: 'ada', words: 'hello', n: 1 }])
    assert.equal((await guest.post('hi')).body.results[0].code, 'not_allowed')
    assert.equal((await ada.post('x'.repeat(81))).body.results[0].code, 'bad_data')
    assert.equal((await ada.post('hi', { origin: 'http://evil.test' })).status, 403)
    assert.equal((await bob.post('hi', { 'x-clarity-token': ada.token })).status, 403)
    assert.equal(n, 1, 'nothing that was refused reached the handler')
    const last = line.log.recent(20).find((r) => r.outcome === 'accepted')
    assert.match(last.ip, /127\.0\.0\.1$/, "the sender's address is the socket's")
    assert.equal(last.user, 'ada')
    assert.equal(line.stats().streams, 2)
    sa.stop(); sb.stop()
    for (let i = 0; i < 50 && line.stats().streams; i++) await tick(10)
    assert.equal(line.stats().streams, 0, 'a browser that leaves is let go')
    assert.equal((await fetch(at + '/_clarity/events/hello')).status, 404, 'outside the base path there is no line')
  } finally { line.close(); server.closeAllConnections?.(); await new Promise((r) => server.close(r)) }

  // `true` mounts the app's own line (what on() registers with); an object of options configures that one
  const mine = defineEvent('ssr/mine')
  const off = on(mine, () => {})
  const h = createHandler({ routes: [], events: { secret: 'own' } })
  const hello = await h(new Request('http://x.test/_clarity/events/hello'))
  const cookie = hello.headers.get('set-cookie').split(';')[0]
  const r = await h(new Request('http://x.test/_clarity/events', { method: 'POST', headers: { 'content-type': 'application/json', cookie, 'x-clarity-token': (await hello.json()).token }, body: JSON.stringify({ tab: 'tab-one', events: [{ v: 1, name: 'ssr/mine', seq: 1, id: 'mine-1' }] }) }))
  assert.deepEqual(await r.json(), { results: [{ id: 'mine-1', ok: true }] })
  assert.equal((await createHandler({ routes: [] })(new Request('http://x.test/_clarity/events/hello'))).status, 404, 'without the option there is no line')
  off(); eventLine().close()
})

test('sendResponse: when the client leaves while a body is still being sent, the body is told and stops (a stream that is never done would otherwise be held for nobody)', async () => {
  const { sendResponse } = await import('@clarity-js/ssr/node')
  const { EventEmitter } = await import('node:events')
  const fake = () => Object.assign(new EventEmitter(), { statusCode: 0, destroyed: false, written: 0, setHeader() {}, flushHeaders() {}, write() { this.written++; return true }, end() { this.ended = true } })
  // a body that never ends, as an event stream is
  let cancelled = 0
  const res = fake()
  const sending = sendResponse(res, new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('one')) }, cancel() { cancelled++ } })))
  await tick(5)
  assert.equal(res.written, 1)
  res.destroyed = true; res.emit('close')
  await sending
  assert.equal(cancelled, 1, 'the source was told')
  assert.notEqual(res.ended, true, 'and nothing more is written to what is gone')
  assert.equal(res.listenerCount('close'), 0)
  // a client that is slow and then leaves: the wait for room ends
  let cancelled2 = 0
  const slow = Object.assign(fake(), { write() { return false } })
  const sending2 = sendResponse(slow, new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('one')) }, cancel() { cancelled2++ } })))
  await tick(5)
  slow.destroyed = true; slow.emit('close')
  await sending2
  assert.equal(cancelled2, 1)
  // a body that ends is ended as before
  const done = fake()
  await sendResponse(done, new Response('whole'))
  assert.equal(done.ended, true)
  assert.equal(done.listenerCount('close'), 0)
})

test('one gate for all (1.22): with `events`, createHandler\'s server actions pass the line\'s gate and leave lines in its log; serve() takes the line\'s WebSocket upgrades', async () => {
  const { defineServerAction } = await import('@ozsarman/clarityjs/server-actions')
  const { createEventLine } = await import('@ozsarman/clarityjs/events-server')
  const { text } = await import('@ozsarman/clarityjs/events')
  const line = createEventLine({ secret: 'ssr-gate', onError: () => {} })
  const greet = defineServerAction('ssr-gate/greet', async ({ name }) => ({ hello: name }), { input: { name: text({ max: 10 }) } })
  const h = createHandler({ routes: [], actions: { greet }, events: line })
  assert.equal(h.events, line, 'the handler carries its line')
  const post = (body, headers = {}) => h(new Request('http://x.test/_clarity/actions/ssr-gate%2Fgreet', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://x.test', ...headers }, body: JSON.stringify(body) }))
  const ok = await post({ input: { name: 'Ada' } })
  assert.equal(ok.status, 200)
  assert.deepEqual(await ok.json(), { data: { hello: 'Ada' } })
  assert.match(ok.headers.get('x-clarity-trace'), /^[0-9a-f]{32}$/)
  assert.equal((await post({ input: { name: 'a name far too long' } })).status, 400)
  assert.equal((await post({ input: { name: 'Ada' } }, { origin: 'http://evil.test' })).status, 403)
  const kinds = line.log.recent(10).map((r) => `${r.kind}:${r.outcome}:${r.code ?? ''}`)
  assert.deepEqual(kinds, ['action:accepted:', 'action:rejected:bad_data', 'action:rejected:forbidden'])
  // serve() attaches the WebSocket upgrades of the line
  const server = serve(h, { port: 0, hostname: '127.0.0.1', onListen: () => {} })
  await new Promise((ok) => server.once('listening', ok))
  await new Promise((ok) => setTimeout(ok, 50))      // the adapter is imported when the server starts
  const hello = await fetch(`http://127.0.0.1:${server.address().port}/_clarity/events/hello`)
  assert.equal((await hello.json()).socket, true, 'a page is offered a socket')
  server.close(); line.close()
})
