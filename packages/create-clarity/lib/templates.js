/**
 * Template file generators for create-clarity.
 *
 * buildFiles(options) returns a plain object mapping relative file paths to
 * their string contents. The scaffolder writes them to disk. Keeping templates
 * as code (not a copied directory) keeps the package self-contained and lets
 * add-ons compose cleanly.
 *
 * options = {
 *   projectName: string,
 *   ssr:        boolean,   // server-side rendering template
 *   typescript: boolean,   // TypeScript add-on
 *   router:     boolean,   // file/-component router add-on
 *   i18n:       boolean,   // internationalization add-on
 *   testing:    boolean,   // clarity-js/test add-on
 *   mobile:     boolean,   // native iOS and Android app with Capacitor (single-page apps only)
 *   capacitorDep: string,  // version range for the @capacitor/* packages
 *   game:       boolean,   // the game template (lib/game.js): it stands alone, the add-ons do not apply
 *   clarityDep: string,    // value for the clarity-js dependency (version or file:path)
 * }
 */

'use strict';

function buildFiles(opts) {
  if (opts.game) return require('./game').gameFiles(opts);
  const files = {};
  const ext = opts.typescript ? 'ts' : 'js';

  // ── package.json ───────────────────────────────────────────────────────────
  const deps = { '@ozsarman/clarityjs': opts.clarityDep };
  const devDeps = { vite: '^5.0.0' };
  if (opts.typescript) devDeps.typescript = '^5.4.0';
  if (opts.mobile) {
    // Capacitor puts the built site (dist/) inside a native iOS and Android app; @capacitor/app gives
    // the Android back button and links that open the app.
    const cap = opts.capacitorDep || '^9.0.0';
    Object.assign(deps, { '@capacitor/core': cap, '@capacitor/app': cap, '@capacitor/ios': cap, '@capacitor/android': cap });
    devDeps['@capacitor/cli'] = cap;
  }

  const scripts = {
    dev:     'vite',
    build:   'vite build',
    preview: 'vite preview',
  };
  if (opts.ssr) {
    // Vite's SSR setup: one server.js for dev (Vite middleware, renders on each request)
    // and production (serves dist/client, renders with dist/server).
    scripts.dev = 'node server.js';
    scripts.build = `vite build --outDir dist/client && vite build --ssr src/entry-server.${ext} --outDir dist/server`;
    scripts.serve = 'node server.js --prod';
    delete scripts.preview;
  }
  if (opts.testing) {
    // Vitest runs the tests through this project's own Vite config, so a test imports a
    // .clarity file like any other module, in a jsdom page.
    scripts.test = 'vitest run';
    devDeps.vitest = '^3.2.0';
    devDeps.jsdom = '^26.0.0';
  }
  if (opts.mobile) {
    scripts['native'] = 'vite build && cap sync';     // build, then copy dist/ into the iOS and Android projects
    scripts['ios'] = 'cap open ios';
    scripts['android'] = 'cap open android';
  }
  // The components are TypeScript too (1.4): `clarity check` compiles and lints them and checks the
  // types of the whole project, the .ts files and the components together.
  if (opts.typescript) scripts.typecheck = 'clarity check';
  // the compiler's errors and the linter's findings for every .clarity file (node_modules and dist are left alone)
  scripts.lint = 'clarity lint .';
  // one command puts it on Cloudflare Workers; Cloudflare's own builds (and a "Deploy to Cloudflare" button) read the
  // same script and the wrangler.jsonc beside it. (The server-rendered template has a Node server of its own.)
  if (!opts.ssr) {
    scripts.deploy = 'clarity deploy';
    files['wrangler.jsonc'] = `// Cloudflare reads this: the name is the address (<name>.<your subdomain>.workers.dev), the folder is what is
// served, and an address that is no file gets index.html. \`npm run deploy\` builds and uploads.
${JSON.stringify({ name: String(opts.projectName).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 63) || 'clarity-app', compatibility_date: new Date().toISOString().slice(0, 10), assets: { directory: './dist', html_handling: 'drop-trailing-slash', not_found_handling: 'single-page-application' } }, null, 2)}
`;
  }

  files['package.json'] = JSON.stringify({
    name: opts.projectName,
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts,
    dependencies: deps,
    devDependencies: devDeps,
  }, null, 2) + '\n';

  // ── vite.config ──────────────────────────────────────────────────────────--
  const clarityPluginCall = opts.router ? 'clarity({ scanPages: true })' : 'clarity()';
  files[`vite.config.${ext === 'ts' ? 'ts' : 'js'}`] =
`import { defineConfig } from '${opts.testing ? 'vitest/config' : 'vite'}';
import clarity from '@ozsarman/clarityjs/vite';

export default defineConfig({
  plugins: [${clarityPluginCall}],${opts.testing ? `
  test: { environment: 'jsdom', include: ['test/**/*.test.${ext}'] },` : ''}
});
`;

  // ── index.html ───────────────────────────────────────────────────────────--
  files['index.html'] =
`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0${opts.mobile ? ', viewport-fit=cover' : ''}" />
    <title>${opts.projectName}</title>
    <link rel="stylesheet" href="/src/styles.css" />
  </head>
  <body>
    <div id="app">${opts.ssr ? '<!--app-html-->' : ''}</div>
    <script type="module" src="/src/main.${ext}"></script>
  </body>
</html>
`;

  // ── styles ──────────────────────────────────────────────────────────────---
  files['src/styles.css'] =
`:root { color-scheme: light dark; font-family: system-ui, sans-serif; }
body { margin: 0; display: grid; place-items: center; min-height: 100vh; }
.card { padding: 2rem 2.5rem; border-radius: 12px; box-shadow: 0 4px 24px rgba(0,0,0,.08); text-align: center; }
button { font: inherit; padding: .5rem 1rem; border-radius: 8px; border: 1px solid currentColor; background: transparent; cursor: pointer; }
nav a { margin-right: 1rem; }
${opts.mobile ? `/* In the app the page runs under the status bar and around the notch: keep what matters inside the safe area. */
body { padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); box-sizing: border-box; -webkit-tap-highlight-color: transparent; overscroll-behavior: none; }
` : ''}`;

  // ── entry point ────────────────────────────────────────────────────────────
  if (opts.router) {
    // File-based routing: the Vite plugin (scanPages) generates the route table
    // from pages/ and exposes a ready-to-mount Routes component.
    files[`src/main.${ext}`] = opts.ssr
? `import { hydrateRoot } from '@ozsarman/clarityjs/hydrate';
import { Routes } from 'virtual:clarity-pages';
${opts.i18n ? `import './${opts.typescript ? 'i18n' : 'i18n.js'}';\n` : ''}
// Load this URL's page first so the client renders the same page the server sent,
// then take over the server HTML.
Routes.preload(location.pathname).then(() => {
  hydrateRoot(document.getElementById('app')${opts.typescript ? '!' : ''}, Routes);
});
`
: `import { mount } from '@ozsarman/clarityjs';
import { Routes } from 'virtual:clarity-pages';
${opts.i18n ? `import './${opts.typescript ? 'i18n' : 'i18n.js'}';\n` : ''}${opts.mobile ? `import './${opts.typescript ? 'native' : 'native.js'}';\n` : ''}
const container = document.getElementById('app')${opts.typescript ? '!' : ''};
mount(Routes, container);
`;
    files['pages/index.clarity'] = indexPage(opts);
    files['pages/about.clarity'] = aboutPage(opts);
    files['pages/[slug].clarity'] = dynamicPage(opts);
    files['pages/not-found.clarity'] = notFoundPage(opts);
  } else {
    files[`src/main.${ext}`] = opts.ssr
? `import { hydrateRoot } from '@ozsarman/clarityjs/hydrate';
import { App } from './App.clarity';
${opts.i18n ? `import './${opts.typescript ? 'i18n' : 'i18n.js'}';\n` : ''}
// Take over the HTML the server rendered.
hydrateRoot(document.getElementById('app')${opts.typescript ? '!' : ''}, App);
`
: `import { mount } from '@ozsarman/clarityjs';
import { App } from './App.clarity';
${opts.i18n ? `import './${opts.typescript ? 'i18n' : 'i18n.js'}';\n` : ''}${opts.mobile ? `import './${opts.typescript ? 'native' : 'native.js'}';\n` : ''}
const container = document.getElementById('app')${opts.typescript ? '!' : ''};
mount(App, container);
`;
    files['src/App.clarity'] = appComponent(opts);
  }

  // ── mobile add-on (Capacitor) ───────────────────────────────────────────────
  if (opts.mobile) {
    const id = 'com.example.' + ((opts.projectName.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^[0-9]+/, '')) || 'app');
    files['capacitor.config.json'] = JSON.stringify({ appId: id, appName: opts.projectName, webDir: 'dist' }, null, 2) + '\n';
    files[`src/native.${ext}`] =
