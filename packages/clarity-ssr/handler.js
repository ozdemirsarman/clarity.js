// One request handler for a whole Clarity app, in the Web standard: (Request) => Promise<Response>.
// Use it as is on Bun, Deno, Cloudflare Workers, Vercel/Netlify edge and Hono; on Node, wrap it with
// toNodeHandler() from '@clarity-js/ssr/node' (or the Express / Fastify adapters).

import { sortRoutes, selectRoute } from '@ozsarman/clarityjs/pages-router'
import { createActionRouter } from '@ozsarman/clarityjs/server-actions'
import { eventLine } from '@ozsarman/clarityjs/events-server'
import { EVENTS_PATH } from '@ozsarman/clarityjs/events'
import { renderServer } from '@ozsarman/clarityjs/ssr'
import { serverComponentById } from '@ozsarman/clarityjs/server-components'
import { fillScript } from '@ozsarman/clarityjs/ppr'
import { renderPage, streamPage, streamPPR, createContext, ServerResponse, NONCE_PLACEHOLDER } from './render.js'

const METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
const ACTIONS = '/_clarity/actions/'
const SERVER = '/_clarity/server'
const FILL = '/_clarity/fill.js'
const SHELL_HEADER = 'x-clarity-prerender'

let _shells = null
let _assets = null
/**
 * What every page loads when its document names no clientScript / stylesheets of its own: the browser
 * entry Vite built (`clarity build --adapter` reads it from Vite's manifest).
 * @param {{ scripts?: string[], stylesheets?: string[] } | null} assets
 */
export function setClientAssets(assets) { _assets = assets ? { scripts: [...(assets.scripts ?? [])], stylesheets: [...(assets.stylesheets ?? [])] } : null }

/**
 * The prerendered shells for every handler that was not given its own `ppr` (what `clarity build --adapter`
 * puts in front of your server entry: the shells it prerendered, in the bundle).
 * @param {{ get(path: string): string | null | Promise<string | null> } | Map<string, string> | Record<string, string> | null} source
 */
export function setShells(source) {
  if (!source) { _shells = null; return }
  if (typeof source.get === 'function') { _shells = source; return }
  const map = new Map(Object.entries(source))
  _shells = { get: (path) => map.get(path) ?? null }
}

function pickComponent(mod) {
  if (typeof mod?.default === 'function') return mod.default
  for (const [name, v] of Object.entries(mod ?? {})) if (typeof v === 'function' && /^[A-Z]/.test(name) && !METHODS.includes(name)) return v
  return null
}

/** What a handler returned → a Response: a Response as is, a string as HTML, anything else as JSON. */
export function toResponse(value, init = {}) {
  if (value instanceof Response) return value
  if (value == null) return new Response(null, { status: 204, ...init })
  if (typeof value === 'string') return new Response(value, { ...init, headers: { 'content-type': 'text/html; charset=utf-8', ...init.headers } })
  return Response.json(value, init)
}

function fromSignal(err) {
  const headers = new Headers(err.headers)
  if (err.location) { headers.set('location', err.location); return new Response(null, { status: err.status, headers }) }
  return new Response(err.body ?? String(err.status), { status: err.status, headers })
}

/**
 * @param {object} options
 * @param {Array<{ pattern: string, load?: () => Promise<object>, module?: object, component?: Function }>} [options.routes]
 *   the route table — `routes` from 'virtual:clarity-pages', scanRoutes() from '@clarity-js/ssr/node', or your own.
 *   A route's module may export a page component (default), `loader(ctx)` (its result is the page's `data`
 *   prop), `head` ({ title, meta, … } for useHead), and GET/POST/PUT/PATCH/DELETE handlers
 *   `(request, ctx) => Response | object | string`. A module with handlers and no component is an API route.
 * @param {Function} [options.app]       or one root component that routes itself (Router/Route); rendered for every path
 * @param {Function} [options.notFound]  the 404 page component ({ path })
 * @param {Function} [options.error]     the 500 page component ({ error }) — the error itself is never shown in production
 * @param {object|object[]} [options.actions]  modules of defineServerAction() exports, served at POST /_clarity/actions/:name
 * @param {true|object} [options.events]  the event line at /_clarity/events: `true` for the app's own line (what on() of
 *   '@ozsarman/clarityjs/events-server' registers with), its options ({ session, secret, … }), or a line made with createEventLine()
 * @param {(request, platform) => object | Promise<object>} [options.locals]  per-request values for ctx.locals (the user, the db)
 * @param {boolean} [options.stream]     stream the pages (see streamPage)
 * @param {string}  [options.basePath]   the app lives under this path ('/shop')
 * @param {boolean} [options.passthrough] answer an unmatched path with a bare 404 marked for adapters to call next()
 * @param {(error, request) => void} [options.onError]
 * @param {object}  [options.document]   what every page shares: title, titleTemplate, lang, dir, styles, stylesheets,
 *   clientScript, scripts, head, nonce (string or (request) => string), appId, bodyAttrs, htmlAttrs, document()
 * @param {{ get(path: string): string | null | Promise<string | null> } | Map<string, string>} [options.ppr]
 *   partial prerendering: the shells prerender({ ppr: true }) made (pprShells(dir) of '@clarity-js/ssr/node').
 *   A page that has one is answered with it at once, and the contents of its <defer> holes follow.
 */
