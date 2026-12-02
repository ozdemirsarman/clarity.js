/**
 * Clarity.js — scope-aware ESTree transform for signal reads and writes.
 *
 * The parser hands the code generator standard ESTree nodes (from acorn). This
 * module rewrites references to component signals and props, respecting JS
 * scoping and shadowing, and prints the result with astring:
 *
 *   read of a signal         count            → count.get()
 *   read of a prop           title            → _read(title)      (signal, computed or plain value)
 *   write to a signal        count = v        → count.set(v)
 *   compound write           count += v       → count.set(count.peek() + v)
 *   update                   count++          → count.set(count.peek() + 1)
 *   in-place mutation        user.name = v / items.push(v) / delete m.k / p.x++
 *                                             → _mutated(user, _mutRoot(user).name = v)
 *   explicit signal API      count.get() / count.set(v) / count.update(f) / count.peek() / count.notify()
 *                                             → left untouched (arity-checked, so
 *                                               Map#get(k) / Map#set(k, v) on a value still work)
 *   locals                   let s = 0; s = s + 1   → untouched (shadowing respected)
 *
 * Every transform works on a deep clone, so an AST node can be compiled more
 * than once (e.g. in "read" and "raw" mode) without interference.
 */

import { generate as astringGenerate } from 'astring';

// ─── Scope ────────────────────────────────────────────────────────────────────
// Binding kinds:
//   'signal' — a Clarity signal/computed (state, computed, ref, store, list item)
//   'prop'   — a component parameter: may be a signal, a computed or a plain value
//   'rest'   — a component's rest parameter: a plain object; `rest.name` is read like a prop
//   'local'  — an ordinary JS binding (shadows outer signals/props)
export class Scope {
  constructor(parent = null, bindings = null) {
    this.parent = parent;
    this.bindings = bindings instanceof Map ? bindings : new Map(bindings ?? []);
  }
  lookup(name) {
    for (let s = this; s; s = s.parent) {
      if (s.bindings.has(name)) return s.bindings.get(name);
    }
    return undefined;
  }
  declare(name, kind = 'local') { this.bindings.set(name, kind); }
  child(bindings) { return new Scope(this, bindings); }
  /** Does the parameter `name` (as seen from here) have a default value? Then a read falls back to it. */
  defaulted(name) {
    for (let s = this; s; s = s.parent) if (s.bindings.has(name)) return !!s.defaults?.has(name);
    return false;
  }
  /** Is `name` a `deferred` (a computed with a `pending` beside its value)? */
  isDeferred(name) {
    for (let s = this; s; s = s.parent) if (s.bindings.has(name)) return !!s.deferreds?.has(name);
    return false;
  }
  /** Is `name` a `ref` (it holds an element, not data)? */
  holdsElement(name) {
    for (let s = this; s; s = s.parent) if (s.bindings.has(name)) return !!s.elements?.has(name);
    return false;
  }
}

// Explicit signal-API calls on a signal/prop identifier are kept raw when the
// argument count matches the signal method's arity.
const SIGNAL_METHOD_ARITY = { get: 0, peek: 0, set: 1, update: 1, subscribe: 1, notify: 0 };

// Methods that change their receiver in place (Array, Map, Set). Calling one on
// a state (`items.push(x)`, `tags.add(t)`, `user.list.splice(i, 1)`) notifies it.
const MUTATING_METHODS = new Set([
  'push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'copyWithin',
  'set', 'add', 'delete', 'clear',
]);

const id = (name) => ({ type: 'Identifier', name });
const member = (obj, prop) => ({ type: 'MemberExpression', object: obj, property: id(prop), computed: false, optional: false });
const call = (callee, args = []) => ({ type: 'CallExpression', callee, arguments: args, optional: false });
const lit = (value) => ({ type: 'Literal', value });

function clone(node) {
  if (node === null || typeof node !== 'object') return node;
  if (Array.isArray(node)) return node.map(clone);
  if (node instanceof RegExp) return node;
  const out = {};
  for (const k in node) {
    if (k === 'range') continue;
    const v = node[k];
    if (k === 'loc') { out.loc = v; continue; }
    out[k] = (v && typeof v === 'object') ? (k === 'value' && v instanceof RegExp ? v : clone(v)) : v;
  }
  return out;
}

