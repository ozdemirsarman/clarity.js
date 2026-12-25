// A Clarity component's script, lifted out as a function of plain JavaScript that js2gd can carry.
// A .clarity file is not plain JavaScript: around the component's own lines it has `state` declarations, the blocks
// onMount{…}, onCleanup{…} and render{…}, and `ai:` lines. Here the component becomes a function of its props that
// returns what a host calls: mount(), cleanup(), props() to hand it a prop again (as the page does when the value given
// to it changes: `settings` here), and from render{} what the scene hands back (onCreated) and the
// objects it puts in the scene (<Primitive object={…}>). `state x=…` becomes `let x=…`; the `ai:` lines are left out
// (there is no agent in a Godot game). A picture or a sound imported as a module becomes its file's name.
//   computed x=…   becomes a function x() that works the value out when it is asked for, and every use of the name
//                  a call of it: Clarity's own computed is worked out when read and kept until what it read changes,
//                  which gives the same value as long as the expression only reads
//   effect{…}      becomes a function effect_N() that runs once when the component is made (after its markup, before
//                  onMount, as Clarity runs it) and again each time the component is handed its props: an effect that
//                  reads what the component is given runs again when that changes. One that reads the component's own
//                  `state` would also have to run when the component changes it itself: refused until that is learnt
//   action x(…){…} becomes a function x(…): it is one in Clarity too; what makes it an action is that an agent may call it
//   style{…}       is left out: the browser measured the page with it
//   node tools/component-of.mjs <Component.clarity> <out.js> [--page <bindings.json>]
//
// --page: the component is a page, and its markup is carried too, not as markup (the exporter measured the page in
// the browser and made it of Godot's nodes) but as what the markup DOES, read with Clarity's own parser:
//   bindings   every value in the markup that is worked out ({…}): the words of an element, an attribute (class,
//              style, disabled, aria-label, lang, data-…), and whether the parts inside a <when> are there. Each
//              becomes a function of the component (bind_N) that returns the value, so js2gd carries the expressions
//              as it carries the rest of the script; the page's runtime calls them after anything has happened.
//   events     every on:event={…}, as a function of the event (on_N)
//   children   a component used in the markup (<World settings={settings} …/>): what it is handed (child_N), and
//              the order its own file names its props in
//   rows       an element inside <list items={…} as="x">: there is one of it for every item, all with one part name.
//              A binding on it is worked out for every item at once: bind_N() gives back a list, one value a row
//              (`rows` in the table), in the items' order. An on:event on it is a function of the event and of which
//              row it was (on_N(e, row)), with the row's own names standing for that row's; how many rows there are
//              is a function too (count_N), for the play, which clicks every one
//   input      an <input> that tells of its value (on:input, on:change): its kind and its ends as written
//              (`input` on the part), for the play, which sets it to values between them
// Every part is called by its part name, its place in the markup (src/part-names.js of Clarity), which an export
// build also writes on the page's elements: so a binding here, a part the browser measured and a node in Godot are
// the same part. The table goes to <bindings.json>.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const acorn = createRequire((process.env.CLARITY_REPO || '/home/claude/clarity-dev') + '/')('acorn');
const args = process.argv.slice(2);
const flag = (f) => { const i = args.indexOf(f); return i >= 0 ? args.splice(i, 2)[1] : null; };
const pageOut = flag('--page');
// --source <file>: the component's text is read from there (a page read through to the component it hands on to,
// src/wrapper.js); it still stands where <Component.clarity> is, and is called by that name
const sourceText = flag('--source');
const [input, output] = args;
const src = fs.readFileSync(sourceText ?? input, 'utf8');
const fail = (why) => { console.log(`component-of: ${input.split('/').pop()}: ${why}`); process.exit(2); };

