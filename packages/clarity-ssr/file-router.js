/**
 * @clarity-js/ssr — File-Based Router (Pages + API Routes)
 *
 * Scans a pages/ directory and builds Express/Fastify routes automatically.
 *
 * ─── Page routes ─────────────────────────────────────────────────────────────
 *
 *   pages/
 *     index.js         → GET /
 *     about.js         → GET /about
 *     blog/
 *       index.js       → GET /blog
 *       [slug].js      → GET /blog/:slug
 *     users/
 *       [id]/
 *         profile.js   → GET /users/:id/profile
 *
 *   Each page file must export:
 *     export default function PageComponent(props) { ... }
 *     export const meta = { title: 'Page Title' };  // optional
 *
 * ─── API routes ──────────────────────────────────────────────────────────────
 *
 *   pages/
 *     api/
 *       users.js       → GET/POST /api/users
 *       users/
 *         [id].js      → GET/PUT/DELETE /api/users/:id
 *
 *   Each API route file must export one or more HTTP method handlers:
 *
 *     export async function GET(req, res, params) {
 *       res.json({ users: await db.users.findAll() });
 *     }
 *
 *     export async function POST(req, res, params) {
 *       const body = req.body;
 *       const user = await db.users.create(body);
 *       res.status(201).json(user);
 *     }
 *
 *   Supported methods: GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
 *
 * ─── Middleware support ───────────────────────────────────────────────────────
 *
 *   API route files can also export a `middleware` array:
 *
 *     export const middleware = [authMiddleware, rateLimitMiddleware];
 *     export async function GET(req, res, params) { ... }
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { readdir, stat } from 'node:fs/promises';
import { join, relative, extname, basename, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const _HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

// ─── FileRouter ───────────────────────────────────────────────────────────────

export class FileRouter {
  /**
   * @param {string} pagesDir  - Absolute path to the pages directory
   */
  constructor(pagesDir) {
    this.pagesDir  = pagesDir;
    this.routes    = [];   // page routes
    this.apiRoutes = [];   // API routes
  }

  /**
   * Scan the pages directory and populate this.routes and this.apiRoutes.
   * @returns {Promise<void>}
   */
  async scan() {
    this.routes    = [];
    this.apiRoutes = [];
    await this._scanDir(this.pagesDir, '');

    // Sort: more specific routes first (static before dynamic)
    const _sortFn = (a, b) => {
      const aDynamic = (a.path.match(/:/g) ?? []).length;
      const bDynamic = (b.path.match(/:/g) ?? []).length;
      if (aDynamic !== bDynamic) return aDynamic - bDynamic;
      return a.path.localeCompare(b.path);
    };

    this.routes.sort(_sortFn);
    this.apiRoutes.sort(_sortFn);
  }

  async _scanDir(dir, prefix) {
    let entries;
    try {
      entries = await readdir(dir);
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = join(dir, entry);
      const info     = await stat(fullPath);

      if (info.isDirectory()) {
        const segment = _toRouteSegment(entry);
        await this._scanDir(fullPath, `${prefix}/${segment}`);
      } else if (info.isFile() && _isPageFile(entry)) {
        const routePath = _buildRoutePath(prefix, entry);
        const mod       = await import(pathToFileURL(fullPath).href);

        // ── API route (prefix is under /api or file exports HTTP methods) ─────
        const isApiRoute = prefix.startsWith('/api') ||
          _HTTP_METHODS.some(m => typeof mod[m] === 'function');

        if (isApiRoute) {
          const handlers = {};
          for (const method of _HTTP_METHODS) {
            if (typeof mod[method] === 'function') handlers[method] = mod[method];
          }

          this.apiRoutes.push({
            path:       routePath,
            file:       fullPath,
            handlers,
            middleware: Array.isArray(mod.middleware) ? mod.middleware : [],
          });
        } else {
          // ── Page route ──────────────────────────────────────────────────────
          // We store the module factory as a lazy import() so client bundles
          // can be split per-route. The `component` field is populated eagerly
          // here for SSR, but client-side usage can call `importFn()` lazily.
          this.routes.push({
            path:      routePath,
            file:      fullPath,
            component: mod.default,
            meta:      mod.meta ?? {},
            // Lazy import factory — used by code splitting + prefetch
            importFn:  () => import(pathToFileURL(fullPath).href),
            // Server loader (equivalent to Next.js getServerSideProps)
            loader:    typeof mod.loader === 'function' ? mod.loader : null,
          });
        }
      }
    }
  }

  /**
   * Register all page routes with the Clarity router's prefetch system.
   * Call this once on the client after scanning, passing the router module.
   *
   * @param {object} router  - clarity-js/router module (must have registerRouteChunk)
   *
   * Usage:
   *   const router = await import('@ozsarman/clarityjs/router');
   *   fileRouter.registerChunks(router);
   */
  registerChunks(router) {
    if (typeof router?.registerRouteChunk !== 'function') return;
    for (const route of this.routes) {
      router.registerRouteChunk(route.path, route.importFn);
    }
  }

  /**
   * Find the best matching page route for a given URL path.
   * @param {string} urlPath  - e.g. '/blog/my-post'
   * @returns {{ route: object, params: object } | null}
   */
  match(urlPath) {
    for (const route of this.routes) {
      const params = _matchPath(route.path, urlPath);
      if (params !== null) return { route, params };
    }
    return null;
  }

  /**
   * Find the best matching API route for a given URL path and method.
   * @param {string} urlPath  - e.g. '/api/users/42'
   * @param {string} method   - HTTP method e.g. 'GET'
   * @returns {{ route: object, params: object, handler: Function } | null}
   */
  matchAPI(urlPath, method = 'GET') {
    const upperMethod = method.toUpperCase();
    for (const route of this.apiRoutes) {
      const params = _matchPath(route.path, urlPath);
      if (params !== null) {
        const handler = route.handlers[upperMethod] ?? route.handlers['GET'];
        if (!handler) continue;
        return { route, params, handler };
      }
    }
    return null;
  }

  /**
   * Apply this router to an Express app.
   * Registers both page routes (SSR) and API routes.
   *
   * @param {object} app             - Express app instance
   * @param {object} [ssrOptions]    - Passed to renderToDocument
   * @param {Function} [renderFn]    - Custom render function (optional)
   */
  applyToExpress(app, ssrOptions = {}, renderFn) {
    // ── API routes ────────────────────────────────────────────────────────────
    for (const route of this.apiRoutes) {
      const expressPath = route.path.replace(/:(\w+)/g, ':$1'); // already compatible

      for (const [method, handler] of Object.entries(route.handlers)) {
        const expressMethod = method.toLowerCase();
        if (typeof app[expressMethod] !== 'function') continue;

        // Build middleware chain
        const chain = [
          ...route.middleware,
          async (req, res, next) => {
            try {
              const params = req.params ?? {};
              await handler(req, res, params);
            } catch (err) {
              // Pass to Express error handler
              next(err);
            }
          },
        ];

        app[expressMethod](expressPath, ...chain);
      }
    }

    // ── Page routes ───────────────────────────────────────────────────────────
    for (const route of this.routes) {
      app.get(route.path, async (req, res, next) => {
        try {
          let loaderData = {};
          if (route.loader) {
            loaderData = await route.loader({ params: req.params, query: req.query, req });
          }

          const props = { ...req.params, loaderData };

          if (renderFn) {
            const html = await renderFn(route.component, { ...ssrOptions, props });
            res.send(html);
          } else {
            // Inline SSR
            const { renderToDocument } = await import('../../src/ssr.js');
            const html = renderToDocument(route.component, {
              ...ssrOptions,
              props,
              title: route.meta?.title ?? ssrOptions.title ?? '',
            });
            res.send(html);
          }
        } catch (err) {
          next(err);
        }
      });
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function _isPageFile(filename) {
  const ext = extname(filename);
  return ['.js', '.mjs'].includes(ext) && !filename.startsWith('_');
}

/**
 * Convert a filesystem entry name to a route segment.
 * [slug] → :slug
 * [id]   → :id
 */
function _toRouteSegment(name) {
  return name.replace(/^\[(.+)\]$/, ':$1');
}

/**
 * Build the final route path from the directory prefix and file name.
 *
 *   prefix = '/blog', file = 'index.js'     → '/blog'
 *   prefix = '/blog', file = '[slug].js'    → '/blog/:slug'
 *   prefix = '',      file = 'index.js'     → '/'
 *   prefix = '',      file = 'about.js'     → '/about'
 */
function _buildRoutePath(prefix, filename) {
  const name = basename(filename, extname(filename));
  if (name === 'index') {
    return prefix === '' ? '/' : prefix;
  }
  const segment = _toRouteSegment(name);
  return `${prefix}/${segment}`;
}

/**
 * Match a route pattern like '/blog/:slug' against a URL path like '/blog/hello'.
 * Returns a params object on match, null on mismatch.
 */
function _matchPath(pattern, urlPath) {
  const patternParts = pattern.split('/').filter(Boolean);
  const urlParts     = urlPath.split('/').filter(Boolean);

  if (patternParts.length !== urlParts.length) return null;

  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    const pp = patternParts[i];
    const up = urlParts[i];
    if (pp.startsWith(':')) {
      params[pp.slice(1)] = decodeURIComponent(up);
    } else if (pp !== up) {
      return null;
    }
  }
  return params;
}
