/**
 * Clarity.js — a component as TypeScript sees it (1.4)
 *
 * TypeScript cannot read a `.clarity` file, so to check one it is given a stand-in: a piece of
 * TypeScript that says, in TypeScript's own terms, what the component says. State is a `let`, a
 * computed a `const`, an action a function, the template the statements that read what it reads:
 * `{ expr }` evaluates `expr`, `<when test={ a }>` is an `if` (so a test narrows what is inside it),
 * `<list>` a `for … of`, a component's tag a call with its attributes as the props.
 *
 * Every piece of code the author wrote is copied as it stands, and the stand-in remembers where each
 * copy came from: what TypeScript says about the stand-in is said again at the line and column of the
 * `.clarity` file. What it says about text that was only made up here has no place there, and is left out.
 *
 * Nothing here touches the disk, and `typescript` is handed in: this also runs in an editor.
 *
 * Author: Özdemir Şarman
 */

import { Parser } from './parser.js';

/** What the stand-ins lean on. Local to each one (a stand-in is a module), so nothing leaks between files. */
const PRELUDE = `declare const __any: any;
declare function __out(...values: unknown[]): void;
declare function __computed<T>(read: () => T): T;
declare function __deferred<T>(read: () => T): T & { readonly pending: boolean };
declare function __run(body: () => unknown): void;
type __Item<T> = 0 extends (1 & T) ? any : T extends readonly (infer U)[] ? U : T extends Iterable<infer U> ? U : T extends ArrayLike<infer U> ? U : never;
declare function __each<T extends Iterable<unknown> | ArrayLike<unknown> | null | undefined>(items: T): Iterable<[__Item<T>, number]>;
type __Bare<C> = C extends (...args: any) => any ? (Parameters<C> extends [] ? (props?: {}) => ReturnType<C> : C) : C;
declare function __on<E>(handler: ((e: E) => unknown) | null | undefined): void;
declare function __h<F>(handler: F): F;
declare function __ref<T>(element: T): void;
interface __Fragment { readonly children: Element[]; addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void; removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void; dispatchEvent(event: Event): boolean; focus(options?: FocusOptions): boolean; focusLast(options?: FocusOptions): boolean; blur(): void; observeUsing(observer: { observe(el: Element): void; unobserve(el: Element): void }): void; unobserveUsing(observer: { observe(el: Element): void; unobserve(el: Element): void }): void; getClientRects(): DOMRect[]; getRootNode(options?: GetRootNodeOptions): Node; compareDocumentPosition(node: Node): number; scrollIntoView(options?: boolean | ScrollIntoViewOptions): void }
type __Element<T extends string> = T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : T extends keyof SVGElementTagNameMap ? SVGElementTagNameMap[T] : HTMLElement;
type __Native<K extends string> = K extends keyof HTMLElementEventMap ? HTMLElementEventMap[K] : K extends keyof SVGElementEventMap ? SVGElementEventMap[K] : CustomEvent<any>;
type __Event<K extends string, T extends string> = __Native<K> & (T extends "input" | "textarea" | "select" ? { readonly currentTarget: __Element<T>; readonly target: __Element<T> } : { readonly currentTarget: __Element<T> });
`;

/** Tags the compiler itself answers for: their attributes are read, they are not called as components. */
const BUILT_IN = new Set(['Provider', 'Outlet', 'Route', 'Link', 'Portal', 'portal', 'Suspense', 'Component', 'activity', 'Activity', 'fragment', 'defer']);

/** What TypeScript says about a stand-in that is about the stand-in, not the component: unused names. */
export const NOT_ABOUT_THE_COMPONENT = new Set([6133, 6138, 6192, 6196, 6198, 6199, 6205]);

const IDENT = /^[A-Za-z_$][\w$]*$/;
const key = (name) => (IDENT.test(name) ? name : JSON.stringify(name));

