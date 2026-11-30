/**
 * Clarity.js — taking TypeScript's types out of a piece of JavaScript, in place.
 *
 * A component may be written in TypeScript (1.4). The compiler does not learn TypeScript's grammar:
 * the types are blanked (every character of a type becomes a space, line breaks stay), and what is
 * left is JavaScript of exactly the same length, which the compiler reads as it always has. Nothing
 * moves, so a line, a column, a source map and an error message are as right as they were.
 *
 * Reading TypeScript is TypeScript's own business: this needs the `typescript` package, which is
 * handed in (the framework does not depend on it; a project that writes TypeScript has it).
 *
 * Only what is *just a type* can be blanked. What also makes code (an `enum`, a `namespace` with
 * values, a constructor's parameter properties, decorators) is refused with its place.
 *
 * Author: Özdemir Şarman
 */

/** An error with the place in the text it was found at. */
export class TypeEraseError extends Error {
  constructor(message, pos) { super(message); this.name = 'TypeEraseError'; this.pos = pos; }
}

/**
 * @typedef {'statement' | 'expression' | 'block' | 'function'} PieceKind
 *   statement:  one statement (a declaration, an import)
 *   expression: one expression (commas allowed, as in `on:click={ a = 1, b = 2 }`)
 *   block:      `{ … }` holding statements (`return` and `await` allowed in it)
 *   function:   `(params): ReturnType { … }`: what follows an action's name
 */

/**
 * Blanks the types of the one piece of code that starts at `start`, and says where the piece ends.
 * What comes after the piece may be anything (the rest of a .clarity file): it is not looked at.
 *
 * @param {object} ts          the `typescript` module
 * @param {string} source      the whole text
 * @param {number} start       where the piece begins
 * @param {PieceKind} kind
 * @returns {{ code: string, end: number, changed: boolean, empty: boolean }}
 *   code: the whole text with the piece's types blanked (same length); end: where the piece ends;
 *   empty: the piece was nothing but types (an `interface`, an `import type`)
 */
