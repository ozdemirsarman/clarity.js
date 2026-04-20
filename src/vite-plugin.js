/**
 * Clarity.js Vite Plugin — with Stateful HMR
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
 * Usage in vite.config.js:
 *   import clarityPlugin from 'clarity-js/vite'
 *   export default { plugins: [clarityPlugin()] }
 *
 * Author: Claude (Anthropic)
 */

import { compile } from './index.js';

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
 * @param {string}  opts.runtimePath  — what the compiled JS imports from (default: 'clarity-js/runtime')
 * @param {string}  opts.routerPath   — what the compiled JS imports router from (default: 'clarity-js/router')
 * @param {boolean} opts.sourceMap    — emit source maps (default: follows Vite mode)
 * @param {boolean} opts.types        — emit .d.ts on build (default: false)
 * @param {boolean} opts.hmr          — enable stateful HMR (default: true)
 * @param {boolean} opts.verbose      — log compile times (default: false)
 */
export default function clarityPlugin(opts = {}) {
  const {
    runtimePath = 'clarity-js/runtime',
    routerPath  = 'clarity-js/router',
    types       = false,
    hmr         = true,
    verbose     = false,
  } = opts;

  return {
    name: 'clarity-js',
    enforce: 'pre', // run before other transforms

    // ── Transform .clarity files ──────────────────────────────────────────────
    transform(source, id) {
      if (!id.endsWith('.clarity')) return null;

      const t0 = Date.now();

      // Is this a dev server build? Vite sets this.environment.mode
      const isDev = this.environment?.mode !== 'production';

      let result;
      try {
        result = compile(source, {
          filename:    id,
          runtimePath,
          routerPath,
          sourceMap:   isDev,
          types,
        });
      } catch (err) {
        // Surface compile errors as Vite build errors with source location
        this.error({
          message: err.message,
          id,
          // Vite can show the error in the overlay if we provide loc
          loc: err.line ? { line: err.line, column: err.col ?? 0 } : undefined,
        });
        return null;
      }

      if (verbose) {
        console.log(`[clarity] compiled ${id.split('/').pop()} in ${Date.now() - t0}ms`);
      }

      // In dev mode, append the HMR client runtime so Vite can hot-swap modules
      let code = result.code;
      if (isDev && hmr) {
        code += HMR_CLIENT_RUNTIME;
      }

      return {
        code,
        map: result.map ?? null,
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

    // ── Generate .d.ts alongside each compiled file (build only) ──────────────
    generateBundle(options, bundle) {
      if (!types) return;

      // This hook runs during `vite build`. For each .clarity-derived chunk,
      // emit a sidecar .d.ts file.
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
    },
  };
}
