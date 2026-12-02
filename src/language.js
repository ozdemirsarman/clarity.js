/**
 * Clarity.js — what an editor asks about a `.clarity` file, answered from the text alone.
 *
 *   import { diagnose, complete, hover, definition, symbols, codeActions } from '@ozsarman/clarityjs/language'
 *
 *   diagnose(source)                     → what the linter finds (errors and warnings, with their places)
 *   complete(source, { line, column })   → what could be written at that place
 *   hover(source, { line, column })      → what the thing under the pointer is (Markdown)
 *   definition(source, { line, column }) → where it is declared
 *   symbols(source)                      → the outline: components and what each declares
 *   codeActions(source, { line, column })→ the repairs on offer at that place
 *
 * Lines and columns count from 1, as an editor shows them. Nothing here reads a file or keeps
 * anything between calls, and everything but diagnose() works on a file that does not compile:
 * while somebody is typing, it rarely does. The language server (@clarity-js/language-server)
 * and the VS Code extension are thin shells round this module, so they always speak the
 * language of the compiler they are installed with.
 */

import { Parser } from './parser.js';
import { lintCode, formatCode } from './linter.js';

/** @typedef {{ line: number, column: number }} Place  both count from 1 */
/** @typedef {{ line: number, column: number, endLine: number, endColumn: number }} Span */
/**
 * @typedef {object} Declared
 * @property {string} name
 * @property {'component'|'prop'|'state'|'async state'|'computed'|'deferred'|'ref'|'action'|'const'|'function'|'import'|'store'} kind
 * @property {number} line
 * @property {number} column
 * @property {string} [component]  the component it belongs to
 * @property {boolean} [rest]      for a prop: the rest parameter (`...rest`), which holds every other attribute
 * @property {string} [source]     for an import: where it comes from
 * @property {string} [text]       the line it is declared on, trimmed
 */

// ─── what the language is: one sentence each ──────────────────────────────────

/** What every word of the language means, as shown on hover and beside a completion. */
export const KEYWORDS = {
  component: '`component Name(a, b) { … }` declares a component. Its parameters are its props: `<Name a={ 1 } />`. The body holds declarations and one `render { }`.',
  state: '`state x = value` is a value the view follows. Read it and assign it like a variable (`x`, `x = x + 1`, `x.push(v)`); what shows it updates by itself.',
  'async state': '`async state x = []` is a state for loaded data. It brings `xLoading` (true at first) and `xError` (\'\' at first) with it; set them when the data arrives or fails.',
  computed: '`computed y = expression` is worked out from other values and kept up to date. It is read-only: assign the state it is made from.',
  deferred: '`deferred y = expression` is a computed that lags: it takes each new value at low priority, after typing and clicks are drawn. `y.pending` is true while it is behind.',
  ref: '`ref el` holds a DOM node once `<tag ref={ el }>` is drawn: `el.focus()`, `el.getContext(\'2d\')`.',
  action: '`action name(a) { … }` (or `action async name() { … }`) is a function of the component. Listed in `ai:actionable`, an agent may call it.',
  effect: '`effect on (a, b) { … }` runs again when `a` or `b` changes. `effect { … }` runs again when anything it reads changes.',
  onMount: '`onMount { … }` runs once, after the component is in the document. Start timers and fetches here; `return () => …` (or `onCleanup`) stops them.',
  beforeMount: '`beforeMount { … }` runs once, before the component is drawn.',
  onCleanup: '`onCleanup { … }` runs when the component is removed. Clear every timer and listener `onMount` started.',
  render: '`render { <markup /> }` is what the component draws: one root element. Required.',
  style: '`style { … }` is CSS that applies to this component only.',
  server: '`server { … }` holds data that is worked out on the server and sent with the page.',
  store: '`store name = value` (outside components) is a state every component of the file shares.',
  import: '`import { name } from \'./file.js\'` — as in JavaScript. A `.clarity` file exports its components.',
  'ai:readable': '`ai:readable = [a, user.name]` lists what an AI agent may read from this component. Nothing else is shown to it.',
  'ai:actionable': '`ai:actionable = [save, reset]` lists the actions an AI agent may call. It is the whole list: nothing else can be run by an agent.',
  'ai:forbidden': '`ai:forbidden = [token]` lists what an AI agent must never see. It wins over `ai:readable`, and what is computed from it is forbidden too.',
};