export function eraseTypesAt(ts, source, start, kind = 'statement') {
  // The piece is read as the start of a TypeScript file. A lead-in makes an expression, a block with
  // `return` in it or a parameter list something a file may begin with; `lead` is its length.
  const leadIn = kind === 'expression' ? '(' : kind === 'function' ? 'async function _' : kind === 'block' ? 'async function _()' : '';
  const lead = leadIn.length;
  const text = leadIn + source.slice(start);
  const file = ts.createSourceFile('piece.ts', text, ts.ScriptTarget.Latest, /* setParentNodes */ true, ts.ScriptKind.TS);
  const first = file.statements[0];
  if (!first) return { code: source, end: start, changed: false, empty: false };

  let piece = first;
  if (kind === 'expression') {
    // ( expression …            the closing parenthesis is not ours: the piece is what is inside
    const paren = first.kind === ts.SyntaxKind.ExpressionStatement ? first.expression : null;
    if (!paren || paren.kind !== ts.SyntaxKind.ParenthesizedExpression) return { code: source, end: start, changed: false, empty: false };
    piece = paren.expression;
  } else if (kind === 'block') {
    piece = first.body ?? first;
  }

  const edits = [];                        // [from, to) in `text`, to blank
  const moves = [];                        // [from, to]: the character at `from` goes to `to` (an arrow's parenthesis)
  const blank = (from, to) => { if (to > from) edits.push([from, to]); };
  const refuse = (node, what, instead) => { throw new TypeEraseError(`${what} is not just a type, so it cannot be written in a component${instead ? `: ${instead}` : ''}`, start + node.getStart(file) - lead); };
  const K = ts.SyntaxKind;
  const TYPE_ONLY_MODIFIERS = new Set([K.PublicKeyword, K.PrivateKeyword, K.ProtectedKeyword, K.ReadonlyKeyword, K.AbstractKeyword, K.OverrideKeyword, K.DeclareKeyword, K.InKeyword, K.OutKeyword]);
  const has = (node, kind) => !!node.modifiers?.some((m) => m.kind === kind);
  const whole = (node) => blank(node.getStart(file), node.end);
  /** A type after a colon: the colon goes too. (The colon is the last thing before the type.) */
  const annotation = (type) => { if (type) blank(text.lastIndexOf(':', type.getStart(file)), type.end); };
  /** `<A, B>`: with its angle brackets. */
  const angles = (list) => { if (list) blank(text.lastIndexOf('<', list.pos), text.indexOf('>', list.end) + 1); };
  /** An item of a comma list, with the comma that follows it (or the one before, for the last). */
  const item = (node, list) => {
    const at = list.indexOf(node), next = list[at + 1];
    if (next) blank(node.getStart(file), next.getStart(file));
    else blank(at > 0 ? list[at - 1].end : node.getStart(file), list.hasTrailingComma ? text.indexOf(',', node.end) + 1 : node.end);
  };

  const visit = (node) => {
    switch (node.kind) {
      // ── statements that are only types ──
      case K.InterfaceDeclaration:
      case K.TypeAliasDeclaration:
        return whole(node);
      case K.EnumDeclaration:
        if (has(node, K.DeclareKeyword)) return whole(node);
        return refuse(node, 'An enum', 'use `const Tone = { Warm: "warm", Cold: "cold" } as const`');
      case K.ModuleDeclaration:
        if (has(node, K.DeclareKeyword) || !node.body) return whole(node);
        return refuse(node, 'A namespace', 'put it in a .ts module and import it');
      case K.ImportEqualsDeclaration:
        if (node.isTypeOnly) return whole(node);
        return refuse(node, '`import x = require()`', 'use `import x from`');
      case K.ExportAssignment:
        if (node.isExportEquals) return refuse(node, '`export =`');
        break;
      case K.ImportDeclaration: {
        const clause = node.importClause;
        if (clause?.isTypeOnly) return whole(node);
        const named = clause?.namedBindings?.kind === K.NamedImports ? clause.namedBindings.elements : null;
        if (named?.length && named.every((s) => s.isTypeOnly) && !clause.name) return whole(node);     // import { type A, type B } from …
        for (const s of named ?? []) if (s.isTypeOnly) item(s, named);
        return;
      }
      case K.ExportDeclaration: {
        if (node.isTypeOnly) return whole(node);
        const named = node.exportClause?.kind === K.NamedExports ? node.exportClause.elements : null;
        for (const s of named ?? []) if (s.isTypeOnly) item(s, named);
        return;
      }
      case K.VariableStatement:
      case K.FunctionDeclaration:
      case K.ClassDeclaration:
        if (has(node, K.DeclareKeyword)) return whole(node);            // declare const x: T
        break;
    }

    // ── a function with no body is only its signature (an overload) ──
    if ((node.kind === K.FunctionDeclaration || node.kind === K.MethodDeclaration || node.kind === K.Constructor || node.kind === K.GetAccessor || node.kind === K.SetAccessor) && !node.body) return whole(node);
    if (node.kind === K.IndexSignature) return whole(node);
    if (node.kind === K.PropertyDeclaration && (has(node, K.DeclareKeyword) || has(node, K.AbstractKeyword))) return whole(node);

    if (node.kind === K.Decorator) return refuse(node, 'A decorator');

    // ── the type-only words in front of a member or a parameter ──
    for (const m of node.modifiers ?? []) {
      if (!TYPE_ONLY_MODIFIERS.has(m.kind)) continue;
      if (node.kind === K.Parameter && node.parent.kind === K.Constructor && m.kind !== K.InKeyword && m.kind !== K.OutKeyword) refuse(node, 'A parameter property (`constructor(private x)`)', 'declare the field and assign it in the constructor');
      blank(m.getStart(file), m.end);
    }

    // ── what hangs on a declaration ──
    angles(node.typeParameters);
    angles(node.typeArguments);
    if (node.kind === K.Parameter && node.name.kind === K.Identifier && node.name.escapedText === 'this') return item(node, node.parent.parameters);   // f(this: T, a)
    if (node.questionToken && (node.kind === K.Parameter || node.kind === K.PropertyDeclaration || node.kind === K.MethodDeclaration)) blank(node.questionToken.getStart(file), node.questionToken.end);
    if (node.exclamationToken && (node.kind === K.VariableDeclaration || node.kind === K.PropertyDeclaration)) blank(node.exclamationToken.getStart(file), node.exclamationToken.end);
    if (node.type && node.kind !== K.AsExpression && node.kind !== K.SatisfiesExpression && node.kind !== K.TypeAssertionExpression && !ts.isTypeNode(node)) {
      // An arrow's return type may run over several lines, and `=>` may not start a line: the closing
      // parenthesis of its parameters moves to just before the arrow.
      if (node.kind === K.ArrowFunction && /\n/.test(text.slice(node.type.getStart(file), node.equalsGreaterThanToken.getStart(file)))) {
        const close = text.lastIndexOf(')', node.type.getStart(file));
        blank(close, node.type.end);
        moves.push([close, node.equalsGreaterThanToken.getStart(file) - 1]);
      } else annotation(node.type);
    }
    if (node.kind === K.HeritageClause && node.token === K.ImplementsKeyword) return whole(node);

    // ── inside an expression ──
    if (node.kind === K.AsExpression || node.kind === K.SatisfiesExpression) { blank(node.expression.end, node.end); return visit(node.expression); }
    if (node.kind === K.NonNullExpression) { blank(node.end - 1, node.end); return visit(node.expression); }
    if (node.kind === K.TypeAssertionExpression) { blank(node.getStart(file), node.expression.getStart(file)); return visit(node.expression); }
    if (node.kind === K.ExpressionWithTypeArguments && node.typeArguments && node.parent.kind !== K.HeritageClause) { /* f<T> used as a value: the angles are gone already */ }

    if (ts.isTypeNode(node) && node.kind !== K.ExpressionWithTypeArguments) return;        // nothing inside a type is code
    ts.forEachChild(node, visit);
  };
  visit(piece);

  // The piece ends where its last token ends. (For an expression in parentheses of our own that is
  // the expression's end; a statement's own semicolon belongs to it.)
  const end = start + piece.end - lead;
  if (!edits.length) return { code: source, end, changed: false, empty: false };

  const out = text.split('');
  for (const [from, to] of edits) for (let i = Math.max(from, lead); i < to; i++) if (out[i] !== '\n' && out[i] !== '\r') out[i] = ' ';
  for (const [from, to] of moves) { out[from] = ' '; out[to] = ')'; }
  const body = out.slice(lead, piece.end).join('');
  const code = source.slice(0, start) + body + source.slice(start + body.length);
  return { code, end, changed: true, empty: body.trim() === '' };
}

