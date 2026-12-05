# @clarity-js/ssr

A server for [Clarity.js](https://clarity-js.com) apps, on the core's `renderToString`. One handler in the Web
standard — `(Request) => Promise<Response>` — that:

- renders pages with everything they ask the server for: a route's `loader`, `useServerData()` fetches,
  `useHead()` tags, the router's path, and the state the client hydrates from;
- answers API routes (`GET`, `POST`, … exported from a route module) and server actions;
- redirects, refuses or 404s when a loader says so (`throw redirect('/login')`);
- streams when you ask: the head's fixed part leaves at once, the page follows when its data is ready;
- runs as is on Bun, Deno, Cloudflare Workers, Vercel/Netlify edge and Hono, and on Node, Express and Fastify
  through small adapters;
- prerenders pages to files with the same code, so a static page is exactly the page the server sends.

No dependencies.

```sh
npm install @clarity-js/ssr
```

## Routes

A route module may export a page component (`default`), a `loader`, `head` tags, and HTTP handlers. A module
with handlers and no component is an API route.

```js
// pages/blog/[slug].js
import { notFound, redirect } from '@clarity-js/ssr'
export { default } from './Post.clarity'

export async function loader(ctx) {          // ctx: params, query, cookies, request, locals, setStatus, setHeader
  if (ctx.params.slug === 'old') throw redirect('/blog/new', 301)
  const post = await ctx.locals.db.posts.find(ctx.params.slug)
  if (!post) throw notFound()
  ctx.setHeader('cache-control', 'max-age=60')
  return post                                // the page gets it as `data`
}
export const head = ({ data }) => ({ title: data.title, meta: [{ name: 'description', content: data.summary }] })

export async function POST(request, ctx) {   // a form posted to the page
  await ctx.locals.db.comments.add(ctx.params.slug, await request.formData())
  throw redirect(ctx.url, 303)
}
```

```js
// pages/api/posts.js — JSON in, JSON out
export const GET = (request, ctx) => ctx.locals.db.posts.list({ page: Number(ctx.query.page ?? 1) })
```

## The handler

```js
import { createHandler } from '@clarity-js/ssr'
import { routes } from 'virtual:clarity-pages'      // the Vite plugin's route table, or scanRoutes(), or your own
import NotFound from './NotFound.clarity'
import ErrorPage from './Error.clarity'
import * as actions from './actions.js'

export const handler = createHandler({
  routes,
  notFound: NotFound,                               // ({ path })
  error: ErrorPage,                                 // ({ error }) — the error's text only outside production
  actions,                                          // defineServerAction() exports, at POST /_clarity/actions/:name
  locals: async (request) => ({ db, user: await session(request) }),
  stream: false,
  document: {
    title: 'Shop', titleTemplate: '%s · Shop', lang: 'en',
    stylesheets: ['/assets/app.css'], clientScript: '/assets/app.js',
    nonce: (request) => crypto.randomUUID(),        // for a Content-Security-Policy
  },
})
```

An app that routes itself with `<Router>`/`<Route>` passes `app: App` instead of `routes`; the router sees the
request's path.

## Where it runs

```js
// Bun, Deno, Cloudflare Workers, Hono
export default { fetch: handler }
Deno.serve(handler)
app.all('*', (c) => handler(c.req.raw))            // Hono

// Node
import { serve, toNodeHandler } from '@clarity-js/ssr/node'
serve(handler, { port: 3000 })
http.createServer(toNodeHandler(handler))

// Express — paths the app does not know go on to the next middleware
import clarity from '@clarity-js/ssr/express'
app.use(express.static('dist/client'))
app.use(clarity({ routes, document: { clientScript: '/assets/app.js' } }))

// Fastify — a catch-all route next to yours
import clarity from '@clarity-js/ssr/fastify'
await app.register(clarity, { routes })
```

## Prerender

```js
import { scanRoutes, prerender, staticPaths } from '@clarity-js/ssr/node'
const routes = await scanRoutes('dist/server/pages')
const handler = createHandler({ routes, document: { clientScript: '/assets/app.js' } })
const { written, failed } = await prerender({ handler, paths: [...staticPaths(routes), '/blog/hello'], outDir: 'dist/client' })
```

`/` becomes `index.html`, `/about` becomes `about/index.html`, `/feed.xml` stays `feed.xml`.

## Server components and islands

A page with `server component`s (Clarity 1.14) is rendered in passes until every loader is done; the islands
they use are listed in the page's data. `GET /_clarity/server?c=<id>&p=<props JSON>` gives the browser a server
component it needs again (shown later by a client component, or with other props): its HTML and its islands.
The props come from the browser — treat them as a query string.

## The event line

`events` mounts Clarity's event line (Clarity 1.18) at `/_clarity/events`: events a page sends are checked there
before a handler sees them, and the server's own go down a stream.

```js
import './cart.js'                        // on(addToCart, …) of '@ozsarman/clarityjs/events-server'

export default createHandler({
  routes,
  events: {
    secret: process.env.LINE_SECRET,      // signs the line's cookie: the same on every start
    session: async (request) => {         // who is asking: { userId, roles }, or null
      const user = await userFromCookie(request)
      return user ? { userId: user.id, roles: user.roles } : null
    },
  },
})
```

`events: true` mounts the app's own line as it is; a line made with `createEventLine()` is mounted as given.
On Node the sender's address is the socket's; behind a proxy pass `address: (request) => …` and, when the
proxy changes the request's address, `origins: ['https://your.site']`. What the line knows of a connection is
kept in the process's memory. See [the event line](https://clarity-js.com/docs/events).

## Partial prerendering

`<defer>` marks what depends on the request. Prerender the pages as shells, then let the handler answer with
the shell at once and fill its holes in the same response:

```js
import { prerender, pprShells } from '@clarity-js/ssr/node'
await prerender({ handler, paths: ['/', '/shop'], outDir: 'dist/client', ppr: true })   // shells → dist/client/_ppr
const server = createHandler({ routes, ppr: pprShells('dist/client/_ppr') })
```

The fills arrive as `<template data-clarity-fill>` and the data they add as JSON; `/_clarity/fill.js` (which
the shell loads) and `hydrateRoot()` put them in place. No script runs inline, and each request gets its own
nonce in the shell.

## Build for a platform

```sh
npx clarity build --adapter node | static | vercel | netlify | cloudflare
```

`src/server.js` (or `--server`) exports the handler, and may export `routes`, `prerender` (paths) and
`ppr = true`. The build uses the project's Vite and writes the browser's files, the prerendered pages and
shells, and the server for the platform (`@clarity-js/ssr/build` does the same from a script:
`build({ adapter, root })`). On Node, `withStatic(handler, 'dist/client')` serves the files first.

## Lower level

`renderPage({ component, props, url, ctx, ...document })` gives `{ status, headers, html, state }`;
`streamPage(...)` gives `{ status, headers, body }` with a `ReadableStream`. Concurrent requests never see each
other's head tags or data: each render pass reads its head in the same synchronous step.

Streaming has one trade-off: once the start of the document has left, the status is sent. A redirect thrown
later becomes a meta refresh and `location.replace()`, and an error becomes an error body.

## License

MIT
