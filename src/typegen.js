/**
 * Clarity.js TypeScript Declaration Generator
 *
 * Produces .d.ts files from a Clarity AST.
 * This gives IDE autocomplete, error checking, and documentation
 * for Clarity components used in TypeScript projects.
 *
 * Generated types include:
 *   - Component function signatures with prop types
 *   - Signal types for all state/computed declarations
 *   - AI contract annotations as JSDoc
 *   - Lifecycle hook presence as documentation
 *
 * Author: Özdemir Şarman
 */

// ─── Type Inference ───────────────────────────────────────────────────────────

/**
 * Infer a TypeScript type from a Clarity literal/expression node.
 * We can't always know the type statically, so we fall back to 'unknown'.
 */
function inferType(node) {
  if (!node) return 'unknown';

  switch (node.type) {
    // ── ESTree (acorn) — the parser's expression format since 0.10 ──
    case 'ArrayExpression':
      if (node.elements.length === 0 || !node.elements[0] || node.elements[0].type === 'SpreadElement') return 'unknown[]';
      return `${inferType(node.elements[0])}[]`;
    case 'ObjectExpression': {
      const ps = node.properties.filter(p => p.type === 'Property' && !p.computed);
      if (ps.length === 0) return 'Record<string, unknown>';
      const key = (k) => k.type === 'Identifier' ? k.name : JSON.stringify(String(k.value));
      return `{ ${ps.map(p => `${key(p.key)}: ${inferType(p.value)}`).join('; ')} }`;
    }
    case 'BinaryExpression':
      if (['-', '*', '/', '%', '**', '|', '&', '^', '<<', '>>', '>>>'].includes(node.operator)) return 'number';
      if (node.operator === '+') {
        const l = inferType(node.left), r = inferType(node.right);
        if (l === 'string' || r === 'string') return 'string';
        if (l === 'number' && r === 'number') return 'number';
        return 'unknown';
      }
      return 'boolean'; // comparisons, in, instanceof
    case 'LogicalExpression':
      return inferType(node.right) === inferType(node.left) ? inferType(node.left) : 'unknown';
    case 'UnaryExpression':
      if (node.operator === '!') return 'boolean';
      if (node.operator === 'typeof') return 'string';
      if (['-', '+', '~'].includes(node.operator)) return 'number';
      return 'unknown';
    case 'ConditionalExpression':
      return inferType(node.consequent);
    case 'TemplateLiteral':
      return 'string';
    case 'Identifier':
      return node.name === 'undefined' ? 'undefined' : 'unknown';
    case 'Literal':
      if (typeof node.value === 'number')  return 'number';
      if (typeof node.value === 'string')  return 'string';
      if (typeof node.value === 'boolean') return 'boolean';
      if (node.value === null)             return 'null';
      if (node.regex)                      return 'RegExp';
      return 'unknown';

    case 'ArrayExpr':
      if (node.elements.length === 0) return 'unknown[]';
      // Infer from first element
      return `${inferType(node.elements[0])}[]`;

    case 'ObjectExpr':
      if (node.properties.length === 0) return 'Record<string, unknown>';
      const props = node.properties.map(p => `${p.key}: ${inferType(p.value)}`).join('; ');
      return `{ ${props} }`;

    case 'BinaryExpr':
      // Arithmetic → number, comparison → boolean, string concat → string
      if (['+', '-', '*', '/', '%'].includes(node.op)) return 'number';
      if (['===', '!==', '==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(node.op)) return 'boolean';
      return 'unknown';

    case 'TernaryExpr':
      return inferType(node.then);

    case 'Ident':
      // Can't know the type of an identifier without tracking scope
      return 'unknown';

    case 'CallExpr':
      return 'unknown';

    default:
      return 'unknown';
  }
}

/**
 * Convert a Clarity param type annotation to a TypeScript type.
 * Clarity uses: String, Number, Boolean, Array, Object
 */
function mapParamType(clarityType) {
  if (!clarityType) return 'unknown';
  const map = {
    'String':    'string',
    'Number':    'number',
    'Boolean':   'boolean',
    'Array':     'unknown[]',
    'Object':    'Record<string, unknown>',
    'Function':  '(...args: unknown[]) => unknown',
    'Any':       'unknown',
    'Node':      'HTMLElement | null',
    'Signal':    'Signal<unknown>',
    'Computed':  'Computed<unknown>',
    'Context':   'ClarityContext<unknown>',
  };
  return map[clarityType] ?? clarityType;
}

/**
 * Map a Clarity type annotation string that may include generics.
 * e.g. "Signal<Number>" → "Signal<number>"
 */
function mapParamTypeGeneric(clarityType) {
  if (!clarityType) return 'unknown';
  const text = clarityType.trim();
  // The old capitalised names with an argument: Signal<String> → Signal<string>, Array<Number> → Array<number>.
  // Anything else is TypeScript as it was written (Array<{ id: number }>, Map<string, Row>, a union, …).
  const generic = text.match(/^(Signal|Computed|Context|Array)<(String|Number|Boolean|Object|Any|Function|Node)>$/);
  if (generic) return `${generic[1] === 'Context' ? 'ClarityContext' : generic[1]}<${mapParamType(generic[2])}>`;
  return mapParamType(text);
}

// ─── Slot discovery ─────────────────────────────────────────────────────────

/**
 * Walk a component's render block and collect its <slot> declarations.
 * Returns [{ name, scoped, argCount }] where `scoped` slots carry one or more
 * `:prop={expr}` attributes (passed positionally to the slot render function).
 */
function collectSlots(comp) {
  const render = (comp.body ?? []).find(n => n.type === 'RenderBlock');
  const slots = [];
  const seen = new Set();
  (function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'JSXElement') {
      if (node.tag === 'slot') {
        const nameAttr = (node.attrs ?? []).find(a => a.type === 'Attr' && a.name === 'name');
        const name = (nameAttr && nameAttr.value?.type === 'Literal') ? String(nameAttr.value.value) : 'default';
        const dataAttrs = (node.attrs ?? []).filter(
          a => a.type === 'Attr' && typeof a.name === 'string' && a.name.startsWith(':') && a.name !== ':key'
        );
        if (!seen.has(name)) {
          seen.add(name);
          slots.push({ name, scoped: dataAttrs.length > 0, argCount: dataAttrs.length });
        }
      }
      for (const c of node.children ?? []) walk(c);
      return;
    }
    for (const c of node.children ?? []) walk(c);
  })(render?.root);
  return slots;
}

