// Written by scripts/gen-types.mjs from src/edge.js. Do not edit: edit the source and run the script.
/**
 * Clarity.js — Edge Runtime
 *
 * Cloudflare Workers, Deno Deploy, Vercel Edge, Bun ve her türlü
 * Web-standard Fetch API ortamında Clarity SSR + Server Actions çalıştırır.
 *
 * Node.js API'lerine (fs, path, stream, process) bağımlılık yoktur.
 * Yalnızca Web standardları kullanılır:
 *   Request, Response, URL, Headers, ReadableStream, TextEncoder, crypto
 *
 * ─── Kullanım (Cloudflare Workers) ──────────────────────────────────────────
 *
 *   import { createEdgeHandler }  from '@ozsarman/clarityjs/edge';
 *   import { renderToString }     from '@ozsarman/clarityjs/ssr';
 *   import App                    from './App.js';
 *
 *   export default createEdgeHandler({
 *     render: (req) => renderToString(App, { url: req.url }),
 *     actions: () => import('./actions/index.js'),
 *   });
 *
 * ─── Kullanım (Vercel Edge Function) ────────────────────────────────────────
 *
 *   import { adaptFetchHandler }  from '@ozsarman/clarityjs/edge';
 *   export const config = { runtime: 'edge' };
 *   export default adaptFetchHandler(myHandler);
 *
 * ─── Kullanım (Deno Deploy) ─────────────────────────────────────────────────
 *
 *   import { createEdgeHandler } from '@ozsarman/clarityjs/edge';
 *   Deno.serve(createEdgeHandler({ render, actions }).fetch);
 *
 * Author: Özdemir Şarman
 */
/**
 * Detects the current edge runtime environment.
 * @returns {'cloudflare' | 'deno' | 'bun' | 'vercel-edge' | 'workerd' | 'node' | 'unknown'}
 */
/** @typedef {Record<string, any>} EdgeRequest  A request as an edge runtime hands it on, with what these helpers add. */
/** @typedef {Record<string, any>} EdgeCache  A cache at the edge: what createEdgeCache() gives. */
export function detectEdgeRuntime(): "unknown" | "vercel-edge" | "deno" | "bun" | "cloudflare" | "node";
export function escapeHTML(s: any): string;
/**
 * Normalize any edge/fetch Request into a plain object Clarity SSR can consume.
 *
 * @param {Request} req
 * @returns {EdgeRequest}
 */
export function normalizeRequest(req: Request): EdgeRequest;
/**
 * Send an HTML response.
 *
 * @param {string}  html
 * @param {object}  [opts]
 * @param {number}  [opts.status=200]
 * @param {object}  [opts.headers]
 * @returns {Response}
 */
export function htmlResponse(html: string, { status, headers }?: {
    status?: number;
    headers?: object;
}): Response;
/**
 * Send a JSON response.
 *
 * @param {*}       data
 * @param {object}  [opts]
 * @param {number}  [opts.status=200]
 * @param {object}  [opts.headers]
 * @returns {Response}
 */
export function jsonResponse(data: any, { status, headers }?: {
    status?: number;
    headers?: object;
}): Response;
/**
 * Redirect response (301 / 302 / 307 / 308).
 *
 * @param {string} location
 * @param {number} [status=302]
 * @returns {Response}
 */
export function redirectResponse(location: string, status?: number): Response;
/**
 * Streaming HTML response using ReadableStream.
 * Useful for progressive SSR on edge runtimes that support streaming.
 *
 * @param {AsyncIterable<string> | ReadableStream} stream
 * @param {{ status?: number, headers?: Record<string, string> }} [opts]
 * @returns {Response}
 */
export function streamResponse(stream: AsyncIterable<string> | ReadableStream, { status, headers }?: {
    status?: number;
    headers?: Record<string, string>;
}): Response;
/**
 * Render a Clarity component to an HTML string without any Node.js APIs.
 *
 * Delegates to `renderToString` from ssr.js but wraps it in a try/catch
 * with edge-compatible error formatting.
 *
 * @param {Function}  ComponentFn   — compiled Clarity component
 * @param {object}    [props]
 * @param {object}    [opts]
 * @param {string}    [opts.title]
 * @param {string}    [opts.lang='en']
 * @param {string}    [opts.charset='UTF-8']
 * @param {string[]}  [opts.scripts]    — script URLs to inject
 * @param {string[]}  [opts.styles]     — stylesheet URLs to inject
 * @param {string}    [opts.headExtra]  — raw HTML injected in <head>
 * @param {string}    [opts.bodyAttr]   — extra attributes on <body>
 * @returns {{ html: string, state: object }}
 */
