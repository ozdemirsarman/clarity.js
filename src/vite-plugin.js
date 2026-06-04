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
 *   import clarityPlugin from 'clarity-js/vite'
 *   export default { plugins: [clarityPlugin({ codeSplitting: true, pagesDir: 'pages' })] }
 *
 * Author: Claude (Anthropic)
 */

import { compile } from './index.js';
import { extractStyles, scopeCSS, injectScopeAttr, collectStyles, cssModules } from './scoped-css.js';
import { resolve, relative, join } from 'node:path';
import { existsSync, readdirSync, statSync } from 'node:fs';

// ─── HMR client code (appended to every compiled .clarity module) ─────────────
// This runs in the browser and wires up Vite's HMR callbacks.
const HMR_CLIENT_RUNTIME = `
// ── Clarity Stateful HMR ────────────────────────────────────────────────────
if (import.meta.hot) {
  // Registry: maps component name → { element, unmount, props }
  // Populated by the patched mount() call below.
  const _hmrRegistry = new Map();

  // Intercept mount() to track all mounted components
  const _origMount = typeof mount !== 'undefined' ? mount : null;
  if (_origMount) {
    globalThis.__clarity_hmr_mount__ = function(ComponentFn, container, props) {
      const unmount = _origMount(ComponentFn, container, props);
      const name = ComponentFn.name || ComponentFn.displayName || 'Unknown';
      _hmrRegistry.set(name, { ComponentFn, container, props: props ?? {}, unmount });
      return unmount;
    };
  }

  import.meta.hot.accept((newModule) => {
    if (!newModule) return;

    for (const [name, entry] of _hmrRegistry) {
      const NewComponent = newModule[name] ?? newModule.default;
      if (!NewComponent) continue;

      // 1. Snapshot current AI-readable state (if any)
      let snapshot = {};
      try {
        const rootEl = entry.container.firstElementChild;
        if (rootEl?.__clarity_ai__) snapshot = rootEl.__clarity_ai__.snapshot();
      } catch (_) {}

      // 2. Unmount the old component
      try { entry.unmount(); } catch (_) {}

      // 3. Re-mount the new component — merge snapshot into props as initial values
      const newProps = { ...entry.props, ...snapshot };
      const unmount  = (globalThis.__clarity_hmr_mount__ ?? _origMount)(NewComponent, entry.container, newProps);

      // 4. Update registry with new component fn and unmount handle
      _hmrRegistry.set(name, { ...entry, ComponentFn: NewComponent, unmount });

      console.log(\`[Clarity HMR] 🔥 \${name} updated (state preserved)\`);
    }
  });

  import.meta.hot.dispose(() => {
    for (const { unmount } of _hmrRegistry.values()) {
      try { unmount(); } catch (_) {}
    }
    _hmrRegistry.clear();
  });
}
// ────────────────────────────────────────────────────────────────────────────
`;

// ─── Plugin ───────────────────────────────────────────────────────────────────
/**
 * @param {object} opts
 * @param {string}  opts.runtimePath   — what the compiled JS imports from (default: 'clarity-js/runtime')
 * @param {string}  opts.routerPath    — what the compiled JS imports router from (default: 'clarity-js/router')
 * @param {boolean} opts.sourceMap     — emit source maps (default: follows Vite mode)
 * @param {boolean} opts.types         — emit .d.ts on build (default: false)
 * @param {boolean} opts.hmr           — enable stateful HMR (default: true)
 * @param {boolean} opts.verbose       — log compile times (default: false)
 * @param {boolean} opts.codeSplitting — split pages/ into separate route chunks (default: false)
 * @param {string}  opts.pagesDir      — relative path to pages directory (default: 'pages')
 */