// where the brace that opens at `open` closes, minding strings, template literals and comments
function close(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'" || c === '`') { const q = c; for (i++; i < text.length && text[i] !== q; i++) if (text[i] === '\\') i++; continue; }
    if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (c === '/' && text[i + 1] === '*') { i = text.indexOf('*/', i + 2) + 1; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i;
  }
  fail('a brace is not closed');
}

const head = /component\s+(\w+)\s*\(([^)]*)\)\s*\{/.exec(src);
if (!head) fail('no `component Name(props){` found');
const [, name, props] = head;
const open = head.index + head[0].length - 1, end = close(src, open);
let body = src.slice(open + 1, end);

// the blocks the language adds, taken out at the component's own level
const blocks = {};
for (const word of ['onMount', 'onCleanup', 'render', 'effect', 'style']) {
  const re = new RegExp(`(^|[\\s;}])${word}\\s*\\{`, 'g');
  let m;
  while ((m = re.exec(body))) {
    const at = m.index + m[0].length - 1, to = close(body, at);
    (blocks[word] ??= []).push(body.slice(at + 1, to));
    body = body.slice(0, m.index + m[1].length) + body.slice(to + 1);
    re.lastIndex = m.index;
  }
}
if (/(^|[\s;}])effect\s+on\s*\(/.test(body)) fail('effect on(…){} is not carried yet');
// `computed x=…`: a function that works it out when asked; the uses of the name become calls further down
// (the expression may run over several lines: where it ends is read as JavaScript reads it; one written in brackets,
// computed picture=({a,b}), ends with its bracket)
const computeds = [];
for (let m, re = /^([ \t]*)computed\s+([A-Za-z_$][\w$]*)\s*(?::[^=\n]+)?=(?!=)/gm; (m = re.exec(body));) {
  let e; try { e = acorn.parseExpressionAt(body, m.index + m[0].length, { ecmaVersion: 'latest', preserveParens: true }); } catch (err) { fail(`computed ${m[2]}: its expression does not read as JavaScript (${err.message})`); }
  const made = `${m[1]}function ${m[2]}(){return (${body.slice(e.start, e.end)})}`;
  body = body.slice(0, m.index) + made + body.slice(e.end);
  computeds.push(m[2]); re.lastIndex = m.index + made.length;
}
const ACTION = /^(\s*)action\s+(async\s+)?(?=[A-Za-z_$][\w$]*\s*\()/;
const lines = body.split('\n').filter((l) => !/^\s*ai:/.test(l)).map((l) => l.replace(/^(\s*)state\s+/, '$1let ').replace(ACTION, '$1$2function '));
if (lines.some((l) => /^\s*computed\s/.test(l))) fail('a `computed` that is not `computed name=expression` on one line is not carried yet');
const effects = (blocks.effect ?? []).map((code, i) => ({ fn: `effect_${i}`, code }));
const markup = (blocks.render ?? []).join('\n');
const created = /onCreated=\{(\w+)\}/.exec(markup)?.[1];
// what it puts in the scene: a name (root) or a thing of a name's (stage.root)
const objects = [...markup.matchAll(/<Primitive\s+object=\{\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\}/g)].map((m) => m[1]);
// the imports the script needs: not the components and styles (the exporter carried those as data); a picture or a
// sound is its file's name
const ASSET = /\.(webp|png|jpe?g|gif|svg|avif|mp3|ogg|wav|m4a)['"]/;
const imports = src.slice(0, head.index).split('\n').filter((l) => /^\s*import\s/.test(l) && !/\.(clarity|css)['"]/.test(l))
  .map((l) => { const a = /^\s*import\s+(\w+)\s+from\s+['"]([^'"]+)['"]/.exec(l); return a && ASSET.test(l) ? `const ${a[1]}=${JSON.stringify(path.basename(a[2]))}` : l; });
const names = props.split(',').map((p) => p.trim()).filter(Boolean);
const returned = ['mount', 'cleanup', 'props', ...(created ? [`created:${created}`] : []), ...(objects.length ? [`scene:${objects[0]}`] : [])];

// ─── the markup as what it does (--page) ─────────────────────────────────────
const extra = [];
let table = null;
if (pageOut) {
  const CLARITY = process.env.CLARITY_REPO || '/home/claude/clarity-dev';
  const { Parser } = await import(pathToFileURL(CLARITY + '/src/parser.js').href);
  const { nameParts, TRANSPARENT_TAGS } = await import(pathToFileURL(CLARITY + '/src/part-names.js').href);
  const ast = new Parser(null, src, {}).parse();
  const comp = ast.components.find((c) => c.name === name);
  const render = comp.body.find((n) => n.type === 'RenderBlock');
  if (!render) fail('--page: the component has no render{}');
  nameParts(render.root);
  const text = (n) => src.slice(n.start, n.end);
  table = { format: 'clarity-page-bindings', version: 1, component: name, from: input.split('/').slice(-2).join('/'), parts: {}, bindings: [], events: [], children: [] };
  let nb = 0, ne = 0, nc = 0, nl = 0;
  // a binding on a row of a <list>: worked out for every item, a list of values in the items' order
  const bind = (part, kind, extraFields, code, row = null) => {
    const fn = `bind_${nb++}`;
    extra.push(row ? ` function ${fn}(){return (${row.items}).map((${row.as},${row.index})=>(${code}))}` : ` function ${fn}(){return (${code})}`);
    table.bindings.push({ part, kind, ...extraFields, ...(row ? { rows: true } : {}), fn });
  };
  const literal = (node, name, or) => { const a = node.attrs.find((x) => x.type === 'Attr' && x.name === name); return a == null ? or : a.value?.type === 'Literal' ? String(a.value.value) : fail(`--page: <${node.tag} ${name}={…}>: a name that is worked out is not carried yet`); };
  const isComponent = (tag) => /^[A-Z]/.test(tag) || tag.includes('.');
  const classOf = (el) => el.attrs.find((a) => a.type === 'Attr' && /^:?(class|className)$/.test(a.name));
  // a <when>: whether the parts inside it are there; with <else>, the parts there when it is not
  const visit = (node, when, row = null) => {
    if (!node || node.type !== 'JSXElement') return;
    if (node.tag === 'list') {
      // <list items={…} as="x" index="i">: what is inside is there once for every item
      if (row) fail('--page: a <list> inside a <list> is not carried yet');
      const items = node.attrs.find((a) => a.type === 'Attr' && ['items', 'each', 'of'].includes(a.name));
      if (!items?.value || items.value.type === 'Literal') fail('--page: <list> without items={…} is not carried yet');
      const inside = { items: text(items.value), as: literal(node, 'as', 'item'), index: literal(node, 'index', '_i') };
      for (const c of node.children ?? []) visit(c, when, inside);
      return;
    }
    if (TRANSPARENT_TAGS.has(node.tag)) {
      if (row) fail(`--page: <${node.tag}> inside a <list> is not carried yet`);
      if (node.tag === 'when') {
        const test = node.attrs.find((a) => a.type === 'Attr' && (a.name === 'test' || a.name === 'cond'));
        const cond = test ? text(test.value) : 'true';
        for (const c of node.children ?? []) {
          if (c.type === 'JSXElement' && c.tag === 'else') { for (const d of c.children ?? []) visit(d, [...when, `!(${cond})`]); continue; }
          visit(c, [...when, `(${cond})`]);
        }
        return;
      }
      if (!['fragment', ''].includes(node.tag)) fail(`--page: <${node.tag}> is not carried yet`);
      for (const c of node.children ?? []) visit(c, when);
      return;
    }
    const part = node.part;
    if (when.length) bind(part, 'when', {}, when.join('&&'));
    if (row && isComponent(node.tag)) fail(`--page: a component (<${node.tag}>) inside a <list> is not carried yet`);
    if (isComponent(node.tag)) {
      // what the component is handed, and the order its own file names its props in
      // a function written right in the markup (onGraphics={value=>…}) becomes a function of the component with a
      // name (given_N_onGraphics), as one written above the markup is: what it is handed over as does not change
      const fn = `child_${nc++}`;
      const handed = (a) => {
        let f = null; try { f = acorn.parseExpressionAt(text(a.value), 0, { ecmaVersion: 'latest' }); } catch { /* not an expression of its own */ }
        if (!f || !/^(ArrowFunctionExpression|FunctionExpression)$/.test(f.type)) return text(a.value);
        const src = text(a.value), name = `given_${nc - 1}_${a.name.replace(/\W/g, '_')}`, params = f.params.map((q) => src.slice(q.start, q.end)).join(',');
        if (f.async || f.generator) fail(`--page: ${a.name}={…} on <${node.tag}>: an async function written in the markup is not carried yet`);
        const inner = src.slice(f.body.start, f.body.end);
        // an arrow that is one assignment hands its value back in JavaScript; nothing that is handed such a function reads it
        extra.push(` function ${name}(${params})${f.body.type === 'BlockStatement' ? inner : /^(AssignmentExpression|UpdateExpression)$/.test(f.body.type) ? `{${inner}}` : `{return (${inner})}`}`);
        return name;
      };
      const given = node.attrs.filter((a) => a.type === 'Attr').map((a) => `${JSON.stringify(a.name)}:${a.value == null ? 'true' : a.value.type === 'Literal' ? JSON.stringify(a.value.value) : handed(a)}`);
      extra.push(` function ${fn}(){return {${given.join(',')}}}`);
      const imp = ast.imports.find((i) => i.names?.includes(node.tag) || i.specifiers?.some((s) => s.local === node.tag));
      let params = null;
      if (imp && /\.clarity$/.test(imp.source)) { const other = fs.readFileSync(path.join(path.dirname(input), imp.source), 'utf8'); params = /component\s+\w+\s*\(([^)]*)\)/.exec(other)?.[1].split(',').map((p) => p.trim()).filter(Boolean) ?? null; }
      table.children.push({ part, tag: node.tag, fn, params });
      return;
    }
    const cls = classOf(node);
    const href = node.attrs.find((a) => a.type === 'Attr' && a.name === 'href' && a.value?.type === 'Literal')?.value.value;
    table.parts[part] = { tag: node.tag, classes: cls?.value?.type === 'Literal' ? String(cls.value.value ?? '').split(/\s+/).filter(Boolean) : [], ...(href ? { href } : {}), ...(row ? { rows: true } : {}) };
    // an <input> that tells of its value (on:input, on:change): what kind it is and between what it runs, as written
    if (node.tag === 'input' && node.attrs.some((a) => a.type === 'EventAttr' && /^(input|change)$/.test(a.event))) {
      const said = (name) => { const a = node.attrs.find((x) => x.type === 'Attr' && x.name === name); return a?.value?.type === 'Literal' ? String(a.value.value) : null; };
      table.parts[part].input = { type: said('type') ?? 'text', min: said('min'), max: said('max'), step: said('step') };
    }
    for (const a of node.attrs) {
      if (a.type === 'EventAttr') {
        if (a.modifiers?.length) fail(`--page: on:${a.event}|${a.modifiers.join('|')}: modifiers are not carried yet`);
        const h = a.handler, fn = `on_${ne++}`;
        const call = h.type === 'ArrowFunctionExpression' || h.type === 'FunctionExpression' ? `(${text(h)})(e)` : h.type === 'Identifier' || h.type === 'MemberExpression' ? `${text(h)}?.(e)` : text(h);
        if (row) {
          // on a row of a <list>: the function is told which row it was (its place among the items), and the row's
          // own names (as="item" index="i") stand for that row's; how many rows there are is a function too (count_N)
          const uses = (name) => new RegExp(`(^|[^\\w$.])${name.replace(/\$/g, '\\$')}(?![\\w$])`).test(text(h));
          const mine = [uses(row.as) ? `${row.as}=(${row.items})[row_]` : '', uses(row.index) ? `${row.index}=row_` : ''].filter(Boolean);
          if (!row.count) { row.count = `count_${nl++}`; extra.push(` function ${row.count}(){return (${row.items}).length}`); }
          table.parts[part].count = row.count;
          extra.push(` function ${fn}(e,row_){${mine.length ? `const ${mine.join(',')};` : ''}${call}}`);
          table.events.push({ part, event: a.event, fn, rows: true });
          continue;
        }
        extra.push(` function ${fn}(e){${call}}`);
        table.events.push({ part, event: a.event, fn });
        continue;
      }
      if (a.type !== 'Attr') { if (a.type !== 'LetAttr') fail(`--page: ${a.type} on <${node.tag}> is not carried yet`); continue; }
      const attr = a.name.replace(/^:/, '');
      if (a.value == null || a.value.type === 'Literal' || attr === 'key' || attr === 'ref') continue;
      bind(part, 'attr', { name: attr }, text(a.value), row);
    }
    // the element's words: each run of words has its place among them (the k-th that is not only spaces)
    let slot = 0;
    for (const c of node.children ?? []) {
      if (c.type === 'JSXText') { if (c.value.trim()) slot++; continue; }
      if (c.type === 'JSXExpr') { bind(part, 'text', { slot }, text(c.expr), row); slot++; continue; }
      visit(c, when, row);
    }
  };
  visit(render.root, []);
  returned.push(...extra.map((l) => /function (\w+)/.exec(l)[1]).filter((f) => !f.startsWith('given_')));
}

const walk = (n, f, up = null) => { if (!n || typeof n.type !== 'string') return; f(n, up); for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) for (const c of v) walk(c, f, n); else if (v && typeof v.type === 'string') walk(v, f, n); } };
let lifted = `// ${name} of ${input.split('/').slice(-2).join('/')}: the component's script as a function of its props (component-of.mjs)
${imports.join('\n')}
export function ${name}(${props}){
${lines.join('\n').trim()}
 function mount(){${(blocks.onMount ?? []).join(';')}}
 function cleanup(){${(blocks.onCleanup ?? []).join(';')}}
${effects.map((e) => ` function ${e.fn}(){${e.code}}\n`).join('')} function props(given){${[...names.map((n) => `if(given.${n}!==undefined)${n}=given.${n}`), ...effects.map((e) => `${e.fn}()`)].join(';')}}
${extra.join('\n')}${extra.length ? '\n' : ''}${effects.map((e) => ` ${e.fn}()\n`).join('')} return {${returned.join(',')}}
}
`;
// every use of a computed's name is a call of its function
if (computeds.length) {
  let prog;
  try { prog = acorn.parse(lifted, { ecmaVersion: 'latest', sourceType: 'module' }); } catch (e) { fail(`the script with its computed values as functions does not read as JavaScript (${e.message})`); }
  const at = [];
  walk(prog, (n, up) => {
    if (n.type !== 'Identifier' || !computeds.includes(n.name)) return;
    if (up.type === 'FunctionDeclaration' && up.id === n) return;
    if (up.type === 'MemberExpression' && up.property === n && !up.computed) return;
    if (up.type === 'Property' && up.shorthand) fail(`{${n.name}}: a computed handed over by its bare name in an object is not carried yet`);
    if (up.type === 'Property' && up.key === n && !up.computed) return;
    if ((up.type === 'VariableDeclarator' && up.id === n) || (/Function/.test(up.type) && up.params.includes(n))) fail(`a name of the script's own called ${n.name} hides the computed of that name: not carried yet`);
    at.push(n.end);
  });
  for (const i of at.sort((a, b) => b - a)) lifted = lifted.slice(0, i) + '()' + lifted.slice(i);
}
fs.writeFileSync(output, lifted);
// What each binding (and each component in the markup) reads of the component's state: Clarity's signals track
// it as the page runs, and a binding is worked out again only when a state it read has changed. clarity_page.gd keeps
// the same rule from this table instead of working all of them out every frame. Read here from the lifted script:
// the state's names it uses, and those of the component's functions it calls, to the end of the chain (a name used
// for something else only makes a binding run more often, never less). A function handed over as a value in an object
// ({onLoad: loaded}) is not called by working the binding out, so what it reads does not count.
if (table || effects.length) {
  const own = [...body.matchAll(/^\s*state\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  const states = new Set(own.concat(names));
  const prog = acorn.parse(fs.readFileSync(output, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
  const fnOf = prog.body.find((n) => n.type === 'ExportNamedDeclaration' && n.declaration?.id?.name === name).declaration;
  const fns = new Map();
  for (const st of fnOf.body.body) {
    if (st.type === 'FunctionDeclaration') fns.set(st.id.name, st);
    if (st.type === 'VariableDeclaration') for (const d of st.declarations) if (d.id.type === 'Identifier' && /Function/.test(d.init?.type ?? '')) fns.set(d.id.name, d.init);
  }
  const reads = new Map(), calls = new Map();
  for (const [fn, node] of fns) {
    const r = new Set(), c = new Set();
    walk(node, (n, up) => { if (n.type !== 'Identifier') return; if (states.has(n.name)) r.add(n.name); else if (fns.has(n.name) && n.name !== fn && !(up?.type === 'Property' && up.value === n)) c.add(n.name); });
    reads.set(fn, r); calls.set(fn, c);
  }
  for (let grew = true; grew;) { grew = false; for (const [fn, c] of calls) for (const g of c) for (const s of reads.get(g)) if (!reads.get(fn).has(s)) { reads.get(fn).add(s); grew = true; } }
  for (const e of effects) { const mine = [...reads.get(e.fn)].filter((s) => own.includes(s)); if (mine.length) fail(`effect{} reads the component's own state (${mine.join(', ')}): it would have to run again when the component changes that itself, which is not carried yet`); }
  if (table) {
    table.state = [...states];
    for (const b of [...table.bindings, ...table.children]) b.reads = [...reads.get(b.fn)].sort();
    fs.writeFileSync(pageOut, JSON.stringify(table, null, 1));
  }
}
console.log(`component-of: ${name}(${props}) → ${output.split('/').pop()}: mount, cleanup${effects.length ? `, ${effects.length} effect${effects.length === 1 ? '' : 's'}` : ''}${computeds.length ? `, ${computeds.length} computed` : ''}${created ? ', created (onCreated)' : ''}${objects.length ? ', scene (the object it draws)' : ''}${table ? `; the page: ${table.bindings.length} bindings, ${table.events.length} events, ${table.children.length} component${table.children.length === 1 ? '' : 's'} in it, ${Object.keys(table.parts).length} parts → ${pageOut.split('/').pop()}` : ''}`);
