#!/usr/bin/env node
/**
 * @clarity-js/ui in a real browser.
 *
 * Serves packages/clarity-ui/demo/Demo.clarity (every component on one page) with the package as it
 * is built for npm, opens it in Chromium and uses each component the way a person does: with the
 * pointer, and with the keyboard alone. What it checks is what the page then is: what is shown, where
 * the focus went, what a screen reader is told (roles, names, states).
 *
 *   node scripts/check-ui.mjs                 run the checks
 *   node scripts/check-ui.mjs --serve         only serve the page (to look at it yourself)
 *   node scripts/check-ui.mjs --shots DIR     also save pictures of the page (light, dark, a phone)
 *   node scripts/check-ui.mjs --debug         when a check fails, say what the page heard last
 *   node scripts/check-ui.mjs --installed     instead: pack the core and the library as npm will, install
 *                                             the two tarballs with Vite in a new project, build it, and use
 *                                             what was built (needs the network, about a minute)
 *   CLARITY_E2E_CHROME=/path/to/chrome        use an installed browser instead of Playwright's
 *   CLARITY_UI_AXE=/path/to/axe.min.js        also run axe-core's accessibility rules on the page
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { transformComponent } from '../src/bundler.js';
import { buildUI, UI_DIR } from './build-ui.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const shotsDir = args.includes('--shots') ? path.resolve(args[args.indexOf('--shots') + 1] ?? 'ui-shots') : null;

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>@clarity-js/ui</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/ui/styles.css">
<style>
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background: #fff; color: #16181d; }
  .demo { max-width: 920px; margin: 0 auto; padding: 32px 24px 120px; background: var(--cui-paper); color: var(--cui-ink); min-height: 100vh; box-sizing: border-box; }
  .demo-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .demo h1 { font-family: var(--cui-display); font-size: 2rem; font-weight: 800; letter-spacing: -0.025em; margin: 0; }
  .demo h2 { font-family: var(--cui-display); font-size: 1.2rem; font-weight: 800; margin: 44px 0 16px; }
  .demo-row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 12px; }
  .demo-col { display: flex; flex-direction: column; gap: 12px; }
  .demo-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px 20px; }
  .demo .cui-breadcrumbs { margin-bottom: 22px; }
  .demo .cui-accordion { margin: 30px 0 22px; }
  .demo-out { margin: 14px 0 0; font-size: 0.9rem; color: var(--cui-ink-2); }
  .demo-badge { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 0.82rem; font-weight: 650; background: var(--cui-mist); }
  .demo-owner { background: var(--cui-sun); color: var(--cui-on-sun); }
  .demo-out + .cui-table-wrap { margin-top: 16px; }
</style>
<script type="importmap">{ "imports": { "@ozsarman/clarityjs/runtime": "/core/runtime.js", "@clarity-js/ui": "/ui/index.js" } }</script>
</head>
<body>
<div id="app"></div>
<script type="module">
  import { mount } from '@ozsarman/clarityjs/runtime';
  import { Demo } from '/demo.js';
  import * as ui from '@clarity-js/ui';
  window.ui = ui;
  mount(Demo, document.getElementById('app'));
  window.ready = true;
</script>
</body>
</html>`;

/** The demo page and the built package, over HTTP, as a browser with no bundler loads them. */
export function serveDemo() {
  const built = buildUI();
  const demo = transformComponent(fs.readFileSync(path.join(UI_DIR, 'demo/Demo.clarity'), 'utf8'), path.join(UI_DIR, 'demo/Demo.clarity')).code;
  const send = (res, type, body) => { res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url === '/') return send(res, 'text/html; charset=utf-8', PAGE);
    if (url === '/demo.js') return send(res, 'text/javascript', demo);
    if (url === '/ui/styles.css') return send(res, 'text/css', fs.readFileSync(path.join(UI_DIR, 'styles.css')));
    if (url.startsWith('/ui/') && built.has(url.slice(4))) return send(res, 'text/javascript', built.get(url.slice(4)));
    if (url.startsWith('/core/')) {
      const file = path.join(ROOT, 'src', path.normalize(url.slice(6)));
      if (file.startsWith(path.join(ROOT, 'src')) && fs.existsSync(file)) return send(res, 'text/javascript', fs.readFileSync(file));
    }
    res.writeHead(404); res.end('not found');
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() })));
}

if (args.includes('--serve')) {
  const { url } = await serveDemo();
  console.log(`@clarity-js/ui demo: ${url}  (Ctrl+C to stop)`);
} else if (args.includes('--installed')) {
  process.exit(await installed());
} else {
  process.exit(await run());
}

