/**
 * @clarity-js/ssr — Express Middleware
 *
 * Usage:
 *
 *   import express from 'express';
 *   import { createExpressMiddleware } from '@clarity-js/ssr/express';
 *   import { App } from './src/App.js';
 *
 *   const app = express();
 *
 *   // Serve static assets first
 *   app.use('/dist', express.static('dist'));
 *
 *   // Clarity SSR for all other routes
 *   app.use(createExpressMiddleware({
 *     component: App,
 *     title:        'My App',
 *     clientScript: '/dist/app.js',
 *     styles:       readFileSync('dist/app.css', 'utf8'),
 *     // Optional: per-request context (auth, cookies, etc.)
 *     getContext: (req) => ({ user: req.session?.user }),
 *     // Optional: per-request props
 *     getProps:   (req) => ({ url: req.path }),
 *     // Optional: per-request title
 *     getTitle:   (req, rendered) => `${rendered.title ?? 'My App'} — Company`,
 *   }));
 *
 *   app.listen(3000);
 */

import { renderPage } from '../renderer.js';

/**
 * Create an Express middleware that server-renders a Clarity component.
 *
 * @param {object} options
 * @param {Function}           options.component    - Clarity component function
 * @param {object}             [options.props]      - Static props (merged with getProps result)
 * @param {string}             [options.title]      - Default page title
 * @param {string}             [options.lang]       - <html lang> (default 'en')
 * @param {string|null}        [options.clientScript] - Client-side JS bundle URL
 * @param {string|null}        [options.styles]     - Inline CSS to inject
 * @param {string}             [options.head]       - Extra <head> HTML
 * @param {Function}           [options.getContext] - (req, res) → server context object
 * @param {Function}           [options.getProps]   - (req, res) → additional props
 * @param {Function}           [options.getTitle]   - (req, res) → page title string
 * @param {Function}           [options.onError]    - (err, req, res, next) → void
 * @returns {Function}  Express middleware
 */
export function createExpressMiddleware({
  component,
  props         = {},
  title         = '',
  lang          = 'en',
  clientScript  = null,
  styles        = null,
  head          = '',
  getContext    = null,
  getProps      = null,
  getTitle      = null,
  onError       = null,
} = {}) {
  if (!component) {
    throw new Error('[@clarity-js/ssr] createExpressMiddleware: component is required');
  }

  return async function claritySSRMiddleware(req, res, next) {
    try {
      // Build per-request context and props
      const ctx       = getContext ? await getContext(req, res) : {};
      const reqProps  = getProps   ? await getProps(req, res)   : {};
      const mergedProps = { ...props, ...reqProps };

      // Resolve title
      const pageTitle = getTitle
        ? await getTitle(req, res)
        : title;

      const html = await renderPage({
        component,
        props:        mergedProps,
        ctx,
        title:        pageTitle,
        lang,
        clientScript,
        styles,
        head,
      });

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Content-Length', Buffer.byteLength(html));
      res.status(200).end(html);

    } catch (err) {
      if (onError) {
        onError(err, req, res, next);
      } else {
        next(err);
      }
    }
  };
}

/**
 * Create an Express Router with file-based routing powered by FileRouter.
 *
 * @param {object} options
 * @param {string}   options.pagesDir    - Absolute path to pages directory
 * @param {object}   [options.defaults]  - Default renderPage options for all routes
 * @returns {Promise<Router>}  Express Router instance
 *
 * @example
 * const router = await createFileRouter({
 *   pagesDir: new URL('./src/pages', import.meta.url).pathname,
 *   defaults: { clientScript: '/dist/app.js', lang: 'tr' },
 * });
 * app.use(router);
 */
export async function createFileRouter({ pagesDir, defaults = {} } = {}) {
  const { FileRouter }    = await import('../file-router.js');
  const { createRenderer } = await import('../renderer.js');

  // Lazy-import express Router (peer dependency)
  let Router;
  try {
    const express = await import('express');
    Router = express.Router ?? express.default?.Router;
  } catch {
    throw new Error('[@clarity-js/ssr] createFileRouter: express must be installed');
  }

  const fileRouter = new FileRouter(pagesDir);
  await fileRouter.scan();

  const renderer = createRenderer(defaults);
  const router   = Router();

  for (const route of fileRouter.routes) {
    router.get(route.path, async (req, res, next) => {
      try {
        const html = await renderer.render({
          component: route.component,
          props:  { url: req.path, params: req.params, query: req.query },
          ctx:    { req, res },
          title:  route.meta?.title ?? '',
        });
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.status(200).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  return router;
}
