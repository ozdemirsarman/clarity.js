/**
 * A page that only hands on (stage 5 of `clarity export godot`). Some scenes' pages draw nothing themselves: the
 * page works out a few things and draws one component with them,
 *     component Experience(){ const design=works.find(w=>w.id==='boreal'); render{<Viewer design={design} factory={createStage}/>} }
 * and the markup, the state, the keys and the component that holds the <Scene> are all in that component (eight
 * scenes of the site share one Viewer this way). The tools carry a page whose own markup holds the scene's component;
 * so such a page is read as the component it draws, given what the page gives it: the component's script and markup
 * in the page's place, each thing it is handed a name of the page's (`const factory=(createStage)`), its imports
 * found from where the page is. Clarity names a component's parts from the component's own root, so the parts of
 * the page read this way are the parts the browser stamps on the real one.
 *
 * Only a page that hands on and nothing else is read through: plain lines and one component in its render{}, no
 * state, no onMount, onCleanup or effect of its own (what it hands on would then change, and the component would
 * have to be handed it again). A page with markup of its own around a component that has markup too is not this.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

/** Where the brace that opens at `open` closes, minding strings, template literals and comments (-1: it does not). */
function close(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'" || c === '`') { const q = c; for (i++; i < text.length && text[i] !== q; i++) if (text[i] === '\\') i++; continue; }
    if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (c === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); if (e < 0) return -1; i = e + 1; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i;
  }
  return -1;
}

/** A .clarity file with one component in it: what stands before it, its name, what it is handed, its lines, its blocks. */
function componentOf(text) {
  const head = /\bcomponent\s+(\w+)\s*\(([^)]*)\)\s*\{/.exec(text);
  if (!head) return null;
  const open = head.index + head[0].length - 1, end = close(text, open);
  if (end < 0 || text.slice(end + 1).trim() !== '' || /\bcomponent\s+\w+\s*\(/.test(text.slice(0, head.index))) return null;
  let body = text.slice(open + 1, end);
  const whole = body, blocks = {};
  for (const word of ['onMount', 'onCleanup', 'render', 'effect', 'style']) {
    const re = new RegExp(`(^|[\\s;}])${word}\\s*\\{`, 'g');
    let m;
    while ((m = re.exec(body))) {
      const at = m.index + m[0].length - 1, to = close(body, at);
      if (to < 0) return null;
      (blocks[word] ??= []).push(body.slice(at + 1, to));
      body = body.slice(0, m.index + m[1].length) + body.slice(to + 1);
      re.lastIndex = m.index;
    }
  }
  return { before: text.slice(0, head.index), name: head[1], params: head[2].split(',').map((p) => p.trim()).filter(Boolean), whole, lines: body, blocks };
}

/** The one component a render{} draws, if it draws that and nothing else: its tag and what it is handed. */
function oneComponent(markup) {
  const t = markup.trim(), m = /^<([A-Z][\w$]*)/.exec(t);
  if (!m) return null;
  const attrs = [];
  let i = m[0].length;
  for (;;) {
    while (/\s/.test(t[i] ?? '')) i++;
    if (t.startsWith('/>', i)) { i += 2; break; }
    if (t[i] === '>') { if (t.slice(i + 1).trim() !== `</${m[1]}>`) return null; i = t.length; break; }
    const name = /^[A-Za-z_$][\w$]*/.exec(t.slice(i));
    if (!name) return null;                                  // {...spread}, on:event, a name that is not a plain one
    i += name[0].length;
    let j = i; while (/\s/.test(t[j] ?? '')) j++;
    if (t[j] !== '=') { if (!/[\s/>]/.test(t[i] ?? '')) return null; attrs.push({ name: name[0], kind: 'true' }); continue; }
    j++; while (/\s/.test(t[j] ?? '')) j++;
    if (t[j] === '"' || t[j] === "'") { const e = t.indexOf(t[j], j + 1); if (e < 0) return null; attrs.push({ name: name[0], kind: 'literal', value: t.slice(j + 1, e) }); i = e + 1; continue; }
    if (t[j] === '{') { const e = close(t, j); if (e < 0) return null; attrs.push({ name: name[0], kind: 'expr', value: t.slice(j + 1, e).trim() }); i = e + 1; continue; }
    return null;
  }
  return t.slice(i).trim() === '' ? { tag: m[1], attrs } : null;
}

const rebase = (source, fromDir, toDir) => {
  if (!/^\.\.?\//.test(source)) return source;
  const r = path.relative(toDir, path.resolve(fromDir, source)).split(path.sep).join('/');
  return r.startsWith('.') ? r : './' + r;
};
const said = (s) => (s.type === 'ImportDefaultSpecifier' ? s.local.name : s.type === 'ImportNamespaceSpecifier' ? `* as ${s.local.name}` : s.imported.name === s.local.name ? s.local.name : `${s.imported.name} as ${s.local.name}`);
const importText = (specs, source) => {
  const first = specs.filter((s) => s.type !== 'ImportSpecifier').map(said), named = specs.filter((s) => s.type === 'ImportSpecifier').map(said);
  return `import ${[...first, ...(named.length ? [`{${named.join(',')}}`] : [])].join(',')} from ${JSON.stringify(source)}`;
};
const declared = (pattern, into) => {
  if (!pattern) return;
  if (pattern.type === 'Identifier') into.add(pattern.name);
  else if (pattern.type === 'ObjectPattern') for (const p of pattern.properties) declared(p.type === 'RestElement' ? p.argument : p.value, into);
  else if (pattern.type === 'ArrayPattern') for (const e of pattern.elements) declared(e, into);
  else if (pattern.type === 'AssignmentPattern') declared(pattern.left, into);
  else if (pattern.type === 'RestElement') declared(pattern.argument, into);
};
const namesOf = (program, into = new Set()) => {
  for (const n of program.body) {
    const d = n.type === 'ExportNamedDeclaration' ? n.declaration : n;
    if (d?.type === 'VariableDeclaration') for (const v of d.declarations) declared(v.id, into);
    else if (d?.type === 'FunctionDeclaration' || d?.type === 'ClassDeclaration') into.add(d.id.name);
  }
  return into;
};

/**
 * The page in `file` read through to the component it hands on to, as many times as it takes (a page that hands on
 * to one that hands on). Returns null for a page with markup of its own; { text, through: [{ tag, file, given }] }
 * for one read through (`text`: a .clarity text that stands in the page's place); { why } for a page that only hands
 * on but cannot be read through yet.
 */
export function readThrough(file, { repo, read = (f) => fs.readFileSync(f, 'utf8') } = {}) {
  const acorn = createRequire(repo + '/')('acorn');
  const parse = (code, o = {}) => acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module', allowReturnOutsideFunction: true, ...o });
  // a component's own lines, as plain JavaScript only to find the names it declares
  const linesNames = (lines) => namesOf(parse(lines.split('\n').filter((l) => !/^\s*ai:/.test(l)).map((l) => l.replace(/^(\s*)(state|computed)\s+/, '$1let ').replace(/^(\s*)action\s+(async\s+)?(?=[A-Za-z_$][\w$]*\s*\()/, '$1$2function ')).join('\n')));
  const dir = path.dirname(file), through = [];
  let text = read(file);
  for (;;) {
    const outer = componentOf(text);
    const drawn = outer && outer.blocks.render?.length === 1 ? oneComponent(outer.blocks.render[0]) : null;
    if (!drawn) return through.length ? { text, through } : null;
    const hands = `${path.basename(file)} only draws <${drawn.tag}>`;
    let head;
    try { head = parse(outer.before); } catch (e) { return { why: `${hands}, and what stands before its component does not read as JavaScript (${e.message})` }; }
    const imp = head.body.find((n) => n.type === 'ImportDeclaration' && n.specifiers.some((s) => s.local.name === drawn.tag));
    if (!imp || !/^\.\.?\/.*\.clarity$/.test(imp.source.value)) return through.length ? { text, through } : null;      // not a component of the scene's own
    const spec = imp.specifiers.find((s) => s.local.name === drawn.tag);
    if (spec.type !== 'ImportSpecifier') return { why: `${hands}, imported whole from ${imp.source.value}: a component is imported by its name` };
    if (outer.blocks.onMount || outer.blocks.onCleanup || outer.blocks.effect || /^\s*(state|computed|ai:)/m.test(outer.lines))
      return { why: `${hands}, but has state, effects or onMount of its own: what it hands on could change, which is not carried yet` };
    const innerFile = path.resolve(dir, imp.source.value);
    let innerText; try { innerText = read(innerFile); } catch { return { why: `${hands}, and ${imp.source.value} is not there` }; }
    const inner = componentOf(innerText);
    if (!inner || inner.name !== spec.imported.name) return { why: `${hands}, and ${imp.source.value} is not one component called ${spec.imported.name}` };
    if (!inner.params.every((p) => /^[A-Za-z_$][\w$]*$/.test(p))) return { why: `${hands}, whose props are not plain names (${inner.params.join(', ')})` };
    const stray = drawn.attrs.filter((a) => !inner.params.includes(a.name)).map((a) => a.name);
    if (stray.length) return { why: `${hands} and hands it ${stray.join(', ')}, which ${drawn.tag} does not take` };

    let innerHead, outerNames, innerNames;
    try {
      innerHead = parse(inner.before);
      outerNames = namesOf(head, linesNames(outer.lines));
      innerNames = namesOf(innerHead, linesNames(inner.lines));
    } catch (e) { return { why: `${hands}, and one of the two does not read as JavaScript where its names are looked for (${e.message})` }; }
    // what the page imports, by the file it comes from: the component may import the same thing
    const fromOuter = new Map();
    for (const n of head.body) if (n.type === 'ImportDeclaration') for (const s of n.specifiers) { outerNames.add(s.local.name); fromOuter.set(s.local.name, [/^\.\.?\//.test(n.source.value) ? path.resolve(dir, n.source.value) : n.source.value, s.type === 'ImportSpecifier' ? s.imported.name : s.type]); }
    outerNames.delete(drawn.tag);
    // the component's imports, found from where the page is; one the page has already is not written twice
    const innerDir = path.dirname(innerFile), edits = [];
    for (const n of innerHead.body) {
      if (n.type !== 'ImportDeclaration' && !((n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration') && n.source)) continue;
      const source = rebase(n.source.value, innerDir, dir);
      if (n.type !== 'ImportDeclaration') { edits.push([n.source.start, n.source.end, JSON.stringify(source)]); continue; }
      const where = /^\.\.?\//.test(n.source.value) ? path.resolve(innerDir, n.source.value) : n.source.value;
      const keep = n.specifiers.filter((s) => { const o = fromOuter.get(s.local.name); return !(o && o[0] === where && o[1] === (s.type === 'ImportSpecifier' ? s.imported.name : s.type)); });
      for (const s of keep) innerNames.add(s.local.name);
      if (keep.length === n.specifiers.length) edits.push([n.source.start, n.source.end, JSON.stringify(source)]);
      else edits.push([n.start, n.end, keep.length ? importText(keep, source) : '']);
    }
    let innerBefore = inner.before;
    for (const [a, b, t] of edits.sort((x, y) => y[0] - x[0])) innerBefore = innerBefore.slice(0, a) + t + innerBefore.slice(b);
    // each thing the component is handed is a name of the page's now
    const given = Object.fromEntries(drawn.attrs.map((a) => [a.name, a]));
    const handed = [];
    for (const p of inner.params) {
      const a = given[p];
      if (a?.kind === 'expr' && a.value === p) continue;                    // design={design}: the page's own name already
      innerNames.add(p);
      handed.push(` const ${p}=${!a ? 'undefined' : a.kind === 'true' ? 'true' : a.kind === 'literal' ? JSON.stringify(a.value) : `(${a.value})`}`);
    }
    const twice = [...innerNames].filter((n) => outerNames.has(n));
    if (twice.length) return { why: `${hands}, and both call something ${twice.join(', ')}: the two cannot be read as one yet` };
    // the page's own import of the component goes; the rest of what stands before it stays
    const rest = imp.specifiers.filter((s) => s !== spec);
    const outerBefore = outer.before.slice(0, imp.start) + (rest.length ? importText(rest, imp.source.value) : '') + outer.before.slice(imp.end);
    through.push({ tag: drawn.tag, file: innerFile, given: inner.params });
    const lines = (s) => s.split('\n').filter((l) => l.trim()).join('\n');          // an import taken out leaves no empty line
    text = `${lines(innerBefore)}\n${lines(outerBefore)}\ncomponent ${outer.name}(${outer.params.join(',')}){\n${outer.lines.replace(/\s+$/, '')}\n${handed.join('\n')}${handed.length ? '\n' : ''}${inner.whole.replace(/^\n+/, '')}\n}\n`;
  }
}
