/**
 * 1.0: the public surface is on record. api/surface.json lists every name each published
 * entry exports; the source is held to it here, so a name cannot leave, change its kind or
 * join without somebody deciding it (scripts/api-surface.mjs --write, and the changelog).
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { assert, assertEqual, SRC } from './harness.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const ROOT = path.resolve(SRC, '..');

t('API1: every name the published packages export is in api/surface.json, with its kind, and nothing else is: a name cannot leave, change or join unnoticed', async () => {
  const A = await import(pathToFileURL(path.join(ROOT, 'scripts/api-surface.mjs')).href);
  const now = A.surface(), d = A.compare(A.readRecord(), now);
  assertEqual(d.removed.join('\n'), '', 'names in the record that the source no longer exports (a breaking change: it needs a new major version)');
  assertEqual(d.changed.join('\n'), '', 'names whose kind changed (a breaking change)');
  assertEqual(d.added.join('\n'), '', 'names the source exports that are not on record: run `node scripts/api-surface.mjs --write` and say so in the changelog');
  // the record covers what goes to npm: every entry of every package, and no entry is empty
  for (const [dir, name] of A.PACKAGES) {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, dir, 'package.json'), 'utf8'));
    assertEqual(Object.keys(now[name]).sort().join(), Object.keys(pkg.exports).filter((e) => e !== './package.json').sort().join(), name + ': every entry');
    for (const [entry, names] of Object.entries(now[name])) assert(Object.keys(names).length > 0, name + ' ' + entry + ' exports nothing');
  }
  assert(Object.keys(now['@ozsarman/clarityjs']['.']).length > 200 && now['@clarity-js/gl']['.'].Scene === 'function' && now['@clarity-js/gl']['.'].Camera === 'class' && now['@ozsarman/clarityjs']['./game-loop'].clock === 'value', 'kinds are read from how a name is declared');
  assert(!JSON.stringify(now).includes('"_'), 'names that begin with an underscore are the packages\' own, and not on record');
});

t('API2: the reader of exports follows re-exports, stars, defaults and patterns, and tells functions, classes and values apart', async () => {
  const A = await import(pathToFileURL(path.join(ROOT, 'scripts/api-surface.mjs')).href);
  const dir = fs.mkdtempSync(path.join(fs.realpathSync((await import('node:os')).tmpdir()), 'clarity-api-'));
  try {
    fs.writeFileSync(path.join(dir, 'a.js'), `export function f() {}\nexport async function* g() {}\nexport class C {}\nexport const arrow = () => 1, made = f(), { x, y: [z] } = made;\nconst hidden = 1; function later() {}\nexport { hidden as shown, later };\nexport default class {}\n`);
    fs.writeFileSync(path.join(dir, 'b.js'), `export * from './a.js';\nexport { f as renamed, C } from './a.js';\nimport { arrow } from './a.js';\nexport { arrow as viaImport };\nexport * as space from './a.js';\nexport const _own = 1;\n`);
    const a = Object.fromEntries(A.exportsOf(path.join(dir, 'a.js'))), b = Object.fromEntries(A.exportsOf(path.join(dir, 'b.js')));
    assertEqual(JSON.stringify(a), '{"f":"function","g":"function","C":"class","arrow":"function","made":"value","x":"value","z":"value","shown":"value","later":"function","default":"class"}');
    assertEqual(Object.keys(b).sort().join(), 'C,_own,arrow,f,g,later,made,renamed,shown,space,viaImport,x,z', 'a star brings everything but the default');
    assertEqual(b.renamed + ' ' + b.C + ' ' + b.viaImport + ' ' + b.space, 'function class function value');
    const d = A.compare({ p: { '.': { gone: 'function', same: 'value', turned: 'function' } } }, { p: { '.': { same: 'value', turned: 'class', fresh: 'function' } } });
    assertEqual(JSON.stringify(d), '{"removed":["p gone"],"changed":["p turned: function → class"],"added":["p fresh"]}');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

t('API3: every name of every entry of the core has a type: the declarations written by hand, and for the rest those read from the source (types/gen)', async () => {
  const A = await import(pathToFileURL(path.join(ROOT, 'scripts/api-surface.mjs')).href);
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')), record = A.readRecord()['@ozsarman/clarityjs'];
  // what a declaration file exports, following the stars and the lists that point at other files
  const declared = (file, seen = new Set()) => {
    const out = new Set();
    if (seen.has(file) || !fs.existsSync(file)) return out;
    seen.add(file);
    const text = fs.readFileSync(file, 'utf8'), beside = (spec) => path.resolve(path.dirname(file), spec.replace(/\.js$/, '') + '.d.ts');
    for (const m of text.matchAll(/^export (?:declare )?(?:default )?(?:abstract )?(?:async )?(?:function\*?|const|let|var|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/gm)) out.add(m[1]);
    for (const m of text.matchAll(/^export (?:type )?\{([^}]*)\}(?:\s*from\s*["']([^"']+)["'])?/gm)) for (const part of m[1].split(',')) { const name = part.trim().split(/\s+as\s+/).pop().replace(/^type\s+/, ''); if (name) out.add(name); }
    for (const m of text.matchAll(/^export \* from\s*["']([^"']+)["']/gm)) for (const name of declared(beside(m[1]), seen)) out.add(name);
    if (/^export default /m.test(text)) out.add('default');
    return out;
  };
  const untyped = [];
  for (const [entry, names] of Object.entries(record)) {
    const target = pkg.exports[entry];
    assert(target && typeof target === 'object' && Object.keys(target)[0] === 'types', entry + ': its types come first among its conditions');
    const file = path.join(ROOT, target.types);
    assert(fs.existsSync(file), entry + ': ' + target.types + ' is there');
    const has = declared(file);
    for (const name of Object.keys(names)) if (!has.has(name)) untyped.push((entry === '.' ? '' : entry.slice(2) + ' ') + name);
  }
  assertEqual(untyped.join(', '), '', 'names with no type (run `node scripts/gen-types.mjs`)');
  assertEqual(pkg.types, './types/index.d.ts'); assert(pkg.files.includes('types/'), 'the declarations go to npm with the package');
  const main = fs.readFileSync(path.join(ROOT, 'types/index.d.ts'), 'utf8');
  assert(/export interface FrameClock/.test(main) && /export \* from "\.\/gen\/index\.js";\s*$/.test(main), 'what is written by hand comes first; the rest is read from the source');
});

t('API4: the declarations of @clarity-js/gl compile on their own, checked as a library and not skipped (with the repository\'s own TypeScript, or the one CLARITY_TSC names)', async () => {
  const own = path.join(ROOT, 'node_modules/typescript/bin/tsc');                  // (the script itself: Node on Windows does not start a .cmd without a shell)
  const tsc = process.env.CLARITY_TSC || (fs.existsSync(own) ? own : null);       // (typescript is a devDependency)
  if (!tsc) { console.log('      \x1b[90mno TypeScript compiler (CLARITY_TSC, or this repository\'s own): the declarations were not compiled\x1b[0m'); return; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-dts-')), file = path.join(dir, 'use.ts');
  // one use of each kind is enough to make the compiler read the whole file: with skipLibCheck off, every declaration in it is checked
  fs.writeFileSync(file, `import { createLights, standard, Node } from ${JSON.stringify(path.join(ROOT, 'packages/clarity-gl/index').split(path.sep).join('/'))};\nimport { createGPURenderer } from ${JSON.stringify(path.join(ROOT, 'packages/clarity-gl/webgpu').split(path.sep).join('/'))};\nconst n: Node = new Node(null, standard(createLights(), {}));\nexport { n, createGPURenderer };\n`);
  const r = spawnSync(tsc === own ? process.execPath : tsc, [...(tsc === own ? [own] : []), '--noEmit', '--strict', '--target', 'es2020', '--module', 'esnext', '--moduleResolution', 'bundler', '--skipLibCheck', 'false', '--lib', 'es2020,dom', file], { encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  assertEqual((r.stdout + r.stderr).trim().split('\n').slice(0, 8).join('\n'), '', 'the compiler has nothing to say');
});

