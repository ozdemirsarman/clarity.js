/**
 * @clarity-js/ssr — File-Based Router
 *
 * Scans a pages/ directory and builds Express/Fastify routes automatically.
 *
 * Directory structure → routes:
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
 * Each page file must export:
 *   export default function PageComponent(props) { ... }
 *   export const meta = { title: 'Page Title' };  // optional
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { readdir, stat } from 'node:fs/promises';
import { join, relative, extname, basename, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

// ─── FileRouter ───────────────────────────────────────────────────────────────

export class FileRouter {
  /**
   * @param {string} pagesDir  - Absolute path to the pages directory
   */
  constructor(pagesDir) {
    this.pagesDir = pagesDir;
    this.routes   = [];
  }

  /**
   * Scan the pages directory and populate this.routes.
   * @returns {Promise<void>}
   */
  async scan() {
    this.routes = [];
    await this._scanDir(this.pagesDir, '');
    // Sort: more specific routes first (static before dynamic)
    this.routes.sort((a, b) => {
      const aDynamic = (a.path.match(/:/g) ?? []).length;
      const bDynamic = (b.path.match(/:/g) ?? []).length;
      if (aDynamic !== bDynamic) return aDynamic - bDynamic;
      return a.path.localeCompare(b.path);
    });
  }

  async _scanDir(dir, prefix) {
    let entries;
    try {
      entries = await readdir(dir);
    } catch {
      return; // directory doesn't exist or isn't readable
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

        this.routes.push({
          path:      routePath,
          file:      fullPath,
          component: mod.default,
          meta:      mod.meta ?? {},
        });
      }
    }
  }

  /**
   * Find the best matching route for a given URL path.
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