// ─── Binding collection ──────────────────────────────────────────────────────

/** Names bound by a pattern (Identifier, ObjectPattern, ArrayPattern, …). */
export function patternNames(p, out = []) {
  if (!p) return out;
  switch (p.type) {
    case 'Identifier': out.push(p.name); break;
    case 'ObjectPattern':
      for (const prop of p.properties) patternNames(prop.type === 'RestElement' ? prop.argument : prop.value, out);
      break;
    case 'ArrayPattern': for (const el of p.elements) patternNames(el, out); break;
    case 'RestElement': patternNames(p.argument, out); break;
    case 'AssignmentPattern': patternNames(p.left, out); break;
    default: break;
  }
  return out;
}

/** var declarations + function declarations hoisted to a function scope. */
function collectVarNames(node, out) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { node.forEach(n => collectVarNames(n, out)); return; }
  switch (node.type) {
    case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression':
    case 'ClassDeclaration': case 'ClassExpression':
      return; // separate scope
    case 'VariableDeclaration':
      if (node.kind === 'var') node.declarations.forEach(d => patternNames(d.id, out));
      node.declarations.forEach(d => collectVarNames(d.init, out));
      return;
    default:
      for (const k in node) {
        if (k === 'type' || k === 'loc' || k === 'start' || k === 'end') continue;
        const v = node[k];
        if (v && typeof v === 'object') collectVarNames(v, out);
      }
  }
}