/**
 * A type written after a name at a place the compiler itself reads (`state n: number = 0`,
 * `ref el: HTMLInputElement`): where it ends, and what it says.
 *
 * @param {object} ts
 * @param {string} source
 * @param {number} colon   where the colon is
 * @returns {{ text: string, start: number, end: number } | null}  null when there is no type there
 */
export function typeAt(ts, source, colon) {
  const leadIn = 'let _';
  const file = ts.createSourceFile('piece.ts', leadIn + source.slice(colon), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const type = file.statements[0]?.declarationList?.declarations?.[0]?.type;
  if (!type || type.end <= type.getStart(file)) return null;
  const end = colon + type.end - leadIn.length;
  const start = colon + type.getStart(file) - leadIn.length;
  return { text: source.slice(start, end), start, end };
}

/**
 * A parameter list the compiler itself reads (a component's): each parameter's name, whether it
 * is the rest, whether it may be left out, its type as written, and where its default value is.
 * The types are blanked; a default stays, to be read as JavaScript.
 *
 * @param {object} ts
 * @param {string} source
 * @param {number} paren   where the opening parenthesis is
 * @returns {{ code: string, end: number, params: Array<{ name: string, at: number, rest: boolean, optional: boolean, type: string | null, default: [number, number] | null }> }}
 *   end: just after the closing parenthesis
 */
export function paramsAt(ts, source, paren) {
  const leadIn = 'function _';
  const lead = leadIn.length, text = leadIn + source.slice(paren);
  const file = ts.createSourceFile('piece.ts', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const fn = file.statements[0];
  if (!fn || fn.kind !== ts.SyntaxKind.FunctionDeclaration) throw new TypeEraseError('Expected a parameter list', paren);
  const out = text.split(''), params = [];
  const blank = (from, to) => { for (let i = from; i < to; i++) if (out[i] !== '\n' && out[i] !== '\r') out[i] = ' '; };
  const here = (pos) => paren + pos - lead;
  for (const p of fn.parameters) {
    if (p.name.kind !== ts.SyntaxKind.Identifier) throw new TypeEraseError('A component\'s parameter is a name: take the object and read its parts in the component', here(p.name.getStart(file)));
    for (const m of p.modifiers ?? []) throw new TypeEraseError(`\`${m.getText(file)}\` does not belong on a component's parameter`, here(m.getStart(file)));
    if (p.questionToken) blank(p.questionToken.getStart(file), p.questionToken.end);
    if (p.type) blank(text.lastIndexOf(':', p.type.getStart(file)), p.type.end);
    if (p.initializer) {
      // the default is code: its own types go, the rest stays (read by itself: with what follows it,
      // a default before `...rest) {` would look like the parameters of an arrow function)
      const from = p.initializer.getStart(file), piece = eraseTypesAt(ts, text.slice(from, p.initializer.end), 0, 'expression').code;
      for (let i = 0; i < piece.length; i++) out[from + i] = piece[i];
    }
    params.push({
      name: String(p.name.escapedText), at: here(p.name.getStart(file)), rest: !!p.dotDotDotToken, optional: !!p.questionToken || !!p.initializer,
      type: p.type ? p.type.getText(file) : null, typeRange: p.type ? [here(p.type.getStart(file)), here(p.type.end)] : null,
      default: p.initializer ? [here(p.initializer.getStart(file)), here(p.initializer.end)] : null,
    });
  }
  // the closing parenthesis: the first one after the last parameter (or after the opening one)
  const close = text.indexOf(')', fn.parameters.length ? fn.parameters.end : lead + 1);
  if (close < 0) throw new TypeEraseError('The parameter list is not closed', paren);
  const body = out.slice(lead, close + 1).join('');
  return { code: source.slice(0, paren) + body + source.slice(paren + body.length), end: here(close) + 1, params };
}

/**
 * The same for a text that is one whole piece (a test, a tool): its types blanked.
 * @param {object} ts
 * @param {string} text
 * @param {PieceKind} [kind]
 * @returns {string}
 */
export function eraseTypes(ts, text, kind = 'statement') {
  if (kind !== 'statement') return eraseTypesAt(ts, text, 0, kind).code;
  let code = text, at = 0;
  for (let guard = 0; guard < 100000; guard++) {
    const rest = /\S/.exec(code.slice(at));
    if (!rest) break;
    at += rest.index;
    const got = eraseTypesAt(ts, code, at, 'statement');
    if (got.end <= at) break;
    code = got.code; at = got.end;
  }
  return code;
}
