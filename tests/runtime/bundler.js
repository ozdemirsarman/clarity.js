/**
 * Bundlers other than Vite (1.2): the shared core every plugin stands on, and the two plugins
 * themselves, loaded from an install the way a project has them and driven through the hooks
 * their bundler calls. (The real webpack and Rollup build and run an app in
 * scripts/check-bundlers.mjs, which needs the network.)
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assert, assertEqual } from './harness.js';
import { transformComponent, injectCss, pagesModule, pageFiles, isSpecialPageFile, shaderModule, resolveEntry, VIRTUAL_PAGES_ID, SHADER_FILE } from '../../src/bundler.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

const HELLO = `component Hello(name) {
  state n = 0
  render { <div><h1 class={styles.title}>Hi {name} {n}</h1><button on:click={ () => { n = n + 1 } }>+</button></div> }
}
<style scoped>
  h1 { color: red; }
</style>
<style module>
  .title { font-weight: 700; }
</style>
<style>
  body { margin: 0; }
</style>`;
const PLAIN = 'component Plain() {\n  render { <p>plain</p> }\n}\n';
const BROKEN = 'component Broken() {\n  render { <div> }\n}\n';

/** A project folder with the framework and both plugins installed (the framework linked, the plugins copied). */
function installed() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-bundler-'));
  const modules = path.join(dir, 'node_modules');
  fs.mkdirSync(path.join(modules, '@ozsarman'), { recursive: true });
  fs.symlinkSync(ROOT, path.join(modules, '@ozsarman/clarityjs'), 'junction');
  for (const name of ['rollup-plugin-clarity', 'webpack-loader-clarity']) fs.cpSync(path.join(ROOT, 'packages', name), path.join(modules, name), { recursive: true });
  fs.mkdirSync(path.join(dir, 'pages/users'), { recursive: true });
  for (const [file, text] of [['pages/index.clarity', PLAIN], ['pages/about.clarity', PLAIN], ['pages/users/[id].clarity', PLAIN], ['pages/_layout.clarity', PLAIN], ['pages/loading.clarity', PLAIN], ['pages/not-found.clarity', PLAIN]]) fs.writeFileSync(path.join(dir, file), text);
  return { dir, modules, done: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

t('BU1: one .clarity file becomes one module: the compiled component, its CSS scoped and gathered, the class map of <style module>, a source map when asked', () => {
  const made = transformComponent(HELLO, '/app/src/Hello.clarity', { sourceMap: true });
  assert(/from '@ozsarman\/clarityjs\/runtime'/.test(made.code) && /export default Hello/.test(made.code), 'a module that imports the runtime and exports the component');
  assert(new RegExp(`h1:is\\(\\[data-c-${made.scopeId}\\]`).test(made.css), 'the scoped rule carries the scope: ' + made.css);
  assert(made.css.includes('body { margin: 0; }') && /\.title_\w+\s*\{/.test(made.css), 'global and module CSS are in the same sheet');
  assert(made.css.indexOf('body') < made.css.indexOf('h1:is'), 'global first, then scoped, then module');
  assertEqual(Object.keys(made.styles).join(), 'title'); assert(made.code.includes(`export const styles = ${JSON.stringify(made.styles)}`), 'the class map is exported as `styles`');
  assert(made.map && (made.map.mappings ?? JSON.parse(made.map).mappings).length > 0, 'a source map');
  const plain = transformComponent(PLAIN, '/app/src/Plain.clarity');
  assertEqual(plain.css, ''); assertEqual(plain.styles, null); assertEqual(plain.map, null); assert(!plain.code.includes('export const styles'), 'nothing is added to a file with no styles');
  assert(transformComponent(PLAIN, '/a/P.clarity', { runtimePath: 'my-runtime' }).code.includes(`from 'my-runtime'`), 'runtimePath is honoured');
  let err = null; try { transformComponent(BROKEN, '/app/src/Broken.clarity'); } catch (e) { err = e; }
  assert(err && err.line === 2 && typeof err.col === 'number', 'a mistake throws with its line and column: ' + err?.message);
});

t('BU2: injectCss gives script that adds one <style> per file: run twice it rewrites its own tag, and it is silent where there is no document', () => {
  assertEqual(injectCss('', '/a.clarity'), '');
  const script = injectCss('p { color: red; }', '/app/A.clarity'), again = injectCss('p { color: blue; }', '/app/A.clarity'), other = injectCss('i { x: 1 }', '/app/B.clarity');
  const tags = [];
  const document = { head: { appendChild: (s) => tags.push(s) }, createElement: () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, textContent: '' }),
    querySelector: (sel) => tags.find((s) => sel === `style[data-clarity="${s.attrs['data-clarity']}"]`) ?? null };
  const runIn = (doc, code) => new Function('document', code)(doc);
  runIn(document, script); runIn(document, again); runIn(document, other);
  assertEqual(tags.length, 2); assertEqual(tags[0].textContent, 'p { color: blue; }'); assertEqual(tags[1].textContent, 'i { x: 1 }');
  runIn(undefined, script);                                                       // a server render: no document, no error
});