/** The tags the compiler knows itself. */
export const TAGS = {
  when: '`<when test={ condition }> … <else> … </else> </when>` draws its content while the condition holds, and the `<else>` otherwise.',
  else: '`<else>` inside a `<when>`: what is drawn when the condition does not hold.',
  list: '`<list items={ rows } key="id"> … { item.name } … </list>` draws its content once for every item. The row is `item` (rename with `as="row"`), its number comes with `index="i"`.',
  slot: '`<slot />` is where the markup a parent puts between this component\'s tags is drawn. `<slot name="footer" />` for a named one.',
  catch: '`<catch fallback={ "Something went wrong" }> … </catch>` draws the fallback when something inside throws.',
  fragment: '`<fragment ref={ group }> … </fragment>`: the children with no element round them, and in `group` one handle to the elements at its top level: addEventListener, focus(), focusLast(), observeUsing(observer), getClientRects().',
  activity: '`<activity mode={ open ? "visible" : "hidden" }> … </activity>` keeps what is inside made, with its state, while it is hidden; its updates wait until it is shown again (`visible={ open }` says the same).',
  portal: '`<portal target="#modal"> … </portal>` draws its content somewhere else in the document.',
  template: '`<template slot="name" let:row> … </template>` inside a component\'s tags: the content for its slot called `name`.',
  Link: '`<Link to="/about">About</Link>` goes to another page without loading the document again.',
  Route: '`<Route path="/user/:id" component={ User } />` draws a component when the address matches.',
  Outlet: '`<Outlet />` is where a nested route is drawn.',
  Provider: '`<Provider ctx={ Theme } value={ dark }> … </Provider>` gives a value to everything inside it (`useContext(Theme)`).',
  Suspense: '`<Suspense fallback={ "Loading…" }> … </Suspense>` draws the fallback until what is inside has loaded.',
  Component: '`<Component is={ which } />` draws the component held in a value.',
};

const ATTRIBUTES = {
  list: { items: 'the array to draw', key: 'the field that tells rows apart: key="id", or key={ item.id }', as: 'the name of the row (default: item)', index: 'a name for the row\'s number', virtual: 'draw only the rows in view (thousands of rows): the nearest scrolling ancestor, else the window', rowHeight: 'with virtual: the height of every row in pixels (left out: each row is measured)', overscan: 'with virtual: how many rows to draw beyond the view on each side (6)' },
  when: { test: 'the condition' },
  Link: { to: 'the address to go to' },
  Route: { path: 'the address pattern, e.g. /user/:id', component: 'the component to draw' },
  portal: { target: 'a selector for where to draw' },
  slot: { name: 'which slot' },
  catch: { fallback: 'what to draw after an error' },
  activity: { mode: '"visible" or "hidden"', visible: 'true to show, false to hide' },
  fragment: { ref: 'a ref (or a function) that gets one handle to the elements at the top level' },
  Suspense: { fallback: 'what to draw while loading' },
  Component: { is: 'the component to draw' },
  Provider: { ctx: 'the context', value: 'the value to give' },
  img: { src: 'the picture', alt: 'what the picture shows (alt="" for decoration)' },
  a: { href: 'the address' },
  input: { type: 'text, number, checkbox, range, …', placeholder: 'shown while empty' },
};
const EVENTS = ['click', 'input', 'change', 'submit', 'keydown', 'keyup', 'focus', 'blur', 'pointerdown', 'pointermove', 'pointerup', 'pointerenter', 'pointerleave', 'dblclick', 'contextmenu', 'wheel', 'scroll', 'dragstart', 'dragover', 'drop', 'load', 'error'];
const MODIFIERS = {
  prevent: 'calls preventDefault() first', stop: 'calls stopPropagation() first', self: 'only when the event started on this element itself',
  enter: 'only for the Enter key', escape: 'only for the Escape key', esc: 'only for the Escape key', space: 'only for the space bar', tab: 'only for the Tab key',
  up: 'only for the up arrow', down: 'only for the down arrow', left: 'only for the left arrow', right: 'only for the right arrow', delete: 'only for the Delete key', backspace: 'only for Backspace',
};
const HTML_TAGS = 'div span p a button input textarea select option label form img ul ol li h1 h2 h3 h4 header footer main nav section article aside table thead tbody tr th td canvas svg video audio pre code strong em small br hr dialog details summary'.split(' ');
const kindText = (d) => (d.rest ? KIND_TEXT.rest.replace('NAME', d.name) : KIND_TEXT[d.kind]);
const KIND_TEXT = {
  state: 'A state: read it and assign it like a variable; the view follows.',
  'async state': 'An async state: comes with `…Loading` and `…Error`.',
  computed: 'A computed: worked out from other values, read-only.',
  deferred: 'A deferred: a computed that takes new values at low priority; `.pending` says it is behind.',
  ref: 'A ref: the DOM node of the element that has `ref={ … }`.',
  action: 'An action of this component.',
  prop: 'A prop: given by the parent as an attribute.',
  rest: 'The rest parameter: every attribute the parent gave that is not one of the other parameters. Hand them on with `<tag {...NAME}>`: `class` and `style` join the element\'s own, `on:` handlers and `ref` reach it.',
  const: 'A local of this component (not followed by the view).',
  function: 'A function of this component.',
  component: 'A component.',
  store: 'A store: a state shared by the components of this file.',
  import: 'Imported.',
};

