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
/** Is this in the ported text? A tag that is too long for a line is written with one attribute to a line: it is looked for as one line too. */
const flat = (text) => text.replace(/\n\s*(\/?>)/g, (all, end) => (end === '/>' ? ' />' : '>')).replace(/\s*\n\s*/g, ' ');
const holds = (text, want) => text.includes(want) || flat(text).includes(want);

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
  for (const want of ['component Counter(title = \'Count\', max = 10, onChange) {', 'state count = 0', 'ref inputRef', 'let renders = 0', 'computed double = count * 2', 'computed isMax = count >= max', 'effect on (label) {', 'onMount {', 'bind:value={ name }', '<slot />', 'as="item" index="i" key={ item.id }']) assert(holds(r.clarity, want), `the port holds \`${want}\`:\n${r.clarity}`);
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
  for (const want of ['component TodoList(initial: Todo[] = [], title: string, onCount?: (open: number) => void) {', 'state text: string = \'\'', 'state filter: Filter = \'all\'', 'action dispatch(action: Parameters<typeof reducer>[1]) { todos = reducer(todos, action) }', 'action submit(e: SubmitEvent) {', 'bind:value={ text }', 'bind:value={ filter }', 'import type { Todo } from \'./Todo.shared\'', 'key={ item.id }']) assert(holds(r.clarity, want), `the port holds \`${want}\`:\n${r.clarity}`);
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
  for (const want of ['component Avatar(name, size, online) {', 'computed initials = name.split', 'stroke-width={ 2 } fill-opacity={ 0.5 }', 'text-anchor="middle" font-size="14"', 'component Row(label, value) {', '<p><b>{ label }</b>: { value }</p>', 'component Profile(userId, tabs, renderFooter, header, ...rest) {', 'effect on (userId) {', 'if (!boxRef) return', '<h1>{ user?.name }</h1>', "style={ { padding: '8px', borderRadius: '4px' } }", '// TODO(port): useImperativeHandle', '// TODO(port): a custom hook']) assert(holds(r.clarity, want), `the port holds \`${want}\`:\n${r.clarity}`);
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
    fs.symlinkSync(path.resolve(at, '../..'), path.join(dir, 'node_modules/typescript'), 'junction');
    fs.symlinkSync(ROOT, path.join(dir, 'node_modules/@ozsarman/clarityjs'), 'junction');
    for (const name of ['Counter.jsx', 'Todo.tsx', 'Profile.jsx']) fs.writeFileSync(path.join(dir, 'src', name), fixture(name));
    fs.writeFileSync(path.join(dir, 'src/Badge.jsx'), 'export default function Badge({ value, onPick }) {\n  return <b className="badge" onClick={() => onPick?.(7)}>{value}</b>;\n}\n');
    fs.writeFileSync(path.join(dir, 'src/parts/util.jsx'), "import React from 'react';\nexport const t = 1;\n");
    fs.writeFileSync(path.join(dir, 'src/Counter.test.jsx'), "it('x', () => {});\n"); fs.writeFileSync(path.join(dir, 'src/Badge.stories.tsx'), 'export default {};\n');
    const before = fixture('Counter.jsx');

    const dry = cli('src', '--dry');
    assert(dry.code === 0 && /nothing was written/.test(dry.out) && !fs.existsSync(path.join(dir, 'src/Counter.clarity')), '--dry writes nothing:\n' + dry.out);

    const run = cli('src');
    assertEqual(run.code, 0, run.out);
    for (const want of ['✓ src/Badge.jsx → src/Badge.clarity: compiles, nothing left to do', '✓ src/Counter.jsx → src/Counter.clarity (+ Counter.shared.js): compiles, nothing left to do', '~ src/Profile.jsx → src/Profile.clarity: compiles; 6 things left for you', '    line 29: useImperativeHandle', '✓ src/Todo.tsx → src/Todo.clarity (+ Todo.shared.ts): compiles, nothing left to do', '- src/parts/util.jsx: no function component in it', '5 files: 3 ported, 1 with things left for you, 1 with nothing to port.']) assert(run.out.includes(want), `the report says \`${want}\`:\n${run.out}`);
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
  ]) assert(holds(r.clarity, want), `the port holds \`${want}\`:\n${r.clarity}`);
  assert(!/react-three|from 'three'|THREE\.|useFrame|\.current|<mesh|Geometry|Material /.test(r.clarity.replace(/\/\/ TODO.*$/gm, '')), 'nothing of three.js or React Three Fiber is left in the code:\n' + r.clarity);
  assertEqual(r.notes.filter((n) => n.level === 'todo').map((n) => `${n.line} ${n.text.split(/[:(]/)[0].trim()}`).join(' | '), '24 useThree | 48 <Html>', 'what has no counterpart, at its line');
  const { compile } = await import(pathToFileURL(path.join(ROOT, 'src/index.js')).href);
  compile(r.clarity, { filename: 'Planet.clarity' });
});

