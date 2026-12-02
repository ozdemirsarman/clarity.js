// Node pieces: the Web handler on node:http (and so on Express, Fastify, Koa, Connect), a small server, the
// route table from a pages folder, and prerendering pages to files with the same handler.

import http from 'node:http'
import { Readable } from 'node:stream'
import { readdir, mkdir, writeFile } from 'node:fs/promises'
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
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (!res.write(value)) await new Promise((r) => res.once('drain', r))
    }
  } finally { res.end() }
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

/** A node:http server for the handler. `serve(handler, { port: 3000 })` */
export function serve(handler, { port = Number(process.env.PORT) || 3000, hostname, trustProxy = false, onListen } = {}) {
  const server = http.createServer(toNodeHandler(handler, { trustProxy }))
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
 * @returns {Promise<{ written: string[], failed: { path, status?, error? }[] }>}
 */
export async function prerender({ handler, paths, outDir = 'dist', origin = 'http://localhost', concurrency = 4, onPage } = {}) {
  const list = typeof paths === 'function' ? await paths() : paths
  const written = [], failed = []
  const queue = [...new Set(list)]
  const worker = async () => {
    for (let p; (p = queue.shift()) !== undefined;) {
      try {
        const response = await handler(new Request(new URL(p, origin)), { prerender: true })
        if (!response.ok) { failed.push({ path: p, status: response.status }); continue }
        const clean = p.split(/[?#]/)[0]
        const file = /\.[a-z0-9]+$/i.test(clean) ? clean : join(clean, 'index.html')
        const out = join(outDir, file)
        await mkdir(dirname(out), { recursive: true })
        await writeFile(out, Buffer.from(await response.arrayBuffer()))
        written.push(out)
        onPage?.({ path: p, file: out, done: written.length + failed.length, total: list.length })
      } catch (error) { failed.push({ path: p, error }) }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker))
  return { written: written.sort(), failed }
}
