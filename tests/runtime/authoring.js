/**
 * The `clarity` skill (skills/clarity) and llms.txt: what an AI reads to write Clarity.js for
 * someone who has not learnt it. A document that teaches something false is worse than none,
 * so the examples are not copied into this file: they are taken out of the documents as they
 * stand, compiled, mounted and used.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assert, assertEqual, assertThrows, render, load, flush, click, input, container, RUNTIME_URL, SRC } from './harness.js';
import { checkSkills, blocks, documents, made } from '../../scripts/check-skills.mjs';
import { checkLinks } from '../../scripts/check-links.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CORE = JSON.parse(read('package.json')).exports;

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

/** '@ozsarman/clarityjs/x' in an example → the file in this repository (the same instance the test uses). */
const here = (code) => code.replace(/(['"])@ozsarman\/clarityjs(?:\/([\w-]+))?\1/g, (all, q, sub) => {
  const entry = CORE[sub ? './' + sub : '.'];
  return entry ? JSON.stringify(pathToFileURL(path.join(ROOT, entry.import ?? entry.default)).href) : all;
});
/** The ```clarity block of a document that declares `component <name>`. */
function example(file, name) {
  const found = blocks(read(file)).filter((b) => b.lang === 'clarity' && new RegExp(`^\\s*component\\s+${name}\\b`, 'm').test(b.code));
  assert(found.length === 1, `${file} has ${found.length} examples of component ${name}`);
  return here(found[0].code);
}
/** The ```js block of a document that holds `marker`. */
function script(file, marker) {
  const found = blocks(read(file)).filter((b) => ['js', 'javascript'].includes(b.lang) && b.code.includes(marker));
  assert(found.length === 1, `${file} has ${found.length} js blocks with "${marker}"`);
  return here(found[0].code);
}
const submit = (form) => form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
const change = (el) => el.dispatchEvent(new window.Event('change', { bubbles: true }));

t('AU1: the documents an AI writes from are true: every component in the skill pack and llms.txt compiles, every imported name exists, every link has its file, and the files made from others are up to date', async () => {
  const { problems, total } = await checkSkills();
  assertEqual(problems.join('\n'), '', 'node scripts/check-skills.mjs');
  assert(total.documents >= 21 && total.components >= 22 && total.imports >= 240, JSON.stringify(total));
  assert(documents().includes('skills/clarity/SKILL.md') && documents().includes('llms.txt'));
});

t('AU2: the clarity skill is one an agent can load: a name, a description that says when, the two rules, and every reference it names', async () => {
  const text = read('skills/clarity/SKILL.md');
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text);
  assert(front, 'frontmatter');
  assert(/^name: clarity$/m.test(front[1]), 'the name is the folder');
  const description = /^description: (.+)$/m.exec(front[1])[1];
  assert(description.length > 200 && description.length <= 1024 && !/[<>]/.test(description), `the description (${description.length} characters)`);
  for (const word of ['.clarity', '@ozsarman/clarityjs', 'React', 'clarity-gl', 'clarity-game']) assert(description.includes(word), `the description says when: ${word}`);
  assert(/Do not invent syntax/.test(text) && /Compile before you say it is done/.test(text) && /npx clarity check/.test(text), 'the two rules');
  for (const ref of ['language', 'recipes', 'porting']) assert(fs.existsSync(path.join(ROOT, 'skills/clarity/references', ref + '.md')), ref);
  assert(text.split('\n').length < 260, 'short enough to be read whole');
});

