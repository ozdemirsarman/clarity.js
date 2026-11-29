#!/usr/bin/env node
// The public surface of the packages that go to npm: every name each of their entries exports,
// and what kind of thing it is. It is read from the source; nothing is run.
//
//   node scripts/api-surface.mjs            compare the source with api/surface.json and say what differs
//   node scripts/api-surface.mjs --write    write api/surface.json from the source
//
// From 1.0 the file is the record of what is promised. A name that leaves it, or changes its
// kind, is a breaking change and needs a new major version; a name that joins it is a minor
// one. A unit test fails when the source and the file disagree, so neither happens unnoticed.
// Names that begin with an underscore are the packages' own and are not in the record.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as acorn from 'acorn';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SURFACE_FILE = path.join(ROOT, 'api/surface.json');
export const PACKAGES = [['.', '@ozsarman/clarityjs'], ['packages/clarity-gl', '@clarity-js/gl'], ['packages/clarity-audio', '@clarity-js/audio']];

const parsed = new Map();
function parse(file) {
  if (!parsed.has(file)) parsed.set(file, acorn.parse(fs.readFileSync(file, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true }));
  return parsed.get(file);
}
// '@scope/pkg/entry' of one of our own packages → its file; a relative path → the file beside
function resolve(from, spec) {
  if (spec.startsWith('.')) return path.resolve(path.dirname(from), spec);
  for (const [dir, name] of PACKAGES) {
    if (spec !== name && !spec.startsWith(name + '/')) continue;
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, dir, 'package.json'), 'utf8')), target = entryFile(pkg.exports['.' + spec.slice(name.length)]);
    return target ? path.join(ROOT, dir, target) : null;
  }
  return null;                                           // somebody else's package: its names are values, as far as this goes
}
const entryFile = (e) => (typeof e === 'string' ? e : e ? e.import || e.default || null : null);
const kindOf = (node) => (!node ? 'value' : /Function/.test(node.type) ? 'function' : /Class/.test(node.type) ? 'class' : 'value');
const names = (pattern, out = []) => {
  if (!pattern) return out;
  if (pattern.type === 'Identifier') out.push(pattern.name);
  else if (pattern.type === 'ObjectPattern') for (const p of pattern.properties) names(p.value || p.argument, out);
  else if (pattern.type === 'ArrayPattern') for (const p of pattern.elements) names(p, out);
  else if (pattern.type === 'AssignmentPattern') names(pattern.left, out);
  else if (pattern.type === 'RestElement') names(pattern.argument, out);
  return out;
};

