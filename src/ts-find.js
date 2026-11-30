/**
 * Clarity.js — is this component TypeScript? (Node only)
 *
 * A component is TypeScript when its project is: there is a `tsconfig.json` in its folder or in
 * one above it, and the `typescript` package can be loaded from there. Then its types are blanked
 * as it is compiled (src/ts-erase.js) and checked by `clarity check`. Anywhere else a component
 * is JavaScript, as it has always been.
 *
 * The framework does not depend on `typescript`: a project that writes TypeScript has it.
 *
 * Author: Özdemir Şarman
 */

import fs from 'node:fs';
import path from 'node:path';
import nodeModule from 'node:module';        // (the default import: a bundler that meets this file while packing for a browser stubs it without complaint)

const byFolder = new Map();

/**
 * The project a file belongs to, as far as TypeScript goes.
 * @param {string} file  a path (it need not exist)
 * @returns {{ typescript: object | null, tsconfig: string | null, typescriptPath: string | null }}
 *   tsconfig: the nearest tsconfig.json at or above the file's folder; typescript: the module
 *   loaded from there, or null (no tsconfig.json, or `typescript` is not installed);
 *   typescriptPath: the file that module was loaded from (to load it again in another thread)
 */
export function typescriptProject(file) {
  const folder = path.dirname(path.resolve(String(file)));
  if (byFolder.has(folder)) return byFolder.get(folder);
  let found = { typescript: null, tsconfig: null, typescriptPath: null };
  for (let dir = folder; ; dir = path.dirname(dir)) {
    const config = path.join(dir, 'tsconfig.json');
    if (fs.existsSync(config)) {
      let typescript = null, typescriptPath = null;
      try { const from = nodeModule.createRequire(config); typescriptPath = from.resolve('typescript'); typescript = from(typescriptPath); } catch { typescript = typescriptPath = null; /* a tsconfig.json, and no typescript to read it with */ }
      found = { typescript, tsconfig: config, typescriptPath };
      break;
    }
    if (path.dirname(dir) === dir) break;
  }
  byFolder.set(folder, found);
  return found;
}

/**
 * What to read a component with.
 * @param {string} file
 * @param {object | boolean | null} [asked]  a `typescript` module to use; `false` for "this is JavaScript";
 *                                           nothing to go by the file's project
 * @returns {object | null} the `typescript` module, or null for JavaScript
 */
export function typescriptFor(file, asked) {
  if (asked === false || asked === null) return null;
  if (asked && typeof asked === 'object') return asked;
  if (!file || /^<.*>$/.test(String(file))) return null;
  return typescriptProject(file).typescript;
}

/** Forget what was found (a test, or a project that installed TypeScript while a server runs). */
export function forgetTypescriptProjects() { byFolder.clear(); }