t('AU3: the skill\'s whole component (TodoList) does what its text says: a prop, a form that adds, a list, a derived count, a class from state, and an agent that works through the contract', async () => {
  const v = await render(example('skills/clarity/SKILL.md', 'TodoList'), { component: 'TodoList', props: { title: 'Today' } });
  assertEqual(v.$('h2').textContent, 'Today', 'the prop');
  assert(v.text().includes('Nothing yet.') && v.$('button').disabled, 'empty: the note, and a button that cannot be pressed');
  input(v.$('input'), 'Milk'); await flush();
  assert(!v.$('button').disabled, 'bind:value feeds the state the button reads');
  submit(v.$('form')); await flush();
  assert(v.$('label').textContent.includes('Milk') && v.text().includes('1 left') && !v.text().includes('Nothing yet.'), v.text());
  assertEqual(v.$('input').value, '', 'the draft is cleared, and the field with it');
  const box = v.$('input[type=checkbox]');
  box.checked = true; change(box); await flush();
  assert(v.text().includes('0 left') && /\bdone\b/.test(v.$('label').className), `ticked: ${v.text()} / class "${v.$('label').className}"`);
  // an agent: reads what it may, does what it may, and nothing else
  const contract = v.app.firstElementChild.__clarity_ai__;
  assertEqual(contract.read('left'), 0);
  contract.act('add', 'Bread'); await flush();
  assertEqual(contract.read('left'), 1, 'the agent added one');
  assertEqual(v.$$('label').length, 2, 'and the page shows it');
  await assertThrows(() => contract.read('draft'), /./, 'draft is not in ai:readable');
});

t('AU4: the skill\'s contract example (Checkout): an agent reads the total, applies the coupon, and is refused the payment token; all of it is in the audit log', async () => {
  const v = await render(example('skills/clarity/SKILL.md', 'Checkout'), { component: 'Checkout' });
  const R = await import(RUNTIME_URL);
  R.clearAIAuditLog();
  const contract = R.aiQuery(v.$('form'));
  assert(contract, 'aiQuery finds the component from an element inside it');
  assertEqual(contract.read('total'), 0);
  contract.act('applyCoupon', 'SAVE10'); await flush();
  await assertThrows(() => contract.read('paymentToken'), /Forbidden/i, 'forbidden state cannot be read');
  await assertThrows(() => contract.act('nothingLikeThis'), /./, 'only what is listed can be called');
  const log = R.getAIAuditLog();
  assert(log.length >= 3 && log.some((e) => /applyCoupon/.test(JSON.stringify(e))) && log.some((e) => /paymentToken/.test(JSON.stringify(e))), JSON.stringify(log).slice(0, 400));
});

t('AU5: recipes: a page takes params; <Link> and navigate() move between routes', async () => {
  const post = await render(example('skills/clarity/references/recipes.md', 'Post'), { component: 'Post', props: { params: { slug: 'hello' } } });
  assertEqual(post.$('h1').textContent.replace(/\s+/g, ' ').trim(), 'Post: hello');
  const Router = await import(pathToFileURL(path.join(SRC, 'router.js')).href);
  const menu = await render(example('skills/clarity/references/recipes.md', 'Menu'), { component: 'Menu' });
  const a = menu.$('a');
  assert(a.getAttribute('href') === '/about' && /\bnav\b/.test(a.className) && a.textContent === 'About', a.outerHTML);
  click(a); await flush();
  assertEqual(Router.currentPath.get(), '/about', 'a click on the link is a navigation, not a page load');
  click(menu.$('button')); await flush();
  assertEqual(Router.currentPath.get(), '/', 'navigate() from an action');
});

t('AU6: recipes: createQuery shows loading, then the rows, and fetches again when asked', async () => {
  let calls = 0;
  const before = globalThis.fetch;
  globalThis.fetch = async () => ({ json: async () => (++calls, [{ id: 1, name: 'Ada' }, { id: 2, name: 'Grace' }].slice(0, calls)) });
  try {
    const v = await render(example('skills/clarity/references/recipes.md', 'Users'), { component: 'Users' });
    for (let i = 0; i < 10 && v.text().includes('Loading'); i++) await flush();
    assert(v.text().includes('Ada') && !v.text().includes('Loading') && !v.text().includes('Grace'), v.text());
    click(v.$('button'));
    for (let i = 0; i < 10 && !v.text().includes('Grace'); i++) await flush();
    assert(v.text().includes('Ada') && v.text().includes('Grace'), 'refetch() fetched again: ' + v.text());
    assertEqual(calls, 2);
  } finally { globalThis.fetch = before; }
});