/** Does this piece of code wait (`await`, `for await`) outside any function of its own? Then what holds it is async. */
function waits(node) {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some(waits);
  if (node.type === 'AwaitExpression' || (node.type === 'ForOfStatement' && node.await)) return true;
  if (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression') return false;
  for (const k in node) { if (k !== 'loc' && k !== 'type' && waits(node[k])) return true; }
  return false;
}

/** The text of a stand-in as it grows, and where each part came from. */
class Writer {
  constructor(source) { this.source = source; this.parts = []; this.at = 0; this.segments = []; }
  /** Text made up here. `anchor: [from, to]` in the source: where to point when TypeScript points at it. */
  raw(text, anchor) {
    if (anchor) this.segments.push({ at: this.at, length: text.length, anchor });
    this.parts.push(text); this.at += text.length;
    return this;
  }
  /** Text as the author wrote it: source[from, to). */
  copy(from, to) {
    if (to <= from) return this;
    this.segments.push({ at: this.at, length: to - from, from });
    this.parts.push(this.source.slice(from, to)); this.at += to - from;
    return this;
  }
  text() { return this.parts.join(''); }
}

/**
 * @typedef {object} Shadow
 * @property {string} code         the stand-in: TypeScript
 * @property {object} ast          the component file's tree
 * @property {(start: number, length?: number) => { start: number, end: number } | null} sourceAt
 *   where a place in the stand-in is in the `.clarity` text; null when it is in text made up here
 */

/**
 * The stand-in for a `.clarity` file.
 *
 * @param {string} source
 * @param {{ typescript: object }} options   `typescript`: the module (the file is read as TypeScript)
 * @returns {Shadow}
 * @throws the parser's error when the file does not parse
 */
export function shadowOf(source, options = {}) {
  const parser = new Parser(null, source, { typescript: options.typescript });
  const ast = parser.parse();
  const w = new Writer(source);

  // ── places ──
  const lineStarts = [0];
  for (let i = 0; i < source.length; i++) if (source[i] === '\n') lineStarts.push(i + 1);
  const offsetOf = (loc) => (loc ? (lineStarts[loc.line - 1] ?? 0) + loc.col - 1 : 0);
  /** Where `name` is written, at or after a place. */
  const nameAfter = (name, from) => { const at = source.indexOf(name, from); return at < 0 ? null : [at, at + name.length]; };
  const writtenOf = (node) => node.written ?? (typeof node.start === 'number' ? [node.start, node.end] : null);

  /** An expression, in parentheses, as written. */
  const expr = (node, anchor) => {
    const at = writtenOf(node);
    if (at) { w.raw('('); w.copy(at[0], at[1]); w.raw(')'); }
    else if (node.type === 'Identifier') w.raw(node.name, anchor);          // `:row` standing for `:row={ row }`
    else if (node.type === 'Literal') w.raw(JSON.stringify(node.value));
    else w.raw('__any');
  };
  const type = (range) => w.copy(range[0], range[1]);

  // ── the top of the file, in the order it was written ──
  const top = [];
  for (const imp of ast.imports ?? []) top.push({ at: imp.estree.start, write: () => { w.copy(imp.estree.start, imp.estree.end); w.raw('\n'); } });
  for (const t of [...(ast.typeImports ?? []), ...(ast.types ?? [])]) top.push({ at: t.start, write: () => { w.copy(t.start, t.end); w.raw('\n'); } });
  for (const s of ast.stores ?? []) top.push({ at: offsetOf(s.loc), write: () => store(s) });
  ast.components.forEach((c, i) => top.push({ at: offsetOf(c.loc), write: () => component(c, i === ast.components.length - 1) }));
  top.sort((a, b) => a.at - b.at);

  const declared = new Set([...(ast.imports ?? []).flatMap((i) => i.names), ...ast.components.map((c) => c.name)]);

  /**
   * `let name: Type = value`: checked as any variable is, and said as TypeScript says it. Then the
   * variable is given anything once, so that what it holds first does not narrow what it may hold
   * later (`state picked: Row | null = null` is not "always null" to what reads it below, and
   * `state on = true` is not "always true"). A value TypeScript itself waits to learn the type of
   * (`null`, `[]` with no type written) is left to it.
   */
  function variable(word, d, init) {
    const at = nameAfter(d.name, offsetOf(d.loc));
    w.raw(`${word} `); w.raw(d.name, at);
    if (d.typeRange) { w.raw(': '); type(d.typeRange); }
    w.raw(' = '); expr(init); w.raw(';');
    const open = !d.typeRange && ((init.type === 'Literal' && init.value === null) || (init.type === 'Identifier' && init.name === 'undefined') || (init.type === 'ArrayExpression' && init.elements.length === 0));
    if (!open) w.raw(` ${d.name} = __any;`);
    w.raw('\n');
  }

  function store(s) { variable('export let', s, s.init); }

  function component(c, last) {
    const params = c.params ?? [];
    const rest = params.find((p) => p.rest);
    const named = params.filter((p) => !p.rest);
    const generics = c.typeParams?.length ? `<${c.typeParams.map((t) => t.name).join(', ')}>` : '';
    const declareGenerics = () => { if (c.typeParamsRange) w.copy(c.typeParamsRange[0], c.typeParamsRange[1]); };

    // What a caller hands over. (A type, not an interface: it is then also "an object of anything" to
    // what asks for one, as `mount(App, el, props)` does.)
    w.raw(`export type ${c.name}Props`); declareGenerics(); w.raw(' = {\n');
    for (const p of named) {
      const at = typeof p.at === 'number' ? [p.at, p.at + p.name.length] : null;
      // With no type written a parameter is anything, nothing included: what is not typed is not asked for.
      w.raw('  '); w.raw(p.name, at); if (p.optional || p.default || !p.typeRange) w.raw('?');
      if (p.typeRange) { w.raw(': '); type(p.typeRange); }
      else {
        // No type written: a default that is a plain value says what it is; else it is whatever
        // TypeScript makes of a member with no type (an error where the project asks for types).
        const d = p.default;
        const plain = d?.type === 'Literal' ? typeof d.value : d?.type === 'TemplateLiteral' ? 'string'
          : d?.type === 'UnaryExpression' && d.argument?.type === 'Literal' && typeof d.argument.value === 'number' ? 'number' : null;
        if (plain === 'string' || plain === 'number' || plain === 'boolean') w.raw(`: ${plain}`);
      }
      w.raw(';\n');
    }
    if (!named.some((p) => p.name === 'children')) w.raw('  children?: any;\n');
    if (rest) w.raw('  [attribute: string]: any;\n');
    w.raw('};\n');

    // (The props may be left out by something that is not a tag, as the declarations say too: `mount(App, el)`.
    // A tag always hands them over, so what must be given is still asked for there.)
    w.raw(`export function ${c.name}`); declareGenerics(); w.raw(`(__props: ${c.name}Props${generics} = __any): HTMLElement {\n`);
    // Each parameter is a variable of the component. One with a type and a default is held to its
    // type (a default that is something else is told at the parameter), and then given anything once,
    // as a state is, so that the default does not narrow it.
    for (const p of params) {
      const name = () => { if (typeof p.at === 'number') w.copy(p.at, p.at + p.name.length); else w.raw(p.name); };
      if (p.rest) { w.raw('const '); name(); w.raw(': { [attribute: string]: any } = __props;\n'); continue; }
      w.raw('let '); name();
      if (p.default && p.typeRange) { w.raw(': '); type(p.typeRange); }
      w.raw(` = __props.${p.name}`);
      if (p.default) { w.raw(' ?? '); expr(p.default); }
      w.raw(';');
      if (p.default && p.typeRange) w.raw(` ${p.name} = __any;`);
      w.raw('\n');
    }
    if (!params.some((p) => p.name === 'children')) w.raw('const children: any = __props.children;\n');

    const refs = new Map(c.body.filter((n) => n.type === 'RefDecl').map((r) => [r.name, r]));
    const render = c.body.find((n) => n.type === 'RenderBlock');
    if (c.server) w.raw('void (async () => {\n');      // a server component's code may wait (`await`)

    for (const n of c.body) {
      switch (n.type) {
        case 'StateDecl': variable('let', n, n.init); break;
        case 'AsyncStateDecl':
          variable('let', n, n.init);
          w.raw(`let ${n.name}Loading = __any as boolean; let ${n.name}Error = __any as string;\n`);
          break;
        case 'ComputedDecl': {
          w.raw('const '); w.raw(n.name, nameAfter(n.name, offsetOf(n.loc))); w.raw(n.deferred ? ' = __deferred' : ' = __computed');
          if (n.typeRange) { w.raw('<'); type(n.typeRange); w.raw('>'); }
          w.raw('(() => '); expr(n.expr); w.raw(');\n');
          break;
        }
        case 'RefDecl': {
          // Nothing until the element is there, so: the type written (or the element it is put on), or null.
          w.raw('let '); w.raw(n.name, nameAfter(n.name, offsetOf(n.loc))); w.raw(' = __any as ');
          if (n.typeRange) { w.raw('('); type(n.typeRange); w.raw(') | null'); }
          else { const tag = render ? refTag(render.root, n.name) : null; w.raw(tag === 'fragment' ? '__Fragment | null' : tag ? `__Element<${JSON.stringify(tag)}> | null` : 'any'); }
          w.raw(';\n');
          break;
        }
        case 'EffectDecl': case 'OnMountBlock': case 'OnCleanupBlock': case 'BeforeMountBlock':
          w.raw('__run(async () => '); w.copy(n.body.start, n.body.end); w.raw(');\n');
          break;
        case 'ActionDecl':
          if (n.isAsync || waits(n.body)) w.raw('async ');
          w.raw('function '); w.raw(n.name, nameAfter(n.name, offsetOf(n.loc))); signature(n); w.raw('\n');
          break;
        case 'JSDecl': { const at = writtenOf(n.stmt); w.copy(at[0], at[1]); w.raw('\n'); break; }
        case 'TypeDecl': w.copy(n.start, n.end); w.raw('\n'); break;
        case 'ServerBlock':
          for (const d of n.data ?? []) { w.raw('__run(async () => { __out('); expr(d.init); w.raw('); });\n'); }
          break;
        default: break;        // style, ai: nothing TypeScript has a say in
      }
    }

    if (render) { w.raw('{\n'); element(render.root, { refs }); w.raw('}\n'); }
    if (c.server) w.raw('})();\n');
    w.raw('return __any;\n}\n');
    if (last) w.raw(`export default ${c.name};\n`);
  }

  /**
   * An action's parameters and body, as written. A parameter that is only a name (no type, no default)
   * may be left out by a caller, as it could when the component was JavaScript: `?` is put after it,
   * from the last parameter backwards for as long as that holds. (Where the project asks for types,
   * TypeScript still says the parameter has none.)
   */
  function signature(action) {
    const params = action.paramNodes ?? [];
    const bare = (p) => p.type === 'Identifier' && /^\s*[,)]/.test(source.slice(p.end, p.end + 200));
    let from = params.length;
    while (from > 0 && (bare(params[from - 1]) || params[from - 1].type === 'AssignmentPattern' || params[from - 1].type === 'RestElement' || /^\s*\?/.test(source.slice(params[from - 1].end, params[from - 1].end + 20)))) from--;
    let at = action.start;
    params.forEach((p, i) => { if (i >= from && bare(p)) { w.copy(at, p.end); w.raw('?'); at = p.end; } });
    w.copy(at, action.body.end);
  }

  /** The tag a ref is first put on (a plain element's), to know what it holds when no type was written. */
  function refTag(node, name) {
    if (!node || node.type !== 'JSXElement') return null;
    const plain = node.tag && !/^[A-Z]/.test(node.tag) && !node.tag.includes('.');
    if (plain && node.attrs.some((a) => a.type === 'Attr' && a.name === 'ref' && a.value?.type === 'Identifier' && a.value.name === name)) return node.tag;
    for (const child of node.children ?? []) { const got = refTag(child, name); if (got) return got; }
    return null;
  }

  // ── the template ──

  const attrOf = (node, name) => node.attrs.find((a) => a.type === 'Attr' && a.name === name);
  /** Where an attribute's name is written. */
  const attrAt = (a) => {
    const from = offsetOf(a.loc);
    const written = a.type === 'EventAttr' ? `on:${a.event}` : a.type === 'BindAttr' ? `bind:${a.prop}` : a.type === 'Attr' ? a.name : '';
    return [from, from + Math.max(written.length, 1)];
  };
  const children = (list, cx) => { for (const child of list ?? []) element(child, cx); };

  /** `let:` names of a scoped slot: anything, until a slot says what it hands over. */
  function lets(node) {
    const found = node.attrs.filter((a) => a.type === 'LetAttr');
    for (const a of found) w.raw(`let ${a.pattern}: any = __any;\n`);
    return found.length > 0;
  }

  /** A handler as a function of the event: what is written, or the statement wrapped as the compiler wraps it. */
  function handler(a) {
    const h = a.handler;
    const callable = h.type === 'ArrowFunctionExpression' || h.type === 'FunctionExpression' || h.type === 'Identifier' || h.type === 'MemberExpression'
      || (h.type === 'ChainExpression' && h.expression.type === 'MemberExpression');
    if (callable) return { write: () => expr(h), wrapped: false };
    return { write: () => { w.raw(`${waits(h) ? 'async ' : ''}(e) => { `); expr(h); w.raw('; }'); }, wrapped: true };
  }

  /** The attributes of something that is not called: each is read. */
  function readAttrs(node, cx, eventType) {
    for (const a of node.attrs) {
      if (a.type === 'SpreadAttr') { w.raw('__out('); expr(a.expr); w.raw(');\n'); continue; }
      if (a.type === 'EventAttr') { w.raw(`__on<${eventType(a)}>(`); handler(a).write(); w.raw(');\n'); continue; }
      if (a.type === 'BindAttr') { expr(a.signal); w.raw(' = __any;\n'); continue; }
      if (a.type !== 'Attr' || a.value?.type === 'Literal') continue;
      if (a.name === 'ref' && a.value.type === 'Identifier' && cx.refs.has(a.value.name) && eventType.tag) {
        w.raw('__ref<typeof '); w.copy(a.value.start, a.value.end); w.raw('>', attrAt(a)); w.raw('(__any as ', attrAt(a)); w.raw(`__Element<${JSON.stringify(eventType.tag)}>`, attrAt(a)); w.raw(');\n');
        continue;
      }
      w.raw('__out('); expr(a.value, attrAt(a)); w.raw(');\n');
    }
  }

  function element(node, cx) {
    if (node.type === 'JSXExpr') { w.raw('__out('); expr(node.expr); w.raw(');\n'); return; }
    if (node.type !== 'JSXElement') return;
    const tag = node.tag;
    const anyEvent = () => 'any';

    if (tag === '') return children(node.children, cx);

    if (tag === 'when') {
      const test = attrOf(node, 'test') ?? attrOf(node, 'cond');
      const at = node.children.findIndex((c) => c.type === 'JSXElement' && c.tag === 'else');
      w.raw('if ('); if (test) expr(test.value, attrAt(test)); else w.raw('true'); w.raw(') {\n');
      children(at >= 0 ? node.children.slice(0, at) : node.children, cx);
      w.raw('}');
      if (at >= 0) { w.raw(' else {\n'); children(node.children[at].children, cx); w.raw('}'); }
      w.raw('\n');
      return;
    }

    if (tag === 'list') {
      const items = attrOf(node, 'items') ?? attrOf(node, 'each') ?? attrOf(node, 'of');
      const as = attrOf(node, 'as'), index = attrOf(node, 'index'), k = attrOf(node, 'key');
      const item = as?.value?.type === 'Literal' ? String(as.value.value) : 'item';
      const i = index?.value?.type === 'Literal' ? String(index.value.value) : null;
      w.raw('for (const ['); w.raw(item, as ? attrAt(as) : null); w.raw(', '); w.raw(i ?? '__index', index ? attrAt(index) : null); w.raw('] of __each(');
      if (items) expr(items.value, attrAt(items)); else w.raw('[]');
      w.raw(')) {\n');
      if (k && k.value.type !== 'Literal') {
        // a function of the row, or an expression that reads the row
        if (k.value.type === 'ArrowFunctionExpression' || k.value.type === 'FunctionExpression') { w.raw('__h<(row: typeof '); w.raw(item); w.raw(', index: number) => unknown>('); expr(k.value); w.raw(');\n'); }
        else { w.raw('__out('); expr(k.value); w.raw(');\n'); }
      }
      children(node.children, cx);
      w.raw('}\n');
      return;
    }

    if (tag === 'catch') {
      const fallback = attrOf(node, 'fallback');
      if (fallback && fallback.value.type !== 'Literal') { w.raw('{ const err: any = __any, error: any = __any; __out('); expr(fallback.value); w.raw('); }\n'); }
      return children(node.children, cx);
    }

    if (tag === 'slot' || tag === 'else' || tag === 'template' || (BUILT_IN.has(tag) && !(tag === 'Link' && declared.has('Link')))) {
      w.raw('{\n'); lets(node); readAttrs(node, cx, anyEvent); children(node.children, cx); w.raw('}\n');
      return;
    }

    const at = offsetOf(node.loc) + 1;                    // the tag's name, after `<`
    const name = [at, at + tag.length];

    if (/^[A-Z]/.test(tag) || tag.includes('.')) {
      // A component: called with what its attributes hand over. (`slot="…"` says where this goes in its
      // parent, it is not handed over.)
      for (const a of node.attrs) if (a.type === 'BindAttr') { expr(a.signal); w.raw(' = __any;\n'); }
      const bare = !node.attrs.some((a) => a.type !== 'LetAttr' && !(a.type === 'Attr' && a.name === 'slot')) && !node.children?.length;
      if (bare) { w.raw('('); w.copy(name[0], name[1]); w.raw(' as __Bare<typeof '); w.copy(name[0], name[1]); w.raw('>)'); }
      else w.copy(name[0], name[1]);
      w.raw('('); w.raw('{', name);
      let first = true;
      const sep = () => { w.raw(first ? ' ' : ', '); first = false; };
      for (const a of node.attrs) {
        if (a.type === 'SpreadAttr') { sep(); w.raw('...'); expr(a.expr); continue; }
        if (a.type === 'EventAttr') {
          const h = handler(a);
          sep(); w.raw(key(`on${a.event ? a.event[0].toUpperCase() + a.event.slice(1) : ''}`), attrAt(a)); w.raw(': ');
          if (h.wrapped) { w.raw('__h('); h.write(); w.raw(')'); } else h.write();
          continue;
        }
        if (a.type === 'BindAttr') { sep(); w.raw(key(a.prop), attrAt(a)); w.raw(': '); expr(a.signal); continue; }
        if (a.type !== 'Attr') continue;
        if (a.name === 'slot' && a.value?.type === 'Literal') continue;
        sep(); w.raw(key(a.name.startsWith(':') ? a.name.slice(1) : a.name), attrAt(a)); w.raw(': '); expr(a.value, attrAt(a));
      }
      if (node.children?.length) { sep(); w.raw('children: __any'); }
      w.raw(first ? '}' : ' }'); w.raw(');\n');
      if (node.children?.length) { w.raw('{\n'); lets(node); children(node.children, cx); w.raw('}\n'); }
      return;
    }

    // A plain element.
    const eventType = (a) => `__Event<${JSON.stringify(a.event)}, ${JSON.stringify(tag)}>`;
    eventType.tag = tag;
    const scoped = node.attrs.some((a) => a.type === 'LetAttr');
    if (scoped) { w.raw('{\n'); lets(node); }
    readAttrs(node, cx, eventType);
    children(node.children, cx);
    if (scoped) w.raw('}\n');
  }

  w.raw(PRELUDE);
  for (const item of top) item.write();
  if (!ast.components.length && !(ast.stores ?? []).length) w.raw('export {};\n');

  const code = w.text();
  const segments = w.segments;          // in the order written: ascending by `at`

  function sourceAt(start, length = 0) {
    let lo = 0, hi = segments.length - 1, found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (segments[mid].at <= start) { found = mid; lo = mid + 1; } else hi = mid - 1;
    }
    const seg = found >= 0 ? segments[found] : null;
    if (!seg || start >= seg.at + seg.length) {
      // Between two parts. A place that only *begins* in text made up here (the parenthesis put around
      // an expression) and runs into what was written is about what was written.
      const next = segments[found + 1];
      if (next && typeof next.from === 'number' && length > 0 && start + length > next.at && next.at - start <= 2) return sourceAt(next.at, Math.max(1, start + length - next.at));
      return null;
    }
    if (seg.anchor) return { start: seg.anchor[0], end: seg.anchor[1] };
    const from = seg.from + (start - seg.at);
    const to = Math.min(seg.from + seg.length, from + Math.max(length, 1));
    return { start: from, end: to };
  }

  return { code, ast, sourceAt };
}