// ─── reading a file that may not compile ──────────────────────────────────────

const lineStartsOf = (source) => { const s = [0]; for (let i = 0; i < source.length; i++) if (source[i] === '\n') s.push(i + 1); return s; };
const offsetAt = (starts, { line, column }) => Math.min((starts[line - 1] ?? Infinity) + column - 1, starts[line] !== undefined ? starts[line] - 1 : Infinity);
const placeAt = (starts, offset) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= offset) lo = mid; else hi = mid - 1; } return { line: lo + 1, column: offset - starts[lo] + 1 }; };

/**
 * Everything the file declares: components, and inside each its props, states, computeds, refs,
 * actions and locals; imports and stores. Read from the tree when the file parses and from its
 * lines when it does not, so it is there while somebody is in the middle of typing.
 * @param {string} source
 * @param {{ typescript?: object }} [opts]  `typescript`: the module to read a TypeScript component with (1.4)
 * @returns {{ parsed: boolean, components: Array<{ name: string, line: number, column: number, endLine: number, closed: boolean, members: Declared[] }>, imports: Declared[], stores: Declared[] }}  closed: its last brace was found (endLine is that line)
 */
export function outline(source, opts = {}) {
  const lines = source.split('\n');
  const text = (line) => (lines[line - 1] ?? '').trim();
  const find = (line, name, from = 0) => { const at = (lines[line - 1] ?? '').indexOf(name, from); return (at < 0 ? from : at) + 1; };
  const out = { parsed: false, components: [], imports: [], stores: [] };
  let ast = null;
  try { ast = new Parser(null, source, { typescript: opts?.typescript }).parse(); } catch { /* by its lines, below */ }

  if (ast) {
    out.parsed = true;
    for (const imp of ast.imports ?? []) {
      const line = imp.loc?.line ?? imp.estree?.loc?.start?.line ?? 1;
      for (const s of imp.specifiers ?? []) {
        const id = imp.estree?.specifiers?.find((x) => x.local?.name === s.local)?.local;
        out.imports.push({ name: s.local, kind: 'import', line: id?.loc?.start?.line ?? line, column: id ? id.loc.start.column + 1 : find(line, s.local), source: imp.source, text: text(line) });
      }
    }
    for (const s of ast.stores ?? []) out.stores.push({ name: s.name, kind: 'store', line: s.loc.line, column: find(s.loc.line, s.name, s.loc.col - 1), text: text(s.loc.line) });
    for (const comp of ast.components ?? []) {
      const c = { name: comp.name, line: comp.loc.line, column: find(comp.loc.line, comp.name, comp.loc.col - 1), endLine: comp.endLoc?.line ?? lines.length, endColumn: comp.endLoc?.col ?? 1, closed: !!comp.endLoc, members: [] };
      const add = (name, kind, line, column) => c.members.push({ name, kind, line, column, component: comp.name, text: text(line) });
      let from = (lines[comp.loc.line - 1] ?? '').indexOf('(', comp.loc.col - 1);
      for (const p of comp.params ?? []) { const col = find(comp.loc.line, p.name, Math.max(0, from)); add(p.name, 'prop', comp.loc.line, col); if (p.rest) c.members[c.members.length - 1].rest = true; from = col; }
      for (const n of comp.body ?? []) {
        const line = n.loc?.line ?? 1, col = (n.loc?.col ?? 1) - 1;
        if (n.type === 'StateDecl') add(n.name, 'state', line, find(line, n.name, col));
        else if (n.type === 'AsyncStateDecl') add(n.name, 'async state', line, find(line, n.name, col));
        else if (n.type === 'ComputedDecl') add(n.name, n.deferred ? 'deferred' : 'computed', line, find(line, n.name, col));
        else if (n.type === 'RefDecl') add(n.name, 'ref', line, find(line, n.name, col));
        else if (n.type === 'ActionDecl') add(n.name, 'action', line, find(line, n.name, col));
        else if (n.type === 'JSDecl') {
          const s = n.stmt;
          if (s?.type === 'VariableDeclaration') for (const d of s.declarations) for (const id of patternNames(d.id)) add(id.name, 'const', id.loc.start.line, id.loc.start.column + 1);
          else if (s?.id?.name) add(s.id.name, s.type === 'FunctionDeclaration' ? 'function' : 'const', s.id.loc.start.line, s.id.loc.start.column + 1);
        }
      }
      out.components.push(c);
    }
  } else {
    let c = null;
    lines.forEach((raw, i) => {
      const line = i + 1;
      let m;
      if ((m = /^\s*import\s+(.+?)\s+from\s+(['"])(.+?)\2/.exec(raw))) {
        for (const w of m[1].replace(/[{}*]/g, ' ').split(/[\s,]+/).filter(Boolean)) if (w !== 'as' && !new RegExp(`\\b${w}\\s+as\\b`).test(m[1])) out.imports.push({ name: w, kind: 'import', line, column: find(line, w), source: m[3], text: raw.trim() });
      } else if ((m = /^\s*store\s+([A-Za-z_$][\w$]*)/.exec(raw))) out.stores.push({ name: m[1], kind: 'store', line, column: find(line, m[1]), text: raw.trim() });
      else if ((m = /^\s*component\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)?/.exec(raw))) {
        c = { name: m[1], line, column: find(line, m[1]), endLine: lines.length, endColumn: 1, closed: false, members: [] };
        let from = raw.indexOf('(');
        for (const word of m[2].split(',').map((x) => x.trim().split(/[\s:]/)[0]).filter(Boolean)) { const rest = word.startsWith('...'), p = rest ? word.slice(3) : word; if (!p) continue; const col = find(line, p, from); c.members.push({ name: p, kind: 'prop', line, column: col, component: c.name, text: raw.trim(), ...(rest ? { rest: true } : {}) }); from = col; }
        out.components.push(c);
      } else if (c && (m = /^\s*(async\s+state|state|computed|ref|action\s+async|action|const|let|function)\s+([A-Za-z_$][\w$]*)/.exec(raw))) {
        const kind = m[1].startsWith('async') ? 'async state' : m[1].startsWith('action') ? 'action' : m[1] === 'let' ? 'const' : m[1];
        c.members.push({ name: m[2], kind, line, column: find(line, m[2], raw.indexOf(m[1]) + m[1].length), component: c.name, text: raw.trim() });
      }
    });
  }
  out.components.forEach((c, i) => { if (!c.closed && out.components[i + 1]) c.endLine = out.components[i + 1].line - 1; });
  return out;
}

function patternNames(p, found = []) {
  if (!p) return found;
  if (p.type === 'Identifier') found.push(p);
  else if (p.type === 'ObjectPattern') for (const x of p.properties) patternNames(x.value ?? x.argument, found);
  else if (p.type === 'ArrayPattern') for (const x of p.elements) patternNames(x, found);
  else if (p.type === 'AssignmentPattern') patternNames(p.left, found);
  else if (p.type === 'RestElement') patternNames(p.argument, found);
  return found;
}

// where the caret is: in which component, and in what kind of place
function situation(source, place, opts) {
  const starts = lineStartsOf(source), offset = offsetAt(starts, place), o = outline(source, opts);
  const comp = [...o.components].reverse().find((c) => c.line <= place.line && (!c.closed || place.line < c.endLine || (place.line === c.endLine && place.column <= c.endColumn))) ?? null;
  const lineText = source.slice(starts[place.line - 1] ?? source.length, offset);
  const s = { o, comp, offset, lineText, where: comp ? 'body' : 'top', tag: null, attr: null, handler: false, rows: [] };
  if (!comp) return s;
  const from = starts[comp.line - 1], before = source.slice(from, offset);
  const render = /\brender\s*\{/g; let m, at = -1;
  while ((m = render.exec(before))) at = m.index + m[0].length;
  if (at < 0) return s;
  // walk the template up to the caret: in the text between tags, inside a tag, or inside { }
  let depth = 1, inTag = false, tag = '', attrStart = -1, quote = null, braces = 0, exprAttr = null;
  const body = before.slice(at);
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = null; continue; }
    if (braces > 0) {
      if (ch === '"' || ch === "'" || ch === '`') quote = ch;
      else if (ch === '{') braces++;
      else if (ch === '}') { braces--; if (braces === 0 && !inTag) exprAttr = null; }
      continue;
    }
    if (inTag) {
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '{') { braces = 1; exprAttr = body.slice(attrStart, i).replace(/=\s*$/, ''); }
      else if (ch === '>') { inTag = false; exprAttr = null; }
      else if (/\s/.test(ch)) attrStart = i + 1;
      continue;
    }
    if (ch === '<' && /[A-Za-z/!]/.test(body[i + 1] ?? 'a')) {
      const name = /^<\/?([A-Za-z][\w.-]*)?/.exec(body.slice(i))[1] ?? '';
      inTag = true; tag = name; attrStart = i + 1 + name.length; i += name.length + (body[i + 1] === '/' ? 1 : 0);
      if (name === 'list') { const rest = body.slice(i); const head = rest.slice(0, rest.indexOf('>') < 0 ? rest.length : rest.indexOf('>')); s.rows.push(/\bas=["'](\w+)["']/.exec(head)?.[1] ?? 'item'); const ix = /\bindex=["'](\w+)["']/.exec(head)?.[1]; if (ix) s.rows.push(ix); }
    } else if (ch === '{') { braces = 1; exprAttr = null; }
    else if (ch === '}') { depth--; if (depth === 0) return s; }                       // the render block ended before the caret
  }
  if (braces > 0) { s.where = 'expression'; s.handler = !!exprAttr && /^on:/.test(exprAttr.trim()); s.tag = inTag ? tag : null; }
  else if (inTag) {
    const word = body.slice(attrStart);
    if (attrStart <= 0 || !/\s/.test(body[attrStart - 1] ?? ' ') || word === tag) { s.where = 'tag'; }
    else { s.where = 'attribute'; s.tag = tag; s.attr = word; }
    if (body.endsWith('<' + tag)) s.where = 'tag';
  } else s.where = 'markup';
  return s;
}

const namesIn = (s) => {
  const list = [];
  if (s.comp) for (const m of s.comp.members) { list.push(m); if (m.kind === 'async state') list.push({ ...m, name: m.name + 'Loading', kind: 'state' }, { ...m, name: m.name + 'Error', kind: 'state' }); }
  return [...list, ...s.o.stores, ...s.o.imports, ...s.o.components.map((c) => ({ name: c.name, kind: 'component', line: c.line, column: c.column, text: `component ${c.name}` }))];
};

// ─── what an editor asks ──────────────────────────────────────────────────────

/**
 * What the linter finds in the file: errors and warnings with their places (see lintCode).
 * @param {string} source
 * @param {{ rules?: Record<string, string|number>, filename?: string }} [opts]
 * @returns {import('./linter.js').LintIssue[]}
 */
export function diagnose(source, opts = {}) {
  return lintCode(source, opts).issues;
}

/**
 * What could be written at a place.
 * kind: 'keyword' | 'snippet' | 'tag' | 'component' | 'attribute' | 'event' | 'modifier' | a Declared kind.
 * `snippet` text uses ${1:placeholders} and $0 for where the caret ends up.
 * @param {string} source
 * @param {Place} place
 * `from`: the column where the text to replace begins, when that is not simply the word at the caret (on:cl… holds a colon).
 * @returns {Array<{ label: string, kind: string, detail?: string, documentation?: string, insertText?: string, snippet?: string, from?: number }>}
 */
export function complete(source, place, opts = {}) {
  const s = situation(source, place, opts), items = [];
  // after a dot comes a member of some value: that is JavaScript's to know, not ours (an event's modifiers are told apart below)
  if (s.where !== 'attribute' && s.where !== 'tag' && s.where !== 'markup' && /[\w$)\]]\s*\??\.\s*[\w$]*$/.test(s.lineText)) return items;
  const kw = (label, snippet, key = label) => items.push({ label, kind: 'keyword', detail: 'Clarity', documentation: KEYWORDS[key], snippet });
  const declared = () => { for (const d of namesIn(s)) items.push({ label: d.name, kind: d.kind, detail: d.kind === 'import' ? `from '${d.source}'` : d.text, documentation: kindText(d) }); };

  if (s.where === 'top') {
    kw('component', 'component ${1:Name}(${2}) {\n  render {\n    <div>$0</div>\n  }\n}');
    kw('import', "import { ${2:name} } from '${1:./file.js}'");
    kw('store', 'store ${1:name} = ${0:null}');
    return items;
  }
  if (s.where === 'body') {
    const m = /ai:(readable|actionable|forbidden)\s*=\s*\[[^\]]*$/.exec(s.lineText), dep = /\beffect\s+on\s*\([^)]*$/.test(s.lineText);
    if (m || dep) {
      const want = m?.[1] === 'actionable' ? ['action'] : ['state', 'async state', 'computed', 'deferred', 'prop'];
      for (const d of s.comp.members) if (want.includes(d.kind)) items.push({ label: d.name, kind: d.kind, detail: d.text, documentation: kindText(d) });
      return items;
    }
    if (/^\s*[\w:]*$/.test(s.lineText)) {
      kw('state', 'state ${1:name} = ${0:null}');
      kw('async state', 'async state ${1:rows} = ${0:[]}');
      kw('computed', 'computed ${1:name} = ${0:expression}');
      kw('deferred', 'deferred ${1:name} = ${0:expression}');
      kw('ref', 'ref ${0:el}');
      kw('action', 'action ${1:name}(${2}) {\n  $0\n}');
      kw('effect on', 'effect on (${1:dep}) {\n  $0\n}', 'effect');
      kw('effect', 'effect {\n  $0\n}');
      kw('onMount', 'onMount {\n  $0\n}');
      kw('onCleanup', 'onCleanup {\n  $0\n}');
      kw('style', 'style {\n  $0\n}');
      kw('render', 'render {\n  <div>$0</div>\n}');
      for (const k of ['ai:readable', 'ai:actionable', 'ai:forbidden']) kw(k, `${k} = [$0]`);
      return items;
    }
    declared();
    return items;
  }
  if (s.where === 'expression') {
    declared();
    for (const r of new Set(s.rows)) items.push({ label: r, kind: 'const', detail: 'the row of a <list>', documentation: TAGS.list });
    if (s.handler) items.push({ label: 'e', kind: 'const', detail: 'the event', documentation: 'Inside `on:event={ … }`, `e` is the event.' });
    return items;
  }
  if (s.where === 'tag' || s.where === 'markup') {
    const lead = s.where === 'markup' ? '<' : '';
    if (s.where === 'markup' && !/<\s*$/.test(s.lineText) && !/^\s*$/.test(s.lineText)) return items;
    const tag = (label, snippet, doc, kind = 'tag') => items.push({ label, kind, detail: kind === 'component' ? 'component' : 'Clarity', documentation: doc, snippet: lead + snippet });
    tag('when', 'when test={ ${1:condition} }>\n  $0\n</when>', TAGS.when);
    tag('list', 'list items={ ${1:rows} } key="${2:id}">\n  $0\n</list>', TAGS.list);
    tag('else', 'else>\n  $0\n</else>', TAGS.else);
    tag('slot', 'slot />', TAGS.slot);
    tag('Link', 'Link to="${1:/}">$0</Link>', TAGS.Link);
    tag('activity', 'activity mode={ ${1:open} ? "visible" : "hidden" }>\n  $0\n</activity>', TAGS.activity);
    tag('fragment', 'fragment ref={ ${1:group} }>\n  $0\n</fragment>', TAGS.fragment);
    for (const t of ['catch', 'portal', 'Suspense', 'Component', 'Provider', 'Route', 'Outlet']) tag(t, t, TAGS[t]);
    const comps = new Map();
    for (const c of s.o.components) if (c !== s.comp) comps.set(c.name, c.members.filter((m) => m.kind === 'prop' && !m.rest).map((m) => m.name));
    for (const i of s.o.imports) if (/^[A-Z]/.test(i.name) && !comps.has(i.name)) comps.set(i.name, null);
    for (const [name, props] of comps) tag(name, props?.length ? `${name} ${props.map((p, k) => `${p}={ \${${k + 1}} }`).join(' ')} />` : `${name} $0/>`, props ? `component ${name}(${props.join(', ')})` : `<${name}>`, 'component');
    for (const t of HTML_TAGS) items.push({ label: t, kind: 'tag', detail: 'HTML', insertText: lead + t });
    return items;
  }
  if (s.where === 'attribute') {
    const word = s.attr ?? '';
    const mod = /^on:[\w-]+\.(?:[\w-]+\.)*[\w-]*$/.test(word);
    if (mod) { for (const [m, doc] of Object.entries(MODIFIERS)) items.push({ label: m, kind: 'modifier', detail: 'event modifier', documentation: `\`.${m}\`: ${doc}.`, insertText: m, from: place.column - (word.length - word.lastIndexOf('.') - 1) }); return items; }
    if (/^on:/.test(word)) { for (const e of EVENTS) items.push({ label: `on:${e}`, kind: 'event', detail: 'event', documentation: `Runs when \`${e}\` happens. Inside the braces \`e\` is the event; separate statements with commas.`, snippet: `on:${e}={ $0 }`, from: place.column - word.length }); return items; }
    if (/^bind:/.test(word)) {
      for (const [b, doc] of [['value', 'The value of an input, a select or a textarea, both ways.'], ['checked', 'Whether a checkbox is ticked, both ways.'], ['group', 'Checkboxes that fill one array, or radio buttons that pick one value.']]) items.push({ label: `bind:${b}`, kind: 'attribute', detail: 'two-way binding', documentation: doc, snippet: `bind:${b}={ $0 }`, from: place.column - word.length });
      return items;
    }
    for (const [name, doc] of Object.entries(ATTRIBUTES[s.tag] ?? {})) items.push({ label: name, kind: 'attribute', detail: `<${s.tag}>`, documentation: doc, snippet: ['as', 'index', 'key', 'to', 'target', 'name', 'path', 'alt', 'href', 'type', 'placeholder'].includes(name) ? `${name}="$0"` : `${name}={ $0 }` });
    items.push({ label: 'on:click', kind: 'event', detail: 'event', documentation: 'Runs on a click. Modifiers: `.prevent .stop .self`, and for keys `.enter .escape .space …`.', snippet: 'on:click={ $0 }' });
    items.push({ label: 'on:', kind: 'event', detail: 'event', documentation: 'An event handler: `on:input={ text = e.target.value }`.', insertText: 'on:' });
    items.push({ label: 'bind:value', kind: 'attribute', detail: 'two-way binding', documentation: 'The value of an input, both ways.', snippet: 'bind:value={ $0 }' });
    items.push({ label: 'ref', kind: 'attribute', detail: 'Clarity', documentation: KEYWORDS.ref, snippet: 'ref={ $0 }' });
    items.push({ label: 'class', kind: 'attribute', detail: 'HTML', documentation: '`class="a b"`, `class={ ["btn", active && "on"] }` or `class={ { on: active } }`.', snippet: 'class="$0"' });
    if (/^[A-Z]/.test(s.tag ?? '')) {
      const target = s.o.components.find((c) => c.name === s.tag);
      for (const p of target?.members.filter((m) => m.kind === 'prop' && !m.rest) ?? []) items.push({ label: p.name, kind: 'prop', detail: `prop of ${s.tag}`, snippet: `${p.name}={ $0 }` });
    }
    for (const item of items) item.from = place.column - word.length;                  // an attribute's name may hold a colon: say where the typed part began
    return items;
  }
  return items;
}

// the word under a place: a name, or a whole on:click.prevent / bind:value / ai:readable
function wordAt(source, place) {
  const starts = lineStartsOf(source), from = starts[place.line - 1] ?? source.length, line = source.slice(from, (starts[place.line] ?? source.length + 1) - 1), at = place.column - 1;
  const grow = (re) => { let a = at, b = at; while (a > 0 && re.test(line[a - 1])) a--; while (b < line.length && re.test(line[b])) b++; return { text: line.slice(a, b), column: a + 1, endColumn: b + 1 }; };
  return { name: grow(/[\w$]/), whole: grow(/[\w$:.-]/), line };
}

/**
 * What the thing under a place is: a declared name (with what it is and whether an agent may
 * see it), a word of the language, a tag, an event with its modifiers.
 * @param {string} source
 * @param {Place} place
 * @returns {{ contents: string, line: number, column: number, endColumn: number } | null}  contents is Markdown
 */
export function hover(source, place, opts = {}) {
  const { name, whole, line } = wordAt(source, place);
  if (!name.text && !whole.text) return null;
  const at = (w, contents) => ({ contents, line: place.line, column: w.column, endColumn: w.endColumn });
  const ai = /^ai:(readable|actionable|forbidden)$/.exec(whole.text);
  if (ai) return at(whole, KEYWORDS[whole.text]);
  const on = /^on:([\w-]+)((?:\.[\w-]+)*)$/.exec(whole.text);
  if (on) {
    const mods = on[2].split('.').filter(Boolean);
    return at(whole, [`\`on:${on[1]}={ … }\` runs when \`${on[1]}\` happens on this element. Inside the braces \`e\` is the event; separate statements with commas.`, ...mods.map((m) => (MODIFIERS[m] ? `- \`.${m}\`: ${MODIFIERS[m]}` : `- \`.${m}\`: **not a modifier** (it would be ignored)`))].join('\n'));
  }
  const bind = /^bind:(\w+)$/.exec(whole.text);
  if (bind) return at(whole, `\`bind:${bind[1]}={ state }\` keeps the element's \`${bind[1]}\` and the state the same, both ways.`);
  if (!name.text) return null;

  const s = situation(source, place, opts), word = name.text;
  const d = namesIn(s).find((x) => x.name === word);
  const onTag = new RegExp(`</?${word}$`).test(line.slice(0, name.endColumn - 1));
  if (d && !(onTag && TAGS[word] && !/^[A-Z]/.test(word))) {
    const parts = ['```clarity\n' + (d.text ?? `${d.kind} ${d.name}`) + '\n```', d.kind === 'import' ? `Imported from \`${d.source}\`.` : kindText(d)];
    if (s.comp && d.component === s.comp.name) {
      const lists = { readable: [], actionable: [], forbidden: [] };
      for (const m of source.split('\n').slice(s.comp.line - 1, s.comp.endLine).join('\n').matchAll(/ai:(readable|actionable|forbidden)\s*=\s*\[([^\]]*)\]/g)) lists[m[1]].push(...m[2].split(',').map((x) => x.trim()).filter(Boolean));
      const inList = (l) => l.some((x) => x === word || x.startsWith(word + '.'));
      if (inList(lists.forbidden)) parts.push('**AI agents: forbidden.** An agent can never read this.');
      else if (inList(lists.readable)) parts.push(`**AI agents: readable.** An agent may read ${lists.readable.filter((x) => x === word || x.startsWith(word + '.')).map((x) => '`' + x + '`').join(', ')}.`);
      else if (inList(lists.actionable)) parts.push('**AI agents: actionable.** An agent may call this.');
      else if (d.kind === 'action') parts.push('AI agents: not in `ai:actionable`, so an agent cannot call it.');
      else if (['state', 'async state', 'computed', 'deferred'].includes(d.kind)) parts.push('AI agents: not in `ai:readable`, so an agent does not see it.');
    }
    return at(name, parts.join('\n\n'));
  }
  if (onTag && TAGS[word]) return at(name, TAGS[word]);
  const lead = line.slice(0, name.column - 1);
  if (KEYWORDS[word] && /^\s*(async\s+|action\s+)?$/.test(lead)) return at(name, word === 'state' && /async\s+$/.test(lead) ? KEYWORDS['async state'] : KEYWORDS[word]);
  if (word === 'async' && /^\s*$/.test(lead)) return at(name, KEYWORDS['async state']);
  if (s.where === 'expression' && s.rows.includes(word)) return at(name, `The row of the \`<list>\` around it.\n\n${TAGS.list}`);
  if (s.where === 'expression' && s.handler && word === 'e') return at(name, 'The event this handler was called for.');
  if (MODIFIERS[word] && /on:[\w-]+(\.[\w-]+)*$/.test(lead + word)) return at(name, `\`.${word}\`: ${MODIFIERS[word]}.`);
  return null;
}