// ─── Type Generator ───────────────────────────────────────────────────────────

export class TypeGenerator {
  constructor(options = {}) {
    this.runtimePath = String(options.runtimePath ?? '@ozsarman/clarityjs/src/runtime.js').replace(/\\/g, '/');
  }

  /**
   * Generate a complete .d.ts file from the AST.
   */
  generate(ast, options = {}) {
    const { filename = '<anonymous>' } = options;

    const lines = [];

    // Header
    lines.push(`// Type declarations generated by Clarity.js compiler v0.3`);
    lines.push(`// Source: ${filename}`);
    lines.push(`// DO NOT EDIT — edit the .clarity source file instead`);
    lines.push('');

    // Import Signal/Computed/Context types from runtime
    lines.push(`import type { Signal, Computed } from '${this.runtimePath}';`);
    lines.push('');
    // ClarityContext type — inline since it's small
    lines.push(`/** Context token created by createContext() */`);
    lines.push(`interface ClarityContext<T> { id: symbol; _type: 'context'; _default: T; }`);
    lines.push('');

    // One declaration block per component
    // What a TypeScript component file declares and imports as types, as written: the props refer to them.
    for (const imp of ast.typeImports ?? []) lines.push(imp.text.trim().replace(/;?$/, ';'));
    for (const decl of ast.types ?? []) lines.push(decl.text.trim());
    if ((ast.typeImports ?? []).length || (ast.types ?? []).length) lines.push('');

    for (const comp of ast.components) {
      lines.push(...this._genComponentTypes(comp, comp === ast.components[ast.components.length - 1]));
      lines.push('');
    }

    return lines.join('\n');
  }

