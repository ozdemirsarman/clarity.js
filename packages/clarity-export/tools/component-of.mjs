// A Clarity component's script, lifted out as a function of plain JavaScript that js2gd can carry.
// A .clarity file is not plain JavaScript: around the component's own lines it has `state` declarations, the blocks
// onMount{…}, onCleanup{…} and render{…}, and `ai:` lines. Here the component becomes a function of its props that
// returns what a host calls: mount(), cleanup(), props() to hand it a prop again (as the page does when the value given
// to it changes: `settings` here), and from render{} what the scene hands back (onCreated) and the
// objects it puts in the scene (<Primitive object={…}>). `state x=…` becomes `let x=…`; the `ai:` lines are left out
// (there is no agent in a Godot game). A picture or a sound imported as a module becomes its file's name.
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
// Every part is called by its part name, its place in the markup (src/part-names.js of Clarity), which an export
// build also writes on the page's elements: so a binding here, a part the browser measured and a node in Godot are
// the same part. The table goes to <bindings.json>.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const args = process.argv.slice(2);
const flag = (f) => { const i = args.indexOf(f); return i >= 0 ? args.splice(i, 2)[1] : null; };
const pageOut = flag('--page');
const [input, output] = args;
const src = fs.readFileSync(input, 'utf8');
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
for (const word of ['onMount', 'onCleanup', 'render', 'effect']) {
  const re = new RegExp(`(^|[\\s;}])${word}\\s*\\{`, 'g');
  let m;
  while ((m = re.exec(body))) {
    const at = m.index + m[0].length - 1, to = close(body, at);
    (blocks[word] ??= []).push(body.slice(at + 1, to));
    body = body.slice(0, m.index + m[1].length) + body.slice(to + 1);
    re.lastIndex = m.index;
  }
}
if (blocks.effect) fail('effect{} is not carried yet');
const lines = body.split('\n').filter((l) => !/^\s*ai:/.test(l)).map((l) => l.replace(/^(\s*)state\s+/, '$1let '));
const markup = (blocks.render ?? []).join('\n');
const created = /onCreated=\{(\w+)\}/.exec(markup)?.[1];
const objects = [...markup.matchAll(/<Primitive\s+object=\{(\w+)\}/g)].map((m) => m[1]);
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
  let nb = 0, ne = 0, nc = 0;
  const bind = (part, kind, extraFields, code) => { const fn = `bind_${nb++}`; extra.push(` function ${fn}(){return (${code})}`); table.bindings.push({ part, kind, ...extraFields, fn }); };
  const isComponent = (tag) => /^[A-Z]/.test(tag) || tag.includes('.');
  const classOf = (el) => el.attrs.find((a) => a.type === 'Attr' && /^:?(class|className)$/.test(a.name));
  // a <when>: whether the parts inside it are there; with <else>, the parts there when it is not
  const visit = (node, when) => {
    if (!node || node.type !== 'JSXElement') return;
    if (node.tag === 'list') fail('--page: <list> is not carried yet');
    if (TRANSPARENT_TAGS.has(node.tag)) {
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
    if (isComponent(node.tag)) {
      // what the component is handed, and the order its own file names its props in
      const given = node.attrs.filter((a) => a.type === 'Attr').map((a) => `${JSON.stringify(a.name)}:${a.value == null ? 'true' : a.value.type === 'Literal' ? JSON.stringify(a.value.value) : text(a.value)}`);
      const fn = `child_${nc++}`;
      extra.push(` function ${fn}(){return {${given.join(',')}}}`);
      const imp = ast.imports.find((i) => i.names?.includes(node.tag) || i.specifiers?.some((s) => s.local === node.tag));
      let params = null;
      if (imp && /\.clarity$/.test(imp.source)) { const other = fs.readFileSync(path.join(path.dirname(input), imp.source), 'utf8'); params = /component\s+\w+\s*\(([^)]*)\)/.exec(other)?.[1].split(',').map((p) => p.trim()).filter(Boolean) ?? null; }
      table.children.push({ part, tag: node.tag, fn, params });
      return;
    }
    const cls = classOf(node);
    const href = node.attrs.find((a) => a.type === 'Attr' && a.name === 'href' && a.value?.type === 'Literal')?.value.value;
    table.parts[part] = { tag: node.tag, classes: cls?.value?.type === 'Literal' ? String(cls.value.value ?? '').split(/\s+/).filter(Boolean) : [], ...(href ? { href } : {}) };
    for (const a of node.attrs) {
      if (a.type === 'EventAttr') {
        if (a.modifiers?.length) fail(`--page: on:${a.event}|${a.modifiers.join('|')}: modifiers are not carried yet`);
        const h = a.handler, fn = `on_${ne++}`;
        const call = h.type === 'ArrowFunctionExpression' || h.type === 'FunctionExpression' ? `(${text(h)})(e)` : h.type === 'Identifier' || h.type === 'MemberExpression' ? `${text(h)}?.(e)` : text(h);
        extra.push(` function ${fn}(e){${call}}`);
        table.events.push({ part, event: a.event, fn });
        continue;
      }
      if (a.type !== 'Attr') { if (a.type !== 'LetAttr') fail(`--page: ${a.type} on <${node.tag}> is not carried yet`); continue; }
      const attr = a.name.replace(/^:/, '');
      if (a.value == null || a.value.type === 'Literal' || attr === 'key' || attr === 'ref') continue;
      bind(part, 'attr', { name: attr }, text(a.value));
    }
    // the element's words: each run of words has its place among them (the k-th that is not only spaces)
    let slot = 0;
    for (const c of node.children ?? []) {
      if (c.type === 'JSXText') { if (c.value.trim()) slot++; continue; }
      if (c.type === 'JSXExpr') { bind(part, 'text', { slot }, text(c.expr)); slot++; continue; }
      visit(c, when);
    }
  };
  visit(render.root, []);
  returned.push(...extra.map((l) => /function (\w+)/.exec(l)[1]));
}