`// What only the iOS and Android app needs. In a browser none of it runs.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
${opts.router ? "import { navigate } from '@ozsarman/clarityjs/router';\n" : ''}
if (Capacitor.isNativePlatform()) {
  // Android's back button: back through the pages first, then out of the app.
  App.addListener('backButton', ({ canGoBack }) => { if (canGoBack) history.back(); else App.exitApp(); });
${opts.router ? `  // A link that opens the app (a custom scheme, a Universal Link or an App Link) goes to its page.
  App.addListener('appUrlOpen', ({ url }) => { const u = new URL(url); navigate(u.pathname + u.search + u.hash); });
` : ''}  // For CSS that only the app needs: .native, .native-ios, .native-android
  document.documentElement.classList.add('native', 'native-' + Capacitor.getPlatform());
}
`;
  }

  // ── SSR extras ───────────────────────────────────────────────────────────--
  if (opts.ssr) {
    files[`src/entry-server.${ext}`] = opts.router
? `import { renderToString } from '@ozsarman/clarityjs/ssr';
import { setServerPath } from '@ozsarman/clarityjs/router';
import { Routes } from 'virtual:clarity-pages';

// Called by server.js for every page request.
export async function render(url${opts.typescript ? ': string' : ''}) {
  setServerPath(url);          // the router renders the page for this URL
  await Routes.preload(url);   // load the page module before rendering
  return renderToString(Routes); // { html, state }
}
`
: `import { renderToString } from '@ozsarman/clarityjs/ssr';
import { App } from './App.clarity';

// Called by server.js for every page request.
export async function render(_url${opts.typescript ? ': string' : ''}) {
  return renderToString(App); // { html, state }
}
`;
    files['server.js'] =
`// SSR server.
//   npm run dev     → Vite in middleware mode, renders each request from source
//   npm run build   → dist/client (browser) + dist/server (render function)
//   npm run serve   → serves dist/client and renders with dist/server
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { safeJSONForScript } from '@ozsarman/clarityjs/ssr';

const root = path.dirname(fileURLToPath(import.meta.url));
const prod = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 5173;
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2' };

let vite = null;
let prodTemplate = '';
let prodRender = null;
if (prod) {
  prodTemplate = await fs.readFile(path.join(root, 'dist/client/index.html'), 'utf8');
  prodRender = (await import('./dist/server/entry-server.js')).render;
} else {
  const { createServer } = await import('vite');
  vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom' });
}

async function serveStatic(url, res) {
  const clean = decodeURIComponent(url.split('?')[0]);
  if (clean === '/' || clean.endsWith('.html')) return false;
  const file = path.join(root, 'dist/client', path.normalize(clean));
  if (!file.startsWith(path.join(root, 'dist/client'))) return false;
  try {
    const body = await fs.readFile(file);
    res.setHeader('content-type', TYPES[path.extname(file)] ?? 'application/octet-stream');
    if (clean.startsWith('/assets/')) res.setHeader('cache-control', 'public, max-age=31536000, immutable');
    res.end(body);
    return true;
  } catch { return false; }
}

const server = http.createServer(async (req, res) => {
  const url = req.url ?? '/';
  try {
    if (vite) {
      await new Promise((next) => vite.middlewares(req, res, next));
      if (res.writableEnded) return;
    } else if (await serveStatic(url, res)) return;

    let template = prodTemplate;
    let render = prodRender;
    if (vite) {
      template = await vite.transformIndexHtml(url, await fs.readFile(path.join(root, 'index.html'), 'utf8'));
      render = (await vite.ssrLoadModule('/src/entry-server.${ext}')).render;
    }
    const { html, state } = await render(url);
    const page = template
      .replace('<!--app-html-->', html)
      .replace('</head>', \`<script>window.__CLARITY_DATA__=\${safeJSONForScript(state)};</script></head>\`);
    res.statusCode = 200;
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end(page);
  } catch (e) {
    vite?.ssrFixStacktrace(e);
    console.error(e);
    res.statusCode = 500;
    res.end(prod ? 'Internal Server Error' : String(e.stack));
  }
});
server.listen(PORT, () => console.log(\`\${prod ? 'Production' : 'Dev'} SSR server on http://localhost:\${server.address().port}\`));
`;
  }

  // ── i18n add-on ──────────────────────────────────────────────────────────--
  if (opts.i18n) {
    // (in a TypeScript project it is a .ts file, imported without its extension: a component's types need to see it)
    files[`src/i18n.${ext}`] =
`import { createI18n } from '@ozsarman/clarityjs/i18n';

export const i18n = createI18n({
  locale: 'en',
  fallbackLocale: 'en',
  messages: {
    en: { greeting: 'Hello, Clarity!', count: 'Count is {n}' },
    tr: { greeting: 'Merhaba, Clarity!', count: 'Sayaç: {n}' },
  },
});

export const t = i18n.t;
`;
  }

  // ── TypeScript add-on ──────────────────────────────────────────────────────
  if (opts.typescript) {
    files['tsconfig.json'] = JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'bundler',
        strict: true,
        jsx: 'preserve',
        types: ['vite/client'],
        skipLibCheck: true,
        noEmit: true,
      },
      include: opts.testing ? ['src', 'pages', 'test'] : ['src', 'pages'],
    }, null, 2) + '\n';

    files['src/clarity.d.ts'] =