/**
 * Where the name under a place is declared: a span of this file, or `source` when it comes
 * from another file (the path as the import writes it).
 * @param {string} source
 * @param {Place} place
 * @returns {(Span & { source?: string }) | null}
 */
export function definition(source, place, opts = {}) {
  const { name } = wordAt(source, place);
  if (!name.text) return null;
  const d = namesIn(situation(source, place, opts)).find((x) => x.name === name.text);
  if (!d) return null;
  const span = { line: d.line, column: d.column, endLine: d.line, endColumn: d.column + d.name.length };
  return d.kind === 'import' ? { ...span, source: d.source } : span;
}

/**
 * The outline of the file, for an editor's symbol list: components, and under each what it declares.
 * @param {string} source
 * @returns {Array<Span & { name: string, kind: string, detail: string, children: Array<Span & { name: string, kind: string, detail: string }> }>}
 */
export function symbols(source, opts = {}) {
  const o = outline(source, opts), lines = source.split('\n');
  return o.components.map((c) => ({
    name: c.name, kind: 'component', detail: `(${c.members.filter((m) => m.kind === 'prop').map((m) => (m.rest ? '...' : '') + m.name).join(', ')})`,
    line: c.line, column: 1, endLine: c.endLine, endColumn: (lines[c.endLine - 1] ?? '').length + 1,
    children: c.members.filter((m) => m.kind !== 'prop').map((m) => ({ name: m.name, kind: m.kind, detail: m.kind, line: m.line, column: m.column, endLine: m.line, endColumn: m.column + m.name.length })),
  }));
}