/** The library as a project gets it: from its tarball, beside the core's, built by Vite, used in a browser. */
async function installed() {
  const { spawnSync } = await import('node:child_process'), os = await import('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-ui-installed-'));
  const sh = (cmd, cwd) => { const r = spawnSync(cmd, { cwd, shell: true, encoding: 'utf8' }); if (r.status !== 0) throw new Error(`${cmd}\n${r.stdout}${r.stderr}`); return r.stdout; };
  let failed = 0;
  const say = (ok, name, why = '') => { if (!ok) failed++; console.log(`  ${ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m'} ${name}${ok || !why ? '' : `\n    \x1b[31m${why}\x1b[0m`}`); };
  console.log('\n@clarity-js/ui, installed from its tarball\n');
  try {
    sh(`npm pack --pack-destination "${dir}"`, ROOT); sh(`npm pack --pack-destination "${dir}"`, UI_DIR);
    const tarballs = fs.readdirSync(dir).filter((f) => f.endsWith('.tgz'));
    say(tarballs.length === 2, `packed: ${tarballs.join(', ')}`);
    const app = path.join(dir, 'app'); fs.mkdirSync(path.join(app, 'src'), { recursive: true });
    const write = (file, text) => fs.writeFileSync(path.join(app, file), text);
    write('package.json', JSON.stringify({ name: 'ui-installed', private: true, type: 'module' }));
    write('vite.config.js', `import { defineConfig } from 'vite';\nimport clarity from '@ozsarman/clarityjs/vite';\nexport default defineConfig({ plugins: [clarity()] });\n`);
    write('index.html', '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>ui</title><link rel="icon" href="data:,"></head><body><div id="app"></div><script type="module" src="/src/main.js"></script></body></html>');
    write('src/main.js', `import '@clarity-js/ui/styles.css';\nimport { mount } from '@ozsarman/clarityjs/runtime';\nimport { App } from './App.clarity';\nmount(App, document.getElementById('app'));\nwindow.ready = true;\n`);
    write('src/App.clarity', `import { Button, Input, Dialog, Tabs, Menu, MenuItem, Toaster, Table, toast } from '@clarity-js/ui'

component App() {
  state name = "Ada"
  state open = false
  state tab = "a"
  state n = 0
  render {
    <main>
      <Button id="b" variant="accent" on:click={ n++, toast.success("Saved " + n) }>Save</Button>
      <Input id="i" label="Name" bind:value={ name } />
      <Button id="o" variant="outline" on:click={ open = true }>Open</Button>
      <Dialog id="d" bind:open={ open } title="Hello"><p>{ name }</p></Dialog>
      <Tabs id="t" bind:value={ tab } tabs={ [{ value: "a", label: "A" }, { value: "b", label: "B" }] }><p slot="a">first</p><p slot="b">second</p></Tabs>
      <Menu id="m" label="More"><MenuItem id="mi" on:click={ n = n + 10 }>Ten</MenuItem></Menu>
      <Table id="tb" rows={ [{ id: 1, v: 2 }, { id: 2, v: 1 }] } rowKey="id" columns={ [{ key: "v", label: "V", sortable: true }] } />
      <p id="out">{ name }|{ n }|{ tab }</p>
      <Toaster />
    </main>
  }
}
`);
    sh(`npm install --no-audit --no-fund ${tarballs.map((f) => `"${path.join(dir, f)}"`).join(' ')} vite@5`, app);
    const peer = JSON.parse(fs.readFileSync(path.join(app, 'node_modules/@clarity-js/ui/package.json'), 'utf8'));
    say(fs.existsSync(path.join(app, 'node_modules/@clarity-js/ui/dist/index.js')) && !fs.existsSync(path.join(app, 'node_modules/@clarity-js/ui/demo')) && !fs.existsSync(path.join(app, 'node_modules/@clarity-js/ui/node_modules')), `installed: @clarity-js/ui ${peer.version} with nothing of its own in node_modules, and without the demo page`);
    sh('npx vite build', app);
    const assets = fs.readdirSync(path.join(app, 'dist/assets'));
    say(assets.some((f) => f.endsWith('.css')) && assets.some((f) => f.endsWith('.js')), `built by Vite: ${assets.join(', ')}`);

    const dist = path.join(app, 'dist'), types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
    const server = http.createServer((req, res) => { let f = path.join(dist, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dist, 'index.html'); res.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const { chromium } = await import(pathToFileURL(path.join(ROOT, 'node_modules/playwright/index.mjs')).href);
    const own = process.env.CLARITY_E2E_CHROME, browser = await chromium.launch(own ? { executablePath: own } : {}), page = await browser.newPage();
    const said = []; page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') said.push(m.text()); }); page.on('pageerror', (e) => said.push(e.message));
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => window.ready === true);
      await page.click('#b'); await page.fill('#i', 'Deniz'); await page.click('#t [role=tab]:nth-child(2)'); await page.click('#m'); await page.click('#mi');
      const out = await page.innerText('#out'), toastText = await page.innerText('.cui-toast-text');
      say(out === 'Deniz|11|b' && toastText === 'Saved 1', 'the app and the library share one runtime: a press, a bound field, tabs, a menu and a toast all write and read the same state', `${out} / ${toastText}`);
      await page.click('#o'); await page.waitForFunction(() => document.querySelector('#d').matches(':modal'));
      say(await page.innerText('#d .cui-dialog-body') === 'Deniz', 'the dialog opens as a modal and shows the state');
      await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('#d').open);
      await page.click('#tb th button');
      say(await page.evaluate(() => [...document.querySelectorAll('#tb tbody td')].map((t) => t.textContent.trim()).join()) === '1,2', 'the table sorts');
      const yellow = await page.evaluate(() => getComputedStyle(document.querySelector('#b')).backgroundColor);
      say(yellow === 'rgb(255, 201, 51)', `the stylesheet came with it (${yellow})`);
      say(said.length === 0, 'nothing was said in the console', said.join(' | '));
    } finally { await browser.close(); server.close(); }
  } catch (e) { say(false, 'could not finish', String(e.message).split('\n').slice(0, 6).join(' / ')); }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(`\n${failed ? `\x1b[31m${failed} failed\x1b[0m` : '\x1b[32mall passed\x1b[0m'}\n`);
  return failed ? 1 : 0;
}

async function run() {
  const { chromium } = await import(pathToFileURL(path.join(ROOT, 'node_modules/playwright/index.mjs')).href);
  const own = process.env.CLARITY_E2E_CHROME;
  const browser = await chromium.launch(own ? { executablePath: own } : {});
  const site = await serveDemo();
  const results = [];
  const check = async (name, fn) => {
    try { await fn(); results.push({ name, ok: true }); console.log(`  \x1b[32m✓\x1b[0m ${name}`); }
    catch (e) {
      results.push({ name, ok: false }); console.log(`  \x1b[31m✗\x1b[0m ${name}\n    \x1b[31m${String(e.message).split('\n')[0]}\x1b[0m`);
      if (args.includes('--debug')) console.log('    last events: ' + (await page.evaluate(() => (window.__events ?? []).slice(-24).join(' → ')).catch(() => '?')));
    }
  };
  const assert = (c, m) => { if (!c) throw new Error(m ?? 'assertion failed'); };
  const eq = (a, b, m) => { if (a !== b) throw new Error(`${m ? m + ': ' : ''}expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };

  const context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
  await page.goto(site.url);
  await page.waitForFunction(() => window.ready === true);
  if (args.includes('--debug')) await page.evaluate(() => { window.__events = []; for (const t of ['keydown', 'focusin', 'click', 'scroll', 'pointerdown', 'open', 'close']) document.addEventListener(t, (e) => window.__events.push(t + ':' + (e.target.id || e.target.nodeName || 'window') + (e.key ? ':' + e.key : '')), true); });
  const text = (sel) => page.locator(sel).innerText();
  /** Some things happen a moment later (a dialog's close event, a toast leaving): wait for the text to be what it should. */
  const becomes = async (sel, want, m) => { try { await page.waitForFunction(([s, w]) => document.querySelector(s)?.innerText === w, [sel, want], { timeout: 2000 }); } catch { eq(await text(sel), want, m); } };
  const active = () => page.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.getAttribute('role') || a.tagName.toLowerCase()) + (a.id ? '' : ':' + a.textContent.trim()) : null; });
  const shot = async (name, opts = {}) => { if (shotsDir) { fs.mkdirSync(shotsDir, { recursive: true }); await page.screenshot({ path: path.join(shotsDir, name + '.png'), fullPage: true, ...opts }); } };

  console.log(`\n@clarity-js/ui in ${own ? path.basename(own) : 'Chromium'} ${browser.version()}\n`);

  await check('the page is drawn: every component is there, and nothing was said in the console', async () => {
    for (const sel of ['.cui-button', '.cui-input', 'textarea.cui-input', 'select.cui-input', '.cui-check-input', '.cui-switch-input', 'dialog.cui-dialog', '.cui-tabs', '.cui-tooltip', '.cui-menu', '.cui-toaster', '.cui-table', '.cui-accordion', '.cui-radio-group', '.cui-slider', '.cui-progress', '.cui-popover', 'dialog.cui-drawer', '.cui-pagination', '.cui-breadcrumbs']) assert(await page.locator(sel).count() > 0, `${sel} is on the page`);
    eq(problems.join(' | '), '');
  });
  await shot('light');

  await check('Button: a press is one click; while it waits it keeps the focus and holds further presses back; a disabled one does nothing', async () => {
    await page.click('#b-primary'); await page.click('#b-accent');
    eq(await text('#clicks'), '2 clicks');
    await page.focus('#b-primary'); await page.keyboard.press('Enter'); await page.keyboard.press(' ');
    eq(await text('#clicks'), '4 clicks', 'Enter and the space bar press it');
    await page.click('#b-loading');
    eq(await page.getAttribute('#b-loading', 'aria-busy'), 'true'); assert(await page.locator('#b-loading .cui-spinner').count() === 1, 'a spinner is shown');
    eq(await active(), 'b-loading', 'the focus stays on a button that is waiting');
    await page.evaluate(() => { const b = document.querySelector('#b-loading'); b.click(); b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });   // held back: only one save, one toast
    await page.waitForFunction(() => document.querySelector('#b-loading').getAttribute('aria-busy') === null);
    eq(await page.locator('.cui-toast').count(), 1, 'one save, however often it was pressed');
    await page.click('.cui-toast-close');
    eq(await page.locator('.cui-toast').count(), 0);
    eq(await page.evaluate(() => getComputedStyle(document.querySelector('#b-primary')).borderRadius !== '0px' && document.querySelector('#b-primary').type), 'button', 'a button does not submit a form unless asked to');
  });

  await check('Input, Textarea: typing writes the bound state; the label, the hint and the error belong to the field; an error marks it invalid', async () => {
    await page.fill('#f-name', 'Deniz');
    assert((await text('#fields-out')).startsWith('Deniz · no mail'), await text('#fields-out'));
    await page.click('label[for="f-mail"]'); eq(await active(), 'f-mail', 'pressing the label goes to its field');
    await page.keyboard.type('not-an-address');
    eq(await page.getAttribute('#f-mail', 'aria-invalid'), 'true');
    const described = (await page.getAttribute('#f-mail', 'aria-describedby')).split(' ');
    eq(described.join(), 'f-mail-hint,f-mail-error');
    eq(await text('#f-mail-error'), 'That does not look like an e-mail address.');
    eq(await page.getAttribute('#f-mail-error', 'aria-live'), 'polite', 'the error is read out when it appears');
    await page.fill('#f-mail', 'deniz@example.com');
    eq(await page.getAttribute('#f-mail', 'aria-invalid'), null); eq(await page.getAttribute('#f-mail', 'aria-describedby'), 'f-mail-hint');
    await page.fill('#f-note', 'two\nlines');
    assert((await text('#fields-out')).endsWith('9 chars'), await text('#fields-out'));
    eq(await page.getAttribute('#f-name', 'required'), ''); assert(await page.locator('label[for="f-name"] .cui-required').count() === 1, 'a required field shows it');
    eq(await page.getAttribute('#f-name', 'autocomplete'), 'name', 'what is written on <Input> lands on the <input>');
  });

  await check('Select: a choice writes the bound state with the option\'s own value (a number stays a number); a disabled option cannot be chosen', async () => {
    await page.selectOption('#f-plan', 'Company');
    assert((await text('#fields-out')).includes(' · Company · '), await text('#fields-out'));
    eq(await page.inputValue('#f-seats'), '5', 'the select shows the state it was given');
    await page.selectOption('#f-seats', '25');
    assert((await text('#fields-out')).includes('number:25'), await text('#fields-out'));
    eq(await page.locator('#f-seats option[disabled]').count(), 2, 'the placeholder and the disabled choice');
  });

  await check('Checkbox, Switch: the label turns them, the space bar turns them, and a switch says it is one', async () => {
    await page.click('text=I have read the terms');
    assert((await text('#checks-out')).startsWith('agreed'), await text('#checks-out'));
    await page.focus('#c-agree'); await page.keyboard.press(' ');
    assert((await text('#checks-out')).startsWith('not agreed'), await text('#checks-out'));
    eq(await page.evaluate(() => document.querySelector('#c-some').indeterminate), true, 'neither on nor off');
    await page.click('#c-some');
    eq(await page.evaluate(() => document.querySelector('#c-some').indeterminate), false);
    eq(await page.getAttribute('#s-lock', 'role'), 'switch');
    await page.focus('#s-lock'); await page.keyboard.press(' ');
    assert((await text('#checks-out')).endsWith('locked'), await text('#checks-out'));
    eq(await page.evaluate(() => document.querySelector('#s-lock').checked), true);
    await page.keyboard.press(' ');
  });

  await check('Dialog: it opens as a modal with its name and description, the keyboard stays inside, Escape closes it and the focus goes back', async () => {
    await page.click('#d-open');
    eq(await text('#dialog-out'), 'open');
    assert(await page.evaluate(() => document.querySelector('#d').matches(':modal')), 'opened with showModal(): the page behind cannot be reached');
    eq(await page.evaluate(() => document.getElementById(document.querySelector('#d').getAttribute('aria-labelledby')).textContent), 'Remove Hedy Lamarr?');
    eq(await page.evaluate(() => document.getElementById(document.querySelector('#d').getAttribute('aria-describedby')).textContent), 'She loses access to this workspace at once.');
    eq(await active(), 'd-why', 'the focus is on the first thing in the dialog');
    const seen = new Set();
    for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); seen.add(await page.evaluate(() => !!document.activeElement.closest('#d') || document.activeElement === document.body || document.activeElement === document.documentElement)); }
    assert(!seen.has(false), 'Tab never reaches the page behind');
    await page.keyboard.press('Escape');
    await becomes('#dialog-out', 'closed'); eq(await page.evaluate(() => document.querySelector('#d').open), false);
    eq(await active(), 'd-open', 'the focus is back on the button that opened it');
  });

  await check('Dialog: a press beside it closes it, its own buttons close it, and with dismissable off only its buttons do', async () => {
    await page.click('#d-open');
    await page.mouse.click(8, 8);                                                    // the backdrop
    await becomes('#dialog-out', 'closed');
    await page.click('#d-open'); await page.click('#d-keep');
    await becomes('#dialog-out', 'closed');
    await page.click('#d-open'); await page.click('#d .cui-dialog-close');
    await becomes('#dialog-out', 'closed');
    await page.click('text=Only its own buttons close the dialog');
    await page.click('#d-open');
    await page.mouse.click(8, 8); await page.waitForTimeout(150); eq(await text('#dialog-out'), 'open', 'a press beside it is ignored');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150); eq(await text('#dialog-out'), 'open', 'Escape is ignored');
    await page.click('#d-remove');
    await becomes('#dialog-out', 'closed'); eq(await page.locator('#tbl tbody tr').count(), 3, 'the member was removed');
    await page.click('.cui-toast-action');                                           // Undo
    eq(await page.locator('#tbl tbody tr').count(), 4); eq(await page.locator('.cui-toast').count(), 0, 'the toast left with its action');
    await page.click('text=Only its own buttons close the dialog');
  });

  await check('Tabs: one panel at a time; the arrows move and choose, Home and End go to the ends, a disabled tab is passed over', async () => {
    const state = () => page.evaluate(() => [...document.querySelectorAll('#t [role=tab]')].map((b) => b.getAttribute('aria-selected') + b.tabIndex).join(' ') + ' | ' + [...document.querySelectorAll('#t [role=tabpanel]')].map((p) => (p.hidden ? '-' : p.textContent.trim().slice(0, 12))).join(''));
    eq(await state(), 'true0 false-1 false-1 false-1 | Your name an---');
    eq(await page.getAttribute('#t [role=tablist]', 'aria-label'), 'Account');
    await page.click('#t [role=tab]:nth-child(2)');
    eq(await text('#tabs-out'), 'billing');
    await page.keyboard.press('ArrowRight'); eq(await text('#tabs-out'), 'team'); eq(await page.evaluate(() => document.activeElement.getAttribute('role') + ':' + document.activeElement.textContent), 'tab:Team', 'the focus moved with the choice');
    await page.keyboard.press('ArrowRight'); eq(await text('#tabs-out'), 'profile', 'past the disabled tab, round to the first');
    await page.keyboard.press('End'); eq(await text('#tabs-out'), 'team');
    await page.keyboard.press('Home'); eq(await text('#tabs-out'), 'profile');
    await page.keyboard.press('ArrowLeft'); eq(await text('#tabs-out'), 'team');
    await page.click('#t [role=tab][aria-disabled=true]', { force: true }); eq(await text('#tabs-out'), 'team', 'a disabled tab is not chosen');
    const ok = await page.evaluate(() => [...document.querySelectorAll('#t [role=tab]')].every((b) => { const p = document.getElementById(b.getAttribute('aria-controls')); return p && p.getAttribute('aria-labelledby') === b.id && p.getAttribute('role') === 'tabpanel'; }));
    assert(ok, 'each tab names its panel, and each panel its tab');
    await page.keyboard.press('Tab'); eq(await page.evaluate(() => document.activeElement.getAttribute('role')), 'tabpanel', 'Tab goes from the tabs into the panel');
  });

  await check('Tooltip: it appears beside its thing with the pointer and with the keyboard, inside the window, and goes on Escape; the thing is told what describes it', async () => {
    const tip = '#tip .cui-tooltip-tip';
    eq(await page.evaluate(() => document.getElementById(document.querySelector('#tip-btn').getAttribute('aria-describedby')).textContent), 'Copy the invitation link');
    eq(await page.getAttribute(tip, 'role'), 'tooltip'); eq(await page.locator(tip).isVisible(), false);
    await page.evaluate(() => document.querySelector('#tip-btn').scrollIntoView({ block: 'center' }));
    await page.hover('#tip-btn'); await page.waitForSelector(tip + '[data-open]');
    const box = await page.evaluate(() => { const t = document.querySelector('#tip .cui-tooltip-tip').getBoundingClientRect(), b = document.querySelector('#tip-btn').getBoundingClientRect(); return { above: t.bottom <= b.top + 1, centred: Math.abs((t.left + t.right) / 2 - (b.left + b.right) / 2) < 2, inside: t.left >= 0 && t.right <= innerWidth && t.top >= 0, top: document.querySelector('#tip .cui-tooltip-tip').matches(':popover-open') }; });
    assert(box.above && box.centred && box.inside, 'above its button, centred, inside the window: ' + JSON.stringify(box));
    assert(box.top, 'in the top layer');
    await page.mouse.move(5, 5); await page.waitForSelector(tip + ':not([data-open])', { state: 'attached' });
    await page.focus('#tip-btn'); await page.waitForSelector(tip + '[data-open]');
    await page.keyboard.press('Escape'); eq(await page.locator(tip).isVisible(), false, 'Escape takes it away');
    await page.evaluate(() => { const b = document.querySelector('#tip-btn'); window.scrollBy(0, b.getBoundingClientRect().top - 6); });   // the button at the head of the window
    await page.evaluate(() => document.activeElement.blur()); await page.focus('#tip-btn'); await page.waitForSelector(tip + '[data-open]');
    const flipped = await page.evaluate(() => { const t = document.querySelector('#tip .cui-tooltip-tip').getBoundingClientRect(), b = document.querySelector('#tip-btn').getBoundingClientRect(); return { below: t.top >= b.bottom - 1, inside: t.top >= 0, side: document.querySelector('#tip .cui-tooltip-tip').getAttribute('data-side') }; });
    assert(flipped.below && flipped.inside && flipped.side === 'bottom', 'with no room above its button it goes under it: ' + JSON.stringify(flipped));
    await page.keyboard.press('Escape');
  });

  await check('Menu: the button says what it opens; the keyboard opens it, moves in it, jumps by letter, and Escape goes back to the button', async () => {
    const btn = '#m', list = '#m ~ .cui-menu-list';
    eq(await page.getAttribute(btn, 'aria-haspopup'), 'menu'); eq(await page.getAttribute(btn, 'aria-expanded'), 'false');
    eq(await page.evaluate(() => document.getElementById(document.querySelector('#m').getAttribute('aria-controls')).getAttribute('role')), 'menu');
    await page.focus(btn); await page.keyboard.press('ArrowDown');
    eq(await page.getAttribute(btn, 'aria-expanded'), 'true'); assert(await page.locator(list).isVisible(), 'the list is shown');
    assert(await page.evaluate(() => document.querySelector('#m ~ .cui-menu-list').matches(':popover-open')), 'in the top layer');
    eq(await active(), 'm-rename', 'the focus is on the first item');
    await page.keyboard.press('ArrowDown'); eq(await active(), 'm-copy');
    await page.keyboard.press('ArrowDown'); eq(await active(), 'm-delete', 'a disabled item is passed over');
    await page.keyboard.press('ArrowDown'); eq(await active(), 'm-rename', 'round to the first');
    await page.keyboard.press('End'); eq(await active(), 'm-delete'); await page.keyboard.press('Home'); eq(await active(), 'm-rename');
    await page.keyboard.press('d'); eq(await active(), 'm-copy', 'a letter jumps to the item that starts with it'); await page.keyboard.press('d'); eq(await active(), 'm-delete');
    await page.keyboard.press('Escape');
    eq(await page.getAttribute(btn, 'aria-expanded'), 'false'); eq(await active(), 'm', 'the focus is back on the button'); eq(await page.locator(list).isVisible(), false);
    await page.keyboard.press('ArrowUp'); eq(await active(), 'm-delete', 'the up arrow opens it at the last item');
    await page.keyboard.press('Enter');
    eq(await text('#menu-out'), 'delete', 'Enter chooses'); eq(await page.getAttribute(btn, 'aria-expanded'), 'false', 'and choosing closes it');
  });

  await check('Menu: the pointer opens and chooses; a disabled item does nothing; a press outside and Tab close it; it stays inside the window', async () => {
    const where = () => page.evaluate(() => { const l = document.querySelector('#m ~ .cui-menu-list').getBoundingClientRect(), b = document.querySelector('#m').getBoundingClientRect(); return { under: l.top >= b.bottom, above: l.bottom <= b.top, left: Math.abs(l.left - b.left) < 2, inside: l.top >= 0 && l.bottom <= innerHeight }; });
    await page.evaluate(() => { const b = document.querySelector('#m'); window.scrollBy(0, b.getBoundingClientRect().bottom - innerHeight + 12); });   // the button at the foot of the window
    await page.click('#m'); let place = await where();
    assert(place.above && place.left && place.inside, 'with no room under its button the list opens above it: ' + JSON.stringify(place));
    await page.keyboard.press('Escape');
    await page.evaluate(() => document.querySelector('#m').scrollIntoView({ block: 'center' }));
    await page.click('#m'); place = await where();
    assert(place.under && place.left && place.inside, 'under its button, lined up with its left edge: ' + JSON.stringify(place));
    await page.click('#m-move', { force: true });
    eq(await text('#menu-out'), 'delete', 'a disabled item was not chosen'); eq(await page.getAttribute('#m', 'aria-expanded'), 'true', 'and the menu stays open');
    await page.click('#m-copy'); eq(await text('#menu-out'), 'duplicate'); eq(await page.getAttribute('#m', 'aria-expanded'), 'false');
    await page.click('#m'); await page.mouse.click(5, 300); eq(await page.getAttribute('#m', 'aria-expanded'), 'false', 'a press outside closes it');
    await page.click('#m'); await page.keyboard.press('Tab'); eq(await page.getAttribute('#m', 'aria-expanded'), 'false', 'Tab closes it and moves on');
    eq(await page.getAttribute('#m2', 'aria-label'), 'More actions', 'a menu shown as a sign still has a name');
    await page.setViewportSize({ width: 390, height: 800 });
    await page.click('#m2'); const inside = await page.evaluate(() => { const l = document.querySelector('#m2 ~ .cui-menu-list').getBoundingClientRect(); return l.left >= 0 && l.right <= document.documentElement.clientWidth; });
    assert(inside, 'on a narrow window the list is pushed back inside');
    await page.keyboard.press('Escape'); await page.setViewportSize({ width: 1100, height: 800 });
  });

  await check('Toast: it appears where it is read out (an error at once), waits while the pointer is on it, leaves by itself, and its × closes it', async () => {
    eq(await page.getAttribute('#toaster', 'aria-label'), 'Notifications');
    await page.click('#toast-plain'); await page.click('#toast-bad');
    eq(await page.evaluate(() => [...document.querySelectorAll('.cui-toast')].map((t) => t.getAttribute('role')).join()), 'status,alert');
    eq(await text('.cui-toast-error .cui-toast-title'), 'Could not save');
    await page.click('.cui-toast-error .cui-toast-action'); eq(await text('#menu-out'), 'tried again'); eq(await page.locator('.cui-toast').count(), 1);
    await page.click('#toast-quick'); await page.hover('.cui-toast-warning'); await page.waitForTimeout(900);
    eq(await page.locator('.cui-toast-warning').count(), 1, 'it waits while the pointer is on it');
    await page.mouse.move(5, 5); await page.waitForSelector('.cui-toast-warning', { state: 'detached', timeout: 3000 });
    await page.evaluate(() => window.ui.dismiss()); eq(await page.locator('.cui-toast').count(), 0, 'dismiss() takes them all away');
    const id = await page.evaluate(() => window.ui.toast('From anywhere', { duration: 0 })); assert(typeof id === 'number', 'toast() gives an id');
    eq(await text('.cui-toast-text'), 'From anywhere'); await page.click('.cui-toast-close'); eq(await page.locator('.cui-toast').count(), 0);
  });

  await check('Table: the rows as given; a sortable header sorts up, then down, then back, and says so; a cell of your own; an empty table says it is empty', async () => {
    const names = () => page.evaluate(() => [...document.querySelectorAll('#tbl tbody tr td:first-child')].map((td) => td.textContent.trim().split(' ')[0]).join());
    eq(await names(), 'Ada,Grace,Katherine,Hedy');
    eq(await text('#tbl caption'), 'Members'); eq(await page.evaluate(() => [...document.querySelectorAll('#tbl thead th')].map((th) => th.scope + ':' + (th.getAttribute('aria-sort') ?? '-')).join()), 'col:none,col:-,col:none,col:none');
    await page.click('#tbl th:nth-child(4) button'); eq(await names(), 'Grace,Ada,Katherine,Hedy', 'by seats, the smallest first; the one with none is last');
    eq(await page.getAttribute('#tbl th:nth-child(4)', 'aria-sort'), 'ascending'); eq(await text('#table-out'), 'seats asc');
    await page.keyboard.press('Enter'); eq(await names(), 'Katherine,Ada,Grace,Hedy', 'the largest first; none still last'); eq(await page.getAttribute('#tbl th:nth-child(4)', 'aria-sort'), 'descending');
    await page.keyboard.press('Enter'); eq(await names(), 'Ada,Grace,Katherine,Hedy', 'as given again'); eq(await text('#table-out'), 'as given');
    await page.click('#tbl th:nth-child(1) button'); eq(await names(), 'Ada,Grace,Hedy,Katherine');
    await page.click('#tbl th:nth-child(3) button'); eq(await names(), 'Katherine,Ada,Grace,Hedy', 'by the date itself, not by how it is written'); eq(await page.getAttribute('#tbl th:nth-child(1)', 'aria-sort'), 'none');
    eq(await text('#tbl tbody tr:first-child td:nth-child(3)'), '30 Jul 2023', 'a column\'s format is used');
    eq(await page.locator('#tbl .demo-badge').count(), 4, 'a cell of your own'); eq(await text('#tbl tbody tr:nth-child(2) td:nth-child(4)'), '12');
    eq(await text('#tbl tbody tr:nth-child(4) td:nth-child(4)'), '—');
    eq(await text('#tbl-empty tbody'), 'No files yet'); eq(await page.getAttribute('#tbl-empty tbody td', 'colspan'), '2');
  });

  await check('Accordion, RadioGroup, Slider: the arrows move between headings and open nothing by themselves; a radio and a slider move with the keys and write the state', async () => {
    const heads = '#acc .cui-accordion-trigger';
    eq(await page.evaluate((h) => [...document.querySelectorAll(h)].map((b) => b.getAttribute('aria-expanded')).join(), heads), 'true,false,false');
    await page.focus(heads); await page.keyboard.press('ArrowDown'); eq(await page.evaluate(() => document.activeElement.textContent.trim()), 'Can I send it back?');
    await page.keyboard.press('Enter'); await becomes('#more-out', 'm · 40 · returns · all · page 4', 'Enter opened it and closed the other');
    await page.keyboard.press('ArrowDown'); eq(await page.evaluate(() => document.activeElement.textContent.trim()), 'When does it ship?', 'past the disabled heading, round to the first');
    await page.keyboard.press('Space'); await becomes('#more-out', 'm · 40 · shipping · all · page 4');
    await page.click('#rg .cui-radio:first-of-type'); await becomes('#more-out', 's · 40 · shipping · all · page 4', 'the label picks');
    await page.keyboard.press('ArrowDown'); await becomes('#more-out', 'm · 40 · shipping · all · page 4', 'the arrow moves the choice, past the disabled one');
    await page.focus('#sl'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await becomes('#more-out', 'm · 50 · shipping · all · page 4', 'two steps of 5');
    eq(await page.getAttribute('#sl', 'aria-valuetext'), '50%'); eq(await text('#pr .cui-progress-share'), '50%');
    await page.keyboard.press('End'); await becomes('#more-out', 'm · 100 · shipping · all · page 4');
    eq(await page.evaluate(() => document.querySelector('#pr-busy progress').matches(':indeterminate')), true, 'progress without a value is indeterminate');
  });

  await check('Popover and Drawer: the popover opens beside its button in the top layer, takes the focus, and Escape or a press outside closes it; the drawer is a modal from the right that Escape closes, and the focus goes back', async () => {
    await page.evaluate(() => document.querySelector('#pop').scrollIntoView({ block: 'center' }));
    await page.click('#pop');
    const panel = '#pop ~ .cui-popover-panel';
    await page.waitForSelector(panel + '[data-open]');
    const box = await page.evaluate(() => { const p = document.querySelector('#pop ~ .cui-popover-panel'), b = document.querySelector('#pop').getBoundingClientRect(), r = p.getBoundingClientRect(); return { below: r.top >= b.bottom, inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, top: p.matches(':popover-open'), focus: document.activeElement.id, expanded: document.querySelector('#pop').getAttribute('aria-expanded') }; });
    assert(box.below && box.inside && box.top && box.focus === 'pop-open' && box.expanded === 'true', JSON.stringify(box));
    await page.keyboard.press('Space'); await becomes('#more-out', 'm · 100 · shipping · open only · page 4', 'a control inside it works');
    await page.keyboard.press('Escape'); eq(await page.locator(panel).isVisible(), false, 'Escape closes it'); eq(await active(), 'pop', 'and the focus is back on the button');
    await page.click('#pop'); await page.waitForSelector(panel + '[data-open]'); await page.mouse.click(5, 5); eq(await page.locator(panel).isVisible(), false, 'a press outside closes it');
    await page.click('#cart-open');
    await page.waitForFunction(() => document.querySelector('#drawer .cui-drawer-box').getAnimations().every((a) => a.playState === 'finished'));
    const d = await page.evaluate(() => { const el = document.querySelector('#drawer'), r = el.querySelector('.cui-drawer-box').getBoundingClientRect(), w = document.documentElement.clientWidth; return { open: el.open, modal: el.matches(':modal'), right: Math.abs(r.right - w) < 2, tall: Math.abs(r.height - innerHeight) < 2, inside: el.contains(document.activeElement), r: Math.round(r.right), w }; });
    assert(d.open && d.modal && d.right && d.tall && d.inside, JSON.stringify(d));
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('#drawer').open); eq(await active(), 'cart-open', 'Escape closes it and the focus goes back');
    await page.click('#cart-open'); await page.click('#cart-close'); await page.waitForFunction(() => !document.querySelector('#drawer').open);
  });

  await check('Pagination and Breadcrumbs: the page you are on is marked, the steps move, the ends stop them; the trail\'s last step is this page', async () => {
    const pages = () => page.evaluate(() => [...document.querySelectorAll('#pg > *')].map((c) => (c.classList.contains('cui-page-gap') ? '…' : c.getAttribute('aria-current') ? '[' + c.textContent + ']' : c.textContent)).join(' '));
    eq(await pages(), '‹ 1 2 3 [4] 5 … 12 ›', 'a gap that would hide one page shows the page instead');
    await page.click('#pg .cui-page-step:last-child'); await becomes('#more-out', 'm · 100 · shipping · open only · page 5');
    await page.click('#pg [aria-label="Page 12"]'); eq(await pages(), '‹ 1 … 11 [12] ›'); eq(await page.isDisabled('#pg .cui-page-step:last-child'), true, 'no step past the last page');
    eq(await page.evaluate(() => [...document.querySelectorAll('#crumbs li')].map((l) => (l.querySelector('a') ? 'a:' : 'here:') + l.textContent.trim()).join(' ')), 'a:Home a:Settings here:Plan');
    eq(await page.getAttribute('#crumbs [aria-current]', 'aria-current'), 'page');
  });

  await check('DatePicker: the button opens the month on the chosen day, the arrows and Page Down move through days and months, Enter picks and the focus goes back; a day before min cannot be picked; the field reads the day as the locale writes it, and says when it cannot', async () => {
    await page.evaluate(() => document.querySelector('#dp').scrollIntoView({ block: 'center' }));
    const open = '#dp ~ .cui-date-open', panel = '#dp-month';
    eq(await page.inputValue('#dp'), '24/12/2026', 'the day as en-GB writes it');
    await page.click(open);
    await page.waitForSelector(panel + '[data-open]');
    const at = () => page.evaluate(() => document.activeElement?.getAttribute('data-iso'));
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-iso') === '2026-12-24');
    const look = await page.evaluate(() => { const p = document.querySelector('#dp-month'), r = p.getBoundingClientRect(); return { top: p.matches(':popover-open'), inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1, title: p.querySelector('.cui-date-title').textContent, monday: p.querySelector('th').getAttribute('abbr'), cells: p.querySelectorAll('td').length, label: document.activeElement.getAttribute('aria-label'), picked: p.querySelector('td[aria-selected="true"] button').dataset.iso }; });
    assert(look.top && look.inside && look.title === 'December 2026' && look.monday === 'Monday' && look.cells === 42 && look.picked === '2026-12-24', JSON.stringify(look));
    assert(/^Thursday,? 24 December 2026$/.test(look.label), 'a day is read out in full: ' + look.label);
    await page.keyboard.press('ArrowRight'); eq(await at(), '2026-12-25');
    await page.keyboard.press('ArrowDown'); eq(await at(), '2027-01-01', 'a week on, into the next month');
    eq(await page.innerText('#dp-title'), 'January 2027', 'and the month follows');
    await page.keyboard.press('PageDown'); eq(await at(), '2027-02-01');
    await page.keyboard.press('End'); eq(await at(), '2027-02-07', 'End: the week\'s last day (a Sunday in en-GB)');
    await page.keyboard.press('Enter');
    await becomes('#date-out', '2027-02-07 · ran nothing', 'Enter picks it');
    eq(await page.locator(panel).isVisible(), false, 'and closes the month'); eq(await active(), 'button:', 'the focus is back on the button');
    await page.click(open); await page.waitForFunction(() => document.activeElement?.getAttribute('data-iso') === '2027-02-07');
    for (let i = 0; i < 3; i++) await page.keyboard.press('PageUp');
    await page.keyboard.press('Home'); await page.keyboard.press('ArrowLeft');
    eq(await at(), '2026-11-01', 'the arrows go past min');
    eq(await page.evaluate(() => document.activeElement.getAttribute('aria-disabled')), 'true', 'but that day is marked as not to be picked');
    await page.keyboard.press('Enter'); eq(await page.locator(panel).isVisible(), true, 'and Enter does not pick it');
    await page.keyboard.press('Escape'); eq(await page.locator(panel).isVisible(), false, 'Escape closes');
    await page.fill('#dp', '3/2/2027'); await page.keyboard.press('Tab');
    await becomes('#date-out', '2027-02-03 · ran nothing', 'typed day/month/year, read as en-GB writes it');
    await page.fill('#dp', '31/2/2027'); await page.keyboard.press('Tab');
    eq(await page.getAttribute('#dp', 'aria-invalid'), 'true', 'no 31 February');
    assert((await page.innerText('#dp-error')).startsWith('Write the date as dd/mm/yyyy'), 'and it says how to write it: ' + await page.innerText('#dp-error'));
    await page.fill('#dp', '2027-03-01'); await page.keyboard.press('Tab');
    await becomes('#date-out', '2027-03-01 · ran nothing', 'ISO is understood too');
    eq(await page.getAttribute('#dp', 'aria-invalid'), null);
  });

  await check('CommandPalette: ⌘K (Ctrl+K) opens it on the box, the best match comes first with its letters marked, the arrows move and say so, Enter runs it, closes and gives the focus back; a disabled command is skipped; nothing matching says so', async () => {
    let step = 0;
    const waitOn = async (fn, arg) => { step++; try { await page.waitForFunction(fn, arg, { timeout: 5000 }); } catch (e) { let now = '?'; try { now = await page.evaluate(fn, arg); } catch (e2) { now = 'evaluate failed: ' + e2.message.slice(0, 80); } throw new Error('wait ' + step + ' did not come: ' + String(fn).slice(0, 140) + ' (now: ' + now + '; ' + e.message.split('\n')[0].slice(0, 120) + ')'); } };
    await page.click('#palette-open');
    await waitOn(() => document.querySelector('#palette').open && document.activeElement?.classList.contains('cui-palette-input'));
    eq(await page.evaluate(() => document.querySelector('#palette').matches(':modal')), true, 'a modal');
    const state = () => page.evaluate(() => { const i = document.querySelector('.cui-palette-input'), act = document.getElementById(i.getAttribute('aria-activedescendant')); return { active: act?.querySelector('.cui-palette-label').textContent, marked: [...(act?.querySelectorAll('mark') ?? [])].map((m) => m.textContent).join('|'), options: [...document.querySelectorAll('#palette [role=option]')].map((o) => o.querySelector('.cui-palette-label').textContent), groups: [...document.querySelectorAll('#palette .cui-palette-heading')].map((g) => g.textContent) }; });
    let s = await state();
    eq(s.groups.join() + ' | ' + s.options.length + ' | ' + s.active, 'File,View | 6 | New document', 'everything, by group, the first active');
    await page.keyboard.type('swdk');
    await waitOn(() => document.querySelectorAll('#palette [role=option]').length === 1);
    s = await state();
    eq(s.active + ' / ' + s.marked, 'Switch to dark / Sw|d|k', 'letters in order find it, and are marked');
    await page.fill('.cui-palette-input', 'ope');
    await waitOn(() => document.querySelectorAll('#palette [role=option]')[0]?.textContent.startsWith('Open recent'));
    s = await state(); eq(s.active + ' / ' + s.marked, 'Open recent / Ope', 'a word at the start of the name comes first');
    await page.fill('.cui-palette-input', 'invite');
    await waitOn(() => document.querySelectorAll('#palette [role=option]').length === 1);
    eq((await state()).active, 'Share with the team', 'its keywords count');
    await page.fill('.cui-palette-input', '');
    await waitOn(() => document.querySelectorAll('#palette [role=option]').length === 6);
    await page.keyboard.press('ArrowUp'); eq((await state()).active, 'Zoom in', 'up from the first goes round to the last that can run (Print is disabled)');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); eq((await state()).active, 'Open recent');
    await page.keyboard.press('Enter');
    await becomes('#date-out', '2027-03-01 · ran open', 'Enter runs it');
    await waitOn(() => !document.querySelector('#palette').open);
    eq(await active(), 'palette-open', 'closed, and the focus is back where it was');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+k' : 'Control+k');
    await waitOn(() => document.querySelector('#palette').open);
    await page.keyboard.type('qqqq');
    await waitOn(() => document.querySelector('.cui-palette-empty')?.textContent === 'No matching commands');
    await page.keyboard.press('Escape'); await waitOn(() => !document.querySelector('#palette').open);
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+k' : 'Control+k'); await waitOn(() => document.querySelector('#palette').open);
    eq(await page.inputValue('.cui-palette-input'), '', 'opened again, the box is empty');
    await page.click('#palette [role=option] >> text=Switch to dark', { timeout: 5000 }).catch((e) => { throw new Error('the click on the option: ' + e.message.split('\n').slice(0, 4).join(' / ')); });
    await becomes('#date-out', '2027-03-01 · ran dark', 'a click runs it too');
    if (await page.evaluate(() => document.querySelector('.demo').getAttribute('data-theme') === 'dark')) await page.click('#dark', { timeout: 5000 }).catch((e) => { throw new Error('the click on #dark: ' + e.message.split('\n').slice(0, 4).join(' / ')); });   // (back to light for what follows)
  });

  await check('the keyboard alone reaches everything, in the order of the page, and where it is can be seen', async () => {
    await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo({ top: 0, behavior: 'instant' }); });
    if (process.argv.includes('--debug')) console.log(await page.evaluate(() => ({ y: scrollY, at: document.elementFromPoint(3, 3)?.outerHTML.slice(0, 120) })));
    await page.mouse.click(3, 3);                                                    // Tab starts from where the page was last pressed: the top
    const order = [];
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const s = getComputedStyle(a); return { name: (a.id && !a.id.startsWith('cui-') ? a.id : null) || a.getAttribute('role') || a.tagName.toLowerCase(), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 || s.boxShadow !== 'none' }; });
      if (!at) break;
      order.push(at);
    }
    const names = order.map((o) => o.name);
    for (const want of ['dark', 'b-primary', 'f-name', 'f-plan', 'f-note', 'c-agree', 's-lock', 'd-open', 'tab', 'tip-btn', 'm', 'm2', 'toast-plain', 'sl', 'pop', 'cart-open']) assert(names.includes(want), `Tab reaches ${want}: ${names.join(' ')}`);
    assert(names.indexOf('b-primary') < names.indexOf('f-name') && names.indexOf('f-name') < names.indexOf('d-open') && names.indexOf('d-open') < names.indexOf('m') && names.indexOf('sl') < names.indexOf('pop') && names.indexOf('pop') < names.indexOf('cart-open'), 'in the order of the page');
    const dim = order.filter((o) => !o.ring).map((o) => o.name);
    eq(dim.join(), '', 'everything the keyboard lands on shows it');
    assert(!names.includes('m-rename') && !names.includes('d-why') && !names.includes('pop-open') && !names.includes('cart-close'), 'what is closed is not in the way');
  });

  await check('dark, and a phone: the theme follows data-theme, and nothing is wider than the window', async () => {
    await page.click('text=Dark');
    const dark = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.demo')); const f = getComputedStyle(document.querySelector('#f-name')); return { paper: s.backgroundColor, ink: f.color, field: f.backgroundColor }; });
    eq(dark.paper, 'rgb(27, 30, 37)'); eq(dark.field, 'rgb(27, 30, 37)'); eq(dark.ink, 'rgb(244, 245, 247)');
    await page.waitForTimeout(400);                                                  // (the colours glide over; a picture taken at once is of neither theme)
    await shot('dark');
    await page.click('text=Dark'); await page.waitForTimeout(400);
    await page.setViewportSize({ width: 390, height: 844 });
    const wide = await page.evaluate(() => [...document.querySelectorAll('.demo *')].filter((el) => !el.closest('.cui-table-wrap, .cui-tabs-list') && el.getBoundingClientRect().right > document.documentElement.clientWidth + 1).map((el) => el.className || el.tagName).slice(0, 5));
    eq(wide.join(), '', 'nothing sticks out on a phone');
    eq(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, 'the page does not scroll sideways');
    await shot('phone');
    await page.setViewportSize({ width: 1100, height: 800 });
  });

  if (shotsDir) {
    // what floats, open, for the eye: a dialog, a menu, a tooltip and the toasts, in both themes
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') { await page.click('text=Dark'); await page.waitForTimeout(400); }
      await page.evaluate(() => { window.ui.dismiss(); window.ui.toast('The link is on your clipboard.', { duration: 0 }); window.ui.toast.success('Everyone has been invited.', { title: 'Sent', duration: 0 }); window.ui.toast.error('The server did not answer.', { title: 'Could not save', duration: 0, action: { label: 'Try again', onClick() {} } }); });
      await page.locator('#tips').scrollIntoViewIfNeeded();
      await page.click('#m'); await page.waitForTimeout(250);
      await shot(`open-menu-${theme}`, { fullPage: false });
      await page.keyboard.press('Escape');
      await page.focus('#tip-btn'); await page.waitForSelector('#tip .cui-tooltip-tip[data-open]'); await page.waitForTimeout(250);
      await shot(`open-tooltip-${theme}`, { fullPage: false });
      await page.keyboard.press('Escape'); await page.evaluate(() => window.ui.dismiss());
      await page.click('#d-open'); await page.waitForTimeout(350);
      await shot(`open-dialog-${theme}`, { fullPage: false });
      await page.keyboard.press('Escape'); await becomes('#dialog-out', 'closed');
      if (theme === 'dark') await page.click('text=Dark');
    }
  }

  const axe = process.env.CLARITY_UI_AXE;
  if (axe) {
    await page.addScriptTag({ path: axe });
    const scan = () => page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('; ')}`).join('\n'));
    for (const theme of ['light', 'dark']) await check(`axe-core finds nothing to object to (${theme}): the page, then with toasts and a menu open, then with the dialog open`, async () => {
      if (theme === 'dark') { await page.click('text=Dark'); await page.waitForTimeout(400); }
      try {
        eq(await scan(), '', 'the page');
        await page.evaluate(() => { window.ui.toast('The link is on your clipboard.', { duration: 0 }); window.ui.toast.error('The server did not answer.', { title: 'Could not save', duration: 0, action: { label: 'Try again', onClick() {} } }); });
        await page.click('#m'); await page.waitForTimeout(300);
        eq(await scan(), '', 'toasts and a menu');
        await page.keyboard.press('Escape'); await page.evaluate(() => window.ui.dismiss());
        await page.click('#d-open'); await page.waitForTimeout(400);
        eq(await scan(), '', 'the dialog');
      } finally {
        await page.keyboard.press('Escape'); await page.evaluate(() => window.ui.dismiss());
        if (theme === 'dark') { await page.click('text=Dark'); await page.waitForTimeout(400); }
      }
    });
  }

  await check('Accordion: a closed part is hidden="until-found", so the browser\'s find-in-page reaches its words and it opens (a link to its text does the same); a disabled part is simply hidden', async () => {
    const parts = await page.evaluate(() => [...document.querySelectorAll('#acc .cui-accordion-part')].map((p) => p.getAttribute('hidden')).join());
    eq(parts, ',until-found,', 'open, closed, disabled');
    const other = await context.newPage();
    other.on('pageerror', (e) => problems.push(`error: ${e.message}`));
    await other.goto(site.url + '#:~:text=for%20thirty%20days');
    await other.waitForFunction(() => window.ready === true);
    try { await other.waitForFunction(() => document.querySelector('#acc .cui-accordion-trigger[aria-controls$="-part-1"]')?.getAttribute('aria-expanded') === 'true', null, { timeout: 4000 }); }
    catch { throw new Error('the part with the words was not opened: ' + await other.evaluate(() => [...document.querySelectorAll('#acc .cui-accordion-part')].map((p) => p.getAttribute('hidden')).join())); }
    eq(await other.evaluate(() => [...document.querySelectorAll('#acc .cui-accordion-part')].map((p) => p.getAttribute('hidden')).join()), 'until-found,,', 'the found one is open and the other closed, as one at a time');
    eq(await other.evaluate(() => document.querySelector('#more-out').textContent.includes('returns')), true, 'and the bound state says so');
    await other.close();
  });

  await check('nothing was said in the console during all of it', async () => { eq(problems.join(' | '), ''); });

  await browser.close(); site.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length} checks, ${failed ? `\x1b[31m${failed} failed\x1b[0m` : '\x1b[32mall passed\x1b[0m'}${shotsDir ? ` (pictures in ${shotsDir})` : ''}\n`);
  return failed ? 1 : 0;
}
