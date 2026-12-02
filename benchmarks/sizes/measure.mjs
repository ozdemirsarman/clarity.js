#!/usr/bin/env node
/**
 * What each framework ships for the same thing, gzipped.
 *
 *   npm install && npm run measure
 *
 * Every app is built the same way: Vite's production build (Rollup, minified with esbuild),
 * one file, then gzip -9. Each framework's own compiler is used where it has one (Clarity's
 * Vite plugin, babel-preset-solid, svelte/compiler). The versions are pinned in package.json.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import clarity from '@ozsarman/clarityjs/vite';
import babel from '@babel/core';
import { compile as svelte } from 'svelte/compiler';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const version = (name) => JSON.parse(fs.readFileSync(path.join(HERE, 'node_modules', name, 'package.json'), 'utf8')).version;

/** Solid's JSX and Svelte's components, through their own compilers. */
const compilers = {
  name: 'their-own-compilers',
  // before Vite's own esbuild step, which would otherwise turn Solid's JSX into React.createElement calls
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('.jsx')) return babel.transformSync(code, { presets: ['babel-preset-solid'], filename: id, babelrc: false, configFile: false }).code;
    if (id.endsWith('.svelte')) return svelte(code, { generate: 'client', filename: id, dev: false, css: 'injected' }).js.code;
    return null;
  },
};

async function size(entry) {
  const result = await build({
    root: HERE, logLevel: 'error', configFile: false, mode: 'production',
    plugins: [clarity(), compilers],
    define: { __VUE_OPTIONS_API__: 'false', __VUE_PROD_DEVTOOLS__: 'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false' },
    resolve: { conditions: ['browser', 'production'], dedupe: ['@ozsarman/clarityjs'] },
    build: { write: false, minify: 'esbuild', modulePreload: false, rollupOptions: { input: path.join(HERE, 'apps', entry), output: { format: 'es', inlineDynamicImports: true } } },
  });
  const code = Buffer.from((Array.isArray(result) ? result : [result]).flatMap((r) => r.output).filter((o) => o.type === 'chunk').map((o) => o.code).join(''));
  if (!entry.startsWith('react') && /\bReact\.createElement\b/.test(code)) throw new Error(`${entry}: its JSX was compiled for React, not by its own compiler`);
  return { min: code.length, gz: zlib.gzipSync(code, { level: 9 }).length };
}

const kb = (n) => (n / 1024).toFixed(1);
const rows = [];
async function row(group, name, pkg, entry) {
  const s = await size(entry);
  rows.push({ group, name: `${name} ${version(pkg)}`, ...s });
}

await row('counter', 'Clarity.js', '@ozsarman/clarityjs', 'clarity.js');
await row('counter', 'Solid', 'solid-js', 'solid.jsx');
await row('counter', 'Preact', 'preact', 'preact.js');
await row('counter', 'Svelte', 'svelte', 'svelte.js');
await row('counter', 'Alpine', 'alpinejs', 'alpine.js');
await row('counter', 'Vue', 'vue', 'vue.js');
await row('counter', 'React', 'react', 'react.js');
await row('cube', 'Clarity.js + @clarity-js/gl', '@clarity-js/gl', 'clarity-cube.js');
await row('cube', 'three.js', 'three', 'three-cube.js');

for (const group of ['counter', 'cube']) {
  console.log(group === 'counter' ? '\nA counter: one button, one number' : '\nA lit cube that turns');
  for (const r of rows.filter((x) => x.group === group)) console.log('  ' + r.name.padEnd(36) + (kb(r.min) + ' KB').padStart(10) + ' min' + (kb(r.gz) + ' KB').padStart(10) + ' gzip');
}
if (process.argv.includes('--json')) fs.writeFileSync(path.join(HERE, 'results.json'), JSON.stringify({ measured: new Date().toISOString().slice(0, 10), rows: rows.map((r) => ({ ...r, gzKB: +kb(r.gz) })) }, null, 2) + '\n');