`// For the editor's own TypeScript, which does not read .clarity files: what an import of one is.
// (\`npm run typecheck\` does read them: there a component is checked against what it really takes.)
declare module '*.clarity' {
  const component: (props?: Record<string, unknown>) => HTMLElement;
  export const App: typeof component;
  export default component;
}
${opts.router ? `
// The Vite scanPages plugin generates this virtual module from pages/.
declare module 'virtual:clarity-pages' {
  export const routes: Array<{ pattern: string; file: string; load: () => Promise<unknown> }>;
  export const Routes: ((props?: Record<string, unknown>) => HTMLElement) & { preload(path: string): Promise<unknown> };
  const _default: typeof Routes;
  export default _default;
}
` : ''}`;
  }

  // ── Testing add-on ───────────────────────────────────────────────────────--
  if (opts.testing) {
    const testImport = opts.router
      ? "import Home from '../pages/index.clarity';"
      : "import { App } from '../src/App.clarity';";
    const testTarget = opts.router ? 'Home' : 'App';
    const bang = opts.typescript ? '!' : '';
    files[`test/app.test.${ext}`] =
`import { test, expect, afterEach } from 'vitest';
import { render, query, click, cleanup } from '@ozsarman/clarityjs/test';
${testImport}

afterEach(cleanup);

test('the page renders, and a click counts', () => {
  const { container } = render(${testTarget});
  const button = query(container, 'button')${bang};
  const shown = () => ${opts.router ? 'button' : `query(container, 'p')${bang}`}.textContent;
  expect(shown()).toContain('0');
  click(button);
  expect(shown()).toContain('1');
});
`;
  }

  // ── For the AI that works in this project ──────────────────────────────────
  Object.assign(files, agentFiles(opts));

  // ── README ───────────────────────────────────────────────────────────────--
  files['README.md'] = readme(opts);

  // ── .gitignore ─────────────────────────────────────────────────────────────
  files['.gitignore'] = 'node_modules\ndist\n.DS_Store\n*.local\n';

  return files;
}

