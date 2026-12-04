// `clarity build --adapter <name>`: an app built for where it will run, with the project's own Vite.
//
//   node        dist/client + dist/server/index.mjs        → node dist/server/index.mjs
//   static      dist/client, every page prerendered         → any static host
//   vercel      .vercel/output (Build Output API v3)        → vercel deploy --prebuilt
//   netlify     dist/client + .netlify/v1/functions         → netlify deploy (publish dist/client)
//   cloudflare  dist/client + dist/worker + dist/wrangler.json → wrangler deploy -c dist/wrangler.json
//
// The server entry (default src/server.js) exports the handler — `export default createHandler({ … })` —
// and may export `prerender` (paths, or a function that gives them), `routes` (their paths without
// parameters are prerendered too) and `ppr = true` (partial prerendering: pages with <defer> are prerendered
// as shells, put in the server's bundle, and filled per request).

import { createRequire } from 'node:module'
import { existsSync, realpathSync } from 'node:fs'
import { mkdir, writeFile, rm, cp, readFile } from 'node:fs/promises'
import { join, resolve, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { prerender as prerenderPages, staticPaths } from './node.js'
import { setClientAssets } from './handler.js'

export const ADAPTERS = ['node', 'static', 'vercel', 'netlify', 'cloudflare']
const EDGE = new Set(['cloudflare'])
const BUNDLED = new Set(['vercel', 'netlify', 'cloudflare'])     // the function folder has no node_modules

const posix = (p) => p.split('\\').join('/')

async function viteOf(root) {
  let pkgFile
  try { pkgFile = createRequire(join(root, 'package.json')).resolve('vite/package.json') } catch {
    throw new Error('`clarity build --adapter` builds with the project\'s Vite: run `npm install -D vite` in ' + root)
  }
  // its ES module entry (the CommonJS one is deprecated)
  const pkg = JSON.parse(await readFile(pkgFile, 'utf8'))
  let e = pkg.exports?.['.'] ?? pkg.module ?? pkg.main
  while (e && typeof e === 'object') e = e.import ?? e.default ?? e.node
  const mod = await import(pathToFileURL(join(pkgFile, '..', e ?? 'index.js')).href)
  return mod.build ? mod : mod.default
}

/** The source of the module each adapter runs: the server entry, the shells, and the platform's glue. */
export function adapterEntry(adapter, { entry, shells = null, clientDir = '../client', assets = null, named = false }) {
  const lines = [named ? `import { handler } from ${JSON.stringify(entry)}` : `import handler from ${JSON.stringify(entry)}`]
  const withAssets = assets && (assets.scripts.length || assets.stylesheets.length)
  const withShells = shells && Object.keys(shells).length
  if (withAssets || withShells) lines.push(`import { ${[withAssets && 'setClientAssets', withShells && 'setShells'].filter(Boolean).join(', ')} } from '@clarity-js/ssr'`)
  if (withAssets) lines.push(`setClientAssets(${JSON.stringify(assets)})`)
  if (withShells) lines.push(`setShells(${JSON.stringify(shells)})`)
  if (adapter === 'node') {
    lines.push(
      `import { serve, withStatic } from '@clarity-js/ssr/node'`,
      `import { fileURLToPath } from 'node:url'`,
      `const client = fileURLToPath(new URL(${JSON.stringify(clientDir.endsWith('/') ? clientDir : clientDir + '/')}, import.meta.url))`,
      `export const fetch = withStatic(handler, client)`,
      `if (process.env.CLARITY_NO_LISTEN !== '1') serve(fetch, { port: Number(process.env.PORT) || 3000, hostname: process.env.HOST, trustProxy: process.env.TRUST_PROXY === '1' })`,
    )
  } else if (adapter === 'vercel') {
    lines.push(`import { toNodeHandler } from '@clarity-js/ssr/node'`, `export default toNodeHandler(handler, { trustProxy: true })`)
  } else if (adapter === 'netlify') {
    lines.push(`export default (request, context) => handler(request, context)`, `export const config = { path: '/*', preferStatic: true }`)
  } else if (adapter === 'cloudflare') {
    lines.push(`export default { fetch: (request, env, ctx) => handler(request, { env, ctx }) }`)
  } else throw new Error(`no adapter ${adapter}`)
  return lines.join('\n') + '\n'
}

/**
 * Build the app for a platform.
 * @param {{ adapter: string, root?: string, server?: string, out?: string, log?: (line: string) => void, mode?: string }} options
 * @returns {Promise<{ adapter: string, client: string, written: string[], shells: string[], output: string[], next: string }>}
 */
export async function build({ adapter, root = process.cwd(), server = 'src/server.js', out = 'dist', log = () => {}, mode = 'production' } = {}) {
  if (!ADAPTERS.includes(adapter)) throw new Error(`--adapter is one of ${ADAPTERS.join(', ')} (got ${adapter ?? 'nothing'})`)
  // the real path: Vite resolves index.html through links (/tmp → /private/tmp on a Mac) and must find it under root
  root = realpathSync(resolve(root))
  const outDir = resolve(root, out)
  const entry = resolve(root, server)
  if (!existsSync(entry)) throw new Error(`no server entry at ${posix(relative(root, entry) || entry)}: write one that exports the handler (export default createHandler({ … })), or name it with --server`)
  const vite = await viteOf(root)
  const client = join(outDir, 'client')
  const quiet = { logLevel: 'warn', mode }
  // a component's module imports the runtime's usual names whether it uses them or not: not worth a warning
  const onwarn = (w, warn) => { if (w.code !== 'UNUSED_EXTERNAL_IMPORT') warn(w) }

  // 1. the browser's files
  log('client → ' + posix(relative(root, client)))
  await vite.build({ ...quiet, root, build: { outDir: client, emptyOutDir: true, manifest: true } })

  // the browser's entry, from Vite's manifest: what every page loads (unless the document names its own)
  let assets = { scripts: [], stylesheets: [] }
  try {
    const manifest = JSON.parse(await readFile(join(client, '.vite', 'manifest.json'), 'utf8'))
    for (const chunk of Object.values(manifest)) {
      if (!chunk.isEntry) continue
      if (/\.m?js$/.test(chunk.file)) assets.scripts.push('/' + chunk.file)
      for (const css of chunk.css ?? []) assets.stylesheets.push('/' + css)
    }
  } catch { /* no manifest */ }
  await rm(join(client, '.vite'), { recursive: true, force: true })      // read; not for the public
  // the HTML page Vite made is the browser's way in for a client-only app; here the server renders the pages
  if (adapter !== 'static') await rm(join(client, 'index.html'), { force: true })
  setClientAssets(assets)

  // 2. the server entry, to prerender with
  const pre = join(outDir, '.prerender')
  log('server entry → prerender')
  // (Clarity and its server stay outside the bundle, so the build and the entry share one runtime)
  const shared = { external: ['@ozsarman/clarityjs', '@clarity-js/ssr'] }
  await vite.build({ ...quiet, root, ssr: shared, build: { ssr: entry, outDir: pre, emptyOutDir: true, rollupOptions: { onwarn, output: { entryFileNames: 'entry.mjs' } } } })
  const app = await import(pathToFileURL(join(pre, 'entry.mjs')).href + '?t=' + Date.now())
  const handler = app.default ?? app.handler
  if (typeof handler !== 'function') throw new Error('the server entry exports no handler: export default createHandler({ … })')
  const listed = typeof app.prerender === 'function' ? await app.prerender() : app.prerender ?? []
  const paths = [...new Set([...listed, ...(Array.isArray(app.routes) ? staticPaths(app.routes) : [])])]
  const ppr = !!app.ppr && adapter !== 'static'
  if (app.ppr && adapter === 'static') log('ppr: a static host cannot fill holes per request — its pages are prerendered whole')
  if (adapter === 'static' && !paths.length) throw new Error('the static adapter writes the pages the entry names: export const prerender = [\'/\', \'/about\'] (or export routes)')

  // 3. prerender (shells too, with ppr)
  let written = [], shellFiles = [], shells = null
  if (paths.length) {
    const pprDir = join(outDir, '.ppr')
    const res = await prerenderPages({ handler, paths, outDir: client, ppr, pprDir })
    for (const f of res.failed) log(`prerender ${f.path}: ${f.status ?? f.error?.message ?? f.error}`)
    written = res.written
    shellFiles = res.shells
    if (res.shells.length) {
      const manifest = JSON.parse(await readFile(join(pprDir, 'manifest.json'), 'utf8'))
      shells = {}
      for (const [path, file] of Object.entries(manifest)) shells[path] = await readFile(join(pprDir, file), 'utf8')
    }
    await rm(pprDir, { recursive: true, force: true })
    log(`prerendered ${written.length} page(s)${shellFiles.length ? `, ${shellFiles.length} shell(s)` : ''}`)
  }
  await rm(pre, { recursive: true, force: true })

  // 4. what the platform runs
  const output = []
  let next = ''
  if (adapter === 'static') {
    next = `upload ${posix(relative(root, client))} to any static host`
  } else {
    const glue = join(outDir, '.adapter')
    await mkdir(glue, { recursive: true })
    const where = {
      node: { dir: join(outDir, 'server'), file: 'index.mjs', clientDir: posix(relative(join(outDir, 'server'), client)) },
      vercel: { dir: join(root, '.vercel/output/functions/index.func'), file: 'index.mjs' },
      netlify: { dir: join(root, '.netlify/v1/functions'), file: 'clarity-ssr.mjs' },
      cloudflare: { dir: join(outDir, 'worker'), file: 'index.js' },
    }[adapter]
    const src = join(glue, 'entry.mjs')
    await writeFile(src, adapterEntry(adapter, { entry: posix(relative(glue, entry)).replace(/^(?!\.)/, './'), shells, clientDir: where.clientDir, assets, named: typeof app.default !== 'function' }))
    if (adapter !== 'netlify') await rm(where.dir, { recursive: true, force: true })
    await vite.build({
      ...quiet, root,
      build: { ssr: src, outDir: where.dir, emptyOutDir: adapter !== 'netlify', target: 'es2022', rollupOptions: { onwarn, output: { entryFileNames: where.file, inlineDynamicImports: BUNDLED.has(adapter) } } },
      ssr: BUNDLED.has(adapter) ? { noExternal: true, target: EDGE.has(adapter) ? 'webworker' : 'node' } : shared,
      resolve: EDGE.has(adapter) ? { conditions: ['worker', 'browser', 'import', 'module', 'default'] } : undefined,
    })
    await rm(glue, { recursive: true, force: true })
    output.push(join(where.dir, where.file))

    if (adapter === 'node') {
      next = `node ${posix(relative(root, join(where.dir, where.file)))}`
    } else if (adapter === 'vercel') {
      const base = join(root, '.vercel/output')
      await rm(join(base, 'static'), { recursive: true, force: true })
      await cp(client, join(base, 'static'), { recursive: true })
      await writeFile(join(where.dir, '.vc-config.json'), JSON.stringify({ runtime: 'nodejs22.x', handler: where.file, launcherType: 'Nodejs', supportsResponseStreaming: true }, null, 2) + '\n')
      await writeFile(join(where.dir, 'package.json'), '{ "type": "module" }\n')
      await writeFile(join(base, 'config.json'), JSON.stringify({ version: 3, routes: [{ src: '^/assets/(.*)$', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, continue: true }, { handle: 'filesystem' }, { src: '/(.*)', dest: '/index' }] }, null, 2) + '\n')
      output.push(join(base, 'config.json'), join(base, 'static'))
      next = 'vercel deploy --prebuilt'
    } else if (adapter === 'netlify') {
      const cfg = join(root, '.netlify/v1/config.json')
      await writeFile(cfg, JSON.stringify({ headers: [{ for: '/assets/*', values: { 'cache-control': 'public, max-age=31536000, immutable' } }] }, null, 2) + '\n')
      output.push(cfg)
      next = `netlify deploy --dir ${posix(relative(root, client))} (the publish directory is ${posix(relative(root, client))})`
    } else if (adapter === 'cloudflare') {
      let name = 'clarity-app'
      try { name = (JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).name || name).replace(/^@[^/]+\//, '').replace(/[^a-z0-9-]/gi, '-').toLowerCase() } catch { /* no name */ }
      const today = new Date().toISOString().slice(0, 10)
      const wrangler = { name, main: posix(relative(outDir, join(where.dir, where.file))), compatibility_date: today, assets: { directory: posix(relative(outDir, client)), binding: 'ASSETS', html_handling: 'drop-trailing-slash' } }     // /about is about/index.html, with no redirect to /about/
      await writeFile(join(outDir, 'wrangler.json'), JSON.stringify(wrangler, null, 2) + '\n')
      await writeFile(join(client, '_headers'), '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n')
      output.push(join(outDir, 'wrangler.json'))
      next = `wrangler deploy -c ${posix(relative(root, join(outDir, 'wrangler.json')))}`
    }
  }
  setClientAssets(null)
  return { adapter, client, written, shells: shells ? Object.keys(shells) : [], output, next, assets }
}

