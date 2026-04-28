/**
 * @clarity-js/ssr — Server-Side Rendering & Static Site Generation
 *
 * Provides production-ready server rendering for Clarity.js applications.
 * Supports Express, Fastify, and raw Node.js http servers.
 *
 * Quick start (Express):
 *
 *   import express from 'express';
 *   import { createExpressMiddleware } from '@clarity-js/ssr/express';
 *   import { App } from './src/App.js';
 *
 *   const app = express();
 *   app.use(createExpressMiddleware({
 *     component: App,
 *     title: 'My App',
 *     clientScript: '/dist/app.js',
 *   }));
 *   app.listen(3000);
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

export { createExpressMiddleware } from './middleware/express.js';
export { createFastifyPlugin }    from './middleware/fastify.js';
export { generateStaticSite }     from './ssg.js';
export { FileRouter }             from './file-router.js';
export { renderPage, createRenderer } from './renderer.js';
