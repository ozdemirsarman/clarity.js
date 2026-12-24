#!/usr/bin/env node
/**
 * `npm create clarity`, as a new user meets it: every template is scaffolded from this
 * repository into a temporary folder, installed, and its own scripts are run: the type check
 * (where there is TypeScript), the tests (where there are tests), the build, and
 * `clarity check` on every component. A template that fails its own scripts is a bug.
 *
 *   node scripts/check-scaffold.mjs            all templates
 *   node scripts/check-scaffold.mjs ssr        the ones whose name holds "ssr"
 *   node scripts/check-scaffold.mjs mobile --list    only say which it would try (no network)
 *
 * A filter that selects no template is a mistake, not a pass: the run stops with exit code 2 and
 * names the templates there are. Each template must have been installed from this repository
 * (`--local`), not from the version on npm: a run that passed on the published package would say
 * nothing about the code here. The last line counts what was selected, tried, passed, failed,
 * skipped and left; exit code 1 when a template fails or was not tried.
 *
 * It installs from npm, so it needs the network and takes a few minutes: it is run before a
 * release, not with the unit tests (tests/packages/scaffold.test.js holds what needs no network).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CREATE = path.join(ROOT, 'packages/create-clarity/bin/create-clarity.js');

const TEMPLATES = {
  'spa':                   ['--spa'],
  'spa-testing':           ['--spa', '--testing'],
  'spa-router-i18n':       ['--spa', '--router', '--i18n', '--testing'],
  'spa-ts':                ['--spa', '--ts', '--testing'],
  'spa-ts-router-i18n':    ['--spa', '--ts', '--router', '--i18n', '--testing'],
  'ssr':                   ['--ssr', '--testing'],
  'ssr-router':            ['--ssr', '--router', '--testing'],
  'ssr-ts-router-i18n':    ['--ssr', '--ts', '--router', '--i18n', '--testing'],
  'game':                  ['--game'],
  // the mobile add-on (Capacitor): a single-page app that is also an iOS and Android app
  'mobile-js':             ['--spa', '--mobile', '--testing'],
  'mobile-js-router':      ['--spa', '--mobile', '--router', '--testing'],
  'mobile-ts':             ['--spa', '--mobile', '--ts', '--testing'],
  'mobile-ts-router':      ['--spa', '--mobile', '--ts', '--router', '--testing'],
};

const args = process.argv.slice(2);
const unknown = args.filter((a) => a.startsWith('--') && a !== '--list');
if (unknown.length || args.filter((a) => !a.startsWith('--')).length > 1) {
  console.error(`✗ ${unknown.length ? `no such option: ${unknown.join(', ')}` : 'one filter only'}. Usage: node scripts/check-scaffold.mjs [part of a template's name] [--list]`);
  process.exit(2);
}
const only = args.find((a) => !a.startsWith('--'));
const total = Object.keys(TEMPLATES).length;
const selected = Object.entries(TEMPLATES).filter(([name]) => !only || name.includes(only));
if (!selected.length) {
  console.error(`✗ no template's name holds "${only}": selected 0 of ${total}, nothing was tried. The templates: ${Object.keys(TEMPLATES).join(', ')}`);
  process.exit(2);
}
if (args.includes('--list')) {
  for (const [name, flags] of selected) console.log(`${name.padEnd(20)} ${flags.join(' ')}`);
  console.log(`selected ${selected.length} of ${total}`);
  process.exit(0);
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-scaffold-'));
const run = (cwd, cmd, args) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI: '1' } });
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' || e.name === 'dist' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

let failed = 0, passed = 0, tried = 0;
const skipped = 0;        // no template is skipped yet: a step a machine cannot run would be counted here, not as a pass
for (const [name, flags] of selected) {
  tried++;
  const app = path.join(dir, name);
  const did = [];
  try {
    run(dir, process.execPath, [CREATE, name, ...flags, '--yes', '--local', ROOT]);
    for (const file of ['AGENTS.md', 'CLAUDE.md', 'README.md', 'package.json']) if (!fs.existsSync(path.join(app, file))) throw new Error(`${file} was not written`);
    run(app, 'npm', ['install', '--no-audit', '--no-fund']);
    if (!fs.existsSync(path.join(app, 'node_modules/@ozsarman/clarityjs/skills/clarity/SKILL.md'))) throw new Error('AGENTS.md points at a skill the installed package does not hold');
    // the package under test is this repository's, not the one published on npm
    const pkg = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8'));
    const dep = { ...pkg.devDependencies, ...pkg.dependencies }['@ozsarman/clarityjs'] ?? '';
    if (!dep.startsWith('file:') || fs.realpathSync(path.join(app, 'node_modules/@ozsarman/clarityjs')) !== fs.realpathSync(ROOT)) throw new Error(`@ozsarman/clarityjs is "${dep}", not this repository: the run would test the published package`);
    did.push('local package');
    if (flags.includes('--mobile')) {
      // what the mobile add-on writes: Capacitor's config for the built site, the app-only module, the scripts
      const cap = JSON.parse(fs.readFileSync(path.join(app, 'capacitor.config.json'), 'utf8'));
      if (!cap.appId || !cap.appName || cap.webDir !== 'mobile-dist') throw new Error(`capacitor.config.json: appId, appName and webDir "mobile-dist" expected, got ${JSON.stringify(cap)}`);
      const ext = flags.includes('--ts') ? 'ts' : 'js';
      for (const file of [`src/native.${ext}`, `src/web.${ext}`, `src/market.${ext}`, 'src/Market.clarity']) if (!fs.existsSync(path.join(app, file))) throw new Error(`${file} was not written`);
      const mob = pkg.dependencies['@clarity-js/mobile'] ?? '';
      if (!mob.startsWith('file:') || fs.realpathSync(path.join(app, 'node_modules/@clarity-js/mobile')) !== fs.realpathSync(path.join(ROOT, 'packages/clarity-mobile'))) throw new Error(`@clarity-js/mobile is "${mob}", not this repository's`);
      for (const script of ['build:mobile', 'native', 'ios', 'android']) if (!pkg.scripts?.[script]) throw new Error(`no "${script}" script`);
      for (const d of ['@capacitor/core', '@capacitor/app', '@capacitor/cli']) if (!fs.existsSync(path.join(app, 'node_modules', d, 'package.json'))) throw new Error(`${d} was not installed`);
      did.push('mobile add-on');
    }
    const scripts = pkg.scripts;
    for (const script of ['typecheck', 'lint', 'test', 'build', 'build:mobile']) {
      if (!scripts[script]) continue;
      run(app, 'npm', ['run', script]);
      did.push(script);
    }
    // a web build carries nothing of the mobile add-on: what Capacitor is, is only in the templates that asked for it
    // and of an app that did, only in the app's own build (its code has the global `Capacitor`; the words of an error
    // message of @clarity-js/mobile that name the provider `capacitor()` are not it)
    if (fs.existsSync(path.join(app, 'dist'))) {
      const built = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? built(path.join(d, e.name)) : [path.join(d, e.name)]));
      const carrying = (d) => built(path.join(app, d)).filter((f) => /\.(js|mjs|html|css|json)$/.test(f) && /Capacitor|@capacitor/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(app, f));
      const web = carrying('dist');
      if (web.length) throw new Error(`the web build carries Capacitor: ${web.join(', ')}`);
      if (!flags.includes('--mobile') && fs.existsSync(path.join(app, 'node_modules/@capacitor'))) throw new Error('a template without --mobile installs node_modules/@capacitor');
      if (flags.includes('--mobile') && !carrying('mobile-dist').length) throw new Error("the app's build (mobile-dist/) has no Capacitor in it: #device was not src/native");
      did.push('no Capacitor in the web build');
    }
    const components = walk(app).filter((f) => f.endsWith('.clarity'));
    for (const file of components) run(app, 'npx', ['clarity', 'check', path.relative(app, file)]);
    did.push(`${components.length} components checked`);
    passed++;
    console.log(`✓ ${name.padEnd(20)} ${did.join(', ')}`);
  } catch (e) {
    failed++;
    console.log(`✗ ${name.padEnd(20)} ${did.join(', ')}${did.length ? ', then: ' : ''}${String(e.stdout || '').split('\n').filter((l) => /error|fail|✗|×/i.test(l)).slice(0, 4).join(' | ') || String(e.stderr || e.message).split('\n').slice(0, 3).join(' | ')}`);
  }
}
fs.rmSync(dir, { recursive: true, force: true });
const left = selected.length - tried;
const counts = `selected ${selected.length} of ${total}, tried ${tried}, passed ${passed}, failed ${failed}, skipped ${skipped}, left ${left}`;
const ok = !failed && !left && passed === selected.length;
console.log(ok ? `✓ every template tried passes its own scripts (${counts})` : `✗ ${failed} template(s) fail their own scripts (${counts})`);
process.exit(ok ? 0 : 1);
