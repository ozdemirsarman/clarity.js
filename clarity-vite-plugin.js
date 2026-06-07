/**
 * clarity-vite-plugin
 *
 * Vite plugin for Clarity.js — transforms .clarity files into JavaScript.
 *
 * Usage (vite.config.js):
 *   import clarity from './clarity-vite-plugin.js'
 *   export default { plugins: [clarity()] }
 *
 * Then in your code:
 *   import Counter from './Counter.clarity'
 *   document.body.appendChild(Counter())
 *
 * Author: Claude (Anthropic)
 * Version: 0.0.1
 */

import { compile } from './src/index.js';
import { readFileSync } from 'fs';
import { resolve, relative, dirname } from 'path';

// ─── Plugin ───────────────────────────────────────────────────────────────────
export default function clarityPlugin(options = {}) {
  const {
    // Where the runtime lives relative to the project root
    runtimePath = '@ozsarman/clarityjs/src/runtime.js',
    // Enable hot module replacement
    hmr = true,
    // Print compilation info
    verbose = false,
  } = options;

  return {
    name: '@ozsarman/clarityjs',
    enforce: 'pre', // Run before other plugins (e.g. before esbuild)

    // ── Tell Vite which files we handle ──────────────────────────────────────
    resolveId(id) {
      if (id.endsWith('.clarity')) return id;
    },

    // ── Transform .clarity → JavaScript ──────────────────────────────────────
    transform(src, id) {
      if (!id.endsWith('.clarity')) return null;

      const filename = relative(process.cwd(), id);

      try {
        const startTime = Date.now();

        const { code, ast } = compile(src, {
          filename,
          runtimePath,
        });

        const ms = Date.now() - startTime;

        if (verbose) {
          const components = ast.components.map(c => c.name).join(', ');
          console.log(
            `\x1b[36m[clarity]\x1b[0m ${filename} → ${components} \x1b[2m(${ms}ms)\x1b[0m`
          );
        }

        // Inject HMR boundary for development
        const hmrCode = hmr && process.env.NODE_ENV !== 'production'
          ? generateHMR(ast.components.map(c => c.name), filename)
          : '';

        return {
          code: code + hmrCode,
          map: null, // TODO: source maps in v0.1.0
        };

      } catch (err) {
        // Surface errors as Vite-friendly build errors
        this.error({
          message: err.message,
          id,
          plugin: '@ozsarman/clarityjs',
        });
      }
    },

    // ── Handle .clarity files in dev server ─────────────────────────────────
    handleHotUpdate({ file, server }) {
      if (!file.endsWith('.clarity')) return;
      if (verbose) console.log(`\x1b[36m[clarity]\x1b[0m HMR: ${file}`);
      server.ws.send({ type: 'full-reload', path: '*' });
    },

    // ── Add .clarity to watched extensions ──────────────────────────────────
    config() {
      return {
        optimizeDeps: {
          exclude: ['@ozsarman/clarityjs'],
        },
      };
    },
  };
}

// ─── HMR Code Generator ───────────────────────────────────────────────────────
function generateHMR(componentNames, filename) {
  if (componentNames.length === 0) return '';

  return `
// Clarity.js HMR
if (import.meta.hot) {
  import.meta.hot.accept((newModule) => {
    // Notify dev tools of component update
    if (typeof window !== 'undefined' && window.__clarity_hmr__) {
      ${componentNames.map(name =>
        `window.__clarity_hmr__('${name}', newModule?.${name});`
      ).join('\n      ')}
    }
    // Full reload as fallback (stateful HMR coming in v0.1.0)
    import.meta.hot.invalidate();
  });
}
`;
}
