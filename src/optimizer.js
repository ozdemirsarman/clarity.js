/**
 * Clarity.js — Compile-time Optimizer
 * ====================================
 *
 * An AST → AST pass that runs after parsing and before codegen. Safe, pure
 * transforms that shrink output and skip runtime work:
 *
 *   • Constant folding         2 + 3            → 5
 *                              "a" + "b"         → "ab"
 *                              !true             → false
 *   • Logical short-circuit    false && x        → false
 *                              true  || x        → true
 *   • Ternary collapse         true ? a : b      → a
 *   • Dead-DOM elimination     { false }         → removed JSX child
 *                              <when test={false}> (no else) → removed
 *
 * Opt in via `compile(src, { optimize: true })`. Returns the new AST plus stats.
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

const isLit = (n) => n && n.type === 'Literal' && !n.regex && !n.bigint;
const lit = (value, loc) => ({ type: 'Literal', value, loc });
const isFoldableLit = (v) =>
  v === null || ['number', 'string', 'boolean'].includes(typeof v);

function evalBinary(op, a, b) {
  let v;
  switch (op) {
    case '+':  v = a + b; break;
    case '-':  v = a - b; break;
    case '*':  v = a * b; break;
    case '/':  v = a / b; break;
    case '%':  v = a % b; break;
    case '===': return a === b;
    case '!==': return a !== b;
    case '==':  return a == b;  // eslint-disable-line eqeqeq
    case '!=':  return a != b;  // eslint-disable-line eqeqeq
    case '<':   return a < b;
    case '>':   return a > b;
    case '<=':  return a <= b;
    case '>=':  return a >= b;
    default: return undefined;
  }
  // Only fold numeric results that survive as clean literals.
  if (typeof v === 'number' && !Number.isFinite(v)) return undefined;
  return isFoldableLit(v) ? v : undefined;
}

function evalUnary(op, a) {
  switch (op) {
    case '!': return !a;
    case '-': return typeof a === 'number' ? -a : undefined;
    case '+': return typeof a === 'number' ? +a : undefined;
    case 'typeof': return typeof a;
    case 'void': return undefined; // becomes literal undefined — handled by caller
    default: return undefined;
  }
}

/** Fold a single expression node (recursively). Pure — returns a new node. */
export function foldExpr(node, stats) {
  if (!node || typeof node !== 'object') return node;
  switch (node.type) {
    case 'BinaryExpr':
    case 'LogicalExpr': {
      const left = foldExpr(node.left, stats);
      // Logical short-circuit when the left side is a known constant.
      if ((node.op === '&&' || node.op === '||') && isLit(left)) {
        stats && stats.folded++;
        if (node.op === '&&') return left.value ? foldExpr(node.right, stats) : left;
        return left.value ? left : foldExpr(node.right, stats);
      }
      const right = foldExpr(node.right, stats);
      if (isLit(left) && isLit(right)) {
        const v = evalBinary(node.op, left.value, right.value);
        if (v !== undefined || node.op === '===' || node.op === '!==') {
          stats && stats.folded++;
          return lit(v, node.loc);
        }
      }
      return { ...node, left, right };
    }
    case 'UnaryExpr': {
      const expr = foldExpr(node.expr, stats);
      if (isLit(expr)) {
        const v = evalUnary(node.op, expr.value);
        if (v !== undefined || node.op === '!' || node.op === 'typeof') {
          stats && stats.folded++;
          return lit(v, node.loc);
        }
      }
      return { ...node, expr };
    }
    case 'TernaryExpr': {
      const cond = foldExpr(node.cond, stats);
      const thenB = foldExpr(node.then, stats);
      const elseB = foldExpr(node.else, stats);
      if (isLit(cond)) { stats && stats.folded++; return cond.value ? thenB : elseB; }
      return { ...node, cond, then: thenB, else: elseB };
    }
    // ── ESTree (acorn) nodes — the parser's expression format since 0.10 ──
    case 'BinaryExpression':
    case 'LogicalExpression': {
      const op = node.operator;
      const left = foldExpr(node.left, stats);
      if ((op === '&&' || op === '||' || op === '??') && isLit(left)) {
        stats && stats.folded++;
        if (op === '&&') return left.value ? foldExpr(node.right, stats) : left;
        if (op === '||') return left.value ? left : foldExpr(node.right, stats);
        return left.value === null || left.value === undefined ? foldExpr(node.right, stats) : left;
      }
      const right = foldExpr(node.right, stats);
      if (isLit(left) && isLit(right)) {
        const v = evalBinary(op, left.value, right.value);
        if (v !== undefined) { stats && stats.folded++; return lit(v, node.loc); }
      }
      return { ...node, left, right };
    }
    case 'UnaryExpression': {
      const argument = foldExpr(node.argument, stats);
      if (isLit(argument) && ['!', '-', '+', 'typeof'].includes(node.operator)) {
        const v = evalUnary(node.operator, argument.value);
        if (v !== undefined) { stats && stats.folded++; return lit(v, node.loc); }
      }
      return { ...node, argument };
    }
    case 'ConditionalExpression': {
      const test = foldExpr(node.test, stats);
      const consequent = foldExpr(node.consequent, stats);
      const alternate = foldExpr(node.alternate, stats);
      if (isLit(test)) { stats && stats.folded++; return test.value ? consequent : alternate; }
      return { ...node, test, consequent, alternate };
    }
    case 'CallExpression':
    case 'NewExpression':
      return { ...node, callee: foldExpr(node.callee, stats), arguments: (node.arguments ?? []).map(a => foldExpr(a, stats)) };
    case 'ArrayExpression':
      return { ...node, elements: (node.elements ?? []).map(e => e && foldExpr(e, stats)) };
    case 'TemplateLiteral':
      return { ...node, expressions: (node.expressions ?? []).map(e => foldExpr(e, stats)) };
    case 'CallExpr':
      return { ...node, callee: foldExpr(node.callee, stats), args: (node.args ?? []).map(a => foldExpr(a, stats)) };
    case 'MemberExpr':
      return { ...node, obj: foldExpr(node.obj, stats), prop: node.computed ? foldExpr(node.prop, stats) : node.prop };
    case 'ArrayExpr':
      return { ...node, elements: (node.elements ?? []).map(e => foldExpr(e, stats)) };
    case 'ObjectExpr':
      return { ...node, properties: (node.properties ?? []).map(p => ({ ...p, value: foldExpr(p.value, stats) })) };
    default:
      return node;
  }
}