t('AU7: recipes: the store as written (state, a getter, an action, $reset) is shared by whoever uses it', async () => {
  const file = path.join(ROOT, 'tests/.tmp-authoring-store.mjs');
  fs.writeFileSync(file, script('skills/clarity/references/recipes.md', 'createStore('));
  try {
    const { useCart } = await import(pathToFileURL(file).href + '?' + Date.now());
    const a = useCart(), b = useCart();
    assertEqual(a.count, 0);
    a.add({ id: 1 });
    assertEqual(b.count, 1, 'one store, two users');
    assertEqual(b.items.length, 1);
    a.$reset();
    assertEqual(b.count, 0);
  } finally { fs.rmSync(file, { force: true }); }
});

t('AU8: recipes: a form whose action is a server action posts its fields without a page load, and the server side as written answers it (also through the fetch-style router, where the name arrives percent-encoded)', async () => {
  const Head = await import(pathToFileURL(path.join(SRC, 'head.js')).href);
  assert(typeof Head.useHead === 'function', 'useHead');
  // the server, as the recipe writes it
  const serverFile = path.join(ROOT, 'tests/.tmp-authoring-server.mjs');
  const served = [];
  const app = { post: (route, handler) => served.push({ route, handler }) };
  fs.writeFileSync(serverFile, script('skills/clarity/references/recipes.md', 'defineServerAction(').replace(/^const actions/m, 'const app = globalThis.__app;\nexport const actions'));
  const before = { fetch: globalThis.fetch, FormData: globalThis.FormData };
  const said = [], error = console.error;
  console.error = (...a) => said.push(a.join(' '));              // a refused form action is reported, here and in the page
  globalThis.__app = app;
  try {
    const { actions } = await import(pathToFileURL(serverFile).href + '?' + Date.now());
    assertEqual(served[0]?.route, '/_clarity/actions/:name', 'the route the client posts to');
    const answer = actions.fetch();
    const sent = [];
    globalThis.fetch = async (url, init) => { sent.push(String(url)); return answer(new Request('http://localhost' + url, init)); };
    globalThis.FormData = window.FormData;                       // in a browser this is the one there is
    const v = await render(example('skills/clarity/references/recipes.md', 'NewTodo'), { component: 'NewTodo' });
    v.$('input').value = 'Milk';
    submit(v.$('form'));
    for (let i = 0; i < 20 && !v.$('button').disabled && !sent.length; i++) await flush();
    for (let i = 0; i < 20 && v.$('button').disabled; i++) await flush();
    assertEqual(sent.join(), '/_clarity/actions/todo%2Fcreate', 'one post, to the action');
    assert(!v.$('.error'), 'the server found "todo/create" and answered: ' + v.text());
    // and what the server refuses is shown
    v.$('input').value = '';
    submit(v.$('form'));
    for (let i = 0; i < 20 && !v.$('.error'); i++) await flush();
    assertEqual(v.$('.error')?.textContent.trim(), 'A todo needs a title');
    const bad = await answer(new Request('http://localhost/_clarity/actions/%E0%A4%A', { method: 'POST' }));
    assertEqual(bad.status, 400, 'a name that is not valid percent-encoding is a bad request, not a crash');
    assert(said.some((l) => /form action failed/.test(l)), 'and reported on the console');
  } finally { console.error = error; Object.assign(globalThis, before); delete globalThis.__app; fs.rmSync(serverFile, { force: true }); }
});