/** Every name a file exports → 'function', 'class' or 'value'. */
export function exportsOf(file, seen = new Set()) {
  const out = new Map();
  if (!file || seen.has(file) || !fs.existsSync(file) || !/\.m?js$/.test(file)) return out;
  seen.add(file);
  const body = parse(file).body, local = new Map(), imported = new Map();
  for (const n of body) {
    const d = n.type === 'ExportNamedDeclaration' || n.type === 'ExportDefaultDeclaration' ? n.declaration : n;
    if (!d) continue;
    if (d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') { if (d.id) local.set(d.id.name, kindOf(d)); }
    else if (d.type === 'VariableDeclaration') for (const v of d.declarations) for (const name of names(v.id)) local.set(name, v.id.type === 'Identifier' ? kindOf(v.init) : 'value');
    else if (d.type === 'ImportDeclaration') for (const s of d.specifiers) imported.set(s.local.name, [d.source.value, s.type === 'ImportSpecifier' ? s.imported.name : s.type === 'ImportDefaultSpecifier' ? 'default' : '*']);
  }
  const from = (spec, name) => { const target = resolve(file, spec); return name === '*' ? 'value' : (target && exportsOf(target, new Set(seen)).get(name)) || 'value'; };
  for (const n of body) {
    if (n.type === 'ExportAllDeclaration') {
      if (n.exported) out.set(n.exported.name, 'value');
      else for (const [k, v] of exportsOf(resolve(file, n.source.value), new Set(seen))) if (k !== 'default') out.set(k, v);
    } else if (n.type === 'ExportDefaultDeclaration') out.set('default', kindOf(n.declaration));
    else if (n.type === 'ExportNamedDeclaration') {
      const d = n.declaration;
      if (d && d.id) out.set(d.id.name, kindOf(d));
      else if (d) for (const v of d.declarations) for (const name of names(v.id)) out.set(name, local.get(name));
      for (const s of n.specifiers) {
        const name = s.exported.name, of = s.local.name;
        if (n.source) out.set(name, from(n.source.value, of));
        else if (local.has(of)) out.set(name, local.get(of));
        else if (imported.has(of)) out.set(name, from(...imported.get(of)));
        else out.set(name, 'value');
      }
    }
  }
  return out;
}

/** The surface as it is in the source: { package: { entry: { name: kind } } }. */
export function surface() {
  const all = {};
  for (const [dir, name] of PACKAGES) {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, dir, 'package.json'), 'utf8')), entries = {};
    for (const [entry, target] of Object.entries(pkg.exports || {})) {
      const file = entryFile(target);
      if (entry.includes('*') || entry === './package.json') continue;
      if (!file) { entries[entry] = { '(types only)': (target && target.types) || 'value' }; continue; }
      const found = [...exportsOf(path.join(ROOT, dir, file))].filter(([k]) => !k.startsWith('_')).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      entries[entry] = Object.fromEntries(found);
    }
    all[name] = entries;
  }
  return all;
}

/** What differs between the record and the source: { removed, changed, added }, each a list of 'package entry name'. */
export function compare(recorded, now) {
  const removed = [], changed = [], added = [];
  for (const pkg of new Set([...Object.keys(recorded), ...Object.keys(now)])) {
    const a = recorded[pkg] || {}, b = now[pkg] || {};
    for (const entry of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[entry] || {}, y = b[entry] || {}, where = pkg + (entry === '.' ? '' : entry.slice(1)) + ' ';
      for (const k of Object.keys(x)) if (!(k in y)) removed.push(where + k); else if (x[k] !== y[k]) changed.push(where + k + ': ' + x[k] + ' → ' + y[k]);
      for (const k of Object.keys(y)) if (!(k in x)) added.push(where + k);
    }
  }
  return { removed, changed, added };
}

export const readRecord = () => { const r = JSON.parse(fs.readFileSync(SURFACE_FILE, 'utf8')); delete r['//']; return r; };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const now = surface();
  const count = Object.values(now).reduce((n, entries) => n + Object.values(entries).reduce((m, e) => m + Object.keys(e).length, 0), 0);
  if (process.argv.includes('--write')) {
    fs.mkdirSync(path.dirname(SURFACE_FILE), { recursive: true });
    fs.writeFileSync(SURFACE_FILE, JSON.stringify({ '//': 'The public surface: every name each published entry exports. Written by scripts/api-surface.mjs --write; a unit test holds the source to it. See STABILITY.md.', ...now }, null, 1) + '\n');
    console.log(`api/surface.json written: ${count} names in ${Object.values(now).reduce((n, e) => n + Object.keys(e).length, 0)} entries of ${PACKAGES.length} packages.`);
  } else {
    const d = compare(fs.existsSync(SURFACE_FILE) ? readRecord() : {}, now);
    for (const k of d.removed) console.log('  removed   ' + k);
    for (const k of d.changed) console.log('  changed   ' + k);
    for (const k of d.added) console.log('  added     ' + k);
    const n = d.removed.length + d.changed.length + d.added.length;
    console.log(n ? `\n${n} difference${n === 1 ? '' : 's'} between the source and api/surface.json. Removed and changed names break those who use them: they need a new major version. Added names: run with --write, and say so in the changelog.` : `The source and api/surface.json agree: ${count} names.`);
    process.exit(n ? 1 : 0);
  }
}
