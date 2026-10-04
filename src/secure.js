/**
 * Clarity.js — compile-time security passes (pure AST + source, no extra deps).
 *
 * Enabled with `compile(src, { secure: true })` or `clarity build --secure`:
 *   • LEAK LINT  — error if an `ai:forbidden` field is used in render() (or also
 *                  declared ai:readable).
 *   • XSS LINT   — error on dangerous DOM sinks (innerHTML/outerHTML assignment,
 *                  insertAdjacentHTML, document.write, eval, new Function) and
 *                  `javascript:` URLs.
 *   • FORBIDDEN ELIMINATION — replace ai:forbidden state initializers with
 *                  "[[REDACTED]]" so secrets never reach the generated bundle.
 *
 * Heavier passes (minify, AST obfuscation, integrity signing) live in the
 * `@clarity-js/secure` package, which needs acorn/astring.
 */

function forbiddenOf(comp) {
  return comp.body.filter(n => n.type === 'AIDecl' && n.capability === 'forbidden').flatMap(n => n.targets);
}
function readableOf(comp) {
  return comp.body.filter(n => n.type === 'AIDecl' && n.capability === 'readable').flatMap(n => n.targets);
}

// Base identifiers referenced inside render() (skips member-property names).
function renderRefs(comp) {
  const rb = comp.body.find(n => n.type === 'RenderBlock');
  const out = new Set();
  (function walk(n, parent) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(x => walk(x, parent));
    if ((n.type === 'Ident' || n.type === 'Identifier') && n.name) out.add(n.name);
    for (const k in n) {
      if (k === 'loc') continue;
      if (n.type === 'MemberExpr' && k === 'prop' && !n.computed) continue;
      // ESTree: skip non-computed member properties and object keys
      if (n.type === 'MemberExpression' && k === 'property' && !n.computed) continue;
      if (n.type === 'Property' && k === 'key' && !n.computed) continue;
      walk(n[k], n);
    }
  })(rb, null);
  return out;
}

const XSS_SINKS = [
  [/\.innerHTML\s*=/, 'assignment to innerHTML'],
  [/\.outerHTML\s*=/, 'assignment to outerHTML'],
  [/insertAdjacentHTML/, 'insertAdjacentHTML()'],
  [/document\.write/, 'document.write()'],
  [/\beval\s*\(/, 'eval()'],
  [/\bnew\s+Function\s*\(/, 'new Function()'],
  [/["'`]\s*javascript:/i, 'javascript: URL'],
];

/** @returns {string[]} list of blocking issues (empty = clean) */
export function lintSecurity(ast, source = '') {
  const errors = [];
  for (const comp of ast.components || []) {
    const forb = forbiddenOf(comp);
    if (!forb.length) continue;
    const read = readableOf(comp);
    const refs = renderRefs(comp);
    for (const f of forb) {
      if (refs.has(f)) errors.push(`${comp.name}: ai:forbidden '${f}' is used in render() — the secret would reach the DOM`);
      if (read.includes(f)) errors.push(`${comp.name}: '${f}' is declared both ai:forbidden and ai:readable`);
    }
  }
  for (const [re, desc] of XSS_SINKS) {
    if (re.test(source)) errors.push(`dangerous DOM sink: ${desc} (use safe bindings instead)`);
  }
  return errors;
}

/** Redact ai:forbidden state initializers in place. @returns {string[]} redacted names */
export function stripForbidden(ast) {
  const redacted = [];
  for (const comp of ast.components || []) {
    const forb = forbiddenOf(comp);
    for (const node of comp.body) {
      if (node.type === 'StateDecl' && forb.includes(node.name)) {
        node.init = { type: 'Literal', value: '[[REDACTED]]' };
        redacted.push(node.name);
      }
    }
  }
  return redacted;
}