t('AU9: recipes: the test kit as written (render, query, click) drives a component; setupDOM and click work where the page\'s window is not the global one (Node 21+ has its own navigator)', async () => {
  const Kit = await import(pathToFileURL(path.join(SRC, 'clarity-test.js')).href);
  for (const name of ['setupDOM', 'render', 'query', 'click', 'type', 'cleanup']) assert(typeof Kit[name] === 'function', name);
  const { mod } = await load(example('llms.txt', 'Counter'));
  const { container: box } = Kit.render(mod.Counter, { start: 2 });
  const plus = Kit.queryAll(box, 'button').find((b) => b.textContent === '+');
  Kit.click(plus); await flush();
  assert(box.textContent.includes('3'), box.textContent);
  Kit.cleanup();
  // setupDOM in a process that has no window: a child, so this test's own document is left alone
  const { execFileSync } = await import('node:child_process');
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', `
    import { setupDOM, fireEvent, click, keyEvent } from ${JSON.stringify(pathToFileURL(path.join(SRC, 'clarity-test.js')).href)};
    await setupDOM();
    const b = document.createElement('button'); document.body.appendChild(b);
    let n = 0; b.addEventListener('click', () => n++); b.addEventListener('keydown', (e) => { if (e.key === 'Enter') n += 10; });
    click(b); keyEvent(b, 'keydown', 'Enter');
    console.log(typeof navigator.userAgent, n);
  `], { cwd: ROOT, encoding: 'utf8' });
  assertEqual(out.trim(), 'string 11', 'setupDOM, click and keyEvent in plain Node');
});

t('AU10: the one-file skill for an assistant with no skills folder holds the skill and all three references, with links that land inside it', async () => {
  const files = made();
  const one = files['website/public/clarity-skill.txt'];
  assertEqual(files['website/public/clarity-skill.md'], one, 'the same file under both names');
  // the address handed to an assistant ends in .txt: a server that does not know .md sends binary data, and the assistant reads nothing
  for (const file of ['website/components/SkillPrompt.clarity', 'README.md', 'llms.txt', 'skills/README.md']) assert(/clarity-js\.com\/clarity-skill\.txt/.test(read(file)) && !/clarity-js\.com\/clarity-skill\.md/.test(read(file)), file + ' hands out the .txt address');
  assert(!/^---\nname:/.test(one) && one.includes('For an AI assistant'), 'no frontmatter, and a note that says what it is');
  for (const id of ['recipes', 'porting', 'language']) assert(one.includes(`<a id="${id}"></a>`) && one.includes(`](#${id})`), id);
  assert(!/\]\(references\//.test(one), 'no link out to a file that is not there');
  for (const part of ['# clarity: build with Clarity.js', '# Recipes: the app around the components', '# Porting to Clarity.js', read('llms.txt').split('\n')[0]]) assert(one.includes(part), part);
  assertEqual(read('skills/clarity/references/language.md'), read('llms.txt'), 'the language reference is llms.txt');
});

t('AU11: i18n: the methods of an i18n instance can be taken off it (`export const t = i18n.t`, `const { t, setLocale } = useI18n()`), as the scaffolded app does', async () => {
  const I = await import(pathToFileURL(path.join(SRC, 'i18n.js')).href);
  const i18n = I.createI18n({ locale: 'en', fallbackLocale: 'en', messages: { en: { hi: 'Hello', count: 'Count is {n}' }, tr: { hi: 'Merhaba' } } });
  const t = i18n.t;
  const { t: t2, setLocale, n, availableLocales } = I.useI18n();
  assertEqual(t('hi'), 'Hello');
  assertEqual(t2('count', { n: 2 }), 'Count is 2');
  await setLocale('tr');
  assertEqual(t('hi'), 'Merhaba');
  assertEqual(t('count', { n: 3 }), 'Count is 3', 'the fallback language still answers');
  assert(typeof n(1234.5) === 'string' && availableLocales().includes('tr'));
  assert(!Object.keys(i18n).includes('t'), 'the instance lists what it listed before');
  await setLocale('en');
});

t('AU12: npm create clarity: every template tells an agent where the skill is (AGENTS.md, and CLAUDE.md that points at it), and the test set-up it writes is one that runs: Vitest through the project\'s own Vite config, with the test kit\'s real names', async () => {
  const { createRequire } = await import('node:module');
  const { buildFiles } = createRequire(import.meta.url)(path.join(ROOT, 'packages/create-clarity/lib/templates.js'));
  const base = { projectName: 'app', clarityDep: '^1.0.0', glDep: '^1.0.0', audioDep: '^1.0.0' };
  const kit = await import(pathToFileURL(path.join(SRC, 'clarity-test.js')).href);
  for (const opts of [{}, { router: true }, { ssr: true, router: true, typescript: true, i18n: true, testing: true }, { testing: true }, { game: true }]) {
    const files = buildFiles({ ...base, ...opts });
    const label = JSON.stringify(opts);
    assert(/node_modules\/@ozsarman\/clarityjs\/skills\/clarity\/SKILL\.md/.test(files['AGENTS.md']) && /npx clarity check/.test(files['AGENTS.md']) && /Do not invent syntax/.test(files['AGENTS.md']), 'AGENTS.md ' + label);
    assertEqual(files['CLAUDE.md'], '@AGENTS.md\n', 'CLAUDE.md ' + label);
    const pkg = JSON.parse(files['package.json']);
    if (!opts.testing) continue;
    const ext = opts.typescript ? 'ts' : 'js';
    assertEqual(pkg.scripts.test, 'vitest run', label);
    assert(pkg.devDependencies.vitest && pkg.devDependencies.jsdom, 'what the tests need is installed ' + label);
    assert(/from 'vitest\/config'/.test(files[`vite.config.${ext}`]) && /environment: 'jsdom'/.test(files[`vite.config.${ext}`]), label);
    const test = files[`test/app.test.${ext}`];
    const names = /import \{([^}]+)\} from '@ozsarman\/clarityjs\/test'/.exec(test)[1].split(',').map((s) => s.trim());
    for (const name of names) assert(typeof kit[name] === 'function', `the test imports ${name}, which the kit has`);
    assert(!/getByText|fireEvent\.click/.test(test), 'and nothing the kit does not have');
    if (opts.typescript) {
      assert(/getElementById\('app'\)!/.test(files['src/main.ts']) && /=> HTMLElement/.test(files['src/clarity.d.ts']) && /preload\(path: string\)/.test(files['src/clarity.d.ts']), 'the TypeScript template passes its own type check');
      assert(JSON.parse(files['tsconfig.json']).include.includes('test'));
    }
  }
  assert(JSON.parse(read('package.json')).files.includes('skills/clarity/'), 'and the skill ships in the package it points into');
});

t('AU13: the site: every link of its own leads to a page, a file or an anchor that is there; its code samples compile and import names that exist; its sizes are read from the measurement, not typed in', async () => {
  const { problems, inside, pages, outside } = await checkLinks();
  assertEqual(problems.join('\n'), '', 'node scripts/check-links.mjs');
  assert(pages >= 17 && inside >= 120, `${pages} pages, ${inside} links`);
  assert(outside.every((u) => u.startsWith('https://')), 'outside addresses are https: ' + outside.join(' '));
  const sizes = read('website/src/sizes.js');
  assert(/benchmarks\/sizes\/results\.json/.test(sizes) && !/\b\d+\.\d+\b/.test(sizes.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'src/sizes.js holds no number of its own');
  const results = JSON.parse(read('benchmarks/sizes/results.json'));
  const ours = results.rows.find((r) => r.group === 'counter' && r.name.startsWith('Clarity.js'));
  assert(ours && results.rows.filter((r) => r.group === 'counter').every((r) => r.gz >= ours.gz), 'the measurement on record: ours is the smallest counter, or the site must say otherwise');
});
