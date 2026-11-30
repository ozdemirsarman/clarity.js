#!/usr/bin/env node
/**
 * Builds @clarity-js/ui.
 *
 * Every packages/clarity-ui/src/*.clarity becomes dist/<Name>.js: a plain ES module that imports the
 * runtime from '@ozsarman/clarityjs/runtime', so the package works with any bundler, and with none.
 * The helper modules (src/*.js) are copied beside them. The result is kept in the repository, so
 * what is published is what was tested.
 *
 *   node scripts/build-ui.mjs           write packages/clarity-ui/dist
 *   node scripts/build-ui.mjs --check   fail (exit 1) when dist is not what the sources give
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformComponent } from '../src/bundler.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const UI_DIR = path.join(ROOT, 'packages/clarity-ui');
const RUNTIME = '@ozsarman/clarityjs/runtime';

/**
 * The files of the built package, by name.
 * @param {object} [options]
 * @param {string} [options.runtime]  what the modules import the runtime from (the tests give a file URL)
 * @returns {Map<string, string>}
 */
export function buildUI({ runtime = RUNTIME } = {}) {
  const src = path.join(UI_DIR, 'src'), out = new Map();
  const point = (code) => (runtime === RUNTIME ? code : code.split(`'${RUNTIME}'`).join(`'${runtime}'`));
  for (const file of fs.readdirSync(src).sort()) {
    const text = fs.readFileSync(path.join(src, file), 'utf8');
    if (file.endsWith('.clarity')) {
      const made = transformComponent(text, path.join(src, file), { runtimePath: runtime });
      if (made.css) throw new Error(`${file}: a component of the library carries CSS of its own; the library's styles live in styles.css`);
      // the path of the machine it was built on does not belong in what is published
      const code = made.code.split(path.join(src, file)).join(`src/${file}`).replace(/\.clarity(['"])/g, '.js$1');
      out.set(file.replace(/\.clarity$/, '.js'), point(code));
    } else if (file.endsWith('.js')) out.set(file, point(text));
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dist = path.join(UI_DIR, 'dist'), files = buildUI(), check = process.argv.includes('--check');
  if (check) {
    const have = fs.existsSync(dist) ? fs.readdirSync(dist).sort() : [];
    const wrong = [...files].filter(([name, text]) => !have.includes(name) || fs.readFileSync(path.join(dist, name), 'utf8') !== text).map(([name]) => name);
    const extra = have.filter((name) => !files.has(name));
    if (wrong.length || extra.length) {
      console.error(`packages/clarity-ui/dist is not what the sources give.${wrong.length ? `\n  differs: ${wrong.join(', ')}` : ''}${extra.length ? `\n  not from a source: ${extra.join(', ')}` : ''}\n  Run: node scripts/build-ui.mjs`);
      process.exit(1);
    }
    console.log(`@clarity-js/ui: dist is up to date (${files.size} files).`);
  } else {
    fs.rmSync(dist, { recursive: true, force: true });
    fs.mkdirSync(dist, { recursive: true });
    let bytes = 0;
    for (const [name, text] of files) { fs.writeFileSync(path.join(dist, name), text); bytes += Buffer.byteLength(text); }
    console.log(`@clarity-js/ui: ${files.size} files written to packages/clarity-ui/dist (${(bytes / 1024).toFixed(1)} KB).`);
  }
}
