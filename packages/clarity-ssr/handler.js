// One request handler for a whole Clarity app, in the Web standard: (Request) => Promise<Response>.
// Use it as is on Bun, Deno, Cloudflare Workers, Vercel/Netlify edge and Hono; on Node, wrap it with
// toNodeHandler() from '@clarity-js/ssr/node' (or the Express / Fastify adapters).

import { sortRoutes, selectRoute } from '@ozsarman/clarityjs/pages-router'
import { createActionRouter } from '@ozsarman/clarityjs/server-actions'
import { renderPage, streamPage, createContext, ServerResponse } from './render.js'

const METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
const ACTIONS = '/_clarity/actions/'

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
 * @param {(request, platform) => object | Promise<object>} [options.locals]  per-request values for ctx.locals (the user, the db)
 * @param {boolean} [options.stream]     stream the pages (see streamPage)
 * @param {string}  [options.basePath]   the app lives under this path ('/shop')
 * @param {boolean} [options.passthrough] answer an unmatched path with a bare 404 marked for adapters to call next()
 * @param {(error, request) => void} [options.onError]
 * @param {object}  [options.document]   what every page shares: title, titleTemplate, lang, dir, styles, stylesheets,
 *   clientScript, scripts, head, nonce (string or (request) => string), appId, bodyAttrs, htmlAttrs, document()
 */
export function createHandler(options = {}) {
  const { app = null, notFound: NotFound = null, error: ErrorPage = null, stream = false, basePath = '', passthrough = false, onError = (e) => console.error('[@clarity-js/ssr]', e) } = options
  const routes = sortRoutes((options.routes ?? []).map((r) => ({ ...r, pattern: r.pattern ?? r.path })))
  const modules = new Map()
  const actions = options.actions ? createActionRouter(...[].concat(options.actions)).fetch() : null
  const dev = typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production'

  const load = async (route) => {
    if (route.module) return route.module
    if (route.component) return { default: route.component }
    if (!modules.has(route.pattern)) modules.set(route.pattern, Promise.resolve(route.load()).catch((e) => { modules.delete(route.pattern); throw e }))
    return modules.get(route.pattern)
  }

  async function page(component, request, ctx, extra = {}) {
    const doc = options.document ?? {}
    const nonce = typeof doc.nonce === 'function' ? doc.nonce(request) : doc.nonce
    const o = { ...doc, ...extra, nonce, component, ctx, url: ctx.url, props: { params: ctx.params, path: ctx.path, query: ctx.query, ...extra.props } }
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

  return async function handle(request, platform) {
    const url = new URL(request.url)
    let path = url.pathname
    if (basePath) {
      if (path !== basePath && !path.startsWith(basePath + '/')) return new Response('Not Found', { status: 404, headers: passthrough ? { 'x-clarity-passthrough': '1' } : {} })
      path = path.slice(basePath.length) || '/'
    }
    if (actions && path.startsWith(ACTIONS)) {
      const inner = new URL(url); inner.pathname = path
      return actions(new Request(inner, request))
    }
    const method = request.method.toUpperCase()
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
}