/** let/const/class/function declarations directly inside a block. */
function collectLexicalNames(stmts, out) {
  for (const s of stmts ?? []) {
    if (!s) continue;
    if (s.type === 'VariableDeclaration' && s.kind !== 'var') s.declarations.forEach(d => patternNames(d.id, out));
    else if ((s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') && s.id) out.push(s.id.name);
    else if (s.type === 'ExportNamedDeclaration' && s.declaration) collectLexicalNames([s.declaration], out);
  }
  return out;
}

// ─── Transformer ─────────────────────────────────────────────────────────────

class Transformer {
  constructor(opts = {}) {
    this.reactive = false;      // a signal/prop was read (anywhere)
    this.topCall = false;       // a call outside nested functions (may read signals)
    this.hasAwait = false;      // top-level await (outside nested functions)
    this.used = new Set();      // runtime helpers referenced
    this.fnDepth = 0;
    this.opts = opts;
  }

  denied(name, kind) {
    // Agent-context access to ai:forbidden (or derived) state — always throws.
    const comp = this.opts.component ?? '?';
    return call(id('_aiThrowForbidden'), [lit(comp), lit(name), lit(kind)]);
  }

  readOf(name, kind, scope) {
    if (kind === 'forbidden') { this.used.add('_aiThrowForbidden'); return this.denied(name, 'read'); }
    if (kind && kind.startsWith('alias:')) return id(kind.slice(6));
    this.reactive = true;
    if (kind === 'signal') return call(member(id(name), 'get'));
    this.used.add('_read');
    // a parameter with a default (`component Badge(tone = "warm")`): the default stands in while nothing was handed over
    return call(id('_read'), scope?.defaulted(name) ? [id(name), id('_d_' + name)] : [id(name)]);
  }

  // Entry points
  expr(node, scope, parent = null) {
    return this.visit(node, scope, parent);
  }

  visit(node, scope, parent) {
    if (!node || typeof node !== 'object') return node;
    const m = this['v' + node.type];
    if (m) return m.call(this, node, scope, parent);
    return this.generic(node, scope);
  }

  generic(node, scope) {
    for (const k in node) {
      if (k === 'type' || k === 'start' || k === 'end') continue;
      const v = node[k];
      if (Array.isArray(v)) node[k] = v.map(x => (x && typeof x === 'object' && x.type) ? this.visit(x, scope, node) : x);
      else if (v && typeof v === 'object' && v.type) node[k] = this.visit(v, scope, node);
    }
    return node;
  }

  // ── Identifiers ──
  vIdentifier(node, scope) {
    const kind = scope.lookup(node.name);
    if (kind === 'signal' || kind === 'prop' || kind === 'forbidden') return this.readOf(node.name, kind, scope);
    if (kind && kind.startsWith('alias:')) return id(kind.slice(6));
    return node;
  }

  // ── Members & calls ──
  vMemberExpression(node, scope, parent) {
    // `rest.name` on a rest parameter: what it holds is as the caller handed it over (a live value is
    // still a signal), so a read goes through _read, as a parameter's does. Written to, it is left alone,
    // and so is `rest.ref` (a ref is handed on, not read).
    if (node.object.type === 'Identifier' && scope.lookup(node.object.name) === 'rest') {
      if (node.computed) node.property = this.visit(node.property, scope, node);
      const written = parent && ((parent.type === 'AssignmentExpression' && parent.left === node) || (parent.type === 'UpdateExpression' && parent.argument === node) || (parent.type === 'UnaryExpression' && parent.operator === 'delete'));
      if (written || (!node.computed && node.property.name === 'ref')) return node;
      node.optional = false;
      this.reactive = true;
      this.used.add('_read');
      return call(id('_read'), [node]);
    }
    // `shown.pending` on a `deferred shown = …`: whether it is still behind what it follows (read, reactive).
    if (!node.computed && node.object.type === 'Identifier' && node.property.type === 'Identifier' && node.property.name === 'pending' &&
        scope.lookup(node.object.name) === 'signal' && scope.isDeferred?.(node.object.name)) {
      this.reactive = true;
      return call(member(member(id(node.object.name), 'pending'), 'get'));
    }
    node.object = this.visit(node.object, scope, node);
    if (node.computed) node.property = this.visit(node.property, scope, node);
    return node;
  }

  vChainExpression(node, scope) {
    node.expression = this.visit(node.expression, scope, node);
    return node;
  }

  vCallExpression(node, scope) {
    if (this.fnDepth === 0) this.topCall = true;
    const c = node.callee;
    if (c.type === 'MemberExpression' && !c.computed && c.object.type === 'Identifier' &&
        c.property.type === 'Identifier' && Object.hasOwn(SIGNAL_METHOD_ARITY, c.property.name)) {
      const kind = scope.lookup(c.object.name);
      if (kind === 'forbidden') {
        this.used.add('_aiThrowForbidden');
        return this.denied(c.object.name, ['set', 'update'].includes(c.property.name) ? 'write' : 'read');
      }
      if ((kind === 'signal' || kind === 'prop') && node.arguments.length === SIGNAL_METHOD_ARITY[c.property.name]) {
        // Explicit signal API — keep the receiver raw. A read through .get()
        // is still a reactive read.
        if (c.property.name === 'get') this.reactive = true;
        node.arguments = node.arguments.map(a => this.visit(a, scope, node));
        return node;
      }
    }
    if (c.type === 'MemberExpression' && !c.computed && c.property.type === 'Identifier' &&
        MUTATING_METHODS.has(c.property.name)) {
      const root = this.mutRoot(c.object, scope);
      if (root && scope.lookup(root) !== 'forbidden') {
        node.callee.object = c.object.type === 'Identifier'
          ? (this.used.add('_mutRoot'), this.reactive = true, call(id('_mutRoot'), [id(root)]))
          : this.mutTarget(c.object, root, scope);
        node.arguments = node.arguments.map(a => this.visit(a, scope, node));
        return this.mutated(root, node);
      }
    }
    node.callee = this.visit(node.callee, scope, node);
    node.arguments = node.arguments.map(a => this.visit(a, scope, node));
    return node;
  }

  vNewExpression(node, scope) {
    if (this.fnDepth === 0) this.topCall = true;
    node.callee = this.visit(node.callee, scope, node);
    node.arguments = node.arguments.map(a => this.visit(a, scope, node));
    return node;
  }

  vTaggedTemplateExpression(node, scope) {
    if (this.fnDepth === 0) this.topCall = true;
    return this.generic(node, scope);
  }

  vAwaitExpression(node, scope) {
    if (this.fnDepth === 0) this.hasAwait = true;
    node.argument = this.visit(node.argument, scope, node);
    return node;
  }

  vForOfStatement(node, scope) {
    if (node.await && this.fnDepth === 0) this.hasAwait = true;
    const inner = scope.child();
    if (node.left.type === 'VariableDeclaration') {
      for (const d of node.left.declarations) for (const n of patternNames(d.id)) inner.declare(n);
      node.left = this.vVariableDeclaration(node.left, inner);
    } else {
      node.left = this.assignTarget(node.left, inner);
    }
    node.right = this.visit(node.right, scope, node);
    node.body = this.visit(node.body, inner, node);
    return node;
  }

  vForInStatement(node, scope) { return this.vForOfStatement(node, scope); }

  vForStatement(node, scope) {
    const inner = scope.child();
    if (node.init?.type === 'VariableDeclaration') {
      for (const d of node.init.declarations) for (const n of patternNames(d.id)) inner.declare(n);
    }
    if (node.init) node.init = this.visit(node.init, inner, node);
    if (node.test) node.test = this.visit(node.test, inner, node);
    if (node.update) node.update = this.visit(node.update, inner, node);
    node.body = this.visit(node.body, inner, node);
    return node;
  }

  // ── Objects ──
  vProperty(node, scope) {
    if (node.computed) node.key = this.visit(node.key, scope, node);
    if (node.shorthand && node.value.type === 'Identifier') {
      const kind = scope.lookup(node.value.name);
      if (kind === 'signal' || kind === 'prop' || kind === 'forbidden' || (kind && kind.startsWith('alias:'))) {
        node.shorthand = false;
        node.value = this.readOf(node.value.name, kind, scope);
        return node;
      }
      return node;
    }
    node.value = this.visit(node.value, scope, node);
    return node;
  }

  vPropertyDefinition(node, scope) {
    if (node.computed) node.key = this.visit(node.key, scope, node);
    if (node.value) {
      this.fnDepth++;
      node.value = this.visit(node.value, scope.child([['this', 'local']]), node);
      this.fnDepth--;
    }
    return node;
  }

  vMethodDefinition(node, scope) {
    if (node.computed) node.key = this.visit(node.key, scope, node);
    node.value = this.visit(node.value, scope, node);
    return node;
  }

  vClassDeclaration(node, scope) {
    // name is declared by the enclosing block pre-pass
    if (node.superClass) node.superClass = this.visit(node.superClass, scope, node);
    node.body = this.generic(node.body, scope);
    return node;
  }

  vClassExpression(node, scope) {
    const inner = node.id ? scope.child([[node.id.name, 'local']]) : scope;
    if (node.superClass) node.superClass = this.visit(node.superClass, scope, node);
    node.body = this.generic(node.body, inner);
    return node;
  }

  vMetaProperty(node) { return node; }
  vLiteral(node) { return node; }
  vThisExpression(node) { return node; }
  vSuper(node) { return node; }
  vTemplateElement(node) { return node; }
  vLabeledStatement(node, scope) { node.body = this.visit(node.body, scope, node); return node; }
  vBreakStatement(node) { return node; }
  vContinueStatement(node) { return node; }

  // ── Functions ──
  fn(node, scope) {
    const inner = scope.child();
    if (node.type === 'FunctionExpression' && node.id) inner.declare(node.id.name);
    if (node.type !== 'ArrowFunctionExpression') inner.declare('arguments');
    for (const p of node.params) for (const n of patternNames(p)) inner.declare(n);
    if (node.body.type === 'BlockStatement') {
      const vars = [];
      collectVarNames(node.body.body, vars);
      for (const n of vars) inner.declare(n);
    }
    this.fnDepth++;
    node.params = node.params.map(p => this.pattern(p, inner));
    if (node.body.type === 'BlockStatement') node.body = this.block(node.body, inner, true);
    else node.body = this.visit(node.body, inner, node);
    this.fnDepth--;
    return node;
  }
  vFunctionExpression(node, scope) { return this.fn(node, scope); }
  vArrowFunctionExpression(node, scope) { return this.fn(node, scope); }
  vFunctionDeclaration(node, scope) { return this.fn(node, scope); }

  // ── Blocks / declarations ──
  block(node, scope, reuseScope = false) {
    const inner = reuseScope ? scope : scope.child();
    for (const n of collectLexicalNames(node.body, [])) inner.declare(n);
    node.body = node.body.map(s => this.visit(s, inner, node));
    return node;
  }
  vBlockStatement(node, scope) { return this.block(node, scope); }
  vStaticBlock(node, scope) { return this.block(node, scope); }

  vSwitchStatement(node, scope) {
    node.discriminant = this.visit(node.discriminant, scope, node);
    const inner = scope.child();
    for (const c of node.cases) for (const n of collectLexicalNames(c.consequent, [])) inner.declare(n);
    node.cases = node.cases.map(c => {
      if (c.test) c.test = this.visit(c.test, inner, c);
      c.consequent = c.consequent.map(s => this.visit(s, inner, c));
      return c;
    });
    return node;
  }

  vCatchClause(node, scope) {
    const inner = scope.child();
    if (node.param) for (const n of patternNames(node.param)) inner.declare(n);
    if (node.param) node.param = this.pattern(node.param, inner);
    node.body = this.block(node.body, inner, false);
    return node;
  }

  vVariableDeclaration(node, scope) {
    for (const d of node.declarations) {
      d.id = this.pattern(d.id, scope);
      if (d.init) d.init = this.visit(d.init, scope, d);
    }
    return node;
  }

  /** Visit default values / computed keys inside a binding pattern. */
  pattern(p, scope) {
    if (!p) return p;
    switch (p.type) {
      case 'Identifier': return p;
      case 'AssignmentPattern':
        p.left = this.pattern(p.left, scope);
        p.right = this.visit(p.right, scope, p);
        return p;
      case 'ObjectPattern':
        p.properties = p.properties.map(prop => {
          if (prop.type === 'RestElement') { prop.argument = this.pattern(prop.argument, scope); return prop; }
          if (prop.computed) prop.key = this.visit(prop.key, scope, prop);
          prop.value = this.pattern(prop.value, scope);
          return prop;
        });
        return p;
      case 'ArrayPattern':
        p.elements = p.elements.map(e => this.pattern(e, scope));
        return p;
      case 'RestElement':
        p.argument = this.pattern(p.argument, scope);
        return p;
      case 'MemberExpression':
        return this.visit(p, scope, null);
      default:
        return p;
    }
  }

  // ── In-place mutation of a state (user.name = x, items.push(x)) ──
  /** The state/prop at the root of a member chain (`user` in `user.a.b`), or null. */
  mutRoot(node, scope) {
    let o = node;
    while (o && o.type === 'MemberExpression') o = o.object;
    if (o && o.type === 'Identifier') {
      const kind = scope.lookup(o.name);
      // A ref holds an element, and an element is not data: `box.scrollTop = 0` or `box.classList.add(…)`
      // changes the page, not what the component knows, so nothing that reads `box` is told. (It used
      // to be: an effect that read a ref and set something on its element then ran itself for ever.)
      if ((kind === 'signal' || kind === 'prop') && !scope.holdsElement?.(o.name)) return o.name;
    }
    return null;
  }

  /** Visit a member chain rooted at state `name`, reading the root via _mutRoot (untracked). */
  mutTarget(node, name, scope) {
    let o = node;
    const chain = [];
    while (o.type === 'MemberExpression') { chain.push(o); o = o.object; }
    // computed keys along the chain are ordinary reads
    for (const m of chain) if (m.computed) m.property = this.visit(m.property, scope, m);
    chain[chain.length - 1].object = call(id('_mutRoot'), [id(name)]);
    this.used.add('_mutRoot');
    this.reactive = true;
    return node;
  }

  mutated(name, expr) {
    this.used.add('_mutated');
    return call(id('_mutated'), [id(name), expr]);
  }

  // ── Writes ──
  assignTarget(target, scope) {
    if (target.type === 'Identifier') {
      const kind = scope.lookup(target.name);
      if (kind === 'signal' || kind === 'prop') {
        throw new TransformError(`Destructuring assignment to reactive '${target.name}' is not supported — assign it directly`, target);
      }
      return target;
    }
    return this.pattern(target, scope);
  }

  vAssignmentExpression(node, scope, parent) {
    const left = node.left;
    if (left.type === 'Identifier') {
      const kind = scope.lookup(left.name);
      if (kind === 'forbidden') { this.used.add('_aiThrowForbidden'); return this.denied(left.name, 'write'); }
      if (kind === 'signal' || kind === 'prop') {
        const right = this.visit(node.right, scope, node);
        const name = left.name;
        const valueFor = (cur) => {
          if (node.operator === '=') return right;
          const op = node.operator.slice(0, -1);
          const isLogical = op === '&&' || op === '||' || op === '??';
          return { type: isLogical ? 'LogicalExpression' : 'BinaryExpression', operator: op, left: cur, right };
        };
        if (kind === 'signal') {
          return call(member(id(name), 'set'), [valueFor(call(member(id(name), 'peek')))]);
        }
        // prop: may be a writable signal passed by the parent, or a plain value
        this.used.add('_isReactive');
        return {
          type: 'ConditionalExpression',
          test: call(id('_isReactive'), [id(name)]),
          consequent: call(member(id(name), 'set'), [valueFor(call(member(id(name), 'peek')))]),
          alternate: { type: 'AssignmentExpression', operator: node.operator, left: id(name), right: clone(right) },
        };
      }
      node.right = this.visit(node.right, scope, node);
      return node;
    }
    if (left.type === 'MemberExpression') {
      const root = this.mutRoot(left, scope);
      if (root) {
        node.left = this.mutTarget(left, root, scope);
        node.right = this.visit(node.right, scope, node);
        return this.mutated(root, node);
      }
    }
    if (left.type === 'ObjectPattern' || left.type === 'ArrayPattern') {
      node.left = this.assignTarget(left, scope);
    } else {
      node.left = this.visit(left, scope, node);  // member expression: obj is read
    }
    node.right = this.visit(node.right, scope, node);
    return node;
  }

  vUpdateExpression(node, scope, parent) {
    const arg = node.argument;
    if (arg.type === 'Identifier') {
      const kind = scope.lookup(arg.name);
      if (kind === 'forbidden') { this.used.add('_aiThrowForbidden'); return this.denied(arg.name, 'write'); }
      if (kind === 'signal' || kind === 'prop') {
        const name = arg.name;
        const op = node.operator === '++' ? '+' : '-';
        const setCall = call(member(id(name), 'set'), [{ type: 'BinaryExpression', operator: op, left: call(member(id(name), 'peek')), right: lit(1) }]);
        // set() returns the new value; postfix in a value position yields the old one.
        const valueUsed = !(parent && (parent.type === 'ExpressionStatement' || parent.type === 'SequenceExpression' || parent.type === 'ForStatement'));
        const signalExpr = (!node.prefix && valueUsed)
          ? { type: 'BinaryExpression', operator: op === '+' ? '-' : '+', left: setCall, right: lit(1) }
          : setCall;
        if (kind === 'signal') return signalExpr;
        this.used.add('_isReactive');
        return {
          type: 'ConditionalExpression',
          test: call(id('_isReactive'), [id(name)]),
          consequent: signalExpr,
          alternate: { type: 'UpdateExpression', operator: node.operator, prefix: node.prefix, argument: id(name) },
        };
      }
      return node;
    }
    if (arg.type === 'MemberExpression') {
      const root = this.mutRoot(arg, scope);
      if (root) {
        node.argument = this.mutTarget(arg, root, scope);
        return this.mutated(root, node);
      }
    }
    node.argument = this.visit(arg, scope, node);
    return node;
  }

  vUnaryExpression(node, scope) {
    if (node.operator === 'delete' && node.argument.type === 'MemberExpression') {
      const root = this.mutRoot(node.argument, scope);
      if (root) {
        node.argument = this.mutTarget(node.argument, root, scope);
        return this.mutated(root, node);
      }
    }
    node.argument = this.visit(node.argument, scope, node);
    return node;
  }

  vSequenceExpression(node, scope) {
    node.expressions = node.expressions.map(e => this.visit(e, scope, node));
    return node;
  }

  vExpressionStatement(node, scope) {
    node.expression = this.visit(node.expression, scope, node);
    return node;
  }

  // Not expected inside component code, but keep imports/exports intact.
  vImportDeclaration(node) { return node; }
  vExportNamedDeclaration(node, scope) { if (node.declaration) node.declaration = this.visit(node.declaration, scope, node); return node; }
}

export class TransformError extends Error {
  constructor(message, node) {
    super(`[Clarity Codegen] ${message}` + (node?.loc ? ` (line ${node.loc.start.line})` : ''));
    this.name = 'TransformError';
    this.node = node;
  }
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Transform + print one expression.
 * @param {object} node  ESTree expression
 * @param {Scope}  scope
 * @param {object} [opts]
 * @param {boolean} [opts.raw]  top-level signal/prop identifiers are passed as-is (by reference)
 * @returns {{ code: string, reactive: boolean, dynamic: boolean, used: Set<string>, isFunction: boolean, hasAwait: boolean }}
 *   reactive — a signal/prop is read somewhere in the expression
 *   dynamic  — reactive, or a call happens outside nested functions (may read signals indirectly)
 */
export function compileExpr(node, scope, opts = {}) {
  if (!node) return { code: 'undefined', reactive: false, dynamic: false, used: new Set(), isFunction: false, hasAwait: false };
  const t = new Transformer(opts);
  const isFunction = node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression';
  let out;
  if (opts.raw && node.type === 'Identifier' && ['signal', 'prop'].includes(scope.lookup(node.name))) {
    out = { type: 'Identifier', name: node.name };
    t.reactive = true;
  } else {
    out = t.expr(clone(node), scope, null);
  }
  let code = astringGenerate(out);
  // Object literals and functions print fine as expressions, but keep a
  // top-level object literal parenthesised so it is never read as a block.
  if (out.type === 'ObjectExpression') code = `(${code})`;
  return {
    code,
    reactive: t.reactive,
    dynamic: t.reactive || t.topCall,
    used: t.used,
    isFunction,
    hasAwait: t.hasAwait,
  };
}

/**
 * Transform + print a list of statements (a block body).
 * @returns {{ code: string, lines: string[], reactive: boolean, used: Set<string>, hasAwait: boolean }}
 */
export function compileStatements(stmts, scope, opts = {}) {
  const t = new Transformer(opts);
  const block = { type: 'BlockStatement', body: clone(stmts ?? []) };
  const inner = scope.child();
  const vars = [];
  collectVarNames(block.body, vars);
  for (const n of vars) inner.declare(n);
  const out = t.block(block, inner, true);
  const code = out.body.map(s => astringGenerate(s)).join('\n');
  return { code, lines: code ? code.split('\n') : [], reactive: t.reactive, used: t.used, hasAwait: t.hasAwait };
}

/** Print an ESTree node verbatim (no transform). */
export function printJS(node) {
  return astringGenerate(node);
}

/** Free identifier references in an expression/statement, honouring local scopes. */
export function freeIdentifiers(node, declared = new Set()) {
  const out = [];
  const scope = new Scope(null, [...declared].map(n => [n, 'local']));
  const t = new Transformer();
  // Re-use the transformer's scoping by treating every unknown identifier as a
  // probe: we intercept reads via a custom Identifier visitor.
  t.vIdentifier = function (n, s) {
    if (s.lookup(n.name) === undefined) out.push(n);
    return n;
  };
  t.vAssignmentExpression = function (n, s) {
    if (n.left.type === 'Identifier') { if (s.lookup(n.left.name) === undefined) out.push(n.left); }
    else n.left = this.visit(n.left, s, n);
    n.right = this.visit(n.right, s, n);
    return n;
  };
  t.vUpdateExpression = function (n, s) { n.argument = this.visit(n.argument, s, n); return n; };
  t.vUnaryExpression = function (n, s) { n.argument = this.visit(n.argument, s, n); return n; };
  t.vProperty = function (n, s) {
    if (n.computed) n.key = this.visit(n.key, s, n);
    n.value = this.visit(n.value, s, n);
    return n;
  };
  t.vCallExpression = function (n, s) {
    n.callee = this.visit(n.callee, s, n);
    n.arguments = n.arguments.map(a => this.visit(a, s, n));
    return n;
  };
  t.visit(clone(node), scope, null);
  return out;
}