// ─── Component templates ────────────────────────────────────────────────────--

function appComponent(opts) {
  // Plain counter app (no router), optionally i18n-aware. Shows beforeMount + onMount.
  const greeting = opts.i18n ? `{ t('greeting') }` : `{ "Hello, Clarity!" }`;
  const label    = opts.i18n ? `{ t('count', { n: count }) }` : `{ "Count: " } { count }`;
  const imports  = opts.i18n ? `import { t } from './${opts.typescript ? 'i18n' : 'i18n.js'}'\n\n` : '';
  return `${imports}component App() {
  state count = 0

  beforeMount {
    console.log('about to mount — initial count:', count)
  }

  onMount {
    console.log('mounted!')
  }

  render {
    <div class="card">
      <h1>${greeting}</h1>
      <p>${label}</p>
      <button on:click={ count++ }>Increment</button>
    </div>
  }
}
`;
}

// A small shared nav used across file-based pages.
const NAV = `      <nav>
        <Link to="/">Home</Link>
        <Link to="/about">About</Link>
        <Link to="/hello-world">Dynamic</Link>
      </nav>`;

function indexPage(opts) {
  const greeting = opts.i18n ? `{ t('greeting') }` : `{ "Welcome home" }`;
  const imports  = opts.i18n
    ? `import { Link } from '@ozsarman/clarityjs/router'\nimport { t } from '../src/${opts.typescript ? 'i18n' : 'i18n.js'}'\n\n`
    : `import { Link } from '@ozsarman/clarityjs/router'\n\n`;
  return `${imports}component Home() {
  state count = 0
  render {
    <div class="card">
${NAV}
      <h1>${greeting}</h1>
      <button on:click={ count++ }>Clicked { count } times</button>
    </div>
  }
}
`;
}

