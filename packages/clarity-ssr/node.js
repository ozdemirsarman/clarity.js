// Node pieces: the Web handler on node:http (and so on Express, Fastify, Koa, Connect), a small server, the
// route table from a pages folder, and prerendering pages to files with the same handler.

import http from 'node:http'
import { Readable } from 'node:stream'
import { readdir, mkdir, writeFile, readFile, stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { join, relative, dirname, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { filePathToRoutePattern, sortRoutes } from '@ozsarman/clarityjs/pages-router'

/** An IncomingMessage as a Web Request. A body a framework has already parsed (req.body) is sent on. */
export function toRequest(req, { trustProxy = false, res = null } = {}) {
  const proto = (trustProxy && String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim()) || (req.socket?.encrypted ? 'https' : 'http')
  const host = (trustProxy && req.headers['x-forwarded-host']) || req.headers.host || 'localhost'
  const url = new URL(req.originalUrl ?? req.url ?? '/', `${proto}://${host}`)
  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers)) {
    if (v == null || k.startsWith(':')) continue
    if (Array.isArray(v)) for (const one of v) headers.append(k, one)
    else headers.set(k, String(v))
  }
  const init = { method: req.method, headers }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    if (req.body !== undefined) {
      const b = req.body
      const raw = typeof b === 'string' || b instanceof Uint8Array
      init.body = raw ? b : b instanceof URLSearchParams ? b.toString() : JSON.stringify(b)
      if (!raw && !(b instanceof URLSearchParams)) headers.set('content-type', 'application/json')
      headers.delete('content-length')
    } else {
      init.body = Readable.toWeb(req)
      init.duplex = 'half'
    }
  }
  if (res) {
    // the client went away before the answer was sent: request.signal lets loaders stop their work
    const controller = new AbortController()
    res.once('close', () => { if (!res.writableFinished) controller.abort() })
    init.signal = controller.signal
  }
  return new Request(url, init)
}

/** Write a Web Response to a ServerResponse, streaming its body. */
export async function sendResponse(res, response) {
  res.statusCode = response.status
  const cookies = response.headers.getSetCookie?.() ?? []
  for (const [k, v] of response.headers) if (k !== 'set-cookie') res.setHeader(k, v)
  if (cookies.length) res.setHeader('set-cookie', cookies)
  if (!response.body) { res.end(); return }
  res.flushHeaders?.()
  const reader = response.body.getReader()
  // the client went away while the body was still being sent (a stream that is never done, a page streamed to
  // a tab that closed): tell the body's source, so that it stops making what nobody will read. request.signal
  // says so too, but only for as long as something still holds the Request.
  const gone = () => { reader.cancel().catch(() => {}) }
  res.once?.('close', gone)
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (!res.write(value)) await new Promise((r) => { res.once('drain', r); res.once('close', r) })
      if (res.destroyed) break
    }
  } finally { res.removeListener?.('close', gone); if (res.destroyed) gone(); else res.end() }
}

/**
 * The Web handler as a Node (req, res, next?) handler. With `next` (Express, Connect), a 404 the handler marks
 * as passthrough goes on to the next middleware.
 */
export function toNodeHandler(handler, { trustProxy = false } = {}) {
  return async function clarity(req, res, next) {
    try {
      const response = await handler(toRequest(req, { trustProxy, res }), { req, res })
      if (typeof next === 'function' && response.headers.get('x-clarity-passthrough')) return next()
      await sendResponse(res, response)
    } catch (err) {
      if (typeof next === 'function') return next(err)
      console.error('[@clarity-js/ssr]', err)
      if (!res.headersSent) { res.statusCode = 500; res.end('Internal Server Error') } else res.end()
    }
  }
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.map': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json',
}

/**
 * The files of a folder first, then the handler: what a built app's server needs (`dist/client` and the
 * pages prerendered into it). Files under `immutable` (default `/assets/`, where Vite puts hashed files)
 * are cached for a year; the rest are checked each time. `/about` finds `about/index.html`. Nothing
 * outside the folder is reachable, and dotfiles are not served.
 * @param {(request: Request, platform?: unknown) => Promise<Response>} handler
 * @param {string} dir
 * @param {{ immutable?: string }} [options]
 */
