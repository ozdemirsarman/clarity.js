/**
 * @clarity-js/port: a React component, ported (1.5).
 *
 * A port is tried by using it: the React file is ported, the result is compiled, mounted in a page
 * and clicked and typed in, and the page has to say what the React component would have said.
 * The parser is the `typescript` package (found as the TypeScript tests find it; without one each
 * test says so and passes).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assert, assertEqual, render, click, input, flush, writeTmp, RUNTIME_URL } from './harness.js';
import { findTypeScript } from './typescript.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const ts = findTypeScript();
const none = () => { console.log('      \x1b[90mno typescript here (CLARITY_TSC names none): not tried\x1b[0m'); };
const { portReact } = await import(pathToFileURL(path.join(ROOT, 'packages/clarity-port/src/react.js')).href);
const fixture = (name) => fs.readFileSync(path.join(HERE, 'port', name), 'utf8');
const said = (r, level) => r.notes.filter((n) => n.level === level).map((n) => `${n.line}: ${n.text}`);

/** Ports a fixture and mounts what came out: the module beside it and the components it imports are written where the page can load them. */
async function mounted(name, options = {}) {
  const { props = {}, beside = {} } = options;
  const r = portReact(fixture(name), { typescript: ts, filename: name });
  let source = r.clarity;
  const typed = /\.tsx$/.test(name);
  if (r.shared) {
    const js = typed ? ts.transpileModule(r.shared.code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText : r.shared.code;
    const url = writeTmp(`${name}.shared.mjs`, js);
    source = source.replace(/from '\.\/[\w.]+\.shared(?:\.js)?'/g, `from '${url}'`);
  }
  source = source.replace(/from '@ozsarman\/clarityjs'/g, `from '${RUNTIME_URL}'`);
  for (const [spec, code] of Object.entries(beside)) {
    if (code?.js !== undefined) { source = source.replace(new RegExp(`from ['"]${spec.replace(/[.\\/]/g, '\\$&')}['"]`), `from '${writeTmp(`${name}.${spec.replace(/\W/g, '_')}.mjs`, code.js)}'`); continue; }
    if (code === null) { source = source.replace(new RegExp(`^import\\s+['"]${spec.replace(/[.\\/]/g, '\\$&')}['"]\\s*$`, 'm'), ''); continue; }
    const { load } = await import('./harness.js');
    const made = await load(code, {});
    const url = writeTmp(`${name}.${spec.replace(/\W/g, '_')}.mjs`, made.code);
    source = source.replace(new RegExp(`from ['"]${spec.replace(/[.\\/]/g, '\\$&')}['"]`), `from '${url}'`);
  }
  const page = await render(source, { props, component: options.component, typescript: typed ? ts : undefined });
  return { r, page, source };
}

t('PT1: a React component with state, a memo, callbacks, refs, effects, an early return, a list and children is ported, and the port behaves as the component did: it counts, clamps, binds a field, adds and removes rows, and calls back', async () => {
  if (!ts) return none();
  const picked = [];
  const { r, page } = await mounted('Counter.jsx', {
    props: { max: 3, onChange: (n) => picked.push(n) },
    beside: { './counter.css': null, './Badge.clarity': 'component Badge(value, onPick) { render { <b class="badge" on:click={ onPick?.(7) }>{ value }</b> } }' },
  });
  assertEqual(said(r, 'todo').join('\n'), '', 'nothing was left for a person to do');
  assertEqual(r.components.join(), 'Counter');
  assert(r.shared?.name === 'Counter.shared.js' && /export const STEP = 1/.test(r.shared.code) && /export function clamp/.test(r.shared.code), 'what stood beside the component is a module of its own');
  for (const want of ['component Counter(title = \'Count\', max = 10, onChange) {', 'state count = 0', 'ref inputRef', 'let renders = 0', 'computed double = count * 2', 'computed isMax = count >= max', 'effect on (label) {', 'onMount {', 'bind:value={ name }', '<slot />', 'as="item" index="i" key={ item.id }']) assert(r.clarity.includes(want), `the port holds \`${want}\`:\n${r.clarity}`);
  assert(!/useState|useEffect|className|setCount|\.current/.test(r.clarity), 'and nothing of React is left in it');

  const { $, $$ } = page;
  assertEqual($('h2').textContent, 'Count: 0'); assertEqual($('.badge').textContent, '0');
  assert(page.app.ownerDocument.activeElement === $('input'), 'onMount ran with the element there: the field has the focus');
  click($$('button')[0]); await flush();
  assertEqual($('h2').textContent, 'Count: 1'); assertEqual($('.badge').textContent, '2', 'the memo follows'); assertEqual(picked.join(), '1', 'the callback was called');
  assertEqual(page.app.ownerDocument.title, 'Count: 1', 'the effect ran');
  click($$('button')[0]); click($$('button')[0]); click($$('button')[0]); await flush();
  assertEqual($('h2').textContent, 'Count: 3', 'clamped by the helper that moved to the module beside');
  assert($$('button')[0].disabled && $('h2').className === 'full' && $('strong')?.textContent === 'Full', 'what was `isMax` (a value worked out on every render) follows the count');
  click($$('button')[1]); await flush();
  assertEqual($('em').textContent, '1 left', 'the other branch, with its space kept');
  click($('.badge')); await flush();
  assertEqual($('h2').textContent, 'Count: 7', 'a handler handed to a component');
  input($('input'), 'Ada'); await flush();
  click($$('button')[3]); await flush(); input($('input'), 'Bo'); await flush(); click($$('button')[3]); await flush();
  assertEqual($$('li').map((li) => li.textContent).join(' | '), '1. Ada | 2. Bo', 'the field is bound, rows are added, and the text between the values is as written');
  assertEqual($('.n').textContent, '2 items');
  $$('li')[0].dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true })); await flush();
  assertEqual($$('li').map((li) => li.textContent).join(' | '), '1. Bo', 'a row is removed');
  click($$('button')[2]); await flush();
  assertEqual($('h2').textContent + '|' + $('input').value, 'Count: 0|', 'reset');
  page.unmount();

  const empty = await mounted('Counter.jsx', { props: { max: 0 }, beside: { './counter.css': null, './Badge.clarity': 'component Badge() { render { <b /> } }' } });
  assertEqual(empty.page.app.textContent.trim(), 'Nothing to count', 'the early return');
  empty.page.unmount();
});