/**
 * The repairs on offer at a place: what `--fix` would do there (`safe: true`), and the names
 * that were probably meant (`safe: false`: for a person to accept).
 * @param {string} source
 * @param {Place} place
 * @param {{ rules?: Record<string, string|number> }} [opts]
 * @returns {Array<{ title: string, rule: string, safe: boolean, edit: Span & { text: string } }>}
 */
export function codeActions(source, place, opts = {}) {
  const starts = lineStartsOf(source), out = [];
  for (const i of lintCode(source, opts).issues) {
    const inside = (place.line > i.line || (place.line === i.line && place.column >= i.column)) && (place.line < i.endLine || (place.line === i.endLine && place.column <= i.endColumn));
    if (!inside && !(place.line === i.line && i.fix)) continue;
    for (const [r, safe, title] of [[i.fix, true, i.rule === 'no-unused-import' ? 'Remove the unused names from this import' : `Fix: ${i.rule}`], [i.suggest, false, i.suggest?.title]]) {
      if (!r) continue;
      const a = placeAt(starts, r.range[0]), b = placeAt(starts, r.range[1]);
      out.push({ title, rule: i.rule, safe, edit: { line: a.line, column: a.column, endLine: b.line, endColumn: b.column, text: r.text } });
    }
  }
  return out;
}

/**
 * The file with its whitespace tidied (see formatCode: the result always compiles to the same program).
 * @param {string} source
 * @param {object} [options]
 * @returns {string}
 */
export function format(source, options = {}) {
  return formatCode(source, options);
}
