/**
 * @clarity-js/ssr — a server for a Clarity app, on the core's renderToString.
 *
 * One handler in the Web standard, (Request) => Promise<Response>, that renders pages (loaders,
 * useServerData(), useHead(), the router's path, the state for hydration), answers API routes and server
 * actions, streams when you ask, and redirects or 404s when a loader says so. It runs as is on Bun, Deno,
 * Cloudflare Workers and Hono; '@clarity-js/ssr/node' puts it on node:http, Express and Fastify, and prerenders
 * pages to files with the same code.
 *
 *   import { createHandler } from '@clarity-js/ssr'
 *   import { routes } from 'virtual:clarity-pages'
 *   export default { fetch: createHandler({ routes, document: { title: 'Shop', clientScript: '/assets/app.js' } }) }
 */
export { createHandler, toResponse, setShells, setClientAssets } from './handler.js'
export { renderPage, streamPage, streamPPR, shellHoles, NONCE_PLACEHOLDER, createContext, redirect, notFound, httpError, ServerResponse } from './render.js'
