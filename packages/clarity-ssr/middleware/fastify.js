/**
 * @clarity-js/ssr — Fastify Plugin
 *
 * Usage:
 *
 *   import Fastify from 'fastify';
 *   import { createFastifyPlugin } from '@clarity-js/ssr/fastify';
 *   import { App } from './src/App.js';
 *
 *   const fastify = Fastify();
 *
 *   await fastify.register(createFastifyPlugin, {
 *     component:    App,
 *     title:        'My App',
 *     clientScript: '/dist/app.js',
 *     routes: ['/', '/about', '/contact'],  // explicit route list
 *   });
 *
 *   await fastify.listen({ port: 3000 });
 */

import { renderPage } from '../renderer.js';

/**
 * Fastify plugin factory for Clarity.js SSR.
 *
 * @param {FastifyInstance} fastify
 * @param {object} options
 * @param {Function}          options.component      - Clarity component function
 * @param {string[]|'*'}      [options.routes=['/']] - Route paths to register, or '*' for wildcard
 * @param {object}            [options.props]        - Static props
 * @param {string}            [options.title]        - Default page title
 * @param {string}            [options.lang='en']    - <html lang>
 * @param {string|null}       [options.clientScript] - Client JS bundle URL
 * @param {string|null}       [options.styles]       - Inline CSS
 * @param {string}            [options.head]         - Extra <head> HTML
 * @param {Function}          [options.getContext]   - (request) → server context
 * @param {Function}          [options.getProps]     - (request) → extra props
 * @param {Function}          [options.getTitle]     - (request) → page title
 */
export async function createFastifyPlugin(fastify, {
  component,
  routes        = ['/'],
  props         = {},
  title         = '',
  lang          = 'en',
  clientScript  = null,
  styles        = null,
  head          = '',
  getContext    = null,
  getProps      = null,
  getTitle      = null,
} = {}) {
  if (!component) {
    throw new Error('[@clarity-js/ssr] createFastifyPlugin: component is required');
  }

  async function _handler(request, reply) {
    const ctx      = getContext ? await getContext(request) : {};
    const reqProps = getProps   ? await getProps(request)   : {};
    const pageTitle = getTitle  ? await getTitle(request)   : title;

    const html = await renderPage({
      component,
      props:  { ...props, ...reqProps },
      ctx,
      title:  pageTitle,
      lang,
      clientScript,
      styles,
      head,
    });

    reply
      .header('Content-Type', 'text/html; charset=utf-8')
      .send(html);
  }

  if (routes === '*') {
    // Catch-all wildcard route
    fastify.get('/*', _handler);
  } else {
    for (const route of routes) {
      fastify.get(route, _handler);
    }
  }
}

// Mark as Fastify plugin
createFastifyPlugin[Symbol.for('fastify.display-name')] = '@clarity-js/ssr';
createFastifyPlugin[Symbol.for('skip-override')] = true;
