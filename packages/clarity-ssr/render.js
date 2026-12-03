// Rendering a page on the server: the component's loader, useServerData() fetches, useHead() tags, the router's
// path, the serialized state, and the response's status and headers — as one document or as a stream.
// Platform-neutral: no Node APIs, so the same code runs on Node, Bun, Deno and edge workers.

import { renderToString, escapeHTML, escapeAttr, safeJSONForScript } from '@ozsarman/clarityjs/ssr'
import { _beginServerData, _endServerData } from '@ozsarman/clarityjs/server-data'
import { createHead, renderHead } from '@ozsarman/clarityjs/head'
import { setServerPath } from '@ozsarman/clarityjs/router'
import { resolveServerComponents } from '@ozsarman/clarityjs/server-components'
import { _setPPR } from '@ozsarman/clarityjs/runtime'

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
async function renderApp({ component, props = {}, ctx, url, title = '', titleTemplate = null, headTags = null, idPrefix, ppr = null, ns = '' }) {
  if (typeof component !== 'function') throw new TypeError('[@clarity-js/ssr] component must be a Clarity component (a function)')
  let p = props
  if (typeof component.__clarity_server__ === 'function') p = { ...props, __ssr: await component.__clarity_server__(props, ctx) }
  const pass = (data) => {
    _beginServerData(data)
    let result, collected, headHtml
    if (ppr) _setPPR(ppr)
    try {
      if (url) setServerPath(url)
      const head = createHead({ defaultTitle: title, titleTemplate })
      if (headTags) head._register(headTags)
      result = renderToString(component, p, idPrefix ? { idPrefix } : {})
      headHtml = renderHead(head)
    } finally { collected = _endServerData(); if (ppr) _setPPR(null) }
    return { result, collected, headHtml }
  }
  // server components (1.14): each pass starts the loaders it meets; the next draws what they brought
  const loaded = new Map()
  const run = (data) => resolveServerComponents(() => pass(data), { ctx, cache: loaded, ns })
  let { result: first, islands } = await run({})
  let { result, collected, headHtml } = first
  let serverData = {}
  if (collected?.pending.length) {
    serverData = {}
    await Promise.all(collected.pending.map(async ({ key, fetcher }) => { serverData[key] = typeof fetcher === 'function' ? await fetcher(ctx) : undefined }))
    const again = await run(serverData)
    ;({ result, headHtml } = again.result)
    islands = again.islands
  }
  let state = Object.keys(serverData).length ? { ...result.state, [SERVER_DATA_KEY]: serverData } : result.state
  if (Object.keys(islands).length) state = { ...state, __islands: islands }
  return { html: result.html, state, serverData, islands, head: headHtml, aiContracts: result.aiContracts }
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
    o.nonce ? `<meta property="csp-nonce"${nonce}>` : '',     // what the runtime gives a <style> it must make (1.15)
    ...[].concat(o.stylesheets ?? []).map((href) => `<link rel="stylesheet" href="${escapeAttr(href)}">`),
    o.styles ? `<style${nonce}>${o.styles}</style>` : '',
    ...scripts.map((src) => `<link rel="modulepreload" href="${escapeAttr(src)}">`),
    o.fillScript ? `<script src="${escapeAttr(o.fillScript)}" async${nonce}></script>` : '',
    o.head ?? '',
  ].filter(Boolean).join('\n')
  if (!rendered) return { start }
  const h = rendered.head ?? {}
  const hasState = rendered.state && Object.keys(rendered.state).length
  // as JSON (`dataScript: 'json'`, and always in a prerendered shell): no script that runs inline, so no nonce
  const stateScript = !hasState ? '' : o.dataScript === 'json'
    ? `<script type="application/json" id="__CLARITY_DATA__">${safeJSONForScript(rendered.state)}</script>`
    : `<script${nonce}>window.__CLARITY_DATA__=${safeJSONForScript(rendered.state)};</script>`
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

// ─── Partial prerendering (1.14) ─────────────────────────────────────────────

/** What a shell's nonce is until a request gives it its own. */
export const NONCE_PLACEHOLDER = '__CLARITY_NONCE__'

/** The ids of the holes (`<defer>`) in a prerendered shell, in the order they stand. */
export function shellHoles(shell) {
  return [...String(shell).matchAll(/<!--ppr:([^>]*?)-->/g)].map((m) => m[1])
}

/**
 * Answer with a prerendered shell at once, then with the contents of its holes as the page renders them
 * for this request — one response. The contents arrive as `<template data-clarity-fill>`, the data they
 * add as `<script type="application/json" data-clarity-fill-data>`; /_clarity/fill.js (loaded by the
 * shell) and hydrateRoot() put them in place. If the render fails the holes keep their fallbacks.
 * @param {object} options  what renderPage() takes, and `shell`: the HTML prerender() made for this path
 * @returns {{ status, headers: Headers, body: ReadableStream<Uint8Array> }}
 */
export function streamPPR(options = {}) {
  const ctx = options.ctx?.response ? options.ctx : createContext({ url: options.url ?? '/', ...options.ctx })
  const enc = new TextEncoder()
  const nonce = options.nonce ? escapeAttr(options.nonce) : null
  let shell = String(options.shell ?? '')
  shell = nonce ? shell.split(`nonce="${NONCE_PLACEHOLDER}"`).join(`nonce="${nonce}"`) : shell.split(` nonce="${NONCE_PLACEHOLDER}"`).join('')
  const cut = shell.lastIndexOf('</body>')
  const first = cut >= 0 ? shell.slice(0, cut) : shell
  const last = cut >= 0 ? shell.slice(cut) : ''
  const holes = shellHoles(shell)
  const body = new ReadableStream({
    async start(controller) {
      controller.enqueue(enc.encode(first))
      try {
        const rendered = await renderApp({ ...options, ctx, url: options.url ?? ctx.url, ppr: 'fill', ns: 'p-' })
        const html = rendered.html
        let out = ''
        for (const id of holes) {
          const open = `<!--ppr:${id}-->`, close = `<!--/ppr:${id}-->`
          const a = html.indexOf(open), b = a < 0 ? -1 : html.indexOf(close, a + open.length)
          if (a < 0 || b < 0) continue
          out += `<template data-clarity-fill="${escapeAttr(id)}">${html.slice(a + open.length, b)}</template>\n`
        }
        const data = {}
        if (rendered.islands && Object.keys(rendered.islands).length) data.__islands = rendered.islands
        if (rendered.serverData && Object.keys(rendered.serverData).length) data[SERVER_DATA_KEY] = rendered.serverData
        out += `<script type="application/json" data-clarity-fill-data>${safeJSONForScript(data)}</script>\n`
        controller.enqueue(enc.encode(out))
      } catch (err) {
        if (!(err instanceof ServerResponse)) options.onError?.(err)
      }
      controller.enqueue(enc.encode(last))
      controller.close()
    },
  })
  const headers = new Headers(ctx.response.headers)
  if (!headers.has('content-type')) headers.set('content-type', 'text/html; charset=utf-8')
  return { status: ctx.response.status, headers, body }
}