export function createHandler(options = {}) {
  const { app = null, notFound: NotFound = null, error: ErrorPage = null, stream = false, basePath = '', passthrough = false, onError = (e) => console.error('[@clarity-js/ssr]', e) } = options
  const routes = sortRoutes((options.routes ?? []).map((r) => ({ ...r, pattern: r.pattern ?? r.path })))
  const modules = new Map()
  // the event line: `true` is the app's own (what on() of '@ozsarman/clarityjs/events-server' registers with),
  // an object of options configures that one, a line made with createEventLine() is used as it is
  const events = !options.events ? null : typeof options.events.fetch === 'function' ? options.events : options.events === true ? eventLine() : eventLine().configure(options.events)
  // with a line, every server action passes its gate and leaves a line in its log (1.22)
  const actions = options.actions ? createActionRouter(...[].concat(options.actions)).fetch(events ? { line: events } : {}) : null
  const dev = typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production'

  const load = async (route) => {
    if (route.module) return route.module
    if (route.component) return { default: route.component }
    if (!modules.has(route.pattern)) modules.set(route.pattern, Promise.resolve(route.load()).catch((e) => { modules.delete(route.pattern); throw e }))
    return modules.get(route.pattern)
  }

  const shellOf = async (path) => {
    const p = options.ppr ?? _shells
    if (!p) return null
    const got = typeof p.get === 'function' ? await p.get(path) : null
    return typeof got === 'string' ? got : null
  }

  async function page(component, request, ctx, extra = {}) {
    const doc = { ...(options.document ?? {}) }
    if (_assets && doc.clientScript == null && doc.scripts == null && _assets.scripts.length) doc.clientScript = _assets.scripts
    if (_assets && doc.stylesheets == null && _assets.stylesheets.length) doc.stylesheets = _assets.stylesheets
    const shellMode = request.headers.get(SHELL_HEADER) === 'shell'
    const nonce = shellMode ? NONCE_PLACEHOLDER : typeof doc.nonce === 'function' ? doc.nonce(request) : doc.nonce
    const o = { ...doc, ...extra, nonce, component, ctx, url: ctx.url, props: { params: ctx.params, path: ctx.path, query: ctx.query, ...extra.props } }
    if (shellMode) {
      // prerender({ ppr: true }) asks for the shell: holes show their fallbacks; the data is JSON (no nonce yet)
      const r = await renderPage({ ...o, ppr: 'shell', dataScript: 'json', fillScript: (basePath || '') + FILL, throwSignals: true })
      const headers = new Headers(r.headers)
      headers.set('x-clarity-holes', String((r.html.match(/<!--ppr:/g) ?? []).length))
      return new Response(request.method === 'HEAD' ? null : r.html, { status: r.status, headers })
    }
    if (request.method === 'GET' && (options.ppr ?? _shells)) {
      const shell = await shellOf(ctx.path)
      if (shell) {
        const r = streamPPR({ ...o, shell, onError: (e) => onError(e, request) })
        return new Response(r.body, { status: r.status, headers: r.headers })
      }
    }
    if (stream && request.method !== 'HEAD') {
      const r = streamPage({ ...o, onError: (e) => onError(e, request) })
      return new Response(r.body, { status: r.status, headers: r.headers })
    }
    const r = await renderPage({ ...o, throwSignals: true })
    return new Response(request.method === 'HEAD' ? null : r.html, { status: r.status, headers: r.headers })
  }

  async function errorPage(err, request, ctx) {
    onError(err, request)
    if (ErrorPage) {
      try {
        ctx.setStatus(500)
        return await page(ErrorPage, request, ctx, { props: { error: dev ? err : { message: 'Something went wrong' } } })
      } catch (again) { onError(again, request) }
    }
    return new Response(dev ? `<pre>${String(err?.stack ?? err).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</pre>` : '<h1>500</h1>', { status: 500, headers: { 'content-type': 'text/html; charset=utf-8' } })
  }

  // GET /_clarity/server?c=<id>&p=<props as JSON>&ns=<island ids' start>: a server component the browser needs
  // again (a client component shows it later, or its props changed) — its HTML and its islands, as JSON.
  // The props come from the browser: a server component treats them as it would a query string.
  let allLoaded = null
  let fillText = null
  async function serverComponent(request, url, platform, method) {
    if (method !== 'GET' && method !== 'HEAD') return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD' } })
    const id = url.searchParams.get('c') ?? ''
    let C = serverComponentById(id)
    if (!C && routes.length) {          // its page may not have been loaded on this server yet
      allLoaded ??= Promise.allSettled(routes.filter((r) => r.load || r.module || r.component).map(load))
      await allLoaded
      C = serverComponentById(id)
    }
    if (!C) return Response.json({ error: `no server component ${id}` }, { status: 404 })
    let props
    try { props = JSON.parse(url.searchParams.get('p') || '{}') } catch { props = null }
    if (props === null || typeof props !== 'object' || Array.isArray(props)) return Response.json({ error: 'p must be the props as a JSON object' }, { status: 400 })
    const ns = /^[a-z0-9-]{1,16}$/i.test(url.searchParams.get('ns') ?? '') ? url.searchParams.get('ns') : 'f-'
    let ctx
    try {
      const locals = (await options.locals?.(request, platform)) ?? {}
      ctx = createContext({ request, url: url.pathname + url.search, locals, platform })
      const out = await renderServer(C, props, { ctx, ns })
      const headers = new Headers(ctx.response.headers)
      if (!headers.has('cache-control')) headers.set('cache-control', 'private, no-store')
      return Response.json({ html: out.html, islands: out.islands }, { status: ctx.response.status, headers })
    } catch (err) {
      if (err instanceof Response) return err
      if (err instanceof ServerResponse) return fromSignal(err)
      onError(err, request)
      return Response.json({ error: dev ? String(err?.message ?? err) : 'Something went wrong' }, { status: 500 })
    }
  }

  const handle = async function handle(request, platform) {
    const url = new URL(request.url)
    let path = url.pathname
    if (basePath) {
      if (path !== basePath && !path.startsWith(basePath + '/')) return new Response('Not Found', { status: 404, headers: passthrough ? { 'x-clarity-passthrough': '1' } : {} })
      path = path.slice(basePath.length) || '/'
    }
    if (events && (path === EVENTS_PATH || path.startsWith(EVENTS_PATH + '/'))) return events.fetch(request, platform)
    if (actions && path.startsWith(ACTIONS)) {
      const inner = new URL(url); inner.pathname = path
      return actions(new Request(inner, request), platform)
    }
    const method = request.method.toUpperCase()
    if (path === SERVER) return serverComponent(request, url, platform, method)
    if (path === FILL && (method === 'GET' || method === 'HEAD')) {
      return new Response(method === 'HEAD' ? null : (fillText ??= fillScript()), { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=3600' } })
    }
    let ctx
    try {
      const locals = (await options.locals?.(request, platform)) ?? {}
      const match = selectRoute(routes, path)
      ctx = createContext({ request, url: path + url.search, params: match?.params ?? {}, locals, platform })
      if (match) {
        const mod = await load(match.route)
        const Page = pickComponent(mod)
        const fn = mod[method] ?? (method === 'HEAD' ? mod.GET : null)
        if (fn && (method !== 'GET' || !Page)) return toResponse(await fn(request, ctx), { status: ctx.response.status, headers: ctx.response.headers })
        if (!Page) {
          const allow = METHODS.filter((m) => typeof mod[m] === 'function')
          return new Response('Method Not Allowed', { status: 405, headers: { allow: allow.join(', ') } })
        }
        if (method !== 'GET' && method !== 'HEAD') return new Response('Method Not Allowed', { status: 405, headers: { allow: ['GET', 'HEAD', ...METHODS.filter((m) => typeof mod[m] === 'function')].join(', ') } })
        const data = typeof mod.loader === 'function' ? await mod.loader(ctx) : undefined
        const head = typeof mod.head === 'function' ? mod.head({ data, params: ctx.params }) : mod.head ?? (mod.meta?.title ? { title: mod.meta.title } : null)
        return await page(Page, request, ctx, { headTags: head, props: data === undefined ? {} : { data } })
      }
      if (app) return await page(app, request, ctx)
      if (passthrough && !NotFound) return new Response('Not Found', { status: 404, headers: { 'x-clarity-passthrough': '1' } })
      throw new ServerResponse(404)
    } catch (err) {
      if (err instanceof Response) return err
      if (err instanceof ServerResponse) {
        if (err.status === 404 && NotFound && !err.location && err.body == null) {
          try {
            ctx ??= createContext({ request, url: path + url.search, platform })
            ctx.setStatus(404)
            return await page(NotFound, request, ctx, { props: { path } })
          } catch (again) { return errorPage(again, request, ctx) }
        }
        return fromSignal(err)
      }
      return errorPage(err, request, ctx ?? createContext({ request, url: path, platform }))
    }
  }
  // the line, for a server that also takes WebSocket upgrades (serve() of ./node.js attaches it)
  if (events) Object.defineProperty(handle, 'events', { value: events })
  return handle
}
