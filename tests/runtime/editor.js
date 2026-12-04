/**
 * What an editor is given (1.1): the linter, the formatter, and the tools built on them.
 * The linter is tried the way it will be used: on a mistake of every kind it knows (it must
 * find it, at the right place), and on every component of this repository that is known to be
 * right (it must stay silent). The formatter is tried on the same components: whatever it
 * changes, the compiled program stays what it was.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assert, assertEqual } from './harness.js';
import { lintCode, formatCode, lintFile, formatFile, formatLintReport, processDirectory, RULES, DEFAULT_LINT_RULES } from '../../src/linter.js';
import { compile } from '../../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

/** Every .clarity file under a folder of this repository. */
function components(...dirs) {
  const out = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === 'node_modules' || e.name.startsWith('dist') || e.name.startsWith('.')) continue; const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (e.name.endsWith('.clarity')) out.push(f); } };
  for (const d of dirs) if (fs.existsSync(path.join(ROOT, d))) walk(path.join(ROOT, d));
  return out;
}
const underlined = (source, i) => source.split('\n')[i.line - 1].slice(i.column - 1, i.endLine === i.line ? i.endColumn - 1 : undefined);
const wrap = (body, render = '<p>x</p>') => `component T(a) {\n${body}\n  render { ${render} }\n}`;

// one mistake of every kind: [rule, source, the line it is on, the text that is underlined]
const MISTAKES = [
  ['syntax', 'component T() {\n  state = 3\n  render { <p>x</p> }\n}', 2, null],
  ['compile', wrap('  state key = 1\n  ai:readable = [key]\n  ai:forbidden = [key]', '<p>{ a }</p>'), 3, null],
  ['render-required', 'component T() {\n  const n = 1\n}', 1, 'T'],
  ['no-duplicate-declaration', wrap('  state n = 1\n  computed n = 2', '<p>{ n }{ a }</p>'), 3, 'n'],
  ['no-duplicate-declaration', 'component A() { render { <p>x</p> } }\ncomponent A() { render { <p>y</p> } }', 2, 'A'],
  ['no-assign-computed', wrap('  state n = 1\n  computed d = n * 2\n  action f() { d = 3 }', '<p on:click={ f() }>{ d }{ a }</p>'), 4, 'd'],
  ['bind-target', wrap('  state n = 1\n  computed d = n * 2', '<p><input bind:value={d}>{ a }</p>'), 4, 'd'],
  ['unknown-event-modifier', wrap('', '<p on:click.prevnt={ a }>x</p>'), 3, 'on:click.prevnt'],
  ['list-requires-items', wrap('', '<list><p>{ a }</p></list>'), 3, 'list'],
  ['when-requires-test', wrap('', '<when><p>{ a }</p></when>'), 3, 'when'],
  ['else-outside-when', wrap('', '<div><else>{ a }</else></div>'), 3, 'else'],
  ['ai-unknown-target', wrap('  state n = 1\n  ai:readable = [n, total]', '<p>{ a }</p>'), 3, 'total'],
  ['effect-unknown-dep', wrap('  effect on (cuont) { console.log(a) }'), 2, 'cuont'],
  ['no-undef', wrap('  state count = 0', '<p>{ cuont + a + count }</p>'), 3, 'cuont'],
  ['no-undef', wrap('', '<Missing value={ a } />'), 3, 'Missing'],
  ['no-unused-state', wrap('  state never = 1', '<p>{ a }</p>'), 2, 'never'],
  ['no-unused-state', wrap('  state hits = 0', '<p on:click={ hits++ }>{ a }</p>'), 2, 'hits'],
  ['no-unused-computed', wrap('  computed twice = a * 2', '<p>{ a }</p>'), 2, 'twice'],
  ['no-unused-ref', wrap('  ref box', '<p>{ a }</p>'), 2, 'box'],
  ['no-unused-import', `import { used, spare } from './x.js'\n${wrap('', '<p>{ used(a) }</p>')}`, 1, 'spare'],
  ['no-unused-prop', 'component T(a, extra) {\n  render { <p>{ a }</p> }\n}', 1, 'extra'],
  ['component-name-pascal', 'component thing() {\n  render { <p>x</p> }\n}', 1, 'thing'],
  ['no-assign-in-expression', wrap('  state open = true', '<Link to="/" onDone={ open = false }>{ a }{ open }</Link>'), 3, 'open'],
  ['no-assign-in-expression', wrap('  state n = 1\n  computed d = (n = 2)', '<p>{ d }{ a }{ n }</p>'), 3, 'n'],
  ['missing-cleanup', wrap('  state n = 0\n  onMount { setInterval(() => n++, 1000) }', '<p>{ n }{ a }</p>'), 3, 'setInterval(() => n++, 1000)'],
  ['missing-cleanup', wrap('  onMount { window.addEventListener("resize", () => console.log(a)) }'), 2, null],
  ['missing-cleanup', wrap('  ref el\n  onMount { new ResizeObserver(() => console.log(a)).observe(el) }', '<p ref={el}>x</p>'), 3, null],
  ['duplicate-attribute', wrap('', '<p class="a" class="b">{ a }</p>'), 3, 'class'],
  ['img-alt', wrap('', '<img src={ a }>'), 3, 'img'],
];
// what looks like one of those mistakes and is not
const FINE = [
  ['a pattern reads the names of its computed keys and of its defaults: it does not declare them', 'component T(settings, a) {\n  const { keys: [k1, k2], most = 9 } = settings\n  const { [k1]: { step: s1 = most }, [k2]: { step: s2 } } = settings\n  render { <p>{ s1 }{ s2 }{ a }</p> }\n}'],
  ['a state that is only shown to an agent', wrap('  state secret = 1\n  ai:readable = [secret]', '<p>{ a }</p>')],
  ['an async state used through the two it brings', wrap('  async state rows = []', '<p>{ rowsLoading ? "…" : rowsError }{ a }</p>')],
  ['an assignment inside a callback', wrap('  let api = null', '<Link to="/" onReady={ (x) => { api = x } }>{ a }{ api }</Link>')],
  ['the row and its number in a list', wrap('  state rows = [1]', '<list items={ rows } as="row" index="i"><b>{ row + i + a }</b></list>')],
  ['the default row name', wrap('  state rows = [1]', '<list items={ rows }><b>{ item + a }</b></list>')],
  ['the event in a handler, and the key modifiers', wrap('  state v = ""', '<p><input on:input={ v = e.target.value } on:keydown.enter.prevent={ v = "" }>{ v }{ a }</p>')],
  ['a timer that is cleared', wrap('  let timer = null\n  onMount { timer = setInterval(() => console.log(a), 1000) }\n  onCleanup { clearInterval(timer) }')],
  ['a listener that removes itself', wrap('  onMount { window.addEventListener("load", () => console.log(a), { once: true }) }')],
  ['a listener on an element of its own', wrap('  ref el\n  onMount { el.addEventListener("pointerdown", () => console.log(a)) }', '<p ref={el}>x</p>')],
  ['globals of the browser and of the language', wrap('', '<p>{ Math.max(a, innerWidth) + JSON.stringify(location.href) + String(document.title) }</p>')],
  ['a component of the same file, and the built-in ones', `component Row(v) { render { <li>{ v }</li> } }\n${wrap('', '<ul><Row v={ a } /><Link to="/">x</Link></ul>')}`],
  ['an import used only as a tag, a type or in a store', `import Card from './Card.clarity'\nimport { Shape } from './t.js'\nimport { seed } from './s.js'\nstore bag = seed()\ncomponent T(a: Shape) {\n  render { <Card>{ a }{ bag }</Card> }\n}`],
  ['a slot that hands values down', `import Table from './Table.clarity'\n${wrap('', '<Table rows={ a }><template slot="row" let:{ id, label }><b>{ id }{ label }</b></template></Table>')}`],
  ['names declared anywhere in the JavaScript', wrap('  function total(list) { let sum = 0; for (const [k, v] of list) { try { sum += v } catch (err) { console.log(err, k) } } return sum }', '<p>{ total(a) }</p>')],
  ['<img> with alt, or with whatever is spread into it', wrap('  const more = { alt: "" }', '<p><img src="x.png" alt=""><img {...more}>{ a }</p>')],
];

