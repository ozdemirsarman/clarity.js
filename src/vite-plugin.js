/**
 * Clarity.js Vite Plugin — with Stateful HMR + Route-level Code Splitting
 *
 * Integrates .clarity files into Vite. On file change:
 *   1. Recompiles the .clarity file
 *   2. Uses Vite's HMR API to hot-swap the module
 *   3. Re-mounts components PRESERVING their signal state
 *
 * Stateful HMR strategy:
 *   - Before hot swap: snapshot all signal values from mounted components
 *   - After swap: re-mount with the snapshot values as initial state
 *   - This means state survives code changes — only the template/logic updates
 *
 * Route-level code splitting (opt-in via codeSplitting: true):
 *   - Files in pages/ are automatically placed in separate Rollup chunks
 *   - Each route chunk is named route-<slug>.js for human-readable filenames
 *   - A route manifest (clarity-route-manifest.json) is emitted to disk
 *   - <link rel="modulepreload"> tags are injected for the current route chunk
 *   - Link hover → prefetch via import() before the user even clicks
 *
 * Usage in vite.config.js:
 *   import clarityPlugin from '@ozsarman/clarityjs/vite'
 *   export default { plugins: [clarityPlugin({ codeSplitting: true, pagesDir: 'pages' })] }
 *
 * Author: Özdemir Şarman
 */

import { transformComponent, pagesModule, pageFiles, shaderModule, markedShaders, VIRTUAL_PAGES_ID, SHADER_FILE } from './bundler.js';
import { resolve, relative } from 'node:path';
import { existsSync } from 'node:fs';

// ─── virtual:clarity-pages ─────────────────────────────────────────────
const RESOLVED_VIRTUAL_PAGES   = '\0' + VIRTUAL_PAGES_ID;

// What index.html gets (1.11): nothing runs and nothing is fetched unless the browser has WebMCP.
const WEBMCP_LOADER = `if (document.modelContext || navigator.modelContext) import('@ozsarman/clarityjs/webmcp').then((m) => m.autoWebMCP());`;

// ─── HMR client code (appended to every compiled .clarity module) ─────────────
// This runs in the browser and wires up Vite's HMR callbacks.
const CSS_QUERY = '?clarity-style&lang.css';

const HMR_CLIENT_RUNTIME = (runtimePath) => `
// ── Clarity Stateful HMR ────────────────────────────────────────────────────
// The runtime's mount() tells globalThis.__clarity_hmr__ about every root it mounts. When this
// file is edited: a root made from one of its components is unmounted and mounted again from
// the new code, and every component in it gets back the state its predecessor had (matched by
// component name, in document order). If this file holds no root (it is a child), the update
// is passed on to whoever imports it, up to the root's own file.
import { mount as __clarity_mount, batch as __clarity_batch } from ${JSON.stringify(runtimePath)};
if (import.meta.hot) {
  const hmr = (globalThis.__clarity_hmr__ ??= { roots: new Set() });
  const before = import(/* @vite-ignore */ import.meta.url);
  const instances = (container) => {
    const out = [], walk = document.createTreeWalker(container, 1);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.__clarity_state__) out.push(n.__clarity_state__);
    return out;
  };
  import.meta.hot.accept((next) => {
    if (!next) return;
    before.then((old) => {
      const names = [];
      for (const root of [...hmr.roots]) {
        const name = Object.keys(old).find((k) => old[k] === root.ComponentFn);
        if (!name || typeof next[name] !== 'function' || !root.container.isConnected) continue;
        const was = instances(root.container);
        hmr.roots.delete(root);
        try { root.unmount(); } catch (e) { console.error(e); }
        __clarity_mount(next[name], root.container, root.props);
        __clarity_batch(() => {
          for (const now of instances(root.container)) {
            const i = was.findIndex((w) => w.component === now.component);
            if (i < 0) continue;
            const [prev] = was.splice(i, 1);
            for (const k in now.state) if (prev.state[k]) { try { now.state[k].set(prev.state[k].peek()); } catch (e) { /* keeps its new start */ } }
          }
        });
        names.push(name);
      }
      if (names.length) console.log('[Clarity HMR] ' + names.join(', ') + ' updated (state kept)');
      else import.meta.hot.invalidate();
    });
  });
}
// ────────────────────────────────────────────────────────────────────────────
`;

