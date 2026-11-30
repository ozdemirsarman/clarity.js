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
 * What is needed of it is its JavaScript API (a parser, a program, diagnostics). TypeScript 5 and
 * 6 have it. TypeScript 7.0, the native compiler, is published as `typescript` without one (its
 * makers expect a new API in 7.1) and ships the 6.0 API as `@typescript/typescript6` for the tools
 * that need it: that package is looked for too, under its own name, when `typescript` has no API.
 *
 * Author: Özdemir Şarman
 */

import fs from 'node:fs';
import path from 'node:path';
import nodeModule from 'node:module';        // (the default import: a bundler that meets this file while packing for a browser stubs it without complaint)

const byFolder = new Map();

/** Has this `typescript` module the JavaScript API that types are read with? (TypeScript 7.0's has only its version.) */
export const hasCompilerApi = (ts) => typeof ts?.createSourceFile === 'function' && typeof ts?.createProgram === 'function';

/** What to say to a project whose `typescript` has no API. */
export const WITHOUT_API = (version) => `This project's \`typescript\` is ${version}, which has no JavaScript API yet (TypeScript 7.0 is the native compiler; an API is expected in 7.1). Clarity reads types with the API of TypeScript 5 or 6. Either keep the project on it (npm i -D typescript@6), or install it beside TypeScript 7 the way TypeScript's makers recommend: npm i -D typescript@npm:@typescript/typescript6 @typescript/native@npm:typescript`;

/**
 * The project a file belongs to, as far as TypeScript goes.
 * @param {string} file  a path (it need not exist)
 * @returns {{ typescript: object | null, tsconfig: string | null, typescriptPath: string | null, without: string | null }}
 *   tsconfig: the nearest tsconfig.json at or above the file's folder; typescript: the module
 *   loaded from there, or null (no tsconfig.json, or no `typescript` with an API is installed);
 *   typescriptPath: the file that module was loaded from (to load it again in another thread);
 *   without: the version of a `typescript` that is installed and has no API ('7.0.2'), when no
 *   other was found
 */
export function typescriptProject(file) {
  const folder = path.dirname(path.resolve(String(file)));
  if (byFolder.has(folder)) return byFolder.get(folder);
  let found = { typescript: null, tsconfig: null, typescriptPath: null, without: null };
  for (let dir = folder; ; dir = path.dirname(dir)) {
    const config = path.join(dir, 'tsconfig.json');
    if (fs.existsSync(config)) {
      let typescript = null, typescriptPath = null, without = null;
      const from = nodeModule.createRequire(config);
      // `typescript`, when it has the API; else the 6.0 API under the name its makers gave it
      for (const name of ['typescript', '@typescript/typescript6']) {
        try {
          const at = from.resolve(name), loaded = from(at);
          if (hasCompilerApi(loaded)) { typescript = loaded; typescriptPath = at; break; }
          if (name === 'typescript') without = String(loaded?.version ?? 'a version');
        } catch { /* not installed: a tsconfig.json, and no typescript to read it with */ }
      }
      found = { typescript, tsconfig: config, typescriptPath, without: typescript ? null : without };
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