t('PT2: a TypeScript component is ported with its types: the props interface becomes typed parameters, React\'s own types are said in the DOM\'s terms, a reducer becomes a state and an action, a row taken apart is read from the row; the port runs, and the project\'s type check has nothing to say about it', async () => {
  if (!ts) return none();
  const counts = [];
  const { r, page } = await mounted('Todo.tsx', { props: { title: 'Todo', onCount: (n) => counts.push(n) } });
  assertEqual(said(r, 'todo').join('\n'), '');
  for (const want of ['component TodoList(initial: Todo[] = [], title: string, onCount?: (open: number) => void) {', 'state text: string = \'\'', 'state filter: Filter = \'all\'', 'action dispatch(action: Parameters<typeof reducer>[1]) { todos = reducer(todos, action) }', 'action submit(e: SubmitEvent) {', 'bind:value={ text }', 'bind:value={ filter }', 'import type { Todo } from \'./Todo.shared\'', 'key={ item.id }']) assert(r.clarity.includes(want), `the port holds \`${want}\`:\n${r.clarity}`);
  assert(!/interface TodoListProps|React\.|ChangeEvent/.test(r.clarity), 'the props interface and React\'s types are gone');
  assert(/export interface Todo /.test(r.shared.code) && /export type Action/.test(r.shared.code), 'the types the reducer needs moved with it, said once');

  const { $, $$ } = page;
  assertEqual($('h1').textContent, 'Todo (0)'); assertEqual($('p')?.textContent, 'Nothing here');
  const add = async (text) => { input($('input'), text); await flush(); $('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })); await flush(); };
  await add('Milk'); await add('Eggs');
  assertEqual($('input').value, '', 'the field was cleared');
  await add('   ');
  assertEqual($$('li').map((li) => li.textContent.trim()).join(' | '), 'Milk | Eggs', 'an empty one is not added'); assertEqual($('h1').textContent, 'Todo (2)');
  assertEqual(counts.join(), '1,2', 'the callback got what React would have given it: the count from before the change, plus one');
  const box = $$('li input')[0]; box.checked = true; box.dispatchEvent(new window.Event('change', { bubbles: true })); await flush();
  assertEqual($('h1').textContent, 'Todo (1)'); assertEqual($$('li')[0].className, 'done');
  $('select').value = 'open'; $('select').dispatchEvent(new window.Event('change', { bubbles: true })); await flush();
  assertEqual($$('li').map((li) => li.textContent.trim()).join(' | '), 'Eggs', 'the filter is bound');
  page.unmount();

  // as a project: the two files it wrote, checked by TypeScript under strict
  const os = await import('node:os');
  const { checkTypes, formatTypeProblems } = await import(pathToFileURL(path.join(ROOT, 'src/ts-check.js')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-port-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: { strict: true, target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', lib: ['ES2022', 'DOM', 'DOM.Iterable'], skipLibCheck: true, types: [] }, include: ['src'] }));
    fs.writeFileSync(path.join(dir, 'src/Todo.clarity'), r.clarity); fs.writeFileSync(path.join(dir, 'src', r.shared.name), r.shared.code);
    const checked = checkTypes({ cwd: dir, typescript: ts });
    assertEqual(formatTypeProblems(checked.problems, { cwd: dir }), '', 'strict TypeScript has nothing to say about the port');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

t('PT3: what has no rule is said, with its line, and is not guessed at: a custom hook, a render prop, useImperativeHandle, forwardRef, raw HTML, a class component; the rest of the same file is ported by rule (props read from one name, a fragment, SVG, markup kept in a constant, nested conditions, an effect that waits for its element, a style object with React\'s px) and runs', async () => {
  if (!ts) return none();
  const r = portReact(fixture('Profile.jsx'), { typescript: ts, filename: 'Profile.jsx' });
  assertEqual(r.components.join(), 'Avatar,Row,Profile', 'the three function components (the class is not one)');
  const todos = r.notes.filter((n) => n.level === 'todo').map((n) => `${n.line} ${n.text.split(/[:(]/)[0].trim()}`);
  assertEqual(todos.join(' | '), '20 forwardRef | 22 useWindowSize | 29 useImperativeHandle | 57 dangerouslySetInnerHTML | 58 renderFooter | 63 class Legacy is a class component', 'each thing left for a person, at its line');
  for (const want of ['component Avatar(name, size, online) {', 'computed initials = name.split', 'stroke-width={ 2 } fill-opacity={ 0.5 }', 'text-anchor="middle" font-size="14"', 'component Row(label, value) {', '<p><b>{ label }</b>: { value }</p>', 'component Profile(userId, tabs, renderFooter, header, ...rest) {', 'effect on (userId) {', 'if (!boxRef) return', '<h1>{ user?.name }</h1>', "style={ { padding: '8px', borderRadius: '4px' } }", '// TODO(port): useImperativeHandle', '// TODO(port): a custom hook']) assert(r.clarity.includes(want), `the port holds \`${want}\`:\n${r.clarity}`);
  assert(!/Legacy|dangerouslySetInnerHTML|key="row"|className/.test(r.clarity), 'what was dropped or left is not half-written');

  // what the rules covered runs: with the two modules it imports and a server that answers
  const asked = [];
  const before = globalThis.fetch;
  globalThis.fetch = async (url) => { asked.push(url); return { json: async () => ({ name: 'Ada Lovelace', mail: 'ada@x.org', online: true, age: 36, bio: '<i>x</i>' }) }; };
  try {
    const { page } = await mounted('Profile.jsx', {
      component: 'Profile', props: { userId: 7, tabs: ['One', 'Two'], renderFooter: (u) => 'by ' + u.name, header: 'Head', id: 'pf' },
      beside: { './theme': { js: `import { createContext } from '${RUNTIME_URL}';\nexport const ThemeContext = createContext('dark');\n` }, './hooks': { js: 'export const useWindowSize = () => ({ width: 800 });\n' } },
    });
    const { $, $$ } = page;
    for (let i = 0; i < 5 && !$('.profile'); i++) await flush();
    assertEqual(asked.join(), '/api/users/7', 'the effect fetched');
    const box = $('.profile');
    assert(box && box.className === 'profile dark' && box.id === 'pf', 'the context, and the attribute that came through ...rest: ' + page.html().slice(0, 200));
    assertEqual(box.style.padding + '|' + box.style.borderRadius + '|' + box.style.width, '8px|4px|600px', 'the style as React would have written it, and the effect that waited for the element');
    assertEqual($('h1').textContent, 'Ada Lovelace', 'the markup that was kept in a constant');
    assertEqual($('svg text').textContent + '|' + $('svg circle').getAttribute('stroke-width') + '|' + !!$('.dot'), 'AL|2|true', 'the component that read props.name, props.size, props.online');
    assertEqual($$('nav button').map((b) => `${b.textContent}:${b.getAttribute('aria-selected')}`).join(), 'One:true,Two:false');
    click($$('nav button')[1]); await flush();
    assertEqual($$('nav button').map((b) => b.getAttribute('aria-selected')).join(), 'false,true');
    assert(/Mail: ada@x\.org/.test(box.textContent) && /36/.test(box.textContent) && /by Ada Lovelace/.test(box.textContent), box.textContent);
    page.unmount();
  } finally { globalThis.fetch = before; }
});

t('PT4: clarity-port on a folder, as it is run: every .jsx and .tsx is ported (tests and stories are not), each .clarity is written beside its source with the module that goes with it, compiled and linted; an import of a file that was ported too names the .clarity file; the report says per file what is left; the React files are not touched; --out and --dry and --json', async () => {
  if (!ts) return none();
  const os = await import('node:os');
  const { spawnSync } = await import('node:child_process');
  const { createRequire } = await import('node:module');
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-port-cli-')));
  const cli = (...args) => { const r = spawnSync(process.execPath, [path.join(ROOT, 'packages/clarity-port/bin/clarity-port.js'), ...args], { cwd: dir, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
  try {
    fs.mkdirSync(path.join(dir, 'src/parts'), { recursive: true }); fs.mkdirSync(path.join(dir, 'node_modules/@ozsarman'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'package.json'), '{ "name": "app", "type": "module" }');
    const at = Object.keys(createRequire(import.meta.url).cache ?? {}).find((f) => /[\\/]typescript[\\/]lib[\\/]typescript\.js$/.test(f));
    fs.symlinkSync(path.resolve(at, '../..'), path.join(dir, 'node_modules/typescript'), 'dir');
    fs.symlinkSync(ROOT, path.join(dir, 'node_modules/@ozsarman/clarityjs'), 'dir');
    for (const name of ['Counter.jsx', 'Todo.tsx', 'Profile.jsx']) fs.writeFileSync(path.join(dir, 'src', name), fixture(name));
    fs.writeFileSync(path.join(dir, 'src/Badge.jsx'), 'export default function Badge({ value, onPick }) {\n  return <b className="badge" onClick={() => onPick?.(7)}>{value}</b>;\n}\n');
    fs.writeFileSync(path.join(dir, 'src/parts/util.jsx'), "import React from 'react';\nexport const t = 1;\n");
    fs.writeFileSync(path.join(dir, 'src/Counter.test.jsx'), "it('x', () => {});\n"); fs.writeFileSync(path.join(dir, 'src/Badge.stories.tsx'), 'export default {};\n');
    const before = fixture('Counter.jsx');

    const dry = cli('src', '--dry');
    assert(dry.code === 0 && /nothing was written/.test(dry.out) && !fs.existsSync(path.join(dir, 'src/Counter.clarity')), '--dry writes nothing:\n' + dry.out);

    const run = cli('src');
    assertEqual(run.code, 0, run.out);
    for (const want of ['✓ src/Badge.jsx → src/Badge.clarity: compiles, nothing left to do', '✓ src/Counter.jsx → src/Counter.clarity (+ Counter.shared.js): compiles, nothing left to do', '~ src/Profile.jsx → src/Profile.clarity: compiles; 6 things left for you', '    line 29: useImperativeHandle', '✓ src/Todo.tsx → src/Todo.clarity (+ Todo.shared.ts): compiles, nothing left to do', '- src/parts/util.jsx: no function component in it', '5 files: 3 ported, 1 with things left for you, 0 that do not compile yet, 1 with nothing to port.']) assert(run.out.includes(want), `the report says \`${want}\`:\n${run.out}`);
    assert(!/Counter\.test|stories/.test(run.out), 'tests and stories are left out');
    for (const f of ['src/Counter.clarity', 'src/Counter.shared.js', 'src/Todo.clarity', 'src/Todo.shared.ts', 'src/Badge.clarity', 'src/Profile.clarity']) assert(fs.existsSync(path.join(dir, f)), `${f} was written`);
    assertEqual(fs.readFileSync(path.join(dir, 'src/Counter.jsx'), 'utf8'), before, 'the React file is as it was');
    assert(/import Badge from '\.\/Badge\.clarity'/.test(fs.readFileSync(path.join(dir, 'src/Counter.clarity'), 'utf8')), 'Badge was ported too, so its import names the .clarity file');
    assert(/import \{ ThemeContext \} from '\.\/theme'/.test(fs.readFileSync(path.join(dir, 'src/Profile.clarity'), 'utf8')), 'what was not ported keeps its import');

    const out = cli('src/Badge.jsx', '--out', 'made', '--json');
    const json = JSON.parse(out.out);
    assert(json.length === 1 && json[0].status === 'ported' && json[0].compiles && json[0].to === path.join(dir, 'made/Badge.clarity') && fs.existsSync(json[0].to), '--out and --json: ' + out.out.slice(0, 300));
    assert(cli().code === 1 && cli('nowhere').code === 1 && /No such file/.test(cli('nowhere').out), 'nothing to port, or a path that is not there: said, and an error');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

t('PT5: a React Three Fiber scene is ported to @clarity-js/gl markup: <Canvas> is <Scene> (camera, shadows, background and fog from their tags), a mesh with its geometry and material is one <Mesh> (arguments reordered where the two differ, a torus stood up as three.js has it), colours are #rrggbb, a spot light\'s angle is degrees, lights, groups and the orbit control have their tags, useFrame is frame() with nodes changed in place, `props` handed on whole is the rest parameter; what has no counterpart is said', async () => {
  if (!ts) return none();
  const r = portReact(fixture('Planet.jsx'), { typescript: ts, filename: 'Planet.jsx' });
  assertEqual(r.components.join(), 'Moon,Planet,Space');
  for (const want of [
    "import { AmbientLight, DirectionalLight, Group, HemisphereLight, Mesh, Orbit, PointLight, Scene, SpotLight, physical, pointerEvents, rotateX, toon, torus } from '@clarity-js/gl'",
    "import { frame } from '@ozsarman/clarityjs/game-loop'",
    'component Moon(...props) {', 'frame((delta, elapsed) => {', 'ref.rotation[1] += delta * 0.5;', 'ref.position[0] = Math.sin(elapsed) * 3;',
    '<Mesh geometry="sphere" args={ [0.3] } color="#c0c0c0" roughness={ 0.9 } ref={ ref } {...props} castShadow />',
    "component Planet(color = '#4169e1', onPick) {", 'body.scale.fill(hovered ? 1.2 : 1);',
    '<Mesh geometry="icosahedron" args={ [1, 2] } material={ physical } color={ hovered ? \'#ffa500\' : color } roughness={ 0.3 } side="double" params={ { clearcoat: 0.6 } } ref={ body } castShadow',
    'on:pointerover={ hovered = true } on:pointerout={ hovered = false }',
    '<Mesh geometry={ rotateX(torus(1.8, 0.05, 64, 8), Math.PI / 2) } crease={ 80 } material="basic" color="#ffd27f" opacity={ 0.6 } rotation={ [Math.PI / 2, 0, 0] } receiveShadow />',
    '<Scene shadows camera={ { position: [0, 3, 8], fov: 50 } } dpr={ 2 } background="#05070f" fog={ { color: "#05070f", near: 10, far: 40 } } events={ pointerEvents } antialias>',
    '<HemisphereLight color="#87ceeb" groundColor="#101020" intensity={ 0.6 } />', '<DirectionalLight position={ [5, 10, 5] } intensity={ 1.5 } castShadow shadowMapSize={ 2048 } />',
    '<SpotLight angle={ 28.65 } position={ [-4, 6, 2] } penumbra={ 0.4 } color="#ffffff" />',
    '<Mesh geometry="plane" args={ [40, 40] } color="#222233" rotation-x={ -Math.PI / 2 } position-y={ -1 } receiveShadow />',
    '<Mesh geometry="cylinder" args={ [0.5, 2, 24] } material={ toon } color="#ff6347" position={ [4, 0, -2] } />', '<Orbit pan={ false } maxDistance={ 20 } />',
    "<div class=\"space\" style={ { height: '400px' } }>", '<p class="picked">Picked { picked }</p>',
  ]) assert(r.clarity.includes(want), `the port holds \`${want}\`:\n${r.clarity}`);
  assert(!/react-three|from 'three'|THREE\.|useFrame|\.current|<mesh|Geometry|Material /.test(r.clarity.replace(/\/\/ TODO.*$/gm, '')), 'nothing of three.js or React Three Fiber is left in the code:\n' + r.clarity);
  assertEqual(r.notes.filter((n) => n.level === 'todo').map((n) => `${n.line} ${n.text.split(/[:(]/)[0].trim()}`).join(' | '), '24 useThree | 48 <Html>', 'what has no counterpart, at its line');
  const { compile } = await import(pathToFileURL(path.join(ROOT, 'src/index.js')).href);
  compile(r.clarity, { filename: 'Planet.clarity' });
});