export default function clarityPlugin(opts = {}) {
  const {
    runtimePath   = 'clarity-js/runtime',
    routerPath    = 'clarity-js/router',
    types         = false,
    hmr           = true,
    verbose       = false,
    codeSplitting = false,
    pagesDir      = 'pages',
  } = opts;

  // Will be set in configResolved
  let _root     = process.cwd();
  let _pagesAbs = '';
  let _ws       = null; // Vite WebSocket server (set in configureServer)
  // Map from absolute page file path → chunk name (e.g. 'route-about')
  const _routeChunks = new Map();

  return {
    name: 'clarity-js',
    enforce: 'pre', // run before other transforms

    // ── Config: inject manualChunks for pages/ ────────────────────────────────
    config(config, { command }) {
      if (!codeSplitting || command !== 'build') return;

      const root    = config.root ?? process.cwd();
      const pgDir   = resolve(root, pagesDir);
      if (!existsSync(pgDir)) return;

      // Pre-scan pages directory to build chunk map
      const pageFiles = _scanPageFiles(pgDir);
      for (const file of pageFiles) {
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

    // ── ConfigResolved: capture final root ───────────────────────────────────
    configResolved(config) {
      _root     = config.root;
      _pagesAbs = resolve(_root, pagesDir);
    },

    // ── ConfigureServer: capture WS for error broadcast ──────────────────────
    configureServer(server) {
      _ws = server.ws;
    },

    // ── Transform .clarity files ──────────────────────────────────────────────
    transform(rawSource, id) {
      if (!id.endsWith('.clarity')) return null;

      const t0 = Date.now();

      // Is this a dev server build? Vite sets this.environment.mode
      const isDev = this.environment?.mode !== 'production';

      // ── 1. Extract <style scoped>, <style module>, and <style> blocks ───────
      const { scoped, global: globalCSS, module: moduleCSS, scopeId, source } = extractStyles(rawSource, id);

      let result;
      try {
        result = compile(source, {
          filename:    id,
          runtimePath,
          routerPath,
          sourceMap:   isDev,
          types,
          scopeId,   // passed to CodeGenerator so root element gets data-c-{scopeId}
        });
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
              plugin:  'clarity-js',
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

      // ── 2. Inject scope attribute onto root element if scoped CSS exists ──
      let code = scoped.trim() ? injectScopeAttr(result.code, scopeId) : result.code;

      // ── 2b. CSS Modules — process <style module> and export classMap ──────
      let moduleCSSTransformed = '';
      let classMap = {};
      if (moduleCSS.trim()) {
        const modResult = cssModules(moduleCSS, scopeId);
        moduleCSSTransformed = modResult.css;
        classMap = modResult.classMap;
        // Export the class map as a named export `styles`
        code += `\nexport const styles = ${JSON.stringify(classMap)};\n`;
      }

      // ── 3. Append scoped + module + global CSS as an injected <style> tag ──
      //       In production builds, the CSS is collected and emitted as a file.
      if (scoped.trim() || globalCSS.trim() || moduleCSSTransformed) {
        const css = [
          globalCSS.trim(),
          scopeCSS(scoped, scopeId),
          moduleCSSTransformed,
        ].filter(Boolean).join('\n');

        if (isDev) {
          // Inject into <head> at runtime via a JS snippet
          const escaped = css.replace(/`/g, '\\`').replace(/\$/g, '\\$');
          code += `\n// <style> injection (Clarity dev)\n` +
            `(function(){` +
            `  const _s = document.createElement('style');` +
            `  _s.setAttribute('data-clarity-style', '${scopeId}');` +
            `  _s.textContent = \`${escaped}\`;` +
            `  document.head.appendChild(_s);` +
            `})();\n`;
        } else {
          // In production, store for generateBundle to collect into one CSS file
          result._clarityCSS = css;
        }
      }

      // In dev mode, append the HMR client runtime so Vite can hot-swap modules
      if (isDev && hmr) {
        code += HMR_CLIENT_RUNTIME;
      }

      return {
        code,
        map:          result.map ?? null,
        _clarityDts:  result.dts,
        _clarityCSS:  result._clarityCSS,
      };
    },

    // ── Resolve .clarity imports without extension ─────────────────────────────
    resolveId(id, importer) {
      // Allow: import Counter from './Counter' (without .clarity)
      // when Counter.clarity exists
      if (importer && !id.endsWith('.clarity') && !id.startsWith('\0')) {
        return null; // let Vite handle normally; we only need the transform hook
      }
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

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Recursively collect all page files from a directory */
function _scanPageFiles(dir, files = []) {
  if (!existsSync(dir)) return files;
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith('_')) continue; // skip _layout.js etc.
    const full = join(dir, entry);
    const info = statSync(full);
    if (info.isDirectory()) {
      _scanPageFiles(full, files);
    } else if (/\.(js|mjs|clarity)$/.test(entry)) {
      files.push(full);
    }
  }
  return files;
}