// ─── Shaders that change while the page runs (appended to shader modules in dev) ──
// A .glsl / .vert / .frag file, or a JS module that marks its shaders with /* glsl */, accepts
// its own updates: the old and the new exports go to @clarity-js/gl/hot, which swaps the texts
// in every living material. If something other than shader text changed, the update is passed
// on and handled as any other (the component is swapped).
const SHADER_MARK = /\/\*\s*glsl\s*\*\//;
const SHADER_HMR = (id, hotPath) => `
// ── Clarity: shaders that change while the page runs ─────────────────────────
import { hotShaders as __clarity_hot } from ${JSON.stringify(hotPath)};
if (import.meta.hot) {
  const __clarity_before = import(/* @vite-ignore */ import.meta.url);
  import.meta.hot.accept((next) => {
    if (next) __clarity_before.then((before) => { if (!__clarity_hot(${JSON.stringify(id)}, before, next)) import.meta.hot.invalidate(); });
  });
}
`;

// ─── Where a shader is written (appended to shader modules in dev) ────────────────
// The page keeps, for every shader file and every marked text, the file and the line it starts
// on. A tool that hears "line 14 of this fragment shader" from the GPU can then say which file
// and which line of it that is (clarity gpu-check). Dev only: a build carries none of it.
const SHADER_ORIGIN = (file, parts) => (parts.length ? `
// ── Clarity: where these shaders are written ─────────────────────────────────
(globalThis.__clarityShaderSources ??= []).push({ file: ${JSON.stringify(file)}, parts: ${JSON.stringify(parts)} });
` : '');

// ─── Plugin ───────────────────────────────────────────────────────────────────
/**
 * @param {object} opts
 * @param {string}  opts.runtimePath   — what the compiled JS imports from (default: '@ozsarman/clarityjs/runtime')
 * @param {string}  opts.routerPath    — what the compiled JS imports router from (default: '@ozsarman/clarityjs/router')
 * @param {boolean} opts.sourceMap     — emit source maps (default: follows Vite mode)
 * @param {boolean} opts.types         — emit .d.ts on build (default: false)
 * @param {object|false} opts.typescript — read components as TypeScript with this `typescript` module, or `false` for JavaScript
 *                                       (default: by the project — TypeScript where there is a tsconfig.json and `typescript` is installed)
 * @param {boolean} opts.hmr           — enable stateful HMR (default: true)
 * @param {boolean} opts.shaders       — import .glsl/.vert/.frag files as text, and in dev swap an edited shader
 *                                       into the running scene without reloading it (default: true)
 * @param {string}  opts.glHotPath     — where the dev-only shader swapper lives (default: '@clarity-js/gl/hot')
 * @param {boolean} opts.verbose       — log compile times (default: false)
 * @param {boolean} opts.codeSplitting — split pages/ into separate route chunks (default: false)
 * @param {string}  opts.pagesDir      — relative path to pages directory (default: 'pages')
 * @param {boolean} opts.partNames     — an export build: every element of a component carries its part name, its place in
 *                                       the markup (data-part="as/foot/console/drive"), for tools that carry the page to
 *                                       another engine (src/part-names.js). Off by default: an ordinary build is unchanged
 * @param {boolean} opts.webmcp        — where the browser has WebMCP, offer the page's AI contracts to its agent as
 *                                       tools (default: true). A few bytes in index.html; the bridge is a chunk of
 *                                       its own, fetched only by such a browser (1.11)
 */
