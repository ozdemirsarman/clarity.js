#!/usr/bin/env node
/**
 * Clarity.js in bundlers other than Vite, as a user meets them.
 *
 * The framework, rollup-plugin-clarity and webpack-loader-clarity are packed as they would be
 * published, installed into a new project beside the real webpack 5 and Rollup 4, and one small
 * app (two components with scoped and module CSS, a pages folder, a shader file) is built four
 * ways:
 *
 *   rollup  · css 'inject'  · pages          rollup  · css 'extract'
 *   webpack · css 'inject'  · pages plugin   webpack · css 'import' through css-loader + MiniCssExtractPlugin
 *
 * Every build is then opened in a browser and used: the text is there, a click counts, the scoped
 * colour and the module class are applied, the second page is reached, the shader is a string.
 *
 * It installs from npm, so it needs the network and takes a minute or two: it is run before a
 * release, not with the unit tests.   node scripts/check-bundlers.mjs [--keep]
 * With CLARITY_E2E_CHROME=/path/to/chrome the builds are opened in that browser.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEEP = process.argv.includes('--keep');
const run = (cwd, cmd, args) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI: '1' } });
const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };

const app = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-bundlers-'));
let failed = 0;
const say = (ok, what, detail = '') => { if (!ok) failed++; console.log(`  ${ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m'} ${what}${detail ? ' — ' + detail : ''}`); };

try {
  // ── 1. the three packages, packed as they would be published ──
  const packs = path.join(app, '.packs'); fs.mkdirSync(packs);
  const pack = (dir) => path.join(packs, run(dir, 'npm', ['pack', '--silent', '--pack-destination', packs]).trim().split('\n').pop());
  const core = pack(ROOT), rollupPlugin = pack(path.join(ROOT, 'packages/rollup-plugin-clarity')), webpackLoader = pack(path.join(ROOT, 'packages/webpack-loader-clarity'));

  // ── 2. a project ──
  write(path.join(app, 'package.json'), JSON.stringify({ name: 'bundlers-app', private: true, type: 'module' }, null, 2));
  run(app, 'npm', ['install', '--no-audit', '--no-fund', '--silent', core, rollupPlugin, webpackLoader, 'rollup@4', 'webpack@5', 'css-loader@7', 'mini-css-extract-plugin@2']);
  const version = (name) => JSON.parse(fs.readFileSync(path.join(app, 'node_modules', name, 'package.json'), 'utf8')).version;
  console.log(`\nClarity ${version('@ozsarman/clarityjs')} with rollup ${version('rollup')} and webpack ${version('webpack')}, in ${app}\n`);

  write(path.join(app, 'src/Counter.clarity'), `component Counter(start) {
  state n = start
  render {
    <p class="counter">
      <button id="more" on:click={ () => { n = n + 1 } }>more</button>
      <span id="count" class={styles.big}>{n}</span>
    </p>
  }
}
<style scoped>
  button { color: rgb(200, 30, 40); }
</style>
<style module>
  .big { font-weight: 700; letter-spacing: 3px; }
</style>
`);
  const SHADER = 'void main() { gl_FragColor = vec4(1.0); }\n';
  write(path.join(app, 'src/wave.glsl'), SHADER);
  write(path.join(app, 'pages/index.clarity'), `import Counter from '../src/Counter.clarity'
import wave from '../src/wave.glsl'
component Home() {
  render {
    <main>
      <h1 id="title">Home</h1>
      <Counter start={3} />
      <a id="go" href="/about">About</a>
      <code id="shader">{wave.length}</code>
    </main>
  }
}
<style>
  body { margin: 7px; }
</style>
`);
  write(path.join(app, 'pages/about.clarity'), `component About() {
  render { <main><h1 id="title">About</h1></main> }
}
<style scoped>
  h1 { color: rgb(10, 120, 60); }
</style>
`);
  write(path.join(app, 'src/main.js'), `import { mount } from '@ozsarman/clarityjs/runtime';
import { Routes } from 'virtual:clarity-pages';
mount(Routes, document.getElementById('app'));
`);
  const page = (head, script) => `<!doctype html><meta charset="utf-8"><title>bundlers</title><link rel="icon" href="data:,">${head}<div id="app"></div>${script}\n`;

  // ── 3. four builds ──
  const builds = [];
  const { rollup } = await import(pathToFileURL(path.join(app, 'node_modules/rollup/dist/es/rollup.js')).href);
  const clarity = (await import(pathToFileURL(path.join(app, 'node_modules/rollup-plugin-clarity/index.js')).href)).default;
  for (const css of ['inject', 'extract']) {
    const name = `rollup-${css}`, out = path.join(app, 'dist', name);
    try {
      const warnings = [];
      const bundle = await rollup({ input: path.join(app, 'src/main.js'), plugins: [clarity({ css, scanPages: true, root: app, types: css === 'extract' })], onwarn: (w) => warnings.push(w.message) });
      const { output } = await bundle.write({ dir: out, format: 'es', sourcemap: true }); await bundle.close();
      write(path.join(out, 'index.html'), page(css === 'extract' ? '<link rel="stylesheet" href="/clarity.css">' : '', '<script type="module" src="/main.js"></script>'));
      const files = output.map((o) => o.fileName);
      say(warnings.length === 0, `${name}: built without a warning`, warnings.slice(0, 2).join(' | ') || `${files.length} files`);
      say(output.filter((o) => o.type === 'chunk').length >= 3, `${name}: each page is a chunk of its own`, files.filter((f) => f.endsWith('.js')).join(', '));
      if (css === 'extract') {
        const sheet = fs.existsSync(path.join(out, 'clarity.css')) ? fs.readFileSync(path.join(out, 'clarity.css'), 'utf8') : '';
        say(/rgb\(200, 30, 40\)/.test(sheet) && /rgb\(10, 120, 60\)/.test(sheet) && /margin: 7px/.test(sheet), `${name}: one CSS file holds every component's styles`, `${sheet.length} bytes`);
        say(!files.filter((f) => f.endsWith('.js')).some((f) => /200, ?30, ?40|10, ?120, ?60/.test(fs.readFileSync(path.join(out, f), 'utf8'))), `${name}: no CSS is left in the JavaScript`);
        say(files.some((f) => f.endsWith('Counter.clarity.d.ts')), `${name}: types: true wrote a .d.ts for each component`, files.filter((f) => f.endsWith('.d.ts')).join(', '));
      }
      builds.push([name, out, css]);
    } catch (err) { say(false, `${name}: builds`, String(err.message ?? err).split('\n').slice(0, 3).join(' ')); }
  }

  const { createRequire } = await import('node:module');
  const need = createRequire(path.join(app, 'package.json'));
  const webpack = need('webpack'), MiniCss = need('mini-css-extract-plugin'), ClarityPages = need('webpack-loader-clarity/plugin');
  for (const css of ['inject', 'import']) {
    const name = `webpack-${css}`, out = path.join(app, 'dist', name);
    try {
      const stats = await new Promise((done, fail) => webpack({
        context: app, mode: 'production', devtool: 'source-map', entry: './src/main.js',
        output: { path: out, filename: 'main.js', chunkFilename: '[name].[contenthash:6].js', publicPath: '/' },
        module: { rules: [
          { test: /\.clarity$/, loader: 'webpack-loader-clarity', options: { css } },
          { test: /\.(glsl|vert|frag)$/, type: 'asset/source' },
          ...(css === 'import' ? [{ test: /\.css$/, use: [MiniCss.loader, 'css-loader'] }] : []),
        ] },
        plugins: [new ClarityPages({ pagesDir: 'pages' }), ...(css === 'import' ? [new MiniCss({ filename: 'styles.css', chunkFilename: '[name].[contenthash:6].css' })] : [])],
      }, (err, s) => (err ? fail(err) : done(s))));
      const info = stats.toJson({ all: false, errors: true, warnings: true, assets: true });
      if (info.errors.length) throw new Error(info.errors.map((e) => e.message).join('\n'));
      const files = info.assets.map((a) => a.name);
      const sheets = files.filter((f) => f.endsWith('.css'));
      write(path.join(out, 'index.html'), page(sheets.filter((f) => f === 'styles.css').map((f) => `<link rel="stylesheet" href="/${f}">`).join(''), '<script src="/main.js"></script>'));
      say(info.warnings.length === 0, `${name}: built without a warning`, info.warnings.slice(0, 2).map((w) => w.message.split('\n')[0]).join(' | ') || `${files.length} files`);
      say(files.filter((f) => f.endsWith('.js')).length >= 3, `${name}: each page is a chunk of its own`, files.filter((f) => f.endsWith('.js')).join(', '));
      if (css === 'import') {
        const all = sheets.map((f) => fs.readFileSync(path.join(out, f), 'utf8')).join('\n');
        say(sheets.length > 0 && /200, ?30, ?40/.test(all) && /10, ?120, ?60/.test(all), `${name}: the CSS went through css-loader and MiniCssExtractPlugin`, sheets.join(', '));
        say(!files.filter((f) => f.endsWith('.js')).some((f) => /200, ?30, ?40|10, ?120, ?60/.test(fs.readFileSync(path.join(out, f), 'utf8'))), `${name}: no CSS is left in the JavaScript`);
      }
      builds.push([name, out, css]);
    } catch (err) { say(false, `${name}: builds`, String(err.message ?? err).split('\n').slice(0, 4).join(' ')); }
  }

  // a mistake in a component is reported with its place
  try {
    write(path.join(app, 'src/Broken.clarity'), 'component Broken() {\n  render { <div> }\n}\n');
    write(path.join(app, 'src/broken.js'), `import Broken from './Broken.clarity'; console.log(Broken);\n`);
    let message = '';
    try { await rollup({ input: path.join(app, 'src/broken.js'), plugins: [clarity({ root: app })], onwarn() {} }); } catch (err) { message = `${err.message} @ ${err.loc?.line ?? '?'}`; }
    say(/Broken\.clarity|line|2/.test(message) && message !== '', 'rollup: a mistake in a component stops the build and names the place', message.split('\n')[0].slice(0, 110));
    const stats = await new Promise((done, fail) => webpack({ context: app, mode: 'development', entry: './src/broken.js', output: { path: path.join(app, 'dist/broken') }, module: { rules: [{ test: /\.clarity$/, loader: 'webpack-loader-clarity' }] } }, (err, s) => (err ? fail(err) : done(s))));
    const errors = stats.toJson({ all: false, errors: true }).errors;
    say(errors.length > 0 && /Broken\.clarity/.test(errors[0].moduleName ?? errors[0].message), 'webpack: a mistake in a component is an error of the build and names the file', (errors[0]?.message ?? '').split('\n').slice(0, 2).join(' ').slice(0, 110));
  } catch (err) { say(false, 'a mistake in a component is reported', String(err.message ?? err).slice(0, 200)); }

  // ── 4. each build, in a browser ──
  const { chromium } = await import(pathToFileURL(path.join(ROOT, 'node_modules/playwright/index.mjs')).href);
  // CLARITY_E2E_CHROME: a browser of your own (the same variable the e2e tests read); without it, Playwright's
  const own = process.env.CLARITY_E2E_CHROME;
  const browser = await chromium.launch(own ? { executablePath: own } : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.map': 'application/json' };
  for (const [name, out, css] of builds) {
    const server = http.createServer((q, r) => { const u = q.url.split('?')[0]; let f = path.join(out, u); if (!path.extname(u)) f = path.join(out, 'index.html'); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } }); }).listen(0);
    const tab = await browser.newPage(); const problems = [];
    tab.on('pageerror', (e) => problems.push(String(e.message))); tab.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
    try {
      await tab.goto(`http://localhost:${server.address().port}/`);
      await tab.waitForSelector('#count', { timeout: 15000 });
      const before = await tab.textContent('#count'); await tab.click('#more'); await tab.click('#more');
      const seen = await tab.evaluate(() => ({ title: document.querySelector('#title').textContent, count: document.querySelector('#count').textContent, button: getComputedStyle(document.querySelector('#more')).color,
        weight: getComputedStyle(document.querySelector('#count')).fontWeight, margin: getComputedStyle(document.body).marginTop, shader: document.querySelector('#shader').textContent, tags: document.querySelectorAll('style[data-clarity]').length }));
      say(seen.title === 'Home' && before === '3' && seen.count === '5', `${name}: the page renders and a click counts`, `${before} → ${seen.count}`);
      say(seen.button === 'rgb(200, 30, 40)' && seen.weight === '700' && seen.margin === '7px', `${name}: scoped, module and global CSS are applied`, `${seen.button}, weight ${seen.weight}, margin ${seen.margin}`);
      say(seen.shader === String(SHADER.length), `${name}: the shader file is a string`, `${seen.shader} characters`);
      say(css === 'inject' ? seen.tags >= 2 : seen.tags === 0, `${name}: ${css === 'inject' ? 'each component brought its own <style>' : 'no <style> is added by script'}`, `${seen.tags} tags`);
      await tab.click('#go'); await tab.waitForFunction(() => document.querySelector('#title')?.textContent === 'About', null, { timeout: 15000 });
      await tab.waitForFunction(() => getComputedStyle(document.querySelector('#title')).color === 'rgb(10, 120, 60)', null, { timeout: 15000 });
      say(true, `${name}: the second page loads when it is visited, with its own CSS`, await tab.evaluate(() => location.pathname));
      say(problems.length === 0, `${name}: nothing in the console`, problems.slice(0, 2).join(' | '));
    } catch (err) { say(false, `${name}: runs in a browser`, String(err.message ?? err).split('\n')[0] + (problems.length ? ' · ' + problems.slice(0, 2).join(' | ') : '')); }
    await tab.close(); server.close();
  }
  await browser.close();
} finally {
  if (KEEP) console.log(`\nkept: ${app}`); else fs.rmSync(app, { recursive: true, force: true });
}
console.log(failed ? `\n\x1b[31m${failed} failed\x1b[0m` : '\n\x1b[32mEvery bundler builds the app, and it runs.\x1b[0m');
process.exit(failed ? 1 : 0);