export function renderEdge(ComponentFn: Function, props?: object, opts?: {
    title?: string;
    lang?: string;
    charset?: string;
    scripts?: string[];
    styles?: string[];
    headExtra?: string;
    bodyAttr?: string;
}): {
    html: string;
    state: object;
};
/**
 * Create a fully self-contained edge fetch handler.
 *
 * Handles:
 *   - Server Actions  →  POST /_clarity/actions/:name
 *   - SSR pages       →  GET  any route
 *   - Static assets   →  GET  /assets/*, /public/* (pass-through to next handler)
 *
 * @param {object}    opts
 * @param {Function}  opts.render         — async (edgeReq) => { html, state } | Response
 * @param {Function}  [opts.actions]      — async () => actionModule (lazy import)
 * @param {Function}  [opts.middleware]   — async (edgeReq, next) => Response
 * @param {Function}  [opts.onError]      — (err, edgeReq) => Response
 * @param {string[]}  [opts.staticPaths]  — prefixes to skip (e.g. ['/assets'])
 * @param {object}    [opts.cors]         — CORS options
 * @param {boolean}   [opts.cors.enabled=false]
 * @param {string}    [opts.cors.origin='*']
 * @param {string[]}  [opts.cors.methods]
 * @returns {{ fetch: (req: Request, env?: any, ctx?: any) => Promise<Response> }}
 */
export function createEdgeHandler({ render, actions, middleware, onError, staticPaths, cors, }?: {
    render: Function;
    actions?: Function;
    middleware?: Function;
    onError?: Function;
    staticPaths?: string[];
    cors?: {
        enabled?: boolean;
        origin?: string;
        methods?: string[];
    };
}): {
    fetch: (req: Request, env?: any, ctx?: any) => Promise<Response>;
};
/**
 * Wrap any `(req: Request) => Response | Promise<Response>` function
 * for Vercel Edge Function deployment.
 *
 * @param {Function} handler
 * @param {object}   [config]   — Vercel edge config (runtime, regions, etc.)
 * @returns {{ default: Function, config: object }}
 */
export function adaptFetchHandler(handler: Function, config?: object): {
    default: Function;
    config: object;
};
/**
 * Edge-compatible in-memory cache (falls back to platform KV when available).
 * Works across Cloudflare Workers (caches API), Deno KV, Vercel Edge cache.
 *
 * @param {string} [namespace='clarity']
 * @returns {EdgeCache}
 */
export function createEdgeCache(namespace?: string): EdgeCache;
/**
 * Extract geolocation from edge request headers.
 * Reads Cloudflare, Vercel, and Fastly geo headers.
 *
 * @param {Request} req
 * @returns {{ country: string, city: string, region: string, timezone: string }}
 */
export function getGeo(req: Request): {
    country: string;
    city: string;
    region: string;
    timezone: string;
};
/**
 * Get an environment variable in any edge runtime.
 * Cloudflare: env object passed to fetch handler.
 * Deno: Deno.env.get()
 * Bun / Node: process.env
 *
 * @param {string}  key
 * @param {object}  [env]   — Cloudflare env object (from fetch handler 2nd arg)
 * @param {string}  [fallback]
 * @returns {string | undefined}
 */
export function getEnv(key: string, env?: object, fallback?: string): string | undefined;
/**
 * Generate a random ID using Web Crypto (available in all edge runtimes).
 * @param {number} [bytes=16]
 * @returns {string}  hex string
 */
export function randomId(bytes?: number): string;
/**
 * HMAC-SHA256 signature (Web Crypto — works on all edges).
 *
 * @param {string} secret
 * @param {string} message
 * @returns {Promise<string>}  hex digest
 */
export function hmacSign(secret: string, message: string): Promise<string>;
/** True when running in any Web-standard (non-Node) edge environment. */
export const isEdgeRuntime: boolean;
/**
 * A request as an edge runtime hands it on, with what these helpers add.
 */
export type EdgeRequest = Record<string, any>;
/**
 * A cache at the edge: what createEdgeCache() gives.
 */
export type EdgeCache = Record<string, any>;
