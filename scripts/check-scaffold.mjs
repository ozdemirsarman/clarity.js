#!/usr/bin/env node
/**
 * `npm create clarity`, as a new user meets it: every template is scaffolded from this
 * repository into a temporary folder, installed, and its own scripts are run: the type check
 * (where there is TypeScript), the tests (where there are tests), the build, and
 * `clarity check` on every component. A template that fails its own scripts is a bug.
 *
 *   node scripts/check-scaffold.mjs            all templates
 *   node scripts/check-scaffold.mjs ssr        the ones whose name holds "ssr"
 *
 * It installs from npm, so it needs the network and takes a few minutes: it is run before a
 * release, not with the unit tests.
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
};

const only = process.argv[2];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-scaffold-'));
const run = (cwd, cmd, args) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI: '1' } });
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' || e.name === 'dist' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

let failed = 0;
for (const [name, flags] of Object.entries(TEMPLATES)) {
  if (only && !name.includes(only)) continue;
  const app = path.join(dir, name);
  const did = [];
  try {
    run(dir, process.execPath, [CREATE, name, ...flags, '--yes', '--local', ROOT]);
    for (const file of ['AGENTS.md', 'CLAUDE.md', 'README.md', 'package.json']) if (!fs.existsSync(path.join(app, file))) throw new Error(`${file} was not written`);
    run(app, 'npm', ['install', '--no-audit', '--no-fund']);
    if (!fs.existsSync(path.join(app, 'node_modules/@ozsarman/clarityjs/skills/clarity/SKILL.md'))) throw new Error('AGENTS.md points at a skill the installed package does not hold');
    const scripts = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8')).scripts;
    for (const script of ['typecheck', 'lint', 'test', 'build']) {
      if (!scripts[script]) continue;
      run(app, 'npm', ['run', script]);
      did.push(script);
    }
    const components = walk(app).filter((f) => f.endsWith('.clarity'));
    for (const file of components) run(app, 'npx', ['clarity', 'check', path.relative(app, file)]);
    did.push(`${components.length} components checked`);
    console.log(`✓ ${name.padEnd(20)} ${did.join(', ')}`);
  } catch (e) {
    failed++;
    console.log(`✗ ${name.padEnd(20)} ${did.join(', ')}${did.length ? ', then: ' : ''}${String(e.stdout || '').split('\n').filter((l) => /error|fail|✗|×/i.test(l)).slice(0, 4).join(' | ') || String(e.stderr || e.message).split('\n').slice(0, 3).join(' | ')}`);
  }
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(failed ? `✗ ${failed} template(s) fail their own scripts` : '✓ every template passes its own scripts');
process.exit(failed ? 1 : 0);
