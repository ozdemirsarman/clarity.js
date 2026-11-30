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
import { assert, assertEqual, render, click, input, flush, writeTmp } from './harness.js';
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
async function mounted(name, { props = {}, beside = {} } = {}) {
  const r = portReact(fixture(name), { typescript: ts, filename: name });
  let source = r.clarity;
  const typed = /\.tsx$/.test(name);
  if (r.shared) {
    const js = typed ? ts.transpileModule(r.shared.code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText : r.shared.code;
    const url = writeTmp(`${name}.shared.mjs`, js);
    source = source.replace(/from '\.\/[\w.]+\.shared(?:\.js)?'/g, `from '${url}'`);
  }
  for (const [spec, code] of Object.entries(beside)) {
    if (code === null) { source = source.replace(new RegExp(`^import\\s+['"]${spec.replace(/[.\\/]/g, '\\$&')}['"]\\s*$`, 'm'), ''); continue; }
    const { load } = await import('./harness.js');
    const made = await load(code, {});
    const url = writeTmp(`${name}.${spec.replace(/\W/g, '_')}.mjs`, made.code);
    source = source.replace(new RegExp(`from ['"]${spec.replace(/[.\\/]/g, '\\$&')}['"]`), `from '${url}'`);
  }
  const page = await render(source, { props, typescript: typed ? ts : undefined });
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