export default function clarityPlugin(opts = {}) {
  const {
    runtimePath   = '@ozsarman/clarityjs/runtime',
    routerPath    = '@ozsarman/clarityjs/router',
    pagesRouterPath = '@ozsarman/clarityjs/pages-router',
    types         = false,
    typescript,
    hmr           = true,
    shaders       = true,
    glHotPath     = '@clarity-js/gl/hot',
    verbose       = false,
    codeSplitting = false,
    scanPages     = false,
    pagesDir      = 'pages',
    webmcp        = true,
    trace         = true,
    partNames     = false,
  } = opts;

  // Will be set in configResolved
  let _root     = process.cwd();
  let _isDev    = true;  // `vite` (serve) vs `vite build` — from configResolved
  let _server   = null;
  // Extracted <style> CSS per .clarity file, served as a virtual CSS module
  // (`<file>?clarity-style&lang.css`) so Vite handles HMR in dev and CSS
  // extraction/minification in production.
  const _cssById = new Map();
  let _pagesAbs = '';
  let _ws       = null; // Vite WebSocket server (set in configureServer)
  let _hasGlHot = null; // can this project resolve @clarity-js/gl/hot? (asked once)
  // Map from absolute page file path → chunk name (e.g. 'route-about')
  const _routeChunks = new Map();

  return {
    name: '@ozsarman/clarityjs',
    enforce: 'pre', // run before other transforms

    // ── Config: inject manualChunks for pages/ ────────────────────────────────
    config(config, { command }) {
      if (!codeSplitting || command !== 'build') return;

      const root    = config.root ?? process.cwd();
      const pgDir   = resolve(root, pagesDir);
      if (!existsSync(pgDir)) return;

      // Pre-scan pages directory to build chunk map
      for (const file of pageFiles(pgDir)) {
        const rel       = relative(pgDir, file).replace(/\\/g, '/').replace(/\.(js|mjs|clarity)$/, '');
        const chunkName = 'route-' + rel.replace(/\//g, '-').replace(/[\[\]]/g, '').replace(/^-+|-+$/g, '') || 'route-index';
        _routeChunks.set(file, chunkName);
      }

      // Inject manualChunks — merges with any user-provided value
      config.build ??= {};
      config.build.rollupOptions ??= {};
      config.build.rollupOptions.output ??= {};

      const userManual = config.build.rollupOptions.output.manualChunks;
      config.build.rollupOptions.output.manualChunks = (id) => {
        // Respect user override first
        if (typeof userManual === 'function') {
          const u = userManual(id);
          if (u) return u;
        }
        // Our route chunks
        const chunkName = _routeChunks.get(id);
        if (chunkName) return chunkName;
        return null;
      };
    },

    // ── WebMCP: the page's AI contracts as the browser agent's tools, where there is one ──
    // ('pre': before Vite reads the page's scripts, so the line is bundled like the page's own and its
    // import becomes a chunk of its own)
    transformIndexHtml: {
      order: 'pre',
      handler() {
        if (!webmcp) return;
        return [{ tag: 'script', attrs: { type: 'module' }, injectTo: 'head', children: WEBMCP_LOADER }];
      },
    },

    // ── ConfigResolved: capture final root ───────────────────────────────────
    configResolved(config) {
      _root     = config.root;
      _pagesAbs = resolve(_root, pagesDir);
      // `this.environment` does not exist in Vite ≤5 plugin hooks — derive the
      // mode from the resolved config instead (B36).
      _isDev = config.command === 'serve' && config.isProduction !== true;
    },

    // ── ConfigureServer: capture WS + watch pages/ for add/remove ────────────
    configureServer(server) {
      _ws = server.ws;
      _server = server;
      if (!scanPages) return;

      // When a page file is added or removed, the route table changes, so the
      // virtual module must be regenerated. Editing a page's contents is handled
      // by normal .clarity HMR and does not need invalidation here.
      const invalidatePages = (file) => {
        if (!file.startsWith(_pagesAbs)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_PAGES);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: 'full-reload', path: '*' });
          if (verbose) console.log('[clarity] pages changed → route table reloaded');
        }
      };
      server.watcher.on('add',    invalidatePages);
      server.watcher.on('unlink', invalidatePages);
      server.watcher.on('addDir', invalidatePages);
      server.watcher.on('unlinkDir', invalidatePages);
    },

    // ── Resolve + load the virtual pages module ──────────────────────────────
    resolveId(id) {
      if (scanPages && id === VIRTUAL_PAGES_ID) return RESOLVED_VIRTUAL_PAGES;
      if (id.endsWith(CSS_QUERY)) return id;
      return null;
    },

    load(id) {
      if (id.endsWith(CSS_QUERY)) return _cssById.get(id.slice(0, -CSS_QUERY.length)) ?? '';
      if (scanPages && id === RESOLVED_VIRTUAL_PAGES) {
        return pagesModule(_pagesAbs, pagesRouterPath);
      }
      return null;
    },

    // ── Transform .clarity files ──────────────────────────────────────────────
    transform(rawSource, id, transformOptions) {
      if (shaders && !id.endsWith('.clarity')) {
        const file = id.split('?')[0];
        const isFile = SHADER_FILE.test(file);
        const isModule = !isFile && _isDev && /\.[mc]?[jt]s$/.test(file) && !file.includes('/node_modules/') && SHADER_MARK.test(rawSource);
        if (!isFile && !isModule) return null;
        const out = (footer) => (isFile ? { code: shaderModule(rawSource) + footer, map: null } : footer ? { code: rawSource + footer, map: null } : null);
        if (!_isDev) return out('');
        // what dev adds is for @clarity-js/gl, and only where this project can find it (a page with shaders but without the package is left alone):
        // where each shader is written, for tools that report a line, and, with hmr, the swapper
        const found = _hasGlHot ?? Promise.resolve(this.resolve?.(glHotPath, id)).then((r) => (_hasGlHot = !!r), () => (_hasGlHot = false));
        return Promise.resolve(found).then((yes) => out(yes ? SHADER_ORIGIN(file, isFile ? [[rawSource, 1]] : markedShaders(rawSource)) + (hmr ? SHADER_HMR(file, glHotPath) : '') : ''));
      }
      if (!id.endsWith('.clarity')) return null;

      const t0 = Date.now();

      const isDev = _isDev;

      // ── 1. The file → a module and its CSS (shared with the other bundlers: bundler.js) ──
      let made;
      try {
        made = transformComponent(rawSource, id, { runtimePath, routerPath, sourceMap: isDev, hmr: isDev && hmr, types, typescript, root: _root, serverComponents: transformOptions?.ssr ? 'server' : 'client', partNames });
      } catch (err) {
        // Broadcast rich error to the Clarity error overlay (dev only)
        if (_ws) {
          _ws.send({
            type: 'custom',
            event: 'clarity:error',
            data: {
              type:    'compiler',
              message: err.message,
              file:    id,
              line:    err.line,
              col:     err.col,
              frame:   err.frame ?? null,
              plugin:  '@ozsarman/clarityjs',
            },
          });
        }
        // Also surface as a Vite build error (shows in terminal + Vite overlay)
        this.error({
          message: err.message,
          id,
          loc: err.line ? { line: err.line, column: err.col ?? 0 } : undefined,
        });
        return null;
      }

      if (verbose) {
        console.log(`[clarity] compiled ${id.split('/').pop()} in ${Date.now() - t0}ms`);
      }

      let code = made.code;

      // ── 2. Its CSS → a virtual CSS module import. Vite injects it (with HMR) in
      //       dev and extracts it into the CSS bundle in production.
      if (made.css) {
        _cssById.set(id, made.css);
        // Invalidate the virtual CSS module so an edited <style> hot-reloads.
        const cssMod = _server?.moduleGraph?.getModuleById?.(id + CSS_QUERY);
        if (cssMod) _server.moduleGraph.invalidateModule(cssMod);
        code += `\nimport ${JSON.stringify(id + CSS_QUERY)};\n`;
      } else {
        _cssById.delete(id);
      }

      // In dev mode, append the HMR client runtime so Vite can hot-swap modules
      if (isDev && hmr) {
        code += HMR_CLIENT_RUNTIME(runtimePath);
      }
      // While developing, what Clarity does goes to the Performance panel's own "Clarity" tracks.
      if (isDev && trace) {
        code += `\nimport { tracePerformance as __clarity_trace } from ${JSON.stringify(runtimePath)};\nif (!globalThis.__clarity_traced__) { globalThis.__clarity_traced__ = true; __clarity_trace(); }\n`;
      }

      return {
        code,
        map:          made.map,
        _clarityDts:  made.dts,
      };
    },

    // ── Generate .d.ts + route manifest (build only) ─────────────────────────
    generateBundle(options, bundle) {
      // ── TypeScript declarations ─────────────────────────────────────────────
      if (types) {
        for (const [fileName, chunk] of Object.entries(bundle)) {
          if (chunk.type !== 'chunk' || !chunk.facadeModuleId?.endsWith('.clarity')) continue;
          const dts = chunk._clarityDts;
          if (dts) {
            this.emitFile({
              type:     'asset',
              fileName: fileName.replace(/\.js$/, '.d.ts'),
              source:   dts,
            });
          }
        }
      }

      // ── Route manifest for modulepreload + prefetch ─────────────────────────
      if (codeSplitting) {
        const manifest = {};
        for (const [fileName, chunk] of Object.entries(bundle)) {
          if (chunk.type !== 'chunk') continue;
          const facadeId = chunk.facadeModuleId ?? '';
          if (!facadeId) continue;

          const chunkName = _routeChunks.get(facadeId);
          if (!chunkName) continue;

          // Derive route path from chunkName: 'route-users-id' → '/users/:id'
          const routePath = '/' + chunkName
            .replace(/^route-/, '')
            .replace(/-/g, '/')
            .replace(/index$/, '')
            .replace(/\/+$/, '') || '/';

          manifest[routePath] = {
            chunk:   fileName,
            imports: chunk.imports ?? [],
          };
        }

        this.emitFile({
          type:     'asset',
          fileName: 'clarity-route-manifest.json',
          source:   JSON.stringify(manifest, null, 2),
        });
      }
    },
  };
}