t('PT6: a script that builds a three.js scene is ported to a component: what it makes with `new` and adds to the scene is markup (a mesh with its geometry and material, a group with what was added to it, lights), where things stand comes from position.set and the like, the camera, the background and the shadows go to <Scene>, the controls are <Orbit>; the function that ran every frame is frame() with the same statements (the clock\'s delta and time are the frame\'s own, an object is reached through a ref); the renderer\'s housekeeping is gone, and counted', async () => {
  if (!ts) return none();
  const { portThree, isThreeScript } = await import(pathToFileURL(path.join(ROOT, 'packages/clarity-port/src/three.js')).href);
  assert(isThreeScript(fixture('orbit.js')) && !isThreeScript(fixture('Planet.jsx')) && !isThreeScript("import { Vector3 } from 'three';\nexport const up = new Vector3(0, 1, 0);\n"), 'a script is taken when it imports three and makes a Scene');
  const r = portThree(fixture('orbit.js'), { typescript: ts, filename: 'orbit.js' });
  // the file is called orbit.js, and <Orbit> is a component of @clarity-js/gl: the component takes another name
  assertEqual(r.components.join(), 'OrbitWorld');
  for (const want of [
    "import { AmbientLight, DirectionalLight, Group, Mesh, Orbit, Scene, pointerEvents } from '@clarity-js/gl'", "import { frame } from '@ozsarman/clarityjs/game-loop'",
    'component OrbitWorld() {', 'ref crate', 'ref arm', 'ref ball',
    'frame((dt, elapsed) => {', 'crate.rotation[1] += dt * 0.8;', 'arm.rotation[1] -= dt * 0.5;', 'ball.position[1] = 1 + Math.sin(elapsed * 2) * 0.3;',
    '<Scene shadows camera={ { fov: 50, near: 0.1, far: 100, position: [0, 3, 9] } } background="#101820" events={ pointerEvents } antialias>',
    '<AmbientLight color="#ffffff" intensity={ 0.4 } />', '<DirectionalLight color="#ffffff" intensity={ 2 } position={ [5, 8, 4] } castShadow />',
    '<Mesh geometry="box" args={ [1.5, 1.5, 1.5] } color="#ff6347" roughness={ 0.4 } ref={ crate } position-y={ 1 } castShadow />',
    '<Group ref={ arm }>', '<Mesh geometry="sphere" args={ [0.5] } color="#4169e1" metalness={ 0.3 } ref={ ball } position={ [3, 1, 0] } castShadow />',
    '<Mesh geometry="plane" args={ [30, 30] } color="#2a3340" rotation-x={ -Math.PI / 2 } receiveShadow />', '<Orbit />',
  ]) assert(holds(r.clarity, want), `the port holds \`${want}\`:\n${r.clarity}`);
  assert(!/THREE|renderer|requestAnimationFrame|\.current|clock|const dt/.test(r.clarity), 'nothing of the script\'s housekeeping is left:\n' + r.clarity);
  assertEqual(said(r, 'todo').join(' | '), '', 'nothing is left for a person');
  assert(said(r, 'done').some((n) => /^1: 6 lines of renderer and loop housekeeping/.test(n)), 'the housekeeping that went is counted: ' + said(r, 'done').join(' | '));
  const { compile } = await import(pathToFileURL(path.join(ROOT, 'src/index.js')).href);
  compile(r.clarity, { filename: 'OrbitWorld.clarity' });

  // a script with no scene in it: nothing is made up
  const none_ = portThree("import * as THREE from 'three';\nexport const up = new THREE.Vector3(0, 1, 0);\n", { typescript: ts, filename: 'math.js' });
  assert(none_.clarity === null && /no three\.js scene is built/.test(none_.notes[0].text), 'a script without a scene is left as it is');

  // the loop as the manual writes it: handed to the renderer, with the time in milliseconds
  const spin = portThree(`import * as THREE from 'three';
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 50);
camera.position.z = 4;
const renderer = new THREE.WebGLRenderer();
renderer.setClearColor(0x202830);
renderer.setAnimationLoop(tick);
document.body.appendChild(renderer.domElement);
const top = new THREE.Mesh(new THREE.ConeGeometry(1, 2, 24), new THREE.MeshNormalMaterial());
scene.add(top);
function tick(time) {
  time *= 0.001;
  top.rotation.y = time;
  top.scale.setScalar(1 + Math.sin(time) * 0.1);
  renderer.render(scene, camera);
}
`, { typescript: ts, filename: 'spin-top.js' });
  assertEqual(spin.components.join(), 'SpinTop');
  for (const want of ['frame((delta, elapsed) => {', 'let time = elapsed * 1000;', 'time *= 0.001;', 'top.rotation[1] = time;', 'top.scale.fill(1 + Math.sin(time) * 0.1);', 'camera={ { fov: 70, near: 0.1, far: 50, position: [0, 0, 4] } } background="#202830"', '<Mesh geometry="cone" args={ [1, 2, 24] } material={ normalMaterial } ref={ top } />']) assert(holds(spin.clarity, want), `the port holds \`${want}\`:\n${spin.clarity}`);
  assertEqual(said(spin, 'todo').join(' | '), '');
  compile(spin.clarity, { filename: 'SpinTop.clarity' });
});

