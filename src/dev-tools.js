/**
 * Clarity.js — what a project says about itself, for a tool or an agent that works on it: the build
 * errors and warnings of its components (and their types, where it is TypeScript), and the routes of
 * its pages folder. `clarity mcp` offers both to an agent (clarity_check, clarity_routes); the page's
 * own log is the third tool (clarity_logs), which the page answers.
 *
 *   import { checkProject, listRoutes } from '@ozsarman/clarityjs/dev-tools'
 *   const { problems } = await checkProject({ root: '.', path: 'src' })
 *   const { routes } = listRoutes({ root: '.' })
 *
 * Node only. No dependencies.
 */

import { readdir, stat } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { join, relative, resolve, sep, basename } from 'node:path';
import { loadConfig, lintFile } from './linter.js';
import { typescriptProject } from './ts-find.js';
import { pageFiles, isSpecialPageFile } from './bundler.js';
import { filePathToRoutePattern, sortRoutes } from './pages-router.js';

const slash = (p) => p.split(sep).join('/');

/**
 * Every `.clarity` file under `path` (a file or a folder, from `root`), compiled and linted: what does not
 * compile, and what compiles but is almost surely a mistake. Where the project has a tsconfig.json and
 * TypeScript, the types too (types: false leaves them out).
 * @param {{ root?: string, path?: string, types?: boolean, limit?: number }} [options]
 * @returns {Promise<{ root: string, files: number, errors: number, warnings: number,
 *   problems: { file: string, line: number, column: number, severity: 'error'|'warning', rule: string, message: string }[],
 *   types: { checked: boolean, typescript?: string, why?: string } }>}
 */
export async function checkProject({ root = process.cwd(), path: target = '.', types = true, limit = 200 } = {}) {
  const base = resolve(root), start = resolve(base, target);
  if (!existsSync(start)) throw new Error(`There is no ${slash(relative(base, start)) || target} in ${base}`);
  const config = await loadConfig(base);
  const ignored = (full, entry) => { const rel = slash(relative(base, full)); return config.ignore.some((ig) => { const name = ig.replace(/\/$/, ''); return entry === name || rel === name || rel.startsWith(name + '/'); }); };
  const files = [];
  async function walk(dir) {
    for (const entry of (await readdir(dir).catch(() => [])).sort()) {
      const full = join(dir, entry);
      if (ignored(full, entry)) continue;
      const info = await stat(full).catch(() => null);
      if (!info) continue;
      if (info.isDirectory()) await walk(full);
      else if (entry.endsWith('.clarity')) files.push(full);
    }
  }
  if (statSync(start).isDirectory()) await walk(start); else files.push(start);

  const problems = [];
  for (const file of files) {
    const r = await lintFile(file, { rules: config.rules });
    for (const i of r.issues) problems.push({ file: slash(relative(base, file)), line: i.line, column: i.column, severity: i.severity === 'error' ? 'error' : 'warning', rule: i.rule, message: i.message });
  }

  let typed = { checked: false };
  const project = typescriptProject(statSync(start).isDirectory() ? join(start, 'x') : start);
  if (types && project.tsconfig && !project.typescript) typed = { checked: false, why: project.without ? `TypeScript ${project.without} has no API to check with` : 'there is a tsconfig.json and no typescript installed' };
  else if (types && project.tsconfig) {
    const { checkTypes } = await import('./ts-check.js');
    const t = checkTypes({ tsconfig: project.tsconfig, typescript: project.typescript, only: statSync(start).isDirectory() ? undefined : [start] });
    for (const p of t.problems) if (p.severity !== 'info' && p.code !== 'clarity') problems.push({ file: p.file ? slash(relative(base, p.file)) : '(project)', line: p.line ?? 0, column: p.col ?? 0, severity: p.severity === 'error' ? 'error' : 'warning', rule: 'types ' + p.code, message: p.message });
    typed = { checked: true, typescript: t.typescript };
  }

  problems.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1) || a.file.localeCompare(b.file) || a.line - b.line);
  const errors = problems.filter((p) => p.severity === 'error').length;
  return { root: base, files: files.length, errors, warnings: problems.length - errors, problems: problems.slice(0, limit), more: Math.max(0, problems.length - limit), types: typed };
}

/**
 * The routes of a pages folder, as the Vite plugin makes them: pages/blog/[slug].clarity → /blog/:slug,
 * the most specific first, with the loading, error and not-found files beside them. `dir` is the pages
 * folder from `root`; left out, `pages`, then `src/pages`.
 * @returns {{ dir: string, routes: { pattern: string, file: string, params: string[], catchAll: boolean }[], special: Record<string, string> }}
 */
export function listRoutes({ root = process.cwd(), dir } = {}) {
  const base = resolve(root);
  const found = dir ? resolve(base, dir) : ['pages', 'src/pages'].map((d) => resolve(base, d)).find((d) => existsSync(d));
  if (!found || !existsSync(found)) throw new Error(dir ? `There is no pages folder at ${dir}` : `No pages folder in ${base} (looked for pages/ and src/pages/). Say which with dir.`);
  const all = pageFiles(found);
  const routes = sortRoutes(all.filter((f) => !isSpecialPageFile(f)).map((f) => {
    const rel = slash(relative(found, f)), pattern = filePathToRoutePattern(rel);
    return { pattern, file: slash(relative(base, f)), params: [...pattern.matchAll(/:(\w+)/g)].map((m) => m[1]), catchAll: pattern.includes('*') };
  }));
  const special = {};
  for (const f of all.filter(isSpecialPageFile)) special[slash(relative(found, f))] = basename(f).replace(/\.\w+$/, '');
  return { dir: slash(relative(base, found)) || '.', routes, special };
}
