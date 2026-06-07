/**
 * @clarity-js/ssr — Core Renderer
 *
 * Framework-agnostic rendering core used by Express, Fastify and SSG adapters.
 * Builds on clarity-js's renderToStringAsync under the hood.
 */

import { renderToStringAsync, escapeHTML, escapeAttr } from '@ozsarman/clarityjs';

// ─── Default HTML shell ───────────────────────────────────────────────────────

function _buildShell({
  html,
  state,
  title        = '',
  lang         = 'en',
  clientScript = null,
  styles       = null,
  head         = '',
  bodyAttrs    = '',
}) {
  const stateTag = Object.keys(state ?? {}).length > 0
    ? `<script>window.__CLARITY_DATA__=${JSON.stringify(state)};</script>`
    : '';

  const clientTag = clientScript
    ? `<script type="module" src="${escapeAttr(clientScript)}"></script>`
    : '';

  const styleTag = styles ? `<style>${styles}</style>` : '';
  const titleTag = title  ? `<title>${escapeHTML(title)}</title>` : '';

  return [
    `<!DOCTYPE html>`,
    `<html lang="${escapeAttr(lang)}">`,
    `<head>`,
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width,initial-scale=1">`,
    titleTag,
    styleTag,
    head,
    `</head>`,
    `<body${bodyAttrs ? ' ' + bodyAttrs : ''}>`,
    `<div id="app">${html}</div>`,
    stateTag,
    clientTag,
    `</body>`,
    `</html>`,
  ].filter(Boolean).join('\n');
}

// ─── renderPage ───────────────────────────────────────────────────────────────

/**
 * Render a Clarity component to a full HTML page string.
 *
 * @param {object} options
 * @param {Function}      options.component    - Compiled Clarity component function
 * @param {object}        [options.props={}]   - Props for the component
 * @param {object}        [options.ctx={}]     - Server context (request, auth…)
 * @param {string}        [options.title]      - <title> tag content
 * @param {string}        [options.lang='en']  - <html lang> attribute
 * @param {string|null}   [options.clientScript] - Path to client JS bundle
 * @param {string|null}   [options.styles]     - Inline CSS
 * @param {string}        [options.head]       - Extra HTML injected into <head>
 * @param {string}        [options.bodyAttrs]  - Extra attributes on <body>
 * @returns {Promise<string>}  Full HTML document string
 */
export async function renderPage({
  component,
  props       = {},
  ctx         = {},
  title       = '',
  lang        = 'en',
  clientScript = null,
  styles      = null,
  head        = '',
  bodyAttrs   = '',
} = {}) {
  if (!component) throw new Error('[@clarity-js/ssr] renderPage: component is required');

  const { html, state } = await renderToStringAsync(component, props, ctx);

  return _buildShell({ html, state, title, lang, clientScript, styles, head, bodyAttrs });
}

// ─── createRenderer ──────────────────────────────────────────────────────────

/**
 * Create a reusable renderer with shared defaults.
 *
 * @param {object} defaults  - Default options applied to every renderPage call
 * @returns {{ render: (overrides?: object) => Promise<string> }}
 *
 * @example
 * const renderer = createRenderer({
 *   clientScript: '/dist/app.js',
 *   styles: readFileSync('dist/app.css', 'utf8'),
 *   lang: 'tr',
 * });
 *
 * // In a route handler:
 * const html = await renderer.render({ component: HomePage, title: 'Ana Sayfa' });
 */
export function createRenderer(defaults = {}) {
  return {
    async render(overrides = {}) {
      return renderPage({ ...defaults, ...overrides });
    },
  };
}