t('PT7: what a rule cannot follow in a three.js script is said, and nothing is made up: objects made in a loop, a raycaster and what uses it are kept in the component as comments with their lines; a statement of the loop that tells an object what a node is not told (its material) is a comment where it stood, and the rest of the loop runs; a model loaded with GLTFLoader is <Model src> with where the script put it; what is not about three.js (a constant, a key listener) runs as it did', async () => {
  if (!ts) return none();
  const { portThree } = await import(pathToFileURL(path.join(ROOT, 'packages/clarity-port/src/three.js')).href);
  const r = portThree(fixture('field.js'), { typescript: ts, filename: 'field.js' });
  assertEqual(r.components.join(), 'Field');
  for (const want of [
    "import { HemisphereLight, Mesh, Model, Orbit, Scene, pointerEvents } from '@clarity-js/gl'", "import { palette } from './palette.js'",
    '  // TODO(port): field.js line 30: objects made in a loop', '  //   for (let i = 0; i < 40; i++) {', '  // TODO(port): field.js line 44: picking with a Raycaster',
    'ref hub', 'const SPEED = 0.6', 'let paused = false',
    'action update(time) {', '    hub.rotation[1] = time * 0.001 * SPEED;', '    // TODO(port): hub.material.emissiveIntensity = Math.sin(time * 0.002);',
    'let time = elapsed * 1000;', 'if (!paused) update(time);', "window.addEventListener('keydown', (e) => { if (e.key === ' ') paused = !paused; });",
    'camera={ { fov: 60, near: 0.1, far: 200, lookAt: [0, 0, 0], position: [0, 4, 12] } } background="#191970" fog={ { color: "#191970", near: 8, far: 30 } }',
    '<HemisphereLight color="#ffffff" groundColor="#223344" intensity={ 1.2 } />', '<Mesh geometry="box" args={ [2, 2, 2] } color={ palette.hub } ref={ hub } />',
    "<Model src={ '/models/rover.glb' } position={ [4, 0, 0] } scale={ 0.5 } />", '<Orbit target={ [0, 1, 0] } maxDistance={ 40 } />',
  ]) assert(holds(r.clarity, want), `the port holds \`${want}\`:\n${r.clarity}`);
  const code = r.clarity.replace(/^\s*\/\/.*$/gm, '');
  assert(!/Raycaster|Vector2|MathUtils|pointer\.x|renderer|scene\.add/.test(code), 'what is not in the ported scene does not run:\n' + code);
  assertEqual(r.notes.filter((n) => n.level === 'todo').map((n) => `${n.line} ${n.text.split(':')[0].slice(0, 24).trim()}`).join(' | '),
    "30 `for (let i = 0; i < 40; | 44 `const raycaster = new R | 45 `const pointer = new Vec | 46 `window.addEventListener | 54 `hub.material.emissiveIn", 'what is left, at its line');
  assert(said(r, 'done').some((n) => /controls' autoRotate: left out/.test(n)) && said(r, 'done').some((n) => /^37: a model loaded with GLTFLoader is <Model src>/.test(n)), said(r, 'done').join(' | '));
  const { compile } = await import(pathToFileURL(path.join(ROOT, 'src/index.js')).href);
  compile(r.clarity, { filename: 'Field.clarity' });

  // a component of the file's own that is called what @clarity-js/gl calls one of its: the file's name stays, gl's gets another
  const { clarity } = portReact(`import { Canvas } from '@react-three/fiber';
function Mesh() { return <mesh><boxGeometry /><meshStandardMaterial color="teal" /></mesh>; }
export default function Scene() { return <Canvas><Mesh /></Canvas>; }
`, { typescript: ts, filename: 'Scene.jsx' });
  for (const want of ["import { Mesh as GlMesh, Scene as GlScene, pointerEvents } from '@clarity-js/gl'", 'component Mesh() {', '<GlMesh geometry="box" color="#008080" />', 'component Scene() {', '<GlScene events={ pointerEvents } antialias>', '<Mesh />', '</GlScene>']) assert(holds(clarity, want), `the port holds \`${want}\`:\n${clarity}`);
  compile(clarity, { filename: 'Scene.clarity' });
});

t('PT8: what real code does and the first rules did not read (found by running the tool over published React code): a prop given another name inside the component, while the component has that name for something of its own, keeps the prop\'s name as its parameter and the component\'s own moves out of the way; a setter handed on as a value is a function that sets; a hook\'s result taken apart is worked out once and read part by part; useEffectEvent is a function; an import the port no longer uses is left out; a prop called \'aria-label\' is not made a parameter; what is React\'s and has no rule is said, not left to fail; a component\'s type parameters are kept, and a props type that is not in the file is said', async () => {
  if (!ts) return none();
  const told = [];
  const { r, page } = await mounted('Renamed.jsx', {
    props: { rows: [{ id: 'a', name: 'Ada' }, { id: 'h', name: 'Hid', hidden: true }, { id: 'z', name: 'Zed' }], onToggle: (...args) => told.push(args.join(':')) },
    beside: {
      './theme': { js: `import { createContext } from '${RUNTIME_URL}';\nexport const Theme = createContext({ tone: 'warm' });\n` },
      './helpers': { js: 'export const format = (r) => r?.name ?? "nobody";\nexport const unusedNow = (n) => n * 2;\n' },
      './Pill.clarity': 'component Pill(onOpen, onPing) { render { <span><i class="open" on:click={ onOpen(true) }>o</i><i class="flip" on:click={ onOpen((was) => !was) }>f</i><i class="ping" on:click={ onPing() }>p</i></span> } }',
    },
  });
  for (const want of [
    'component Renamed(rows, onToggle, getKey) {', 'const { tone } = useContext(Theme)', "import { useContext } from '@ozsarman/clarityjs'",
    'computed ownGetKey = getKey ?? ((r) => r.id)', 'computed ownRowsAndCount = (() => {', 'const ownRows = rows.filter((r) => !r.hidden);', 'return { rows: ownRows, count: ownRows.length };',
    'computed ownRows = ownRowsAndCount.rows', 'computed count = ownRowsAndCount.count', 'computed firstAndLast = [ownRows[0], ownRows[ownRows.length - 1]]', 'computed first = firstAndLast[0]', 'computed last = firstAndLast[1]',
    "const ping = () => onToggle('ping', open)", 'action ownOnToggle() {', 'onToggle(ownGetKey(first), openBefore);',
    "on:open={ ((next) => { open = typeof next === 'function' ? next(open) : next }) }", '<button on:click={ ownOnToggle }>',
  ]) assert(holds(r.clarity, want), `the port holds \`${want}\`:\n${r.clarity}`);
  assert(!/useMemo|useState|useEffectEvent|from 'react'/.test(r.clarity) && /import \{ format, unusedNow \} from '\.\/helpers'/.test(r.clarity), 'nothing of React is left, and what is still used is still imported:\n' + r.clarity);
  // an import the React file used and the port does not: a helper that was only called in a hook's dependency list
  const pruned = portReact("import { useEffect, useState } from 'react';\nimport { load, key } from './api';\nimport './page.css';\nexport function P() {\n  const [rows, setRows] = useState([]);\n  useEffect(() => { load().then(setRows); }, [key]);\n  return <b>{rows.length}</b>;\n}\n", { typescript: ts, filename: 'P.jsx' });
  assert(/import \{ load \} from '\.\/api'/.test(pruned.clarity) && /import '\.\/page\.css'/.test(pruned.clarity) && !/\bkey\b/.test(pruned.clarity), 'an import is left out name by name, and one made for what it does stays:\n' + pruned.clarity);
  assertEqual(said(r, 'todo').map((n) => n.split(':')[1].trim().slice(0, 28)).join(' | '), "the prop 'aria-label' is not", 'the one thing left: a prop a parameter cannot be named after');
  const { $ } = page;
  assertEqual($('div').className, 'warm', 'the context was read');
  assertEqual($('button').textContent.replace(/\s+/g, ' ').trim(), '2: Ada to Zed, shut', 'the parts of the memo');
  click($('button')); await flush();
  assertEqual(told.join(' | '), 'a:false', 'the prop is called, with the key of the first row and the value from before the change');
  assert(/open$/.test($('button').textContent.trim()), 'and the state was set');
  click($('.flip')); await flush();
  assert(/shut$/.test($('button').textContent.trim()), 'a setter handed on works the new value out from the old when it is given a function');
  click($('.open')); await flush(); click($('.ping')); await flush();
  assertEqual(told.join(' | '), 'a:false | ping:true', 'and sets a value; the function that was useEffectEvent sees the latest');
  page.unmount();

  // said, not left to fail
  const dom = portReact("import { useState } from 'react';\nimport { flushSync, createPortal } from 'react-dom';\nexport function A() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => flushSync(() => setN(n + 1))}>{n}{createPortal(<b />, document.body)}</button>;\n}\n", { typescript: ts, filename: 'A.jsx' });
  assert(said(dom, 'todo').some((n) => /^5: `flushSync` is React's and is still used/.test(n)), 'flushSync is said: ' + said(dom, 'todo').join(' | '));

  // types
  const typed = portReact("import { useState } from 'react';\nimport type { Extra } from './types';\ninterface TableProps<T> { rows: T[]; pick?: (row: T) => void }\nexport function Table<T extends { id: string }>({ rows, pick }: TableProps<T>) {\n  const [sel, setSel] = useState<T | null>(null);\n  return <ul>{rows.map((r) => <li key={r.id} onClick={() => { setSel(r); pick?.(r); }}>{r.id}{sel === r ? '*' : ''}</li>)}</ul>;\n}\nexport function Other({ a }: Extra) { return <b>{a}</b>; }\n", { typescript: ts, filename: 'Table.tsx' });
  for (const want of ['component Table<T extends { id: string }>(rows: T[], pick?: (row: T) => void) {', 'state sel: T | null = null', 'component Other(a) {', "import type { Extra } from './types'"]) assert(holds(typed.clarity, want), `the port holds \`${want}\`:\n${typed.clarity}`);
  assert(said(typed, 'todo').length === 1 && /^8: the props' type \(`Extra`\) is not written out in this file/.test(said(typed, 'todo')[0]), said(typed, 'todo').join(' | '));
  const { compile } = await import(pathToFileURL(path.join(ROOT, 'src/index.js')).href);
  compile(typed.clarity, { filename: 'Table.clarity', typescript: ts });

  // props taken apart at the top of the body are the parameters; `const a = …, b = …;` is two statements
  const body = portReact("import { useState } from 'react';\ninterface CardProps { title: string; tone?: 'plain' | 'warm'; rows: string[]; dir?: 'ltr' | 'rtl'; onPick?: (row: string) => void }\nexport function Card(props: CardProps) {\n  const {\n    title,\n    tone = 'plain',\n    rows: rawRows,\n    onPick\n  } = props;\n  const [open, setOpen] = useState(true), rows = rawRows.filter(Boolean);\n  return (\n    <section className={tone} dir={props.dir}>\n      <h2 onClick={() => setOpen(!open)}>{title}</h2>\n      {open && <ul>{rows.map((r) => <li key={r} onClick={() => onPick?.(r)}>{r}</li>)}</ul>}\n    </section>\n  );\n}\n", { typescript: ts, filename: 'Card.tsx' });
  for (const want of ["component Card(title: string, tone: 'plain' | 'warm' = 'plain', rows: string[], onPick?: (row: string) => void, dir?: 'ltr' | 'rtl') {", 'state open = true', 'computed ownRows = rows.filter(Boolean)', '<section class={ tone } dir={ dir }>', '<list items={ ownRows } as="r" key={ r }>']) assert(holds(body.clarity, want), `the port holds \`${want}\`:\n${body.clarity}`);
  assertEqual(said(body, 'todo').join(' | '), '', 'and nothing is left');
  assert(said(body, 'done').some((n) => /^4: `props` taken apart at the top of Card/.test(n)), said(body, 'done').join(' | '));
  compile(body.clarity, { filename: 'Card.clarity', typescript: ts });

  // in a project whose `typescript` is TypeScript 7 (a version, and no JavaScript API) the command reads with the 6.0 API beside it
  const { spawnSync } = await import('node:child_process');
  const { createRequire } = await import('node:module');
  const os7 = await import('node:os');
  const seven = fs.realpathSync(fs.mkdtempSync(path.join(os7.tmpdir(), 'clarity-port-ts7-')));
  try {
    const real = path.resolve(Object.keys(createRequire(import.meta.url).cache ?? {}).find((f) => /[\\/]typescript[\\/]lib[\\/]typescript\.js$/.test(f)), '../..');
    fs.mkdirSync(path.join(seven, 'src')); fs.mkdirSync(path.join(seven, 'node_modules/typescript/lib'), { recursive: true }); fs.mkdirSync(path.join(seven, 'node_modules/@ozsarman'), { recursive: true });
    fs.writeFileSync(path.join(seven, 'package.json'), '{ "name": "on-seven", "type": "module" }');
    fs.writeFileSync(path.join(seven, 'node_modules/typescript/package.json'), JSON.stringify({ name: 'typescript', version: '7.0.2', exports: { '.': './lib/version.cjs', './package.json': './package.json' } }));
    fs.writeFileSync(path.join(seven, 'node_modules/typescript/lib/version.cjs'), "module.exports = { version: '7.0.2', versionMajorMinor: '7.0' };\n");
    fs.symlinkSync(ROOT, path.join(seven, 'node_modules/@ozsarman/clarityjs'), 'junction');
    fs.writeFileSync(path.join(seven, 'src/Badge.jsx'), 'export default function Badge({ value }) {\n  return <b className="badge">{value}</b>;\n}\n');
    const run = (...args) => { const x = spawnSync(process.execPath, [path.join(ROOT, 'packages/clarity-port/bin/clarity-port.js'), ...args], { cwd: seven, encoding: 'utf8' }); return { code: x.status, out: x.stdout + x.stderr }; };
    const alone = run('src', '--dry');
    // (with only TypeScript 7 in the project it reads with the one it came with; where it came with none, as in a checkout of this repository, it says what it needs)
    assert(alone.code === 0 ? /✓ src\/Badge\.jsx → src\/Badge\.clarity/.test(alone.out) : alone.code === 1 && /found no `typescript` that has one \(TypeScript 7\.0 does not\)/.test(alone.out), 'TypeScript 7 in the project does not stop the command, or it says what it needs: ' + alone.out);
    fs.mkdirSync(path.join(seven, 'node_modules/@typescript')); fs.symlinkSync(real, path.join(seven, 'node_modules/@typescript/typescript6'), 'junction');
    const beside = run('src', '--dry');
    assert(beside.code === 0 && /✓ src\/Badge\.jsx → src\/Badge\.clarity: compiles, nothing left to do/.test(beside.out), 'with the 6.0 API beside it, it ports: ' + beside.out);
  } finally { fs.rmSync(seven, { recursive: true, force: true }); }
  let refused = '';
  try { portReact('export const A = () => <b />;', { typescript: { version: '7.0.2' }, filename: 'A.jsx' }); } catch (e) { refused = String(e.message); }
  assert(/JavaScript API \(TypeScript 5 or 6; TypeScript 7\.0 has none\)/.test(refused), 'a typescript with no API is refused by name: ' + refused);

  // an import of a file that gives no component keeps its name (clarity-port on a folder)
  const os = await import('node:os');
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-port-imports-')));
  try {
    fs.writeFileSync(path.join(dir, 'Row.tsx'), "import { Styled } from './Styled';\nimport { Cell } from './Cell';\nexport function Row() { return <Styled><Cell /></Styled>; }\n");
    fs.writeFileSync(path.join(dir, 'Styled.tsx'), "import { styled } from './styled';\nexport const Styled = styled('div', { margin: 0 });\n");
    fs.writeFileSync(path.join(dir, 'Cell.tsx'), 'export function Cell() { return <td>x</td>; }\n');
    const { portFiles } = await import(pathToFileURL(path.join(ROOT, 'packages/clarity-port/src/index.js')).href);
    const results = portFiles([dir], { typescript: ts, write: false });
    const row = portReact(fs.readFileSync(path.join(dir, 'Row.tsx'), 'utf8'), { typescript: ts, filename: 'Row.tsx', isComponentFile: (spec) => spec === './Cell' });
    assertEqual(results.map((x) => `${path.basename(x.from)}: ${x.status}`).join(', '), 'Cell.tsx: ported, Row.tsx: ported, Styled.tsx: nothing to port');
    assert(/from '\.\/Styled'/.test(row.clarity) && /from '\.\/Cell\.clarity'/.test(row.clarity), row.clarity);
    assert(results[1].notes.some((n) => /import of \.\/Cell: taken to be a component/.test(n.text)) && !results[1].notes.some((n) => /import of \.\/Styled/.test(n.text)), 'only the file that gives a component is named anew: ' + results[1].notes.map((n) => n.text).join(' | '));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

t('PT9: a three.js script in the layout most of them have (found by running the tool over three.js\'s own examples): the names declared bare at the top and given their objects in init() are followed as if written in one place; a declaration of several names is taken name by name; the resize listener\'s function and a render() that only draws are housekeeping, and so is a call of them; a Timer is the frame\'s clock; exponential fog and a spot light\'s arguments are carried over; the frame-rate meter is left out and said once; a vector\'s method on a position is not guessed at; a name that only a dropped statement gave a value to is not used', async () => {
  if (!ts) return none();
  const { portThree } = await import(pathToFileURL(path.join(ROOT, 'packages/clarity-port/src/three.js')).href);
  const r = portThree(fixture('lighthouse.js'), { typescript: ts, filename: 'lighthouse.js' });
  assertEqual(r.components.join(), 'Lighthouse');
  for (const want of [
    'ref lamp', 'let turns = 0', 'let speed = 0.5', 'const HEIGHT = 6',
    'frame((delta) => {', 'lamp.rotation[1] += delta * speed;', 'turns = Math.floor( lamp.rotation[1] / ( Math.PI * 2 ) );', '// TODO(port): if ( mixer ) mixer.update( delta );',
    "window.addEventListener( 'keydown', ( event ) => { if ( event.key === 'ArrowUp' ) speed += 0.25; } );",
    '<Scene camera={ { fov: 45, near: 0.5, far: 400, position: [14, 9, 14] } } background="#0b1622" fog={ { color: "#0b1622", density: 0.02 } } events={ pointerEvents } antialias>',
    '<HemisphereLight color="#8899bb" groundColor="#112233" intensity={ 1.5 } />', '<Mesh geometry="cylinder" args={ [1.6, HEIGHT, 24] } color="#f5f5f5" position-y={ HEIGHT / 2 } />',
    '<Group ref={ lamp } position={ [0, HEIGHT + 0.5, 0] }>', '<SpotLight color="#ffeeaa" intensity={ 40 } distance={ 60 } angle={ (Math.PI / 8) * 180 / Math.PI } position={ [0, 0, 0.5] } />',
    '<Mesh geometry="sphere" args={ [0.6] } material="basic" color="#ffeeaa" />', '<Mesh geometry={ dodecahedron(3) } color="#445566" flatShading={ true } />',
    "<Model src={ 'models/gull.glb' } position={ [4, 9, 0] } />", '<Orbit target={ [0, HEIGHT / 2, 0] } />',
    '  //   rock.position.multiplyScalar( 2 );',
  ]) assert(holds(r.clarity, want), `the port holds \`${want}\`:\n${r.clarity}`);
  const code = r.clarity.replace(/^\s*\/\/.*$/gm, '');
  assert(!/\b(stats|Stats|renderer|onWindowResize|render\(\)|timer|mixer|camera\.|scene\.)/.test(code.replace(/camera=\{/, '')), 'nothing of the housekeeping, and nothing that is not in the scene, runs:\n' + code);
  assertEqual(r.notes.filter((n) => n.level === 'todo').map((n) => `${n.line} ${n.text.slice(0, 22)}`).join(' | '),
    '25 a cylinder with two di | 39 `rock.position.multipl | 42 what else the script d | 83 `if ( mixer ) mixer.up', 'what is left, at its line');
  assert(said(r, 'done').some((n) => /frame-rate meter \(Stats\) is left out/.test(n)) && said(r, 'done').some((n) => /^1: \d+ lines of renderer and loop housekeeping/.test(n)), said(r, 'done').join(' | '));
  const { compile } = await import(pathToFileURL(path.join(ROOT, 'src/index.js')).href);
  compile(r.clarity, { filename: 'Lighthouse.clarity' });
  const { lintCode } = await import(pathToFileURL(path.join(ROOT, 'src/linter.js')).href);
  assertEqual(lintCode(r.clarity, { filename: 'Lighthouse.clarity' }).issues.filter((i) => i.severity === 'error' || i.rule === 'no-undef').map((i) => i.message).join(' | '), '', 'the linter finds no name that is not there');

  // a loop that only draws is not a frame()
  const still = portThree("import * as THREE from 'three';\nlet scene, camera, renderer;\ninit();\nanimate();\nfunction init() {\n  scene = new THREE.Scene();\n  camera = new THREE.PerspectiveCamera(50, 1, 0.1, 10);\n  renderer = new THREE.WebGLRenderer();\n  scene.add(new THREE.Mesh(new THREE.TorusKnotGeometry(1, 0.3), new THREE.MeshNormalMaterial()));\n  scene.add(new THREE.Mesh(new THREE.TeapotGeometry(1), new THREE.MeshNormalMaterial()));\n}\nfunction animate() {\n  requestAnimationFrame(animate);\n  renderer.render(scene, camera);\n}\n", { typescript: ts, filename: 'still.js' });
  assert(!/frame\(|onMount/.test(still.clarity) && said(still, 'done').some((n) => /only drew the picture/.test(n)), 'nothing runs every frame:\n' + still.clarity);
  assert(said(still, 'todo').length === 1 && /TeapotGeometry: there is no rule for this geometry/.test(said(still, 'todo')[0]) && !/[tT]eapot/.test(still.clarity.replace(/^\s*\/\/.*$/gm, '')), 'a geometry with no rule is said, and not written as an element: ' + said(still, 'todo').join(' | ') + '\n' + still.clarity);
  compile(still.clarity, { filename: 'Still.clarity' });
});
