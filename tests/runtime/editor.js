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