fs.writeFileSync(output, `// ${name} of ${input.split('/').slice(-2).join('/')}: the component's script as a function of its props (component-of.mjs)
${imports.join('\n')}
export function ${name}(${props}){
${lines.join('\n').trim()}
 function mount(){${(blocks.onMount ?? []).join(';')}}
 function cleanup(){${(blocks.onCleanup ?? []).join(';')}}
 function props(given){${names.map((n) => `if(given.${n}!==undefined)${n}=given.${n}`).join(';')}}
${extra.join('\n')}${extra.length ? '\n' : ''} return {${returned.join(',')}}
}
`);
// What each binding (and each component in the markup) reads of the component's state: Clarity's signals track
// it as the page runs, and a binding is worked out again only when a state it read has changed. clarity_page.gd keeps
// the same rule from this table instead of working all of them out every frame. Read here from the lifted script:
// the state's names it uses, and those of the component's functions it calls, to the end of the chain (a name used
// for something else only makes a binding run more often, never less). A function handed over as a value in an object
// ({onLoad: loaded}) is not called by working the binding out, so what it reads does not count.
if (table) {
  const acorn = (await import('node:module')).createRequire((process.env.CLARITY_REPO || '/home/claude/clarity-dev') + '/')('acorn');
  const states = new Set([...body.matchAll(/^\s*state\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]).concat(names));
  const prog = acorn.parse(fs.readFileSync(output, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
  const fnOf = prog.body.find((n) => n.type === 'ExportNamedDeclaration' && n.declaration?.id?.name === name).declaration;
  const fns = new Map();
  for (const st of fnOf.body.body) {
    if (st.type === 'FunctionDeclaration') fns.set(st.id.name, st);
    if (st.type === 'VariableDeclaration') for (const d of st.declarations) if (d.id.type === 'Identifier' && /Function/.test(d.init?.type ?? '')) fns.set(d.id.name, d.init);
  }
  const walk = (n, f, up = null) => { if (!n || typeof n.type !== 'string') return; f(n, up); for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) for (const c of v) walk(c, f, n); else if (v && typeof v.type === 'string') walk(v, f, n); } };
  const reads = new Map(), calls = new Map();
  for (const [fn, node] of fns) {
    const r = new Set(), c = new Set();
    walk(node, (n, up) => { if (n.type !== 'Identifier') return; if (states.has(n.name)) r.add(n.name); else if (fns.has(n.name) && n.name !== fn && !(up?.type === 'Property' && up.value === n)) c.add(n.name); });
    reads.set(fn, r); calls.set(fn, c);
  }
  for (let grew = true; grew;) { grew = false; for (const [fn, c] of calls) for (const g of c) for (const s of reads.get(g)) if (!reads.get(fn).has(s)) { reads.get(fn).add(s); grew = true; } }
  table.state = [...states];
  for (const b of [...table.bindings, ...table.children]) b.reads = [...reads.get(b.fn)].sort();
  fs.writeFileSync(pageOut, JSON.stringify(table, null, 1));
}
console.log(`component-of: ${name}(${props}) → ${output.split('/').pop()}: mount, cleanup${created ? ', created (onCreated)' : ''}${objects.length ? ', scene (the object it draws)' : ''}${table ? `; the page: ${table.bindings.length} bindings, ${table.events.length} events, ${table.children.length} component${table.children.length === 1 ? '' : 's'} in it, ${Object.keys(table.parts).length} parts → ${pageOut.split('/').pop()}` : ''}`);