t('ED1: the linter finds a mistake of every kind it knows, says which rule, and underlines the right text', () => {
  const tried = new Set();
  for (const [rule, source, line, text] of MISTAKES) {
    const { issues } = lintCode(source);
    const hit = issues.find((i) => i.rule === rule);
    assert(hit, `${rule}: not found in\n${source}\n(found: ${issues.map((i) => i.rule).join(', ') || 'nothing'})`);
    assertEqual(hit.line, line, `${rule}: the line`);
    if (text !== null) assertEqual(underlined(source, hit), text, `${rule}: what is underlined`);
    assert(hit.message.length > 20 && /^[A-Z<'a-z]/.test(hit.message) && !/[ığşçöüİĞŞÇÖÜ]/.test(hit.message), `${rule}: the message is a sentence in English: ${hit.message}`);
    assert(hit.endLine > hit.line || hit.endColumn > hit.column, `${rule}: it has a width`);
    assertEqual(hit.severity, RULES[rule].level === 'off' ? hit.severity : RULES[rule].level, `${rule}: its level`);
    tried.add(rule);
  }
  // nothing else is reported on a mistake than what is wrong with it: the one finding, or findings of that same rule
  for (const [rule, source] of MISTAKES) {
    const others = lintCode(source).issues.filter((i) => i.rule !== rule);
    assertEqual(others.map((i) => `${i.rule}: ${i.message}`).join('\n'), '', `beside ${rule} in\n${source}`);
  }
  const off = Object.keys(RULES).filter((r) => RULES[r].level === 'off');
  for (const rule of Object.keys(RULES)) assert(tried.has(rule) || off.includes(rule), `no mistake in this test for the rule ${rule}`);
  // the two that are off until asked for
  const key = lintCode(wrap('  state rows = [1]', '<list items={ rows }><b>{ item + a }</b></list>'), { rules: { 'list-key': 'warn' } }).issues;
  assertEqual(key.map((i) => i.rule).join(), 'list-key');
  const act = lintCode(wrap('  action never() { console.log(a) }'), { rules: { 'no-unused-action': 'error' } }).issues;
  assertEqual(act.map((i) => `${i.rule} ${i.severity}`).join(), 'no-unused-action error');
  assertEqual(off.sort().join(), 'list-key,no-unused-action');
});

t('ED2: the linter is silent about what is right: the look-alikes of every mistake, and every component of the site, the demos, the skills and the tests', () => {
  for (const [what, source] of FINE) {
    compile(source, { filename: 'Fine.clarity' });                                         // (it is real Clarity)
    assertEqual(lintCode(source).issues.map((i) => `${i.line}:${i.column} ${i.rule}: ${i.message}`).join('\n'), '', what);
  }
  const files = components('website/pages', 'website/components', 'website/demos-src', 'skills', 'tests/e2e', 'benchmarks', 'packages/clarity-ui', 'packages/clarity-secure');
  assert(files.length >= 70, `${files.length} components found`);
  const errors = [], undeclared = [];
  let warnings = 0;
  for (const f of files) {
    const { issues } = lintCode(fs.readFileSync(f, 'utf8'), { filename: f });
    for (const i of issues) {
      const line = `${path.relative(ROOT, f)}:${i.line}:${i.column} ${i.rule}: ${i.message}`;
      if (i.severity === 'error') errors.push(line); else warnings++;
      if (i.rule === 'no-undef') undeclared.push(line);
    }
  }
  assertEqual(errors.join('\n'), '', 'errors in components that compile and run');
  assertEqual(undeclared.join('\n'), '', 'names called undeclared in components that run');
  assert(warnings <= 8, `${warnings} warnings in the repository's own components: look at them (node src/cli.js lint website)`);
});

t('ED3: rules are set by name: off, warn, error (and the spellings other linters use); the two that mean "this is not Clarity" stay on', () => {
  const source = wrap('  state never = 1', '<img src={ a }>');
  const rules = (r) => lintCode(source, { rules: r }).issues.map((i) => `${i.rule}=${i.severity}`).sort().join(' ');
  assertEqual(rules({}), 'img-alt=warn no-unused-state=warn');
  assertEqual(rules({ 'img-alt': 'off' }), 'no-unused-state=warn');
  assertEqual(rules({ 'img-alt': 'error', 'no-unused-state': 0 }), 'img-alt=error');
  assertEqual(rules({ 'img-alt': 2, 'no-unused-state': 'warning' }), 'img-alt=error no-unused-state=warn');
  const broken = lintCode('component T() { render { <p> } }', { rules: { syntax: 'off', compile: 'off' } });
  assertEqual(broken.issues.map((i) => i.rule).join(), 'syntax');
  assertEqual(broken.errorCount, 1);
  assert(!/\[Clarity/.test(broken.issues[0].message) && broken.issues[0].line === 1, broken.issues[0].message);
  assertEqual(Object.keys(DEFAULT_LINT_RULES).join(), Object.keys(RULES).join());
  for (const [name, r] of Object.entries(RULES)) assert(['error', 'warn', 'off'].includes(r.level) && r.about.length > 15, name);
  const counted = lintCode(wrap('  state never = 1\n  computed d = a\n  action f() { d = 1 }', '<p on:click={ f() }>{ a }{ d }</p>'));
  assertEqual(`${counted.errorCount} ${counted.warningCount}`, '1 1');
  assert(counted.issues.every((i, k, all) => k === 0 || all[k - 1].line <= i.line), 'findings come in the order of the file');
});

t('ED4: --fix repairs only what cannot change what the program does: an unused name leaves the import, the import itself stays', async () => {
  const source = `import Default, { used, spare as other } from './x.js'\nimport { gone } from './effects.js'\nimport * as all from './y.js'\n${wrap('', '<p>{ used(a) }</p>')}`;
  const first = lintCode(source, { fix: true });
  assertEqual(first.issues.filter((i) => i.rule === 'no-unused-import').length, 4);
  assertEqual(first.fixedCode.split('\n').slice(0, 3).join('\n'), "import { used } from './x.js'\nimport './effects.js'\nimport './y.js'");
  assertEqual(lintCode(first.fixedCode).issues.length, 0);
  compile(first.fixedCode, { filename: 'Fixed.clarity' });
  assertEqual(lintCode(source).fixedCode, null, 'no repair unless asked');
  // nothing else is touched by --fix: a finding that needs a decision stays a finding
  const judged = lintCode(wrap('  state never = 1', '<img src={ a }>'), { fix: true });
  assertEqual(judged.fixedCode, wrap('  state never = 1', '<img src={ a }>'));
  assert(judged.issues.every((i) => !i.fixable));
  // on disk
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-lint-'));
  try {
    const file = path.join(dir, 'A.clarity');
    fs.writeFileSync(file, source);
    const r = await lintFile(file, { fix: true });
    assert(r.fixed && r.issues.length === 0 && r.filePath === file);
    assertEqual(fs.readFileSync(file, 'utf8'), first.fixedCode);
    assertEqual((await lintFile(file, { fix: true })).fixed, false, 'nothing left to repair');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

t('ED5: the formatter touches whitespace and nothing else: the same file again changes nothing, and no component of this repository compiles differently after it', async () => {
  const messy = 'component  Tidy(a) {\r\n\tstate n = 1   \r\n\r\n\r\n\r\n\trender {\r\n\t\t<p class="x">{ n + a }</p>  \r\n\t}\r\n}';
  const tidy = formatCode(messy);
  assertEqual(tidy, 'component  Tidy(a) {\n  state n = 1\n\n  render {\n    <p class="x">{ n + a }</p>\n  }\n}\n');
  assertEqual(formatCode(tidy), tidy, 'a second pass changes nothing');
  assertEqual(formatCode(tidy, { useTabs: true }), tidy.replace(/^( {2})+/gm, (m) => '\t'.repeat(m.length / 2)));
  assertEqual(formatCode(tidy, { endOfLine: 'crlf' }), tidy.replace(/\n/g, '\r\n'));
  assertEqual(formatCode('component T() {\n\n\n\n  render { <p>x</p> }\n}\n', { maxEmptyLines: 2 }), 'component T() {\n\n\n  render { <p>x</p> }\n}\n');
  // spaces that are content stay: the end of a line inside a template string is part of the string
  const literal = 'component T() {\n  const text = `one   \n\n\n\ntwo`\n  render { <pre>{ text }</pre> }\n}\n';
  assertEqual(formatCode(literal), literal);
  // what does not compile is not rearranged: only its line endings
  assertEqual(formatCode('component T() {\r\n  render { <p>   \r\n}'), 'component T() {\n  render { <p>   \n}\n');
  const built = (s, f) => compile(s, { filename: f }).code.replace(/\/\/@ SM:\d+[^\n]*\n?/g, '');
  const files = components('website', 'examples', 'skills', 'tests/e2e', 'benchmarks', 'packages');
  assert(files.length >= 90, `${files.length} components`);
  let changed = 0;
  for (const f of files) {
    const source = fs.readFileSync(f, 'utf8');
    let before; try { before = built(source, f); } catch { continue; }
    const out = formatCode(source);
    if (out !== source) changed++;
    assertEqual(built(out, f), before, `${path.relative(ROOT, f)} compiles to the same program after formatting`);
    assertEqual(formatCode(out), out, `${path.relative(ROOT, f)}: a second pass changes nothing`);
    assertEqual(out.replace(/\s+/g, ''), source.replace(/\s+/g, ''), `${path.relative(ROOT, f)}: nothing but whitespace differs`);
  }
  assert(changed <= files.length / 4, `${changed} of ${files.length} files of the repository are not tidy`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-format-'));
  try {
    const file = path.join(dir, 'A.clarity');
    fs.writeFileSync(file, messy);
    const looked = await formatFile(file, { write: false });
    assert(looked.changed && fs.readFileSync(file, 'utf8') === messy, '--check writes nothing');
    assert((await formatFile(file)).changed && fs.readFileSync(file, 'utf8') === tidy);
    assertEqual((await formatFile(file)).changed, false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

t('ED6: clarity lint, clarity check and clarity format on the command line: what they print is English, and the exit code says whether there is an error', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-cli-'));
  const run = (...args) => spawnSync(process.execPath, [path.join(ROOT, 'src/cli.js'), ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.mkdirSync(path.join(dir, 'dist'));
    fs.writeFileSync(path.join(dir, 'src/Good.clarity'), wrap('', '<p>{ a }</p>') + '\n');
    fs.writeFileSync(path.join(dir, 'src/Warn.clarity'), wrap('  state never = 1', '<p>{ a }</p>') + '\n');
    fs.writeFileSync(path.join(dir, 'dist/Old.clarity'), 'component broken(');
    let r = run('lint', 'src');
    assertEqual(r.status, 0, r.stdout + r.stderr);
    assert(/Warn\.clarity/.test(r.stdout) && /2:9\s+warning\s+State 'never' is never used\.\s+no-unused-state/.test(r.stdout) && /1 warning in 1 file\./.test(r.stdout), r.stdout);
    assert(!/Good\.clarity/.test(r.stdout) && !/[ığşçöü]|hata|uyarı/i.test(r.stdout), r.stdout);
    fs.writeFileSync(path.join(dir, 'src/Bad.clarity'), wrap('  computed d = a * 2\n  action f() { d = 1 }', '<p on:click={ f() }>{ d }</p>') + '\n');
    r = run('lint', 'src');
    assertEqual(r.status, 1, 'an error makes the command fail');
    assert(/3:16\s+error\s+'d' is a computed/.test(r.stdout) && /1 error, 1 warning in 2 files\./.test(r.stdout), r.stdout);
    r = run('lint', 'src', '--format', 'compact');
    assert(r.stdout.split('\n').some((l) => /^src\/Bad\.clarity:3:16: error: 'd' is a computed.* \(no-assign-computed\)$/.test(l)), r.stdout);
    r = run('lint', 'src', '--format', 'json');
    const json = JSON.parse(r.stdout);                                                   // nothing but JSON on the way out
    assertEqual(json.length, 3);
    assertEqual(json.find((f) => f.filePath.endsWith('Bad.clarity')).issues[0].rule, 'no-assign-computed');
    r = run('lint', '.');
    assert(!/Old\.clarity/.test(r.stdout), 'dist/ is left alone');
    fs.writeFileSync(path.join(dir, '.clarity-lint.json'), JSON.stringify({ rules: { 'no-unused-state': 'error', 'no-assign-computed': 'off' } }));
    r = run('lint', 'src');
    assert(r.status === 1 && /2:9\s+error\s+State 'never'/.test(r.stdout) && !/is a computed/.test(r.stdout), r.stdout);
    fs.rmSync(path.join(dir, '.clarity-lint.json'));
    r = run('lint', 'src/Warn.clarity', '--rule', 'no-unused-state');
    assertEqual(r.status, 1, '--rule makes that rule an error');
    r = run('lint', 'nowhere');
    assert(r.status === 1 && /No such file or directory: nowhere/.test(r.stdout + r.stderr));
    // check: the compiler and the linter together
    r = run('check', 'src/Good.clarity');
    assert(r.status === 0 && /No errors/.test(r.stdout), r.stdout);
    r = run('check', 'src/Warn.clarity');
    assert(r.status === 0 && /never used/.test(r.stdout), 'a warning is shown and does not fail the check: ' + r.stdout);
    r = run('check', 'src/Bad.clarity');
    assert(r.status === 1 && /is a computed/.test(r.stdout + r.stderr), r.stdout + r.stderr);
    r = run('check', 'dist/Old.clarity');
    assertEqual(r.status, 1);
    // format
    fs.writeFileSync(path.join(dir, 'src/Messy.clarity'), 'component Messy(a) {   \n\n\n\n\trender { <p>{ a }</p> }\n}');
    r = run('format', '--check', 'src');
    assert(r.status === 1 && /Messy\.clarity/.test(r.stdout + r.stderr), r.stdout + r.stderr);
    r = run('format', 'src');
    assertEqual(r.status, 0, r.stdout + r.stderr);
    assertEqual(fs.readFileSync(path.join(dir, 'src/Messy.clarity'), 'utf8'), 'component Messy(a) {\n\n  render { <p>{ a }</p> }\n}\n');
    assertEqual(run('format', '--check', 'src').status, 0);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  assert(formatLintReport([{ filePath: 'a', issues: [] }], 'pretty', { color: false }).includes('No problems in 1 file.'));
  assertEqual((await processDirectory(path.join(ROOT, 'benchmarks/sizes/apps'), 'lint')).length >= 2, true);
});

// ─── the language service: what an editor asks ────────────────────────────────

import { complete, hover, definition, symbols, codeActions, outline, diagnose, format, KEYWORDS, TAGS } from '../../src/language.js';

/** A file with ¦ where the caret is → [the file without it, the place]. */
const caret = (text) => { const i = text.indexOf('¦'), source = text.replace('¦', ''), before = source.slice(0, i).split('\n'); return [source, { line: before.length, column: before[before.length - 1].length + 1 }]; };
const SHOP = `import Card from './Card.clarity'
import { fmt } from './fmt.js'
store theme = 'light'
component Row(label, value) {
  render { <li>{ label }: { value }</li> }
}
component Shop(title) {
  state count = 0
  async state rows = []
  computed total = count * 2
  ref box
  const TAX = 0.2
  action add(by) { count = count + (by ?? 1) }
  ai:readable = [count, total]
  ai:actionable = [add]
  ai:forbidden = [TAX]
  onMount { console.log(title, theme, TAX) }
  render {
    <div ref={ box } class="shop">
      <h1 on:click.prevent={ add(1) }>{ title }</h1>
      <list items={ rows } as="row" index="i">
        <Row label={ row.name } value={ fmt(row.price) + i } />
      </list>
      <Card><input bind:value={ count }>{ total }{ rowsLoading }</Card>
    </div>
  }
}
`;
const at = (from, to = from.replace('¦', '')) => { assert(SHOP.includes(to), `the sample has no "${to}"`); return caret(SHOP.replace(to, from)); };
const labels = (...where) => complete(...at(...where)).map((i) => i.label);

t('ED7: completion offers what can be written at the caret: declarations in a component, names in an expression, tags, attributes, events and their modifiers, and it still does on a file that does not compile', () => {
  assertEqual(diagnose(SHOP).length, 0, 'the sample is clean');
  assertEqual(complete(...caret(SHOP + '¦')).map((i) => i.label).join(), 'component,import,store');
  const body = complete(...at('  ref box\n  ¦', '  ref box'));
  assertEqual(body.map((i) => i.label).join(), 'state,async state,computed,deferred,ref,action,effect on,effect,onMount,onCleanup,style,render,ai:readable,ai:actionable,ai:forbidden');
  assert(body.every((i) => i.kind === 'keyword' && i.snippet && i.documentation), 'each with a snippet and what it means');
  assertEqual(labels('ai:readable = [count, ¦', 'ai:readable = [count, total]').join(), 'title,count,rows,total');
  assertEqual(labels('ai:actionable = [¦', 'ai:actionable = [add]').join(), 'add');
  assertEqual(labels('  ref box\n  effect on (¦', '  ref box').join(), 'title,count,rows,total');
  const inExpr = labels('{ ¦ }</h1>', '{ title }</h1>');
  for (const n of ['title', 'count', 'rows', 'rowsLoading', 'rowsError', 'total', 'box', 'TAX', 'add', 'theme', 'fmt', 'Card']) assert(inExpr.includes(n), `${n} in an expression: ${inExpr}`);
  assert(!inExpr.includes('row') && !inExpr.includes('e') && !inExpr.includes('label'), 'not the row of a list it is not in, not the event, not another component\'s prop');
  const inRow = labels('fmt(¦)', 'fmt(row.price)');
  assert(inRow.includes('row') && inRow.includes('i') && inRow.includes('count'), `inside the list: ${inRow}`);
  assert(labels('{ ¦ }>{ title }', '{ add(1) }>{ title }').includes('e'), 'the event inside a handler');
  assert(labels('count = ¦ }', 'count = count + (by ?? 1) }').includes('total'), 'names inside an action');
  const tags = complete(...at('<¦\n      <h1 on:click', '<h1 on:click'));
  for (const n of ['when', 'list', 'else', 'slot', 'Link', 'Row', 'Card', 'div', 'button']) assert(tags.some((i) => i.label === n), `<${n}`);
  assert(!tags.some((i) => i.label === 'Shop'), 'not itself');
  assertEqual(tags.find((i) => i.label === 'Row').snippet, 'Row label={ ${1} } value={ ${2} } />', 'a component of the file comes with its props');
  assertEqual(tags.find((i) => i.label === 'when').documentation, TAGS.when);
  assertEqual(labels('hello ¦</h1>', '{ title }</h1>').length, 0, 'nothing is pushed into running text');
  // attributes
  const attrs = complete(...at('<h1 ¦>', '<h1 on:click.prevent={ add(1) }>'));
  assertEqual(attrs.map((i) => i.label).join(), 'on:click,on:,bind:value,ref,class');
  assertEqual(labels('index="i" ¦>', 'index="i">').slice(0, 4).join(), 'items,key,as,index');
  assert(labels('<Row ¦ label', '<Row label').includes('value'), 'the props of a component of the file');
  const events = complete(...at('<h1 on:cl¦>', '<h1 on:click.prevent={ add(1) }>'));
  assert(events.length > 15 && events.every((i) => i.label.startsWith('on:') && i.from === 11), 'events replace from where on: began: ' + JSON.stringify(events[0]));
  const mods = complete(...at('on:click.¦={', 'on:click.prevent={'));
  assertEqual(mods.map((i) => i.label).join(), 'prevent,stop,self,enter,escape,esc,space,tab,up,down,left,right,delete,backspace');
  assertEqual(labels('<input bind:¦>', '<input bind:value={ count }>').join(), 'bind:value,bind:checked,bind:group');
  // half-written: the file does not parse, the answers are still there
  const [half, where] = caret(SHOP.replace('{ title }</h1>', '{ ¦').replace('</div>\n  }\n}', ''));
  assertEqual(outline(half).parsed, false);
  const still = complete(half, where).map((i) => i.label);
  for (const n of ['title', 'count', 'rowsLoading', 'total', 'add', 'fmt']) assert(still.includes(n), `${n} while typing: ${still}`);
  assertEqual(outline('import A, { b as c } from "./x"\ncomponent Half(one, two: string) {\n  state n = 1\n  action async go() {\n  render { <p').components[0].members.map((m) => `${m.kind} ${m.name}`).join(), 'prop one,prop two,state n,action go');
});

t('ED8: hover says what a thing is and whether an agent may see it; definition finds where it is declared; the outline lists every component; a mistyped name comes with the repair', () => {
  const h = (...where) => hover(...at(...where));
  const use = hover(...caret(SHOP.replace('{ total }{ rowsLoading }', '{ to¦tal }{ rowsLoading }')));
  assert(/computed total = count \* 2/.test(use.contents) && /read-only/.test(use.contents) && /AI agents: readable/.test(use.contents), use.contents);
  assertEqual(`${use.column}-${use.endColumn}`, '43-48');
  assert(/AI agents: forbidden/.test(h('const T¦AX').contents));
  assert(/AI agents: actionable/.test(h('{ a¦dd(1) }').contents) && /action add\(by\)/.test(h('{ a¦dd(1) }').contents));
  assert(/not in `ai:readable`/.test(h('ref={ b¦ox }').contents) === false, 'a ref is not something an agent reads');
  assert(/A prop/.test(h('{ ti¦tle }</h1>').contents));
  assert(/Imported from `\.\/fmt\.js`/.test(h('f¦mt(row.price)').contents));
  assert(/The row of the `<list>`/.test(h('ro¦w.name').contents));
  assertEqual(h('  sta¦te count').contents, KEYWORDS.state);
  assertEqual(h('  as¦ync state').contents, KEYWORDS['async state']);
  assertEqual(h('ai:read¦able =').contents, KEYWORDS['ai:readable']);
  assertEqual(h('<li¦st items').contents, TAGS.list);
  const click = h('on:cl¦ick.prevent');
  assert(/runs when `click` happens/.test(click.contents) && /`\.prevent`: calls preventDefault/.test(click.contents) && click.endColumn - click.column === 'on:click.prevent'.length);
  assert(/not a modifier/.test(hover(...caret(SHOP.replace('on:click.prevent', 'on:cl¦ick.prevnt'))).contents));
  assert(/both ways/.test(h('bind:val¦ue').contents));
  assertEqual(h('<h¦1 on'), null, 'nothing to say about <h1>');
  assertEqual(h('cla¦ss="shop"'), null);
  // definition
  const d = (...where) => definition(...at(...where));
  assertEqual(JSON.stringify(d('{ ti¦tle }</h1>')), JSON.stringify({ line: 7, column: 16, endLine: 7, endColumn: 21 }));
  assertEqual(JSON.stringify(d('<R¦ow label')), JSON.stringify({ line: 4, column: 11, endLine: 4, endColumn: 14 }));
  assertEqual(d('f¦mt(row.price)').source, './fmt.js');
  assertEqual(d('<Ca¦rd>').source, './Card.clarity');
  assertEqual(d('{ a¦dd(1) }').line, 13);
  assertEqual(d('cla¦ss="shop"'), null);
  // the outline
  const out = symbols(SHOP);
  assertEqual(out.map((c) => `${c.name}${c.detail} ${c.line}-${c.endLine}`).join(' | '), 'Row(label, value) 4-6 | Shop(title) 7-27');
  assertEqual(out[1].children.map((m) => `${m.kind} ${m.name}@${m.line}:${m.column}`).join(', '), 'state count@8:9, async state rows@9:15, computed total@10:12, ref box@11:7, const TAX@12:9, action add@13:10');
  // repairs
  const bad = SHOP.replace('{ add(1) }', '{ add(cuont) }').replace("import { fmt } from './fmt.js'", "import { fmt, nope } from './fmt.js'");
  assertEqual(JSON.stringify(codeActions(bad, { line: 20, column: 37 })), JSON.stringify([{ title: "Change to 'count'", rule: 'no-undef', safe: false, edit: { line: 20, column: 34, endLine: 20, endColumn: 39, text: 'count' } }]));
  const imp = codeActions(bad, { line: 2, column: 3 });
  assert(imp.length === 1 && imp[0].safe && imp[0].edit.text === 'import { fmt } from ' && imp[0].edit.line === 2 && imp[0].edit.column === 1, JSON.stringify(imp));
  assertEqual(codeActions(SHOP, { line: 20, column: 37 }).length, 0);
  assertEqual(format('component T() {   \n  render { <p>x</p> }\n}'), 'component T() {\n  render { <p>x</p> }\n}\n');
});

// ─── the language server, as an editor starts it ──────────────────────────────

/** An install as npm would lay it out: the server copied in, Clarity.js beside it; and a project to open. */
export function installed() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-lsp-'));
  const modules = path.join(dir, 'node_modules');
  fs.mkdirSync(path.join(modules, '@ozsarman'), { recursive: true });
  fs.symlinkSync(ROOT, path.join(modules, '@ozsarman/clarityjs'), 'junction');
  fs.cpSync(path.join(ROOT, 'packages/clarity-language-server'), path.join(modules, '@clarity-js/language-server'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'packages/eslint-plugin-clarity'), path.join(modules, 'eslint-plugin-clarity'), { recursive: true });
  const project = path.join(dir, 'project');
  fs.mkdirSync(path.join(project, 'src'), { recursive: true });
  fs.writeFileSync(path.join(project, 'package.json'), '{ "name": "app", "type": "module" }');
  return { dir, project, server: path.join(modules, '@clarity-js/language-server/src/server.js'), eslintPlugin: path.join(modules, 'eslint-plugin-clarity/index.js') };
}
/** Speak the protocol to a process: request(method, params) → its answer; notes holds what it sent unasked. */
export function speak(child) {
  let buffer = Buffer.alloc(0), next = 1;
  const waiting = new Map(), notes = [], listeners = [];
  child.stdout.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    for (;;) {
      const head = buffer.indexOf('\r\n\r\n'); if (head < 0) return;
      const length = Number(/Content-Length: (\d+)/.exec(buffer.subarray(0, head).toString())[1]);
      if (buffer.length < head + 4 + length) return;
      const message = JSON.parse(buffer.subarray(head + 4, head + 4 + length).toString('utf8'));
      buffer = buffer.subarray(head + 4 + length);
      if (message.id !== undefined && waiting.has(message.id)) { waiting.get(message.id)(message); waiting.delete(message.id); }
      else { notes.push(message); for (const l of [...listeners]) l(message); }
    }
  });
  const write = (message) => { const body = Buffer.from(JSON.stringify({ jsonrpc: '2.0', ...message })); child.stdin.write(`Content-Length: ${body.length}\r\n\r\n`); child.stdin.write(body); };
  return {
    notes,
    request: (method, params) => new Promise((resolve, reject) => { const id = next++; const timer = setTimeout(() => reject(new Error(`no answer to ${method}`)), 15000); waiting.set(id, (m) => { clearTimeout(timer); resolve(m); }); write({ id, method, params }); }),
    notify: (method, params) => write({ method, params }),
    /** The next diagnostics for a file that arrive from now on (or that satisfy `when`). */
    diagnostics: (uri, when = () => true) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('no diagnostics for ' + uri)), 15000);
      const l = (m) => { if (m.method === 'textDocument/publishDiagnostics' && m.params.uri === uri && when(m.params)) { clearTimeout(timer); listeners.splice(listeners.indexOf(l), 1); resolve(m.params); } };
      listeners.push(l);
    }),
  };
}

t('ED9: the language server over stdin and stdout, as an editor runs it: diagnostics as the text changes, completion, hover, definition in another file, outline, formatting, quick fixes, the project\'s rules, a clean end', async () => {
  const { spawn } = await import('node:child_process');
  const { pathToFileURL } = await import('node:url');
  const { dir, project, server } = installed();
  const child = spawn(process.execPath, [server, '--stdio'], { stdio: ['pipe', 'pipe', 'pipe'] });
  let stderr = ''; child.stderr.on('data', (d) => { stderr += d; });
  const ended = new Promise((resolve) => child.on('exit', (code) => resolve(code)));
  try {
    const lsp = speak(child);
    const uri = pathToFileURL(path.join(project, 'src/Shop.clarity')).href;
    fs.writeFileSync(path.join(project, 'src/Card.clarity'), 'component Card() {\n  render { <div><slot /></div> }\n}\n');
    fs.writeFileSync(path.join(project, 'src/fmt.js'), 'export const fmt = (n) => String(n)\n');
    const early = await lsp.request('textDocument/hover', { textDocument: { uri }, position: { line: 0, character: 0 } });
    assertEqual(early.error?.code, -32002, 'nothing is answered before initialize');
    const init = await lsp.request('initialize', { processId: process.pid, rootUri: pathToFileURL(project).href, capabilities: {} });
    assert(!init.error, JSON.stringify(init.error) + stderr);
    const caps = init.result.capabilities;
    assert(caps.hoverProvider && caps.definitionProvider && caps.documentSymbolProvider && caps.documentFormattingProvider && caps.completionProvider && caps.codeActionProvider && caps.textDocumentSync.change === 1, JSON.stringify(caps));
    assertEqual(init.result.serverInfo.name, 'clarity-language-server');
    lsp.notify('initialized', {});

    // open a file with two mistakes: an error and a warning, with the rule as the code
    const bad = SHOP.replace('{ add(1) }', '{ add(cuont) }').replace('ai:actionable = [add]', 'ai:actionable = [add, save]');
    let got = lsp.diagnostics(uri);
    lsp.notify('textDocument/didOpen', { textDocument: { uri, languageId: 'clarity', version: 1, text: bad } });
    let d = await got;
    assertEqual(d.diagnostics.map((x) => `${x.code}:${x.severity}:${x.range.start.line}:${x.range.start.character}-${x.range.end.character}`).join(' '), 'ai-unknown-target:1:14:24-28 no-undef:2:19:33-38');
    assert(d.diagnostics.every((x) => x.source === 'clarity' && x.message.length > 20) && d.version === 1);
    // the quick fix for the mistyped name
    const actions = await lsp.request('textDocument/codeAction', { textDocument: { uri }, range: d.diagnostics[1].range, context: { diagnostics: [d.diagnostics[1]] } });
    assertEqual(JSON.stringify(actions.result[0].edit.changes[uri]), JSON.stringify([{ range: { start: { line: 19, character: 33 }, end: { line: 19, character: 38 } }, newText: 'count' }]));
    assertEqual(actions.result[0].kind, 'quickfix');
    // type the repair: the diagnostics go away
    got = lsp.diagnostics(uri, (p) => p.version === 2);
    lsp.notify('textDocument/didChange', { textDocument: { uri, version: 2 }, contentChanges: [{ text: SHOP }] });
    d = await got;
    assertEqual(d.diagnostics.length, 0);

    const pos = (needle, inside = 1) => { const i = SHOP.indexOf(needle); assert(i >= 0, needle); const before = SHOP.slice(0, i + inside).split('\n'); return { line: before.length - 1, character: before[before.length - 1].length }; };
    const hov = await lsp.request('textDocument/hover', { textDocument: { uri }, position: pos('total }{ rowsLoading') });
    assert(hov.result.contents.kind === 'markdown' && /computed total = count \* 2/.test(hov.result.contents.value) && /AI agents: readable/.test(hov.result.contents.value), JSON.stringify(hov.result));
    assertEqual(JSON.stringify(hov.result.range), JSON.stringify({ start: { line: 23, character: 42 }, end: { line: 23, character: 47 } }));
    const comp = await lsp.request('textDocument/completion', { textDocument: { uri }, position: pos('add(1) }>', 0) });
    const names = comp.result.map((i) => i.label);
    assert(names.includes('count') && names.includes('e') && names.includes('fmt') && comp.result.find((i) => i.label === 'count').documentation.kind === 'markdown', names.join());
    lsp.notify('textDocument/didChange', { textDocument: { uri, version: 3 }, contentChanges: [{ text: SHOP.replace('<h1 on:click.prevent={ add(1) }>', '<h1 on:cl>') }] });
    const ev = await lsp.request('textDocument/completion', { textDocument: { uri }, position: { line: 19, character: 15 } });
    const click = ev.result.find((i) => i.label === 'on:click');
    assertEqual(JSON.stringify([click.textEdit, click.insertTextFormat]), JSON.stringify([{ range: { start: { line: 19, character: 10 }, end: { line: 19, character: 15 } }, newText: 'on:click={ $0 }' }, 2]));
    lsp.notify('textDocument/didChange', { textDocument: { uri, version: 4 }, contentChanges: [{ text: SHOP }] });

    const def = await lsp.request('textDocument/definition', { textDocument: { uri }, position: pos('title }</h1>') });
    assertEqual(JSON.stringify(def.result), JSON.stringify({ uri, range: { start: { line: 6, character: 15 }, end: { line: 6, character: 20 } } }));
    const other = await lsp.request('textDocument/definition', { textDocument: { uri }, position: pos('Card><input', 2) });
    assertEqual(other.result.uri, pathToFileURL(path.join(project, 'src/Card.clarity')).href, 'an imported component opens its own file');
    const sym = await lsp.request('textDocument/documentSymbol', { textDocument: { uri } });
    assertEqual(sym.result.map((s) => `${s.name}:${s.kind}:${s.range.start.line}-${s.range.end.line}:${(s.children ?? []).length}`).join(' '), 'Row:5:3-5:0 Shop:5:6-26:6');
    assert(sym.result[1].children.every((c) => c.selectionRange && c.range.start.line >= 7 && c.range.end.line <= 26));
    const none = await lsp.request('textDocument/formatting', { textDocument: { uri }, options: { tabSize: 2, insertSpaces: true } });
    assertEqual(none.result.length, 0, 'a tidy file is left alone');
    lsp.notify('textDocument/didChange', { textDocument: { uri, version: 5 }, contentChanges: [{ text: SHOP.replace('  state count = 0', '  state count = 0   \n\n\n') }] });
    const fmt = await lsp.request('textDocument/formatting', { textDocument: { uri }, options: { tabSize: 2, insertSpaces: true } });
    assertEqual(fmt.result[0].newText, SHOP.replace('  state count = 0', '  state count = 0\n'));
    assertEqual(fmt.result[0].range.start.line, 0);

    // the project's own rules: a warning turned off, then on again as an error
    const warn = SHOP.replace('  ref box', '  ref box\n  state never = 1');
    fs.writeFileSync(path.join(project, '.clarity-lint.json'), JSON.stringify({ rules: { 'no-unused-state': 'off' } }));
    const uri2 = pathToFileURL(path.join(project, 'src/Other.clarity')).href;
    got = lsp.diagnostics(uri2);
    lsp.notify('textDocument/didOpen', { textDocument: { uri: uri2, languageId: 'clarity', version: 1, text: warn } });
    assertEqual((await got).diagnostics.length, 0, 'the rule is off in this project');
    fs.writeFileSync(path.join(project, '.clarity-lint.json'), JSON.stringify({ rules: { 'no-unused-state': 'error' } }));
    got = lsp.diagnostics(uri2);
    lsp.notify('textDocument/didSave', { textDocument: { uri: pathToFileURL(path.join(project, '.clarity-lint.json')).href } });
    assertEqual((await got).diagnostics.map((x) => `${x.code}:${x.severity}`).join(), 'no-unused-state:1');
    // a file that does not parse: one error, where the parser stopped; closing a file clears what was said about it
    got = lsp.diagnostics(uri2, (p) => p.version === 2);
    lsp.notify('textDocument/didChange', { textDocument: { uri: uri2, version: 2 }, contentChanges: [{ text: 'component T() {\n  render { <p> }\n}' }] });
    d = await got;
    assertEqual(d.diagnostics.map((x) => `${x.code}:${x.severity}:${x.range.start.line}`).join(), 'syntax:1:1');
    got = lsp.diagnostics(uri2);
    lsp.notify('textDocument/didClose', { textDocument: { uri: uri2 } });
    assertEqual((await got).diagnostics.length, 0);

    const unknown = await lsp.request('textDocument/rename', { textDocument: { uri }, position: { line: 0, character: 0 }, newName: 'x' });
    assertEqual(unknown.error.code, -32601, 'what it cannot do, it says');
    assert(lsp.notes.some((n) => n.method === 'window/logMessage' && /Clarity\.js language from the project|from the language server/.test(n.params.message)));
    const bye = await lsp.request('shutdown', null);
    assertEqual(bye.result, null);
    lsp.notify('exit');
    assertEqual(await ended, 0, 'it ends with 0 after shutdown');
    assertEqual(stderr, '');
  } finally { child.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
  // --version, without starting anything
  const v = spawnSync(process.execPath, [path.join(ROOT, 'packages/clarity-language-server/src/server.js'), '--version'], { encoding: 'utf8' });
  assertEqual(v.stdout.trim(), JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/clarity-language-server/package.json'), 'utf8')).version);
});

// ─── the VS Code extension, loaded outside VS Code ────────────────────────────

t('ED10: the VS Code extension, packed as it is published and loaded against a stand-in for the editor: it registers every provider, underlines mistakes as the text changes, completes, hovers, jumps, outlines, formats, repairs, and shows the compiled file', async () => {
  const { createRequire } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const { pack } = await import(pathToFileURL(path.join(ROOT, 'packages/vscode-clarity/build.mjs')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-vscode-'));
  try {
    const bundle = await pack(path.join(dir, 'dist/extension.js'));
    const text = fs.readFileSync(bundle, 'utf8');
    assert(text.length < 600 * 1024, `the packed extension is ${(text.length / 1024).toFixed(0)} KB`);
    assert(/require\(["']vscode["']\)/.test(text) && !/vscode-languageclient|vscode-languageserver/.test(text), 'it asks for vscode and for nothing else of the kind');
    // a project folder (without Clarity.js installed: the packed copy answers) and the stand-in editor
    const project = path.join(dir, 'project');
    fs.mkdirSync(path.join(project, 'src'), { recursive: true });
    fs.writeFileSync(path.join(project, 'package.json'), '{ "name": "app" }');
    fs.writeFileSync(path.join(project, 'src/Card.clarity'), 'component Card() {\n  render { <div><slot /></div> }\n}\n');
    const require = createRequire(import.meta.url);
    const { create } = require('./vscode-stub.cjs');
    const { vscode, state, editor } = create({ folder: project });
    fs.mkdirSync(path.join(dir, 'dist/node_modules/vscode'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'dist/node_modules/vscode/index.js'), 'module.exports = globalThis.__vscodeStandIn;');
    globalThis.__vscodeStandIn = vscode;
    const extension = createRequire(bundle)(bundle);
    const context = { subscriptions: [] };
    extension.activate(context);
    assertEqual(Object.keys(state.providers).sort().join(), 'actions,completion,definition,formatting,hover,symbols');
    assert(Object.values(state.providers).every((p) => p.selector.language === 'clarity') && context.subscriptions.length >= 12);
    assertEqual(state.providers.completion.rest.join(''), '<:.[');
    const settle = async (ms = 260) => { await new Promise((r) => setTimeout(r, ms)); };

    // diagnostics: on open, after a change, gone on close
    const file = path.join(project, 'src/Shop.clarity');
    const bad = SHOP.replace('{ add(1) }', '{ add(cuont) }');
    const doc = editor.open(file, bad);
    await settle();
    let found = state.diagnostics.get(doc.uri.toString());
    assertEqual(found.map((d) => `${d.code}:${d.severity}:${d.range.start.line}:${d.range.start.character}-${d.range.end.character}:${d.source}`).join(), 'no-undef:1:19:33-38:clarity');
    const P = state.providers, pos = (needle, inside = 1) => { const p = doc.positionAt(doc.getText().indexOf(needle) + inside); assert(doc.getText().includes(needle), needle); return p; };
    const fixes = await P.actions.provider.provideCodeActions(doc, found[0].range);
    assertEqual(`${fixes[0].title}|${fixes[0].kind}|${fixes[0].edit.edits[0].text}|${fixes[0].edit.edits[0].range.start.character}`, "Change to 'count'|quickfix|count|33");
    editor.change(doc, SHOP);
    await settle();
    assertEqual(state.diagnostics.get(doc.uri.toString()).length, 0);

    const items = await P.completion.provider.provideCompletionItems(doc, pos('add(1) }>', 0));
    const count = items.find((i) => i.label === 'count');
    assert(count && count.kind === 'Variable' && /A state/.test(count.documentation.value) && items.some((i) => i.label === 'e'), items.map((i) => i.label).join());
    editor.change(doc, SHOP.replace('<h1 on:click.prevent={ add(1) }>', '<h1 on:cl>'));
    const events = await P.completion.provider.provideCompletionItems(doc, new vscode.Position(19, 15));
    const click = events.find((i) => i.label === 'on:click');
    assertEqual(`${click.kind}|${click.insertText.value}|${click.range.start.character}-${click.range.end.character}`, 'Event|on:click={ $0 }|10-15');
    editor.change(doc, SHOP);

    const hov = await P.hover.provider.provideHover(doc, pos('total }{ rowsLoading'));
    assert(/computed total = count \* 2/.test(hov.contents.value) && /AI agents: readable/.test(hov.contents.value) && hov.range.start.character === 42, hov.contents.value);
    const def = await P.definition.provider.provideDefinition(doc, pos('title }</h1>'));
    assertEqual(`${def.uri.fsPath}|${def.range.start.line}:${def.range.start.character}`, `${file}|6:15`);
    const far = await P.definition.provider.provideDefinition(doc, pos('Card><input', 2));
    assertEqual(far.uri.fsPath, path.join(project, 'src/Card.clarity'));
    const outlineOf = await P.symbols.provider.provideDocumentSymbols(doc);
    assertEqual(outlineOf.map((s) => `${s.name}:${s.kind}:${s.children.length}`).join(), 'Row:Class:0,Shop:Class:6');
    assertEqual((await P.formatting.provider.provideDocumentFormattingEdits(doc, { insertSpaces: true, tabSize: 2 })).length, 0);
    editor.change(doc, SHOP.replace('  state count = 0', '  state count = 0   \n\n\n'));
    const edits = await P.formatting.provider.provideDocumentFormattingEdits(doc, { insertSpaces: true, tabSize: 2 });
    assertEqual(edits[0].newText, SHOP.replace('  state count = 0', '  state count = 0\n'));

    // the project's rules, read again when they are saved
    editor.change(doc, SHOP.replace('  ref box', '  ref box\n  state never = 1'));
    await settle();
    assertEqual(state.diagnostics.get(doc.uri.toString()).map((d) => `${d.code}:${d.severity}`).join(), 'no-unused-state:1');
    const rulesFile = path.join(project, '.clarity-lint.json');
    fs.writeFileSync(rulesFile, JSON.stringify({ rules: { 'no-unused-state': 'error' } }));
    editor.save({ fileName: rulesFile });
    await settle();
    assertEqual(state.diagnostics.get(doc.uri.toString()).map((d) => `${d.code}:${d.severity}`).join(), 'no-unused-state:0');
    // turned off in the settings
    state.settings['clarity.diagnostics.enabled'] = false;
    editor.change(doc, SHOP.replace('  ref box', '  ref box\n  state never = 2'));
    await settle();
    assertEqual(state.diagnostics.has(doc.uri.toString()), false);
    state.settings['clarity.diagnostics.enabled'] = true;

    // the command
    editor.change(doc, SHOP);
    vscode.window.activeTextEditor = { document: doc };
    await state.commands['clarity.showCompiled']();
    assert(state.shown.length === 1 && state.shown[0].languageId === 'javascript' && /export function Shop/.test(state.shown[0].getText()), state.shown[0]?.getText().slice(0, 200));
    vscode.window.activeTextEditor = null;
    await state.commands['clarity.showCompiled']();
    assert(state.messages.includes('Open a .clarity file first.'));
    editor.close(doc);
    assertEqual(state.diagnostics.has(doc.uri.toString()), false);
    assert(!state.messages.some((m) => /failed/.test(m)), state.messages.join('\n'));
    extension.deactivate();
  } finally { delete globalThis.__vscodeStandIn; fs.rmSync(dir, { recursive: true, force: true }); }

  // what the editor is told about the extension: every file it names is there, and the grammar is JSON that names the two languages it embeds
  const ext = path.join(ROOT, 'packages/vscode-clarity');
  const pkg = JSON.parse(fs.readFileSync(path.join(ext, 'package.json'), 'utf8'));
  const minor = (v) => v.split('.').slice(0, 2).join('.');
  assertEqual(minor(pkg.version), minor(JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/clarity-language-server/package.json'), 'utf8')).version), 'the extension and the language server carry one minor version (a fix to one does not move the other)');
  for (const f of [pkg.icon, pkg.contributes.languages[0].configuration, pkg.contributes.grammars[0].path, 'README.md', 'LICENSE']) assert(fs.existsSync(path.join(ext, f)), `${f} is in the extension's folder`);
  assert(!pkg.dependencies && !pkg.contributes.snippets, 'no dependency, and no list of snippets beside the language service');
  const grammar = JSON.parse(fs.readFileSync(path.join(ext, pkg.contributes.grammars[0].path), 'utf8'));
  const flat = JSON.stringify(grammar);
  assert(grammar.scopeName === 'source.clarity' && /"include":"source\.js"/.test(flat) && /"include":"source\.css"/.test(flat));
  for (const word of ['component', 'state', 'computed', 'ref', 'action', 'effect', 'onMount', 'onCleanup', 'render', 'style', 'readable|actionable|forbidden', 'when|else|list']) assert(flat.includes(word), `the grammar knows ${word}`);
  const includes = [...flat.matchAll(/"include":"#([\w-]+)"/g)].map((m) => m[1]);
  for (const name of includes) assert(grammar.repository[name], `the grammar includes #${name}, which it defines`);
  const config = Object.keys(pkg.contributes.configuration.properties);
  const source = fs.readdirSync(path.join(ext, 'src')).map((f) => fs.readFileSync(path.join(ext, 'src', f), 'utf8')).join('\n');       // the extension, and its agent view
  for (const key of config) assert(source.includes(`'${key.replace('clarity.', '')}'`), `the setting ${key} is read by the extension`);
  for (const c of pkg.contributes.commands) assert(source.includes(`'${c.command}'`), `the command ${c.command} is registered`);
  // the file the site hands out (docs/editor): there, a zip, and not a leftover of an older size
  const vsix = fs.readFileSync(path.join(ROOT, 'website/public/clarity-vscode.vsix'));
  assert(vsix.subarray(0, 2).toString() === 'PK' && vsix.length > 60 * 1024 && vsix.length < 400 * 1024, `clarity-vscode.vsix is ${vsix.length} bytes`);
  assert(vsix.includes(Buffer.from('extension/dist/extension.js')) && vsix.includes(Buffer.from('extension/syntaxes/clarity.tmLanguage.json')) && vsix.includes(Buffer.from('THIRD-PARTY-NOTICES.txt')), 'it holds the packed extension, the grammar and the notice for the parser packed into it');
});

// ─── ESLint ───────────────────────────────────────────────────────────────────

t('ED11: eslint-plugin-clarity, loaded from an install: its processor gives ESLint what the Clarity linter finds in a .clarity file, in ESLint\'s own shape, under the rules of the nearest .clarity-lint.json', async () => {
  const { pathToFileURL } = await import('node:url');
  const { dir, project, eslintPlugin } = installed();
  try {
    const { default: plugin, processor } = await import(pathToFileURL(eslintPlugin).href);
    assertEqual(plugin.meta.name, 'eslint-plugin-clarity');
    assertEqual(plugin.meta.version, JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/eslint-plugin-clarity/package.json'), 'utf8')).version);
    const [config] = plugin.configs.recommended;
    assertEqual(`${config.files}|${config.processor}|${config.plugins.clarity === plugin}`, '**/*.clarity|clarity/clarity|true');
    assert(plugin.processors.clarity === processor && processor.supportsAutofix === false && processor.meta.name);
    assertEqual(Object.keys(plugin.ruleDocs).length, Object.keys(RULES).length);
    assertEqual(plugin.ruleDocs['clarity/no-undef'].about, RULES['no-undef'].about);

    const file = path.join(project, 'src/Bad.clarity');
    const bad = 'component Bad(a) {\n  state never = 1\n  computed d = a * 2\n  action f() { d = 1 }\n  render { <p on:click={ f() }>{ d }</p> }\n}\n';
    assertEqual(processor.preprocess(bad, file).length, 0, 'nothing is handed to the JavaScript parser');
    let out = processor.postprocess([], file);
    assertEqual(JSON.stringify(out.map((m) => [m.ruleId, m.severity, m.line, m.column, m.endLine, m.endColumn])), JSON.stringify([['clarity/no-unused-state', 1, 2, 9, 2, 14], ['clarity/no-assign-computed', 2, 4, 16, 4, 17]]));
    assert(out.every((m) => typeof m.message === 'string' && m.message.length > 15));
    assertEqual(processor.postprocess([], file).length, 0, 'what was found is handed over once');
    processor.preprocess('component Half(', path.join(project, 'src/Half.clarity'));
    assertEqual(processor.postprocess([], path.join(project, 'src/Half.clarity')).map((m) => `${m.ruleId}:${m.severity}`).join(), 'clarity/syntax:2');
    processor.preprocess('component Fine(a) {\n  render { <p>{ a }</p> }\n}\n', path.join(project, 'src/Fine.clarity'));
    assertEqual(processor.postprocess([], path.join(project, 'src/Fine.clarity')).length, 0);
    // the project's rules: found from the file's folder upward
    const other = path.join(dir, 'strict');
    fs.mkdirSync(path.join(other, 'src/deep'), { recursive: true });
    fs.writeFileSync(path.join(other, '.clarity-lint.json'), JSON.stringify({ rules: { 'no-unused-state': 'error', 'no-assign-computed': 'off' } }));
    processor.preprocess(bad, path.join(other, 'src/deep/Bad.clarity'));
    out = processor.postprocess([], path.join(other, 'src/deep/Bad.clarity'));
    assertEqual(out.map((m) => `${m.ruleId}:${m.severity}`).join(), 'clarity/no-unused-state:2');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/eslint-plugin-clarity/package.json'), 'utf8'));
  assert(pkg.type === 'module' && pkg.dependencies['@ozsarman/clarityjs'] && pkg.peerDependencies.eslint, 'it is an ES module that brings Clarity.js and asks for ESLint');
});

t('ED12: in a folder the user has not trusted (VS Code\'s Restricted Mode) the extension still works, with the language service packed in it: the copy in the folder is loaded only once the folder is trusted', async () => {
  const { createRequire } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const { pack } = await import(pathToFileURL(path.join(ROOT, 'packages/vscode-clarity/build.mjs')).href);
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/vscode-clarity/package.json'), 'utf8'));
  assertEqual(manifest.capabilities.untrustedWorkspaces.supported, 'limited');                 // without this line VS Code switches the whole extension off in Restricted Mode
  assertEqual(manifest.capabilities.untrustedWorkspaces.restrictedConfigurations.join(), 'clarity.useProjectVersion');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-vscode-trust-'));
  try {
    const bundle = await pack(path.join(dir, 'dist/extension.js'));
    // a project with a Clarity.js of its own, whose language service says so in what it finds
    const project = path.join(dir, 'project'), own = path.join(project, 'node_modules/@ozsarman/clarityjs');
    fs.mkdirSync(own, { recursive: true }); fs.mkdirSync(path.join(project, 'src'));
    fs.writeFileSync(path.join(project, 'package.json'), '{ "name": "app" }');
    const real = (f) => JSON.stringify(pathToFileURL(path.join(ROOT, 'src', f)).href);
    fs.writeFileSync(path.join(own, 'package.json'), JSON.stringify({ name: '@ozsarman/clarityjs', type: 'module', exports: { '.': './core.js', './language': './language.js', './linter': './linter.js' } }));
    fs.writeFileSync(path.join(own, 'core.js'), `export * from ${real('index.js')};\n`);
    fs.writeFileSync(path.join(own, 'linter.js'), `export * from ${real('linter.js')};\n`);
    fs.writeFileSync(path.join(own, 'language.js'), `export * from ${real('language.js')};\nexport const diagnose = () => [{ severity: 'warn', rule: 'from-the-folder', message: 'the copy in the folder answered', line: 1, column: 1, endLine: 1, endColumn: 2, fixable: false, fix: null, suggest: null }];\n`);
    const require = createRequire(import.meta.url);
    const { create } = require('./vscode-stub.cjs');
    const { vscode, state, editor } = create({ folder: project, trusted: false });
    fs.mkdirSync(path.join(dir, 'dist/node_modules/vscode'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'dist/node_modules/vscode/index.js'), 'module.exports = globalThis.__vscodeStandIn;');
    globalThis.__vscodeStandIn = vscode;
    createRequire(bundle)(bundle).activate({ subscriptions: [] });
    const settle = () => new Promise((r) => setTimeout(r, 320));
    const doc = editor.open(path.join(project, 'src/A.clarity'), 'component A() {\n  state n = 0\n  render { <p>{ m }</p> }\n}\n');
    await settle();
    const codes = () => state.diagnostics.get(doc.uri.toString()).map((d) => d.code).sort().join();
    assertEqual(codes(), 'no-undef,no-unused-state');            // the packed service found the mistakes, and nothing of the folder ran
    editor.trust(); await settle();
    assertEqual(codes(), 'from-the-folder');                     // trusted: now the folder's own copy answers
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

t('ED-AGENT: the VS Code extension, packed as it is published, has Clarity Agent in the side bar: the panel as a webview that loads its own script alone, a conversation with questions answered from the page, a key typed into the editor\'s own box, and nothing done in a folder that is not trusted', async () => {
  const { pathToFileURL } = await import('node:url');
  const { createRequire } = await import('node:module');
  const { pack } = await import(pathToFileURL(path.join(ROOT, 'packages/vscode-clarity/build.mjs')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-vscode-agent-')), was = process.env.CLARITY_CONFIG_DIR, wasKeys = process.env.CLARITY_KEYS;
  try {
    const bundle = await pack(path.join(dir, 'dist/extension.js'));
    for (const f of ['agent-panel.js', 'agent-panel.css']) assert(fs.statSync(path.join(dir, 'dist', f)).size > 2000, f + ' is packed beside it');
    const panel = fs.readFileSync(path.join(dir, 'dist/agent-panel.js'), 'utf8');
    assert(panel.includes('acquireVsCodeApi') && !/\beval\(|new Function\(/.test(panel) && panel.length < 60 * 1024, `the panel is one script of ${(panel.length / 1024).toFixed(0)} KB that needs no eval`);
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/vscode-clarity/package.json'), 'utf8'));
    assertEqual(manifest.contributes.views['clarity-agent'][0].id + ' ' + manifest.contributes.views['clarity-agent'][0].type, 'clarity.agent webview');
    assert(fs.existsSync(path.join(ROOT, 'packages/vscode-clarity', manifest.contributes.viewsContainers.activitybar[0].icon)), 'its icon is there');
    const project = path.join(dir, 'project'); fs.mkdirSync(project, { recursive: true });
    fs.writeFileSync(path.join(project, 'package.json'), '{ "name": "app" }'); fs.writeFileSync(path.join(project, 'notes.txt'), 'hello\n');
    // the key this test gives goes into a file of the test's own, never into the keychain of the person whose machine runs it
    process.env.CLARITY_CONFIG_DIR = path.join(dir, 'config'); process.env.CLARITY_KEYS = 'file';
    const require = createRequire(import.meta.url), { create } = require('./vscode-stub.cjs');
    const { vscode, state } = create({ folder: project, settings: { 'clarity.agent.mode': 'ask' } });
    fs.mkdirSync(path.join(dir, 'dist/node_modules/vscode'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'dist/node_modules/vscode/index.js'), 'module.exports = globalThis.__vscodeStandIn;');
    globalThis.__vscodeStandIn = vscode;
    const extension = createRequire(bundle)(bundle);
    extension.activate({ subscriptions: [], extensionUri: vscode.Uri.file(dir) });
    for (const c of ['clarity.agent.new', 'clarity.agent.stop', 'clarity.agent.pickModel', 'clarity.agent.setKey']) assert(state.commands[c] && manifest.contributes.commands.some((m) => m.command === c), c + ' is a command, and declared');
    assert(state.views['clarity.agent'], 'the view is provided');
    // the webview: scripts on, its own folder alone, a policy that lets in this script and nothing typed into the page
    const posted = [], hear = [];
    const view = { webview: { cspSource: 'vscode-webview://x', options: null, html: '', asWebviewUri: (u) => 'vscode-webview://x' + u.fsPath, postMessage: (m) => { posted.push(m); return true; }, onDidReceiveMessage: (fn) => { hear.push(fn); return { dispose() {} }; } }, onDidDispose: () => ({ dispose() {} }) };
    state.views['clarity.agent'].provider.resolveWebviewView(view);
    const nonce = /script-src 'nonce-([^']+)'/.exec(view.webview.html)?.[1];
    assert(nonce && view.webview.html.includes(`<script nonce="${nonce}"`) && /default-src 'none'/.test(view.webview.html) && !/unsafe-inline|unsafe-eval/.test(view.webview.html), 'a strict policy, the script let in by a nonce made for this view');
    assert(view.webview.html.includes(path.join(dir, 'dist/agent-panel.js')) && view.webview.options.enableScripts && view.webview.options.localResourceRoots[0].fsPath === path.join(dir, 'dist'), 'it loads the packed panel, and can read that folder alone');
    const say = async (m) => { for (const fn of hear) fn(m); await new Promise((r) => setTimeout(r, 30)); };
    const until = async (test) => { const t0 = Date.now(); while (!test()) { if (Date.now() - t0 > 4000) throw new Error('waited too long: ' + JSON.stringify(posted.slice(-3))); await new Promise((r) => setTimeout(r, 10)); } };
    // a stand-in for the agent: it asks before it writes, then says what it did
    extension.setAgentFactory(async ({ root, mode, model, ask, on, checkpoints }) => ({ model: model ?? 'test:m', messages: [], ledger: { today: () => 0, thisMonth: () => 0 }, close: async () => {},
      async run(prompt) {
        on({ type: 'text', text: `Working on: ${prompt} (${mode}, in ${path.basename(root)})` });
        const yes = await ask({ tool: 'write_file', summary: 'write notes.txt', risk: 'write' });
        if (yes) { const step = checkpoints.begin('write notes.txt'), file = path.join(root, 'notes.txt'); step.touch(file); fs.writeFileSync(file, 'changed\n'); on({ type: 'tool', call: { id: 't1', name: 'write_file' }, summary: 'write notes.txt' }); on({ type: 'result', call: { id: 't1' }, result: { text: 'ok' }, checkpoint: step.end() }); }
        on({ type: 'text', text: yes ? 'Written.' : 'Left alone.' }); return { steps: 2, usage: { input: 10, output: 5 }, total: { input: 10, output: 5 } };
      } }));
    await say({ type: 'hello' });
    await until(() => posted.some((m) => m.type === 'state'));
    assertEqual(posted.find((m) => m.type === 'state').name + ' ' + posted.find((m) => m.type === 'state').problem, 'project null');
    await say({ type: 'send', text: 'make a plan' });
    await until(() => posted.some((m) => m.type === 'item' && m.item.kind === 'ask'));
    assert(posted.some((m) => m.type === 'item' && m.item.text === 'Working on: make a plan (ask, in project)'), 'the task went to the agent, with the mode the settings give');
    await say({ type: 'answer', id: posted.find((m) => m.type === 'item' && m.item.kind === 'ask').item.id, value: true });
    await until(() => posted.some((m) => m.type === 'item' && m.item.kind === 'done'));
    assert(posted.some((m) => m.type === 'item' && m.item.text === 'Written.'), 'answered from the page: allowed');
    // the change opens in the editor's own diff view: what the file held before the step, beside the file
    const changed = posted.filter((m) => m.type === 'item' && m.item.kind === 'tool').at(-1).item;
    assertEqual(changed.changes[0].path + ' ' + changed.checkpoint, 'notes.txt 1');
    await say({ type: 'open-diff', checkpoint: changed.checkpoint, path: 'notes.txt' });
    await until(() => state.ran.includes('vscode.diff'));
    const [left, right] = state.ranWith;
    assertEqual(left.scheme + ' ' + right.fsPath, 'clarity-agent-before ' + path.join(project, 'notes.txt'));
    assertEqual(await state.contents['clarity-agent-before'].provideTextDocumentContent(left), 'hello\n', 'the left side is the file as it was');
    await say({ type: 'open-diff', checkpoint: changed.checkpoint, path: '../../etc/passwd' }); await say({ type: 'open-diff', checkpoint: 99, path: 'notes.txt' });
    assertEqual(state.ran.filter((c) => c === 'vscode.diff').length, 1, 'a file that step did not change is not opened, whatever the page names');
    // undone from the page
    await say({ type: 'undo', id: changed.checkpoint });
    assertEqual(fs.readFileSync(path.join(project, 'notes.txt'), 'utf8'), 'hello\n');
    // a key: the provider picked from a list, the key typed into a box that hides it, kept by the key store, never sent to the page
    state.picks.push('deepseek'); state.inputs.push((o) => { assert(o.password === true, 'the box hides what is typed'); return '  sk-test-9876  '; });
    await say({ type: 'give-key' });
    await until(() => state.messages.some((m) => /the key for deepseek is kept/.test(m)));
    assertEqual(JSON.parse(fs.readFileSync(path.join(dir, 'config/keys.json'), 'utf8')).deepseek, 'sk-test-9876');
    assert(!JSON.stringify(posted).includes('sk-test-9876') && (process.platform === 'win32' || (fs.statSync(path.join(dir, 'config/keys.json')).mode & 0o077) === 0), 'not told to the page, and the file is the person\'s alone (on Windows a file has no such bits: it lies in the person\'s own folder)');
    // a model: the provider with a key is offered with its usual model
    state.picks.push((items) => { assert(items.some((i) => i.startsWith('deepseek')) && items.at(-1) === 'Another model…', 'the list: ' + items.join()); return items.find((i) => i.startsWith('deepseek')); });
    if (!/^deepseek:.+/.test(state.asked.at(-1)?.pick?.[0] ?? '')) state.inputs.push('deepseek:deepseek-chat');
    await say({ type: 'pick-model' });
    await until(() => posted.some((m) => m.type === 'status' && /^deepseek:/.test(m.model ?? '')));
    // a folder that is not trusted: the page is told why, and no agent is made
    state.trusted = false; let made = 0; extension.setAgentFactory(async () => { made++; throw new Error('must not be made'); });
    posted.length = 0;
    await say({ type: 'send', text: 'delete everything' });
    await until(() => posted.some((m) => m.type === 'state'));
    assert(/not trusted/.test(posted.at(-1).problem) && made === 0, 'not trusted: nothing is done: ' + posted.at(-1).problem);
    await extension.deactivate();
  } finally {
    delete globalThis.__vscodeStandIn; { if (was === undefined) delete process.env.CLARITY_CONFIG_DIR; else process.env.CLARITY_CONFIG_DIR = was; if (wasKeys === undefined) delete process.env.CLARITY_KEYS; else process.env.CLARITY_KEYS = wasKeys; }
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