t('BU3: a folder of pages becomes a table of routes: the longest path first, each loaded when visited, loading and not-found wired in, _files left out', () => {
  const { dir, done } = installed();
  try {
    const pages = path.join(dir, 'pages'), text = pagesModule(pages);
    assert(text.includes(`import { createPagesRouter } from '@ozsarman/clarityjs/pages-router';`), 'imports the router');
    const patterns = [...text.matchAll(/pattern: "([^"]+)"/g)].map((m) => m[1]);
    assertEqual(patterns.slice().sort().join(' '), '/ /about /users/:id');
    assertEqual(patterns.join(' '), '/users/:id /about /');                           // the longest path is tried first, the root last
    assertEqual((text.match(/load: \(\) => import\(/g) ?? []).length, 3);
    assert(text.includes('loading: _Loading') && text.includes('notFound: _NotFound') && !text.includes('_layout'), 'conventions are wired in, _layout is not a route');
    assert(pagesModule(pages, 'x/router').includes(`from 'x/router'`), 'the router import can be changed');
    assert(/export const routes = \[\];/.test(pagesModule(path.join(dir, 'nowhere'))), 'no folder: an empty table, not an error');
    assertEqual(pageFiles(pages).length, 5); assert(isSpecialPageFile('/p/loading.clarity') && isSpecialPageFile('/p/_x.js') && !isSpecialPageFile('/p/about.clarity'), 'which files are not routes');
    assertEqual(VIRTUAL_PAGES_ID, 'virtual:clarity-pages');
  } finally { done(); }
});

t('BU4: the framework\'s own entries are found on disk without a resolve plugin: the browser\'s entry for a page, and nothing for any other package', () => {
  assertEqual(resolveEntry('@ozsarman/clarityjs'), path.join(ROOT, 'src/browser.js'));
  assertEqual(resolveEntry('@ozsarman/clarityjs', ['import', 'default']), path.join(ROOT, 'src/index.js'));
  assertEqual(resolveEntry('@ozsarman/clarityjs/runtime'), path.join(ROOT, 'src/runtime.js'));
  assertEqual(resolveEntry('@ozsarman/clarityjs/no-such-entry'), null); assertEqual(resolveEntry('@ozsarman/clarityjs-other'), null); assertEqual(resolveEntry('rollup'), null); assertEqual(resolveEntry('./x.js'), null);
  const entries = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).exports).filter((k) => !k.includes('*') && !k.endsWith('.json') && !k.endsWith('.md') && !k.endsWith('.txt'));
  for (const k of entries) { const file = resolveEntry('@ozsarman/clarityjs' + k.slice(1)); assert(file && fs.existsSync(file), `${k} resolves to a file that exists: ${file}`); }
  assert(entries.includes('./bundler'), 'the package exports ./bundler');
  assertEqual(shaderModule('void main() {}\n'), 'export default "void main() {}\\n";\n'); assert(SHADER_FILE.test('/a/wave.frag') && SHADER_FILE.test('x.glsl') && !SHADER_FILE.test('x.js'), 'shader files');
});

