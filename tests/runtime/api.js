/**
 * 1.0: the public surface is on record. api/surface.json lists every name each published
 * entry exports; the source is held to it here, so a name cannot leave, change its kind or
 * join without somebody deciding it (scripts/api-surface.mjs --write, and the changelog).
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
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
