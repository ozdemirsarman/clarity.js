// Rendering a page on the server: the component's loader, useServerData() fetches, useHead() tags, the router's
// path, the serialized state, and the response's status and headers — as one document or as a stream.
// Platform-neutral: no Node APIs, so the same code runs on Node, Bun, Deno and edge workers.

import { renderToString, escapeHTML, escapeAttr, safeJSONForScript } from '@ozsarman/clarityjs/ssr'
import { _beginServerData, _endServerData } from '@ozsarman/clarityjs/server-data'
import { createHead, renderHead } from '@ozsarman/clarityjs/head'
import { setServerPath } from '@ozsarman/clarityjs/router'

const SERVER_DATA_KEY = '__serverData'

/** Thrown from a loader, a page or a fetcher to answer with something else than the page. */
export class ServerResponse extends Error {
  constructor(status, { location = null, headers = {}, body = null } = {}) {
    super(location ? `redirect ${status} → ${location}` : `HTTP ${status}`)
    this.name = 'ServerResponse'
    this.status = status
    this.location = location
    this.headers = headers
    this.body = body
  }
}
/** `throw redirect('/login')` — 302 unless you say otherwise (301, 303, 307, 308). */
export const redirect = (location, status = 302) => new ServerResponse(status, { location })
/** `throw notFound()` — the 404 page (or the text) instead of this one. */
export const notFound = (body = null) => new ServerResponse(404, { body })
/** `throw httpError(403, 'No entry')` */
export const httpError = (status, body = null) => new ServerResponse(status, { body })

/**
 * The context a loader, a page's server block and useServerData() fetchers receive.
 * setStatus / setHeader change the response; locals carries what your middleware put there.
 */
export function createContext({ request = null, url = '/', params = {}, locals = {}, platform = null } = {}) {
  const u = new URL(url, 'http://localhost')
  const response = { status: 200, headers: new Headers() }
  return {
    request, params, locals, platform,
    url: u.pathname + u.search, path: u.pathname,
    query: Object.fromEntries(u.searchParams),
    cookies: parseCookies(request?.headers?.get?.('cookie') ?? ''),
    response,
    setStatus(code) { response.status = code },
    setHeader(name, value) { response.headers.set(name, value) },
    appendHeader(name, value) { response.headers.append(name, value) },
  }
}

function parseCookies(header) {
  const out = {}
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    const k = part.slice(0, i).trim()
    if (!k || k in out) continue
    try { out[k] = decodeURIComponent(part.slice(i + 1).trim()) } catch { out[k] = part.slice(i + 1).trim() }
  }
  return out
}

/**
 * Render the component with everything it asks the server for. Two synchronous passes when it uses
 * useServerData() (collect, fetch, render again); the head is read inside the same synchronous pass, so
 * concurrent requests never see each other's tags.
 */
async function renderApp({ component, props = {}, ctx, url, title = '', titleTemplate = null, headTags = null, idPrefix }) {
  if (typeof component !== 'function') throw new TypeError('[@clarity-js/ssr] component must be a Clarity component (a function)')
  let p = props
  if (typeof component.__clarity_server__ === 'function') p = { ...props, __ssr: await component.__clarity_server__(props, ctx) }
  const pass = (data) => {
    _beginServerData(data)
    let result, collected, headHtml
    try {
      if (url) setServerPath(url)
      const head = createHead({ defaultTitle: title, titleTemplate })
      if (headTags) head._register(headTags)
      result = renderToString(component, p, idPrefix ? { idPrefix } : {})
      headHtml = renderHead(head)
    } finally { collected = _endServerData() }
    return { result, collected, headHtml }
  }
  let { result, collected, headHtml } = pass({})
  let serverData = {}
  if (collected?.pending.length) {
    serverData = {}
    await Promise.all(collected.pending.map(async ({ key, fetcher }) => { serverData[key] = typeof fetcher === 'function' ? await fetcher(ctx) : undefined }))
    ;({ result, headHtml } = pass(serverData))
  }
  const state = Object.keys(serverData).length ? { ...result.state, [SERVER_DATA_KEY]: serverData } : result.state
  return { html: result.html, state, serverData, head: headHtml, aiContracts: result.aiContracts }
}

const attrs = (o = {}) => Object.entries(o).filter(([, v]) => v != null && v !== false).map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${escapeAttr(v)}"`)).join('')