/** True when a JSX child folds to something that renders nothing. */
function rendersNothing(child) {
  return child?.type === 'JSXExpr' && isLit(child.expr) &&
    (child.expr.value === false || child.expr.value === null || child.expr.value === undefined);
}

/** Recursively optimize a JSX subtree: fold attr/expr values, drop dead DOM. */
function optimizeJSX(node, stats) {
  if (!node || typeof node !== 'object') return node;

  if (node.type === 'JSXExpr') {
    return { ...node, expr: foldExpr(node.expr, stats) };
  }

  if (node.type === 'JSXElement') {
    // Fold attribute / handler expressions.
    const attrs = (node.attrs ?? []).map(a => {
      if (a.type === 'Attr' && a.value && a.value.type) return { ...a, value: foldExpr(a.value, stats) };
      if (a.type === 'EventAttr') return { ...a, handler: foldExpr(a.handler, stats) };
      if (a.type === 'SpreadAttr') return { ...a, expr: foldExpr(a.expr, stats) };
      return a;
    });

    // Dead <when test={false}> with no <else> → drop entirely.
    if (node.tag === 'when') {
      const testAttr = attrs.find(a => a.type === 'Attr' && (a.name === 'test' || a.name === 'cond'));
      const hasElse = (node.children ?? []).some(c => c.type === 'JSXElement' && c.tag === 'else');
      if (testAttr && isLit(testAttr.value) && !testAttr.value.value && !hasElse) {
        stats.pruned++;
        return null; // removed
      }
    }

    // Recurse into children, dropping dead-DOM expression children.
    const children = [];
    for (const c of node.children ?? []) {
      const oc = optimizeJSX(c, stats);
      if (oc === null) { stats.pruned++; continue; }
      if (rendersNothing(oc)) { stats.pruned++; continue; }
      children.push(oc);
    }
    return { ...node, attrs, children };
  }

  // Fragment / container with children
  if (Array.isArray(node.children)) {
    const children = [];
    for (const c of node.children) {
      const oc = optimizeJSX(c, stats);
      if (oc === null || rendersNothing(oc)) { stats.pruned++; continue; }
      children.push(oc);
    }
    return { ...node, children };
  }
  return node;
}

/**
 * Optimize a full Clarity AST. Returns `{ ast, stats }`.
 * `stats` = { folded, pruned }.
 */
export function optimize(ast, _options = {}) {
  const stats = { folded: 0, pruned: 0 };
  if (!ast || !Array.isArray(ast.components)) return { ast, stats };

  const components = ast.components.map((comp) => {
    const body = (comp.body ?? []).map((n) => {
      if (n.type === 'RenderBlock' && n.root) return { ...n, root: optimizeJSX(n.root, stats) };
      if (n.type === 'ComputedDecl' && n.expr) return { ...n, expr: foldExpr(n.expr, stats) };
      if (n.type === 'StateDecl' && n.init) return { ...n, init: foldExpr(n.init, stats) };
      return n;
    });
    return { ...comp, body };
  });

  return { ast: { ...ast, components }, stats };
}