t('BU5: rollup-plugin-clarity, loaded from an install and driven through Rollup\'s hooks: it compiles, injects or extracts the CSS, serves the pages module, finds the framework, wraps a shader, and reports a mistake with its place', async () => {
  const { dir, modules, done } = installed();
  try {
    const clarity = (await import(pathToFileURL(path.join(modules, 'rollup-plugin-clarity/index.js')).href)).default;
    const emitted = [], watched = [], errors = [];
    const ctx = { emitFile: (f) => emitted.push(f), addWatchFile: (f) => watched.push(f), error: (e) => { errors.push(e); throw new Error(e.message); } };
    const file = path.join(dir, 'src/Hello.clarity');
    const inject = clarity({ root: dir, scanPages: true });
    assertEqual(inject.name, 'clarity');
    const out = inject.transform.call(ctx, HELLO, file);
    assert(out.code.includes('data-clarity') && out.code.includes('color: red') && out.map, 'css: inject puts the CSS in the module');
    assertEqual(inject.transform.call(ctx, 'export const a = 1;', path.join(dir, 'src/a.js')), null);
    assertEqual(inject.transform.call(ctx, 'void main() {}', path.join(dir, 'src/w.frag')).code, 'export default "void main() {}";\n');
    assertEqual(inject.resolveId('@ozsarman/clarityjs/runtime'), path.join(ROOT, 'src/runtime.js')); assertEqual(inject.resolveId('rollup'), null);
    assertEqual(clarity({ resolve: false }).resolveId('@ozsarman/clarityjs/runtime'), null);
    const pagesId = inject.resolveId('virtual:clarity-pages'); assertEqual(pagesId, '\0virtual:clarity-pages'); assertEqual(clarity().resolveId('virtual:clarity-pages'), null);
    assert(inject.load.call(ctx, pagesId).includes('createPagesRouter') && watched.includes(path.join(dir, 'pages')), 'the pages module, and the folder is watched'); assertEqual(inject.load.call(ctx, '/x.js'), null);
    inject.generateBundle.call(ctx, {}, { 'main.js': { type: 'chunk', modules: { [file]: {} } } }); assertEqual(emitted.length, 0);

    const extract = clarity({ root: dir, css: 'extract', cssFileName: 'app.css', types: true }), other = path.join(dir, 'src/Other.clarity');
    const quiet = extract.transform.call(ctx, HELLO, file); extract.transform.call(ctx, HELLO.replace('red', 'green'), other); extract.transform.call(ctx, HELLO.replace('red', 'pink'), path.join(dir, 'src/Unused.clarity'));
    assert(!quiet.code.includes('data-clarity') && !quiet.code.includes('color: red'), 'css: extract leaves no CSS in the module');
    extract.generateBundle.call(ctx, {}, { 'main.js': { type: 'chunk', modules: { [other]: {}, [file]: {} } }, 'x.css': { type: 'asset' } });
    const sheet = emitted.find((f) => f.fileName === 'app.css');
    assert(sheet && sheet.source.indexOf('green') < sheet.source.indexOf('red') && sheet.source.indexOf('green') >= 0 && !sheet.source.includes('pink'), 'one sheet: what is in the bundle, in the bundle\'s order');
    assert(emitted.some((f) => f.fileName === 'src/Hello.clarity.d.ts' && /Hello/.test(f.source)), 'types: true writes a .d.ts beside the component\'s path: ' + emitted.map((f) => f.fileName).join(' '));

    let threw = false; try { inject.transform.call(ctx, BROKEN, path.join(dir, 'src/Broken.clarity')); } catch { threw = true; }
    assert(threw && errors[0].loc.line === 2 && errors[0].id.endsWith('Broken.clarity'), 'a mistake goes to this.error with the file and the line');
    let refused = false; try { clarity({ css: 'inline' }); } catch (e) { refused = /css must be/.test(e.message); } assert(refused, 'an unknown css option is refused when the plugin is made');
  } finally { done(); }
});

