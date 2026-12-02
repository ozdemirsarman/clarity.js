#!/usr/bin/env node
// Type declarations for every entry of @ozsarman/clarityjs, read by TypeScript from the source
// and its JSDoc: types/gen/*.d.ts. The declarations written by hand (types/index.d.ts) come
// first and say more; what they do not name is declared here, so that every exported name has a
// type. Run it before a release: `node scripts/gen-types.mjs`. It needs TypeScript: the tsc
// CLARITY_TSC names, else this repository's own (a devDependency), else one fetched with npx.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'types/gen');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const entries = [...new Set(Object.values(pkg.exports).map((e) => (typeof e === 'string' ? e : e.import || e.default)).filter((f) => f && f.endsWith('.js')))];

const options = ['--allowJs', '--declaration', '--emitDeclarationOnly', '--skipLibCheck', '--strict', 'false', '--target', 'es2022', '--module', 'esnext', '--moduleResolution', 'bundler', '--outDir', OUT];
fs.rmSync(OUT, { recursive: true, force: true });
// the tsc CLARITY_TSC names, else this repository's own (typescript is a devDependency), else one fetched with npx
const own = path.join(ROOT, 'node_modules/.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
const tsc = process.env.CLARITY_TSC || (fs.existsSync(own) ? own : null);
const run = tsc ? spawnSync(tsc, [...entries, ...options], { cwd: ROOT, encoding: 'utf8' }) : spawnSync('npx', ['--yes', '-p', 'typescript@6', 'tsc', ...entries, ...options], { cwd: ROOT, encoding: 'utf8' });
// TypeScript reports what it cannot be sure of in JavaScript and writes the declarations all the same: the files are what counts
const written = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter((f) => f.endsWith('.d.ts')) : [];
if (!written.length) { console.error(run.stdout || run.stderr || 'TypeScript wrote nothing'); process.exit(1); }
for (const f of written) {                                // a line at the top of each: where it came from
  const file = path.join(OUT, f);
  fs.writeFileSync(file, `// Written by scripts/gen-types.mjs from src/${f.replace(/\.d\.ts$/, '.js')}. Do not edit: edit the source and run the script.\n` + fs.readFileSync(file, 'utf8'));
}
const missing = entries.map((e) => path.basename(e).replace(/\.js$/, '.d.ts')).filter((f) => !written.includes(f));
if (missing.length) { console.error('no declarations were written for: ' + missing.join(', ')); process.exit(1); }
console.log(`types/gen: ${written.length} files for ${entries.length} entries.`);