function aboutPage() {
  return `import { Link } from '@ozsarman/clarityjs/router'

component About() {
  render {
    <div class="card">
${NAV}
      <h1>{ "About" }</h1>
      <p>{ "Built with Clarity.js file-based routing." }</p>
    </div>
  }
}
`;
}

// pages/[slug].clarity → /:slug — receives a `params` prop from the pages router.
function dynamicPage(opts = {}) {
  return `import { Link } from '@ozsarman/clarityjs/router'

component DynamicPage(params${opts.typescript ? ': { slug: string }' : ''}) {
  render {
    <div class="card">
${NAV}
      <h1>{ "Dynamic route" }</h1>
      <p>{ "slug = " } { params.slug }</p>
    </div>
  }
}
`;
}

// pages/not-found.clarity → shown when no route matches; receives a `path` prop.
function notFoundPage(opts = {}) {
  return `import { Link } from '@ozsarman/clarityjs/router'

component NotFound(path${opts.typescript ? ': string' : ''}) {
  render {
    <div class="card">
${NAV}
      <h1>{ "404" }</h1>
      <p>{ "No page at " } { path }</p>
    </div>
  }
}
`;
}

function readme(opts) {
  const addons = [];
  if (opts.typescript) addons.push('TypeScript');
  if (opts.router) addons.push('Router');
  if (opts.i18n) addons.push('i18n');
  if (opts.testing) addons.push('Testing');
  if (opts.mobile) addons.push('Mobile (Capacitor)');
  const addonLine = addons.length ? `\n**Add-ons:** ${addons.join(', ')}\n` : '';

  return `# ${opts.projectName}

A ${opts.ssr ? 'server-rendered' : 'single-page'} app built with [Clarity.js](https://github.com/ozdemirsarman/clarity.js).
${addonLine}
## Getting started

\`\`\`bash
npm install
npm run dev
\`\`\`

${opts.ssr ? '## SSR\n\nPages are rendered on the server and hydrated in the browser (`src/entry-server`, `src/main`, `server.js`).\n\n```bash\nnpm run build\nnpm run serve\n```\n\n' : ''}## Scripts

${opts.ssr ? `- \`npm run dev\` — dev server with server-side rendering (Vite middleware)
- \`npm run build\` — client bundle (dist/client) and server render function (dist/server)
- \`npm run serve\` — serve the production build` : `- \`npm run dev\` — start the Vite dev server
- \`npm run build\` — production build
- \`npm run preview\` — preview the production build
- \`npm run deploy\` — build it and put it on Cloudflare Workers`}
${opts.mobile ? '- `npm run native` — build and copy it into the iOS and Android projects\n- `npm run ios`, `npm run android` — open the project in Xcode or Android Studio, to run it on a device\n' : ''}${opts.testing ? '- `npm test` — run the test suite\n' : ''}${opts.typescript ? '- `npm run typecheck` — compile, lint and type-check the project: the `.ts` files and the components (a component may use TypeScript: `state count: number = 0`, `component Card(title: string, tone?: Tone)`)\n' : ''}
${opts.mobile ? `## iOS and Android

The same app, inside a native shell made with [Capacitor](https://capacitorjs.com). Once, to make
the two native projects (they need Xcode and Android Studio; Capacitor's own setup page says which
versions):

\`\`\`bash
npx cap add ios
npx cap add android
\`\`\`

Then, after each change: \`npm run native\`, and \`npm run ios\` or \`npm run android\` to run it.
\`src/native.${opts.typescript ? 'ts' : 'js'}\` wires Android's back button${opts.router ? ' and links that open the app' : ''};
the app's name and id are in \`capacitor.config.json\`. The recipe, with more, is at
https://clarity-js.com/docs/mobile.

` : ''}${opts.ssr ? '' : `## Online

\`npm run deploy\` builds the app and puts it on [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/),
at \`https://${'<name>'}.${'<your subdomain>'}.workers.dev\`. The first time, Cloudflare's own tool (wrangler) opens the
browser to sign in; a free account is enough. \`npx clarity deploy --dry-run\` does everything but the upload. The
name and the folder are in \`wrangler.jsonc\`.

Once the project is a public repository on GitHub or GitLab, anyone can put a copy of it online from a button
(Cloudflare builds it with \`npm run build\` and reads the same \`wrangler.jsonc\`):

\`\`\`md
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=<the repository's address>)
\`\`\`

`}${opts.router ? `## Routing

File-based: every \`.clarity\` file under \`pages/\` becomes a route.

\`\`\`
pages/index.clarity       →  /
pages/about.clarity       →  /about
pages/[slug].clarity      →  /:slug   (params.slug)
pages/not-found.clarity   →  404 fallback
\`\`\`

The Vite plugin (\`scanPages: true\`) generates the route table and a \`Routes\`
component, imported in \`src/main.${opts.typescript ? 'ts' : 'js'}\` from \`virtual:clarity-pages\`.

` : ''}## Project structure

