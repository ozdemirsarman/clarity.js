#!/usr/bin/env node
/**
 * clarity-port: React components and three.js scenes → Clarity.js, by rule.
 *
 *   npx @clarity-js/port src/                 port every .jsx and .tsx under src/, each .clarity beside its source,
 *                                             and every script there that builds a three.js scene
 *   npx @clarity-js/port src/Card.tsx         one file
 *   npx @clarity-js/port src/ --out clarity/  write into another folder
 *   npx @clarity-js/port src/ --dry           write nothing: only the report
 *   --verbose   also say which rules were applied      --json   the report as JSON
 *
 * Your own files are not changed. Every file written is compiled and linted; what a rule could
 * not do is listed with its line.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { portFiles, formatReport } from '../src/index.js';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const value = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const paths = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');
const HERE = path.dirname(fileURLToPath(import.meta.url));

if (flag('--version') || flag('-v')) { console.log(JSON.parse(fs.readFileSync(path.join(HERE, '../package.json'), 'utf8')).version); process.exit(0); }
if (flag('--help') || flag('-h') || !paths.length) {
  console.log(`clarity-port: React components and three.js scenes → Clarity.js, by rule

Usage: clarity-port <file or folder>… [--out <folder>] [--dry] [--verbose] [--json]

  Ports every .jsx and .tsx file (tests and stories are left out): React components, and React
  Three Fiber scenes (to @clarity-js/gl). Also every .js, .mjs and .ts file that builds a
  three.js scene (it imports three and makes a Scene); a single file you name is always tried.
  Each .clarity file is written beside its source (or under --out), compiled and linted. Your
  own files are not changed. The report lists, per file, what is left for you, with the line
  of the file it came from.

  --dry       write nothing, only report        --verbose   also the rules that were applied
  --json      the report as JSON`);
  process.exit(paths.length ? 0 : 1);
}
for (const p of paths) if (!fs.existsSync(p)) { console.error(`No such file or folder: ${p}`); process.exit(1); }

// TypeScript reads the files (it reads JSX and TSX), through its JavaScript API: TypeScript 5 or 6.
// (TypeScript 7.0, the native compiler, is published without one; its makers ship the 6.0 API as
// @typescript/typescript6.) The project's own when it has one with the API, else the one this tool came with.
let typescript = null;
for (const from of [path.join(process.cwd(), 'package.json'), import.meta.url]) {
  for (const name of ['typescript', '@typescript/typescript6']) {
    try { const found = createRequire(from)(name); if (typeof found?.createSourceFile === 'function') { typescript = found; break; } } catch { /* the next one */ }
  }
  if (typescript) break;
}
if (!typescript) { console.error('clarity-port reads your files with TypeScript\'s JavaScript API, and found no `typescript` that has one (TypeScript 7.0 does not): npm i -D typescript@6'); process.exit(1); }

// Clarity.js compiles and lints what is written: the project's own when it has one (the version it will be built with).
let clarity = null;
for (const from of [path.join(process.cwd(), 'package.json'), import.meta.url]) {
  try { const r = createRequire(from); clarity = { compile: (await import(pathToFileURL(r.resolve('@ozsarman/clarityjs')).href)).compile, lint: (await import(pathToFileURL(r.resolve('@ozsarman/clarityjs/linter')).href)).lintCode }; break; } catch { /* the next one */ }
}
if (!clarity) console.error('(@ozsarman/clarityjs was not found: the files are written, and not compiled)');

const results = portFiles(paths, { typescript, compile: clarity?.compile, lint: clarity?.lint, out: value('--out') ?? undefined, write: !flag('--dry') });
if (flag('--json')) console.log(JSON.stringify(results, null, 2));
else console.log(formatReport(results, { verbose: flag('--verbose') }) + (flag('--dry') ? '\n(--dry: nothing was written)' : ''));