export function withStatic(handler, dir, { immutable = '/assets/' } = {}) {
  const root = resolve(dir)
  const find = async (pathname) => {
    let p
    try { p = decodeURIComponent(pathname) } catch { return null }
    if (p.includes('\0') || /(^|\/)\.[^/]/.test(p)) return null
    for (const cand of p.endsWith('/') ? [p + 'index.html'] : [p, p + '/index.html']) {
      const file = resolve(root, '.' + cand)
      if (file !== root && !file.startsWith(root + sep)) return null
      try { const st = await stat(file); if (st.isFile()) return { file, st } } catch { /* not there */ }
    }
    return null
  }
  return async function staticFirst(request, platform) {
    if (request.method === 'GET' || request.method === 'HEAD') {
      const url = new URL(request.url)
      const got = await find(url.pathname)
      if (got) {
        const ext = got.file.slice(got.file.lastIndexOf('.')).toLowerCase()
        const headers = new Headers({ 'content-type': TYPES[ext] ?? 'application/octet-stream', 'content-length': String(got.st.size), 'last-modified': got.st.mtime.toUTCString() })
        headers.set('cache-control', url.pathname.startsWith(immutable) ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate')
        if (request.method === 'HEAD') return new Response(null, { headers })
        return new Response(Readable.toWeb(createReadStream(got.file)), { headers })
      }
    }
    return handler(request, platform)
  }
}

/** A node:http server for the handler. `serve(handler, { port: 3000 })`. With `events`, it takes the line's WebSocket upgrades too. */
export function serve(handler, { port = Number(process.env.PORT) || 3000, hostname, trustProxy = false, onListen } = {}) {
  const server = http.createServer(toNodeHandler(handler, { trustProxy }))
  // a handler made with `events` also takes the line's WebSocket upgrades (1.19): pages that can, talk to it on a socket
  if (handler.events) import('@ozsarman/clarityjs/events-socket').then(({ attachEventSocket }) => attachEventSocket(server, handler.events), (e) => console.error('[@clarity-js/ssr] no WebSocket for the event line:', e.message))
  server.listen(port, hostname, () => (onListen ?? (({ port: p }) => console.log(`Clarity app on http://${hostname ?? 'localhost'}:${p}`)))({ port: server.address().port }))
  return server
}

const PAGE = /\.(m?js|clarity)$/
/**
 * The route table of a pages folder, for createHandler(): pages/blog/[slug].js → /blog/:slug, pages/api/users.js
 * → /api/users. Modules load on first request. `.clarity` pages need a loader that compiles them — run Node with
 * `--import @clarity-js/testing/register`, or build the server with Vite.
 */
export async function scanRoutes(dir, { extensions = PAGE, ignore = /(^|\/)(_|\.)/ } = {}) {
  const root = resolve(dir)
  const files = []
  const walk = async (d) => {
    for (const e of await readdir(d, { withFileTypes: true })) {
      const full = join(d, e.name)
      const rel = relative(root, full).split(sep).join('/')
      if (ignore.test(rel)) continue
      if (e.isDirectory()) await walk(full)
      else if (extensions.test(e.name)) files.push(rel)
    }
  }
  await walk(root)
  return sortRoutes(files.map((file) => ({ pattern: filePathToRoutePattern(file), file, load: () => import(pathToFileURL(join(root, file)).href) })))
}

/** The patterns of a route table that have no parameters: what prerender() can do without being told. */
export const staticPaths = (routes) => routes.map((r) => r.pattern ?? r.path).filter((p) => p && !/[:*]/.test(p))

/**
 * Render paths with the handler and write them as files: '/' → index.html, '/about' → about/index.html,
 * '/feed.xml' → feed.xml. The same handler as the server, so a static page is the page the server sends.
 *
 * With `ppr: true` (partial prerendering) each page is rendered as a shell: a page with `<defer>` holes is
 * not a finished page, so it goes to `<pprDir>` (default `<outDir>/_ppr`) with a manifest.json, for the
 * server (createHandler({ ppr: pprShells(dir) })) to answer with at once and fill per request. A page with
 * no hole is written as usual.
 * @returns {Promise<{ written: string[], shells: string[], failed: { path, status?, error? }[] }>}
 */
export async function prerender({ handler, paths, outDir = 'dist', origin = 'http://localhost', concurrency = 4, onPage, ppr = false, pprDir = join(outDir, '_ppr') } = {}) {
  const list = typeof paths === 'function' ? await paths() : paths
  const written = [], failed = [], shells = []
  const manifest = {}
  const queue = [...new Set(list)]
  const worker = async () => {
    for (let p; (p = queue.shift()) !== undefined;) {
      try {
        const headers = ppr ? { 'x-clarity-prerender': 'shell' } : {}
        const response = await handler(new Request(new URL(p, origin), { headers }), { prerender: true })
        if (!response.ok) { failed.push({ path: p, status: response.status }); continue }
        const clean = p.split(/[?#]/)[0]
        const file = /\.[a-z0-9]+$/i.test(clean) ? clean : join(clean, 'index.html')
        const holes = ppr ? Number(response.headers.get('x-clarity-holes') || 0) : 0
        const out = join(holes ? pprDir : outDir, file)
        await mkdir(dirname(out), { recursive: true })
        await writeFile(out, Buffer.from(await response.arrayBuffer()))
        if (holes) { shells.push(out); manifest[clean] = file.split(sep).join('/').replace(/^\/+/, '') } else written.push(out)
        onPage?.({ path: p, file: out, shell: !!holes, done: written.length + shells.length + failed.length, total: list.length })
      } catch (error) { failed.push({ path: p, error }) }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker))
  if (shells.length) {
    await mkdir(pprDir, { recursive: true })
    await writeFile(join(pprDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
  }
  return { written: written.sort(), shells: shells.sort(), failed }
}

/**
 * The shells prerender({ ppr: true }) wrote, for createHandler({ ppr }). Read once, kept in memory.
 * @param {string} dir  the folder with manifest.json (prerender's `pprDir`)
 * @returns {{ get(path: string): Promise<string | null>, paths(): Promise<string[]> }}
 */
export function pprShells(dir) {
  let loaded = null
  const load = () => (loaded ??= (async () => {
    let manifest = {}
    try { manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8')) } catch { return new Map() }
    const map = new Map()
    for (const [path, file] of Object.entries(manifest)) map.set(path, await readFile(join(dir, file), 'utf8'))
    return map
  })())
  return {
    async get(path) { return (await load()).get(path) ?? null },
    async paths() { return [...(await load()).keys()] },
  }
}