\`\`\`
${opts.router ? `pages/             # file-based routes
  index.clarity
  about.clarity
  [slug].clarity
  not-found.clarity
` : ''}src/
${opts.router ? '' : `  App.clarity      # root component
`}  main.${opts.typescript ? 'ts' : 'js'}          # entry point
${opts.i18n ? `  i18n.${opts.typescript ? 'ts' : 'js'}          # translations\n` : ''}${opts.mobile ? `  native.${opts.typescript ? 'ts' : 'js'}        # what only the iOS and Android app needs\n` : ''}  styles.css
\`\`\`
`;
}

/**
 * AGENTS.md (read by Codex, Cursor, Copilot, Gemini CLI and others) and CLAUDE.md (Claude Code),
 * which points at it. They say the one thing an agent cannot guess: this project is written in
 * a language it was not trained on, and the instructions for it came with the installed package.
 */
function agentFiles(opts) {
  const skill = 'node_modules/@ozsarman/clarityjs/skills/clarity';
  const where = opts.game
    ? 'the rules are in `src/rules.js` (plain JavaScript, no page), the page is `src/Game.clarity`'
    : (opts.router ? 'pages are files under `pages/` (a file is a route), shared pieces under `src/`' : 'the app starts at `src/App.clarity`');
  const agents = `# For AI agents working in this project

This is a [Clarity.js](https://clarity-js.com) project. Clarity.js is a compiled framework with a
small language of its own (\`.clarity\` files). It is not React, Vue or Svelte, and what you know
of their syntax does not apply here.

**Before you write or change a \`.clarity\` file, read \`${skill}/SKILL.md\`.**
It came with the installed version of the framework, so it matches it. Its references are
beside it: \`references/language.md\` (the whole language), \`references/recipes.md\` (routes,
data, server rendering, forms, tests) and \`references/porting.md\` (from React, Vue or Svelte).

Two rules:

1. **Do not invent syntax.** If it is not in \`references/language.md\`, it does not exist.
2. **Check before you say it is done:** \`npx clarity check path/File.clarity\` for every file
   you wrote or changed. It compiles the file and lints it: an error means it is not done, and a
   warning names something that is almost surely a mistake (\`npm run lint\` does the whole project).

## This project

- ${where[0].toUpperCase() + where.slice(1)}.
- \`npm run dev\` runs it${opts.testing || opts.game ? ', \`npm test\` tests it' : ''}, \`npm run build\` builds it.
${opts.typescript ? `- This project is TypeScript, and so are its components: parameters, state, computed, refs and
  actions may carry types, and a file may declare interfaces (\`references/language.md\` §22).
  \`npm run typecheck\` checks the whole project, components included: run it before you say it is done.
` : ''}- A component says what an AI agent may read and do on the page with \`ai:readable\`,
  \`ai:actionable\` and \`ai:forbidden\`. Give one to every component a person would want an
  assistant to operate, and put secrets in \`ai:forbidden\`.
${opts.game ? `- This is a game: the \`clarity-game\` and \`clarity-gl\` skills cover it
  (\`npx skills add https://github.com/ozdemirsarman/clarity.js\`).
` : `- For buttons, fields, dialogs, tabs, menus, toasts and tables there is \`@clarity-js/ui\`
  (\`npm i @clarity-js/ui\`; \`references/language.md\` §21 shows it). Do not write those again.
- For anything 3D, and for games: \`npx skills add https://github.com/ozdemirsarman/clarity.js\`
  (the \`clarity-gl\` and \`clarity-game\` skills).
`}`;
  return { 'AGENTS.md': agents, 'CLAUDE.md': '@AGENTS.md\n' };
}

module.exports = { buildFiles, agentFiles };
