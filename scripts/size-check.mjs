#!/usr/bin/env node
/**
 * Bundle-size gate. Builds a few representative bundles with esbuild (minified, gzip -9)
 * and fails when one grows past its budget in size-budget.json.
 *
 *   npm run size:check            # check against the budget
 *   npm run size:check -- --write # record the current sizes as the new budget (+ headroom)
 *   npm run size:check -- --exact # the same check, with every size in bytes (for a budget set by hand)
 *
 * A budget may carry a `why`: what the bundle grew for when its limit was last raised by hand. --write keeps it.
 *
 * CI runs the check on every push, so a size regression shows up in the merge request
 * that caused it, not after a release.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { compile } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET_FILE = path.join(ROOT, 'size-budget.json');
const HEADROOM = 1.05; // --write leaves 5 % room for honest growth

const SRC = (f) => path.join(ROOT, 'src', f);
const GL = path.join(ROOT, 'packages/clarity-gl/src/index.js');
const alias = {
  '@ozsarman/clarityjs/runtime': SRC('runtime.js'),
  '@ozsarman/clarityjs/game-loop': SRC('game-loop.js'),
  './clarity-runtime.js': SRC('runtime.js'),
  '@clarity-js/gl': GL,
};

const counter = compile(`component Counter() {
  state n = 0
  render { <button on:click={ n++ }>{ "Clicked " }{ n }</button> }
}`, { filename: 'Counter.clarity', runtimePath: './clarity-runtime.js' }).code;

// the smallest page with something 3D on it: a lit, shadowed mesh bound to state
const scene = compile(`import { Scene, Mesh, DirectionalLight } from '@clarity-js/gl'
component World() {
  state x = 0
  render {
    <Scene camera={ { position: [0, 3, 6] } } shadows>
      <DirectionalLight castShadow />
      <Mesh position-x={ x } castShadow />
    </Scene>
  }
}`, { filename: 'World.clarity', runtimePath: './clarity-runtime.js' }).code;

/** name → esbuild stdin entry. */
const BUNDLES = {
  'runtime (all features)': { contents: `export * from ${JSON.stringify(SRC('runtime.js'))};`, treeShaking: false },
  'compiled counter app': { contents: counter + `\nmount(Counter, document.body);\n` },
  'router': { contents: `export * from ${JSON.stringify(SRC('router.js'))};` },
  'hydrate': { contents: `export * from ${JSON.stringify(SRC('hydrate.js'))};` },
  // what a page carries to talk to the event line: the definitions' checkers and the client (the gate is the server's)
  'event line (the browser\'s side)': { contents: `export * from ${JSON.stringify(SRC('events.js'))};` },
  'game-loop + input': { contents: `export * from ${JSON.stringify(SRC('game-loop.js'))}; export * from ${JSON.stringify(SRC('input.js'))};` },
  'physics': { contents: `export * from ${JSON.stringify(SRC('physics.js'))};` },
  'physics + joints, cars and cloth': { contents: `export * from ${JSON.stringify(SRC('physics.js'))}; export * from ${JSON.stringify(SRC('joints.js'))};` },
  'finding a way (path)': { contents: `export * from ${JSON.stringify(SRC('path.js'))};` },
  'physics + soft bodies': { contents: `export * from ${JSON.stringify(SRC('physics.js'))}; export * from ${JSON.stringify(SRC('soft.js'))};` },
  '@clarity-js/gl (everything)': { contents: `export * from ${JSON.stringify(GL)};` },
  '@clarity-js/audio (everything)': { contents: `export * from ${JSON.stringify(path.join(ROOT, 'packages/clarity-audio/src/index.js'))};` },
  'smallest 3D page (@clarity-js/gl)': { contents: scene + `\nmount(World, document.body);\n` },
  // fetched only where it is asked for, by a browser that has WebGPU
  '@clarity-js/gl/webgpu (renderer + GLSL → WGSL)': { contents: `export * from ${JSON.stringify(path.join(ROOT, 'packages/clarity-gl/src/webgpu.js'))};` },
  // what a page of islands carries before any scene is fetched
  '@clarity-js/gl/island': { contents: `export * from ${JSON.stringify(path.join(ROOT, 'packages/clarity-gl/src/island.js'))};` },
};

async function measure(name, b) {
  const r = await esbuild.build({
    stdin: { contents: b.contents, resolveDir: ROOT, sourcefile: name + '.js', loader: 'js' },
    bundle: true, minify: true, format: 'esm', write: false, logLevel: 'silent', splitting: true, outdir: 'out',
    treeShaking: b.treeShaking ?? true,
    plugins: [{
      name: 'alias',
      setup(build) {
        build.onResolve({ filter: /^(@ozsarman\/clarityjs\/(runtime|game-loop)|\.\/clarity-runtime\.js|@clarity-js\/gl)$/ }, (a) => ({ path: alias[a.path] }));
      },
    }],
  });
  // what the page fetches up front: the entry and what it imports outright. A piece behind import() is a
  // file of its own, fetched when it is needed (the WebGPU renderer, the unpacker), and is not counted here.
  const files = new Map(r.outputFiles.map((f) => [path.basename(f.path), f.contents])), seen = new Set(), text = new TextDecoder();
  (function walk(name) { if (seen.has(name) || !files.has(name)) return; seen.add(name); for (const m of text.decode(files.get(name)).matchAll(/(?:from|import)\s*"\.\/([^"]+)"/g)) walk(m[1]); })('stdin.js');
  let min = 0, gzip = 0;
  for (const name of seen) { min += files.get(name).length; gzip += zlib.gzipSync(files.get(name), { level: 9 }).length; }
  return { min, gzip };
}

const kb = (n) => (n / 1024).toFixed(1) + ' KB';
const write = process.argv.includes('--write'), exact = process.argv.includes('--exact');
const budget = fs.existsSync(BUDGET_FILE) ? JSON.parse(fs.readFileSync(BUDGET_FILE, 'utf8')) : {};
const next = {};
let over = 0;

console.log('\nBundle sizes (esbuild --minify, gzip -9)\n');
console.log('  ' + 'bundle'.padEnd(40) + 'min'.padStart(10) + 'gzip'.padStart(10) + 'budget (gzip)'.padStart(16));
for (const [name, b] of Object.entries(BUNDLES)) {
  const s = await measure(name, b);
  next[name] = { gzip: Math.ceil(s.gzip * HEADROOM), ...(budget[name]?.why ? { why: budget[name].why } : {}) };
  const limit = budget[name]?.gzip;
  const bad = limit != null && s.gzip > limit;
  if (bad) over++;
  const mark = limit == null ? '  (no budget)' : bad ? `  ✗ over by ${kb(s.gzip - limit)}` : '  ✓';
  console.log('  ' + name.padEnd(40) + kb(s.min).padStart(10) + kb(s.gzip).padStart(10) + (limit == null ? '' : kb(limit)).padStart(16) + mark + (exact ? `  [${s.gzip} of ${limit ?? '?'} bytes]` : ''));
}

if (write) {
  fs.writeFileSync(BUDGET_FILE, JSON.stringify(next, null, 2) + '\n');
  console.log(`\nWrote ${path.relative(process.cwd(), BUDGET_FILE)} (current sizes + ${Math.round((HEADROOM - 1) * 100)} %).`);
  process.exit(0);
}
if (over) {
  console.log(`\n${over} bundle(s) over budget. If the growth is intended, run: npm run size:check -- --write`);
  process.exit(1);
}
console.log('\nAll bundles within budget.');