  _genComponentTypes(comp, isLast = true) {
    const lines = [];
    const stateDecls    = comp.body.filter(n => n.type === 'StateDecl');
    const computedDecls = comp.body.filter(n => n.type === 'ComputedDecl');
    const effectDecls   = comp.body.filter(n => n.type === 'EffectDecl');
    const aiDecls       = comp.body.filter(n => n.type === 'AIDecl');
    const beforeMount   = comp.body.some(n => n.type === 'BeforeMountBlock');
    const onMount       = comp.body.some(n => n.type === 'OnMountBlock');
    const onCleanup     = comp.body.some(n => n.type === 'OnCleanupBlock');

    // ── Generic type parameter string e.g. "<T, U extends string>" ──
    const typeParams = comp.typeParams ?? [];
    const typeParamStr = typeParams.length > 0
      ? `<${typeParams.map(p => p.constraint ? `${p.name} extends ${p.constraint}` : p.name).join(', ')}>`
      : '';
    // For the Props interface name we use <T> without constraints: e.g. ListProps<T>
    const typeParamRef = typeParams.length > 0
      ? `<${typeParams.map(p => p.name).join(', ')}>`
      : '';

    // ── Props interface ──
    const propsName = `${comp.name}Props`;
    // Always emit a Props interface (even for zero-param components) so
    // consumers can extend it and for consistent tooling output.
    lines.push(`export interface ${propsName}${typeParamStr} {`);
    for (const param of comp.params) {
      if (param.rest) { lines.push(`  /** Any other attribute: handed on to the element that spreads \`${param.name}\`. */`); lines.push(`  [attribute: string]: unknown;`); continue; }
      // A parameter with a default, written `name?`, or with no type at all may be left out. With no type
      // written, a default says what it is.
      const hasDefault = param.default !== undefined && param.default !== null;
      // (With no type written a parameter is anything, nothing included: the type check reads it the same way.)
      const optional   = hasDefault || param.optional || !param.type ? '?' : '';
      const tsType     = param.type ? mapParamTypeGeneric(param.type) : hasDefault ? inferType(param.default) : 'unknown';
      lines.push(`  ${param.name}${optional}: ${tsType};`);
    }
    lines.push(`  /** Children passed as <${comp.name}>...</${comp.name}> */`);
    lines.push(`  children?: Node | Node[];`);
    lines.push(`}`);
    lines.push('');

    // ── Slots interface ──
    // Plain slots accept Node content; scoped slots are render functions that
    // receive the values the component passes via :prop={…} (positionally).
    const slots = collectSlots(comp);
    if (slots.length > 0) {
      lines.push(`/** Slots exposed by ${comp.name}. Scoped slots receive values via let: bindings. */`);
      lines.push(`export interface ${comp.name}Slots {`);
      for (const slot of slots) {
        if (slot.scoped) {
          const params = Array.from({ length: slot.argCount }, (_, i) => `arg${i}: unknown`).join(', ');
          lines.push(`  /** scoped slot — <template slot="${slot.name}" let:…> */`);
          lines.push(`  ${slot.name}?: (${params}) => Node | Node[];`);
        } else {
          lines.push(`  ${slot.name}?: Node | Node[];`);
        }
      }
      lines.push(`}`);
      lines.push('');
    }

    // ── AI Contract (as JSDoc) ──
    const jsdocLines = [];
    if (beforeMount) jsdocLines.push(` * @lifecycle beforeMount — runs after render, before DOM insertion`);
    if (onMount)   jsdocLines.push(` * @lifecycle onMount — runs after DOM insertion`);
    if (onCleanup) jsdocLines.push(` * @lifecycle onCleanup — runs on unmount, disposes all effects`);
    for (const ai of aiDecls) {
      jsdocLines.push(` * @ai:${ai.capability} [${ai.targets.join(', ')}]`);
    }
    if (typeParams.length > 0) {
      for (const tp of typeParams) {
        const constraint = tp.constraint ? ` (extends ${tp.constraint})` : '';
        jsdocLines.push(` * @typeParam ${tp.name}${constraint}`);
      }
    }

    if (jsdocLines.length > 0) {
      lines.push(`/**`);
      lines.push(` * ${comp.name} component`);
      jsdocLines.forEach(l => lines.push(l));
      lines.push(` */`);
    }

    // ── Component function — with generics if declared ──
    const propsRef = `${propsName}${typeParamRef}`;
    lines.push(`export declare function ${comp.name}${typeParamStr}(props?: ${propsRef}): HTMLElement;`);
    if (isLast) lines.push(`export default ${comp.name};`);          // (a file's default is its last component)
    lines.push('');

    // ── Internal signal types (useful for testing / advanced tooling) ──
    if (stateDecls.length > 0 || computedDecls.length > 0) {
      lines.push(`/** Internal signals exposed for testing and AI tooling */`);
      lines.push(`export interface ${comp.name}Internals {`);

      for (const s of stateDecls) {
        const t = s.typeText ?? inferType(s.init);                  // the type as written, when one was
        lines.push(`  /** state ${s.name} */`);
        lines.push(`  ${s.name}: Signal<${t}>;`);
      }
      for (const c of computedDecls) {
        const t = c.typeText ?? inferType(c.expr);
        lines.push(`  /** computed ${c.name} */`);
        lines.push(`  ${c.name}: Computed<${t}>;`);
      }

      // AI contract in internals
      for (const ai of aiDecls) {
        lines.push(`  /** ai:${ai.capability} [${ai.targets.join(', ')}] */`);
        lines.push(`  __ai_${ai.capability}__: readonly string[];`);
      }

      lines.push(`}`);
    }

    return lines;
  }
}

// ─── Convenience export ───────────────────────────────────────────────────────
export function generateTypes(ast, options = {}) {
  return new TypeGenerator(options).generate(ast, options);
}
