/**
 * @clarity-js/ssr — Static Site Generation (SSG)
 *
 * Renders every route to a static HTML file that can be served by a CDN.
 *
 * Usage:
 *
 *   import { generateStaticSite } from '@clarity-js/ssr/ssg';
 *   import { App }               from './src/App.js';
 *
 *   await generateStaticSite({
 *     routes: [
 *       { path: '/',        component: HomePage,    title: 'Home' },
 *       { path: '/about',   component: AboutPage,   title: 'About' },
 *       { path: '/contact', component: ContactPage, title: 'Contact' },
 *     ],
 *     outDir:       './dist',
 *     clientScript: '/dist/app.js',
 *     styles:       readFileSync('./dist/app.css', 'utf8'),
 *     onProgress:   ({ done, total, path }) => process.stdout.write(`\r${done}/${total} ${path}`),
 *   });
 *
 * CLI (via clarity ssg):
 *   clarity ssg --routes src/routes.js --out dist/
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname }    from 'node:path';
import { renderPage }       from './renderer.js';

// ─── generateStaticSite ───────────────────────────────────────────────────────

/**
 * Generate static HTML files for every route.
 *
 * @param {object}   options
 * @param {RouteEntry[]} options.routes         - Array of route definitions
 * @param {string}       options.outDir         - Output directory (created if missing)
 * @param {string}       [options.clientScript] - Client JS bundle URL (injected in every page)
 * @param {string}       [options.styles]       - Inline CSS injected in every page
 * @param {string}       [options.lang='en']    - <html lang>
 * @param {string}       [options.head]         - Extra <head> HTML for every page
 * @param {Function}     [options.onProgress]   - ({ done, total, path }) callback
 * @param {Function}     [options.onError]      - ({ err, route }) callback; default re-throws
 * @returns {Promise<GenerateResult>}
 *
 * @typedef {{ path: string, component: Function, title?: string, props?: object, ctx?: object }} RouteEntry
 * @typedef {{ generated: string[], failed: string[], duration: number }} GenerateResult
 */
export async function generateStaticSite({
  routes        = [],
  outDir        = './dist',
  clientScript  = null,
  styles        = null,
  lang          = 'en',
  head          = '',
  onProgress    = null,
  onError       = null,
} = {}) {
  if (!routes.length) {
    console.warn('[@clarity-js/ssr] generateStaticSite: no routes provided');
    return { generated: [], failed: [], duration: 0 };
  }

  const startTime = Date.now();
  const generated = [];
  const failed    = [];

  for (let i = 0; i < routes.length; i++) {
    const route = routes[i];

    try {
      const html = await renderPage({
        component:    route.component,
        props:        route.props ?? {},
        ctx:          route.ctx   ?? {},
        title:        route.title ?? '',
        lang,
        clientScript,
        styles,
        head,
      });

      // Map route path to filesystem path
      // '/'        → outDir/index.html
      // '/about'   → outDir/about/index.html (or outDir/about.html)
      // '/blog/foo' → outDir/blog/foo/index.html
      const filePath = _routeToFilePath(outDir, route.path);
      await mkdir(dirname(filePath), { recursive: true });
      await writeFile(filePath, html, 'utf8');

      generated.push(route.path);
      onProgress?.({ done: i + 1, total: routes.length, path: route.path, file: filePath });

    } catch (err) {
      failed.push(route.path);
      if (onError) {
        onError({ err, route });
      } else {
        console.error(`[@clarity-js/ssr] SSG failed for route "${route.path}":`, err.message);
      }
    }
  }

  const duration = Date.now() - startTime;

  console.log(
    `[@clarity-js/ssr] SSG complete: ${generated.length} generated, ` +
    `${failed.length} failed — ${duration}ms`
  );

  return { generated, failed, duration };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Convert a URL route path to a filesystem path for the HTML file.
 *
 *   '/'           → outDir/index.html
 *   '/about'      → outDir/about/index.html
 *   '/blog/hello' → outDir/blog/hello/index.html
 */
function _routeToFilePath(outDir, routePath) {
  const segments = routePath.split('/').filter(Boolean);
  if (segments.length === 0) {
    return join(outDir, 'index.html');
  }
  return join(outDir, ...segments, 'index.html');
}

// ─── Sitemap helper ───────────────────────────────────────────────────────────

/**
 * Generate a sitemap.xml from a list of route entries.
 *
 * @param {object} options
 * @param {RouteEntry[]} options.routes
 * @param {string}       options.baseUrl    - e.g. 'https://clarity-js.dev'
 * @param {string}       [options.outDir]   - If provided, writes sitemap.xml here
 * @returns {Promise<string>}  Sitemap XML string
 */
export async function generateSitemap({ routes, baseUrl, outDir = null } = {}) {
  const urls = routes.map(r => {
    const loc = `${baseUrl.replace(/\/$/, '')}${r.path}`;
    return `  <url><loc>${loc}</loc></url>`;
  }).join('\n');

  const xml = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    urls,
    `</urlset>`,
  ].join('\n');

  if (outDir) {
    await mkdir(outDir, { recursive: true });
    await writeFile(join(outDir, 'sitemap.xml'), xml, 'utf8');
  }

  return xml;
}