function documentParts(o, rendered) {
  const nonce = o.nonce ? ` nonce="${escapeAttr(o.nonce)}"` : ''
  const scripts = [].concat(o.clientScript ?? [], o.scripts ?? [])
  const start = [
    '<!DOCTYPE html>',
    `<html${attrs({ lang: o.lang ?? 'en', dir: o.dir, ...o.htmlAttrs })}>`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    ...[].concat(o.stylesheets ?? []).map((href) => `<link rel="stylesheet" href="${escapeAttr(href)}">`),
    o.styles ? `<style${nonce}>${o.styles}</style>` : '',
    ...scripts.map((src) => `<link rel="modulepreload" href="${escapeAttr(src)}">`),
    o.head ?? '',
  ].filter(Boolean).join('\n')
  if (!rendered) return { start }
  const h = rendered.head ?? {}
  const stateScript = rendered.state && Object.keys(rendered.state).length ? `<script${nonce}>window.__CLARITY_DATA__=${safeJSONForScript(rendered.state)};</script>` : ''
  const end = [
    h.title, h.metas, h.links, h.scripts,
    '</head>',
    `<body${attrs(o.bodyAttrs)}>`,
    `<div id="${escapeAttr(o.appId ?? 'app')}">${rendered.html}</div>`,
    stateScript,
    ...scripts.map((src) => `<script type="module" src="${escapeAttr(src)}"${nonce}></script>`),
    '</body>',
    '</html>',
  ].filter(Boolean).join('\n')
  return { start, end }
}

function signalResponse(err, o) {
  const headers = new Headers({ 'content-type': 'text/html; charset=utf-8', ...err.headers })
  if (err.location) { headers.set('location', err.location); return { status: err.status, headers, html: '' } }
  return { status: err.status, headers, html: err.body == null ? `<!DOCTYPE html><title>${err.status}</title><h1>${err.status}</h1>` : String(err.body) }
}

/**
 * Render a whole HTML document.
 * @returns {Promise<{ status, headers: Headers, html, state, serverData }>}
 */
export async function renderPage(options = {}) {
  const ctx = options.ctx?.response ? options.ctx : createContext({ url: options.url ?? '/', ...options.ctx })
  try {
    const rendered = await renderApp({ ...options, ctx, url: options.url ?? ctx.url })
    const { start, end } = documentParts(options, rendered)
    const html = typeof options.document === 'function' ? options.document({ ...rendered, start, end, escapeHTML }) : `${start}\n${end}`
    const headers = new Headers(ctx.response.headers)
    if (!headers.has('content-type')) headers.set('content-type', 'text/html; charset=utf-8')
    return { status: ctx.response.status, headers, html, state: rendered.state, serverData: rendered.serverData }
  } catch (err) {
    if (err instanceof ServerResponse && !options.throwSignals) return signalResponse(err, options)
    throw err
  }
}

/**
 * Stream the document: the head's fixed part (charset, styles, preloads of the client script) leaves at once,
 * so the browser starts on the assets while loaders and fetches run; the rest follows when the page is ready.
 * A redirect thrown after the start has left becomes a meta refresh plus location.replace().
 * @returns {{ status, headers: Headers, body: ReadableStream<Uint8Array> }}
 */
export function streamPage(options = {}) {
  const ctx = options.ctx?.response ? options.ctx : createContext({ url: options.url ?? '/', ...options.ctx })
  const enc = new TextEncoder()
  const { start } = documentParts(options)
  const body = new ReadableStream({
    async start(controller) {
      controller.enqueue(enc.encode(start + '\n'))
      try {
        const rendered = await renderApp({ ...options, ctx, url: options.url ?? ctx.url })
        controller.enqueue(enc.encode(documentParts(options, rendered).end))
      } catch (err) {
        let tail
        if (err instanceof ServerResponse && err.location) {
          const to = escapeAttr(err.location)
          tail = `<meta http-equiv="refresh" content="0;url=${to}">\n<script${options.nonce ? ` nonce="${escapeAttr(options.nonce)}"` : ''}>location.replace(${safeJSONForScript(err.location)})</script>\n</head><body></body></html>`
        } else {
          if (!(err instanceof ServerResponse)) options.onError?.(err)
          const status = err instanceof ServerResponse ? err.status : 500
          tail = `<title>${status}</title>\n</head><body>${err instanceof ServerResponse && err.body != null ? String(err.body) : `<h1>${status}</h1>`}</body></html>`
        }
        controller.enqueue(enc.encode(tail))
      }
      controller.close()
    },
  })
  const headers = new Headers(ctx.response.headers)
  if (!headers.has('content-type')) headers.set('content-type', 'text/html; charset=utf-8')
  return { status: ctx.response.status, headers, body }
}