t('BU6: webpack-loader-clarity, loaded from an install the way webpack loads it (require) and driven as webpack drives a loader: inject, import through your .css rules, types, mistakes; and its pages plugin points virtual:clarity-pages at a table it writes', async () => {
  const { dir, modules, done } = installed();
  try {
    const need = createRequire(path.join(dir, 'package.json'));
    const loader = need('webpack-loader-clarity'), cssLoader = need('webpack-loader-clarity/css'), ClarityPages = need('webpack-loader-clarity/plugin');
    const file = path.join(dir, 'src/Hello.clarity');
    const drive = (fn, source, options = {}, resourcePath = file) => new Promise((resolve) => { const emitted = []; fn.call({ async: () => (err, code, map) => resolve({ err, code, map, emitted }), resourcePath, rootContext: dir, sourceMap: true, getOptions: () => options, emitFile: (name, text) => emitted.push([name, text]) }, source); });
    const inject = await drive(loader, HELLO);
    assert(!inject.err && inject.code.includes('data-clarity') && inject.code.includes('color: red') && inject.map, 'css: inject (the default) puts the CSS in the module, with a source map: ' + inject.err?.message);
    const imported = await drive(loader, HELLO, { css: 'import', types: true });
    const request = `${file}.css!=!${path.join(fs.realpathSync(modules), 'webpack-loader-clarity/css.cjs')}!${file}?clarity-style`;
    assert(imported.code.includes(`import ${JSON.stringify(request)};`) && !imported.code.includes('color: red'), 'css: import asks webpack for <file>.css, made by the CSS loader of this package');
    assertEqual(imported.emitted[0][0], 'src/Hello.clarity.d.ts');
    const css = await drive(cssLoader, HELLO); assert(!css.err && css.code.includes('color: red') && css.code.includes('margin: 0') && !css.code.includes('component'), 'the CSS loader returns the sheet of the file');
    assert(!(await drive(loader, PLAIN, { css: 'import' })).code.includes('!=!'), 'a file with no styles asks for no CSS module');
    assert(!(await drive(loader, HELLO, { css: false })).code.includes('color: red'), 'css: false drops it');
    const broken = await drive(loader, BROKEN, {}, path.join(dir, 'src/Broken.clarity'));
    assert(broken.err && broken.err.name === 'ClarityError' && broken.err.loc.line === 2 && broken.err.hideStack, 'a mistake is an error of the module, with its line and no stack of the loader');
    assert(/css must be/.test((await drive(loader, PLAIN, { css: 'extract' })).err?.message ?? ''), 'an unknown css option is refused');

    const taps = {}, hook = (name) => ({ tapPromise: (_, fn) => { taps[name] = fn; }, tap: (_, fn) => { taps[name] = fn; } });
    new ClarityPages({ pagesDir: 'pages' }).apply({ context: dir, hooks: { beforeRun: hook('beforeRun'), watchRun: hook('watchRun'), normalModuleFactory: hook('factory'), afterCompile: hook('afterCompile') } });
    await taps.beforeRun();
    const table = path.join(dir, 'node_modules/.cache/clarity/pages.js');
    assert(fs.readFileSync(table, 'utf8').includes('"/users/:id"'), 'the table of routes is written before the build');
    const stamp = fs.statSync(table).mtimeMs; await taps.watchRun(); assertEqual(fs.statSync(table).mtimeMs, stamp);                    // unchanged pages: the file is left alone
    fs.writeFileSync(path.join(dir, 'pages/new.clarity'), PLAIN); await taps.watchRun(); assert(fs.readFileSync(table, 'utf8').includes('"/new"'), 'a page added is in the table on the next run');
    let resolver = null; taps.factory({ hooks: { beforeResolve: { tap: (_, fn) => { resolver = fn; } } } });
    const asked = { request: 'virtual:clarity-pages' }, plain = { request: './x.js' }; resolver(asked); resolver(plain);
    assertEqual(asked.request, table); assertEqual(plain.request, './x.js');
    const watching = new Set(); taps.afterCompile({ contextDependencies: watching }); assert(watching.has(path.join(dir, 'pages')), 'the pages folder is watched');
  } finally { done(); }
});
