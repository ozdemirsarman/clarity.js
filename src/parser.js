/**
 * Clarity.js Parser — AST Builder
 *
 * A source-driven recursive-descent parser for the Clarity DSL and its JSX-like
 * template layer. JavaScript expressions and statements embedded in the DSL
 * (state initialisers, attribute values, `{ interpolations }`, action / effect /
 * lifecycle bodies, imports) are parsed with acorn directly from the source, so
 * the full modern JS grammar is supported and every expression node in the
 * resulting AST is a standard ESTree node.
 *
 * Grammar (simplified):
 *
 *   Program        → (Import | Store | Component)*
 *   Import         → <ES import declaration>
 *   Store          → 'store' Ident '=' JSExpr
 *   Component      → 'component' Ident TypeParams? Params '{' Member* '}'
 *   Member         → 'state' Ident '=' JSExpr
 *                  | 'async' 'state' Ident '=' JSExpr
 *                  | 'computed' Ident '=' JSExpr
 *                  | 'deferred' Ident '=' JSExpr       (a computed that takes new values at low priority)
 *                  | 'ref' Ident
 *                  | 'effect' ('on' '(' IdentList ')')? JSBlock
 *                  | ('beforeMount' | 'onMount' | 'onCleanup') JSBlock
 *                  | 'action' 'async'? Ident JSParams JSBlock
 *                  | 'ai' ':' Ident '='? '[' Path (',' Path)* ']'
 *                  | 'style' '{' raw-css '}'
 *                  | 'server' '{' ('data' Ident '=' JSExpr)* '}'
 *                  | ('const' | 'let' | 'var' | 'function' | 'class' | 'async function') <JS declaration>
 *                  | 'render' '{' JSXNode+ '}'
 *   JSXElement     → '<' TagName Attr* ('/>' | '>' JSXChild* '</' TagName '>')
 *   JSXChild       → JSXElement | '{' JSExpr? '}' | text
 *
 * Every Clarity node carries `loc: { line, col }`; ESTree nodes carry acorn's
 * standard `start`/`end`/`loc`.
 */

import * as acorn from 'acorn';
import { eraseTypesAt, typeAt, paramsAt, TypeEraseError } from './ts-erase.js';
import { T } from './lexer.js';
import { decodeEntities } from './entities.js';

// ─── ParseError ───────────────────────────────────────────────────────────────
export class ParseError extends Error {
  /**
   * @param {string} message
   * @param {object} where   — a token ({line,col,type,value}) or a loc ({line,col})
   * @param {string} source
   */
  constructor(message, where, source = '', hint) {
    const line = where?.line ?? '?';
    const col  = where?.col  ?? '?';
    const lines = String(source ?? '').split('\n');
    const snippet = typeof line === 'number' ? (lines[line - 1] ?? '') : '';
    const pointer = ' '.repeat(Math.max(0, (typeof col === 'number' ? col : 1) - 1)) + '^';
    const got = where && 'type' in where && where.type !== undefined
      ? `  Got: ${where.type}(${JSON.stringify(where.value)})\n`
      : '';
    super(
      `[Clarity Parser] ${message}\n` +
      `  → Line ${line}, Col ${col}\n` +
      `  ${snippet}\n` +
      `  ${pointer}\n` +
      got +
      `  LLM-hint: ${hint ?? 'Check syntax near this position. Every block must be opened and closed.'}`
    );
    this.name = 'ParseError';
    this.token = where && 'type' in where ? where : null;
    this.line  = line;
    this.col   = col;
  }
}

// ─── AST Node Factories ───────────────────────────────────────────────────────
const node = {
  program:      (imports, components, stores, loc) => ({ type: 'Program', imports, components, stores, loc }),
  component:    (name, params, body, loc, typeParams) => ({ type: 'Component', name, params, body, loc, typeParams: typeParams ?? [] }),
  stateDecl:    (name, init, loc)          => ({ type: 'StateDecl', name, init, loc }),
  computedDecl: (name, expr, loc)          => ({ type: 'ComputedDecl', name, expr, loc }),
  effectDecl:   (deps, body, loc, auto)    => ({ type: 'EffectDecl', deps, body, loc, auto: !!auto }),
  renderBlock:  (root, loc)                => ({ type: 'RenderBlock', root, loc }),
  aiDecl:       (capability, targets, loc) => ({ type: 'AIDecl', capability, targets, loc }),
  beforeMountBlock: (body, loc)            => ({ type: 'BeforeMountBlock', body, loc }),
  onMountBlock:   (body, loc)              => ({ type: 'OnMountBlock', body, loc }),
  onCleanupBlock: (body, loc)              => ({ type: 'OnCleanupBlock', body, loc }),
  actionDecl:     (name, params, paramNodes, body, isAsync, loc) =>
    ({ type: 'ActionDecl', name, params, paramNodes, body, async: !!isAsync, loc }),
  serverBlock:    (data, loc)              => ({ type: 'ServerBlock', data, loc }),
  serverDataDecl: (name, init, loc)        => ({ type: 'ServerDataDecl', name, init, loc }),

  // JSX nodes
  jsxElement:   (tag, attrs, children, selfClose, loc) => ({ type: 'JSXElement', tag, attrs, children, selfClose, loc }),
  jsxText:      (value, loc)               => ({ type: 'JSXText', value, loc }),
  jsxExpr:      (expr, loc)                => ({ type: 'JSXExpr', expr, loc }),

  // Attribute nodes
  attr:         (name, value, loc)               => ({ type: 'Attr', name, value, loc }),
  eventAttr:    (event, modifiers, handler, loc) => ({ type: 'EventAttr', event, modifiers, handler, loc }),
  bindAttr:     (prop, signal, loc)              => ({ type: 'BindAttr', prop, signal, loc }),
  // Scoped-slot value binding: let:item · let:{ id, name } · let:[a, b]
  letAttr:      (pattern, kind, loc)             => ({ type: 'LetAttr', pattern, kind, loc }),

  literal:      (value)                    => ({ type: 'Literal', value }),
};

// HTML void elements — never have children, `/>` is optional.
export const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
]);

const JS_OPTIONS = {
  ecmaVersion: 'latest',
  sourceType: 'module',
  allowAwaitOutsideFunction: true,
  allowReturnOutsideFunction: true,
  allowHashBang: false,
  locations: true,
};

const IDENT_START = /[A-Za-z_$\u0080-￿]/;
const IDENT_PART  = /[A-Za-z0-9_$\u0080-￿]/;

// ─── Parser ───────────────────────────────────────────────────────────────────
export class Parser {
  /**
   * @param {Array|string} tokens  token array from tokenize() (its `.source` is used)
   *                               or the source string itself
   * @param {string} [source]      the original .clarity source
   * @param {object} [options]
   * @param {object} [options.typescript]  the `typescript` module: the component may be written in
   *                               TypeScript (1.4). Its types are blanked as the file is read, so
   *                               `this.source` becomes the JavaScript that is left, of the same length.
   */
  constructor(tokens, source = '', options = {}) {
    if (typeof tokens === 'string') { source = tokens; tokens = null; }
    this.ts = options?.typescript ?? null;
    this.source = source || tokens?.source || '';
    if (!this.source && Array.isArray(tokens) && tokens.length > 1) {
      // Hand-built token arrays without source text — reconstruct a best-effort
      // source by joining token values (only used by legacy tooling paths).
      this.source = tokens.filter(t => t.type !== T.EOF).map(t => t.type === T.STRING ? JSON.stringify(t.value) : String(t.value)).join(' ');
    }
    this.original = this.source;          // as it was written (types and all)
    this.pos = 0;
    this._lineStarts = [0];
    for (let i = 0; i < this.source.length; i++) if (this.source.charCodeAt(i) === 10) this._lineStarts.push(i + 1);
  }

  // ── Public ──
  parse() {
    const loc = this._loc();
    const imports    = [];
    const components = [];
    const stores     = [];
    const styles     = [];
    const types      = [];      // interface / type / declare at the top of a TypeScript component file, as written

    for (;;) {
      this._ws();
      if (this._eof()) break;
      if (this._peekChar() === ';') { this.pos++; continue; } // optional semicolons
      const word = this._peekWord();
      if (word === 'import') {
        const imp = this._parseImport();
        if (imp) imports.push(imp);
      } else if (this._typeOnlyAhead(word)) {
        types.push(this._parseTypeOnly());
      } else if (word === 'component') {
        components.push(this._parseComponent());
      } else if (word === 'server' && /^server\s+component\b/.test(this.source.slice(this.pos, this.pos + 40))) {
        // `server component X`: runs on the server only, may wait for data, sends the browser no code (1.14)
        const at = this._loc();
        this._word();
        let c;
        this._inServer = true;
        try { c = this._parseComponent(); } finally { this._inServer = false; }
        c.server = true;
        c.serverLoc = at;
        components.push(c);
      } else if (word === 'export' && /^export\s+(?:server\s+)?component\b/.test(this.source.slice(this.pos, this.pos + 40))) {
        this._word(); // `export component X` — every component is exported anyway
      } else if (this.source.startsWith('<style', this.pos) && /[\s>]/.test(this.source[this.pos + 6] ?? '')) {
        // Top-level <style>, <style scoped>, <style module> (SFC-style blocks)
        const start = this.pos;
        const openEnd = this.source.indexOf('>', start);
        const close = this.source.indexOf('</style>', openEnd);
        if (openEnd < 0 || close < 0) throw this._error('Unterminated <style> block', start);
        const attrs = this.source.slice(start + 6, openEnd);
        const kind = /\bscoped\b/.test(attrs) ? 'scoped' : /\bmodule\b/.test(attrs) ? 'module' : 'global';
        this.pos = close + 8;
        styles.push({ type: 'TopLevelStyle', kind, css: this.source.slice(openEnd + 1, close), start, end: this.pos, loc: this._locAt(start) });
      } else if (word === 'store') {
        const storeLoc = this._loc();
        this._word();
        const name = this._expectIdent('store name');
        const typeText = this._typeAfterName();
        const typeRange = typeText ? this._typeRange : null;
        this._expect('=');
        const init = this._parseJSExpr();
        stores.push(typeText ? { type: 'StoreDecl', name, init, loc: storeLoc, typeText, typeRange } : { type: 'StoreDecl', name, init, loc: storeLoc });
      } else {
        throw this._error(
          `Unexpected ${this._describeHere()} at top level`,
          this.pos,
          'A .clarity file contains only `import` statements, `store` declarations and `component` (or `server component`) blocks.'
        );
      }
    }

    const program = node.program(imports, components, stores, loc);
    program.styles = styles;
    if (types.length) program.types = types;
    if (this.typeImports?.length) program.typeImports = this.typeImports;      // import type …, as written
    return program;
  }

  // ── Top-Level Parsers ──
  _parseImport() {
    const loc = this._loc();
    const start = this.pos;
    const erased = this._erase(start, 'statement');
    if (erased?.empty) { this.pos = erased.end; (this.typeImports ??= []).push({ text: this.original.slice(start, erased.end), start, end: erased.end, loc }); return null; }
    let decl;
    try {
      const p = new acorn.Parser(JS_OPTIONS, this.source, start);
      p.nextToken();
      decl = p.parseStatement(null, true);
    } catch (e) {
      throw this._jsError(e, start);
    }
    if (decl.type !== 'ImportDeclaration') throw this._error('Expected an import declaration', start);
    this.pos = decl.end;
    const specifiers = decl.specifiers.map(s => ({
      kind: s.type === 'ImportDefaultSpecifier' ? 'default' : s.type === 'ImportNamespaceSpecifier' ? 'namespace' : 'named',
      imported: s.type === 'ImportSpecifier' ? (s.imported.name ?? s.imported.value) : null,
      local: s.local.name,
    }));
    const dflt = specifiers.find(s => s.kind === 'default');
    const ns   = specifiers.find(s => s.kind === 'namespace');
    return {
      type: 'Import',
      names: specifiers.map(s => s.local),   // local binding names (back-compat)
      source: decl.source.value,
      specifiers,
      default: dflt?.local ?? null,
      namespace: ns?.local ?? null,
      estree: decl,
      loc,
    };
  }

  _parseComponent() {
    const loc = this._loc();
    this._word(); // component
    const name = this._expectIdent('component name');

    // Generic type parameters: component List<T> / Map<K, V extends Foo.Bar>
    const typeParams = [];
    this._ws();
    let typeParamsRange = null;
    if (this._peekChar() === '<') {
      const from = this.pos;
      const raw = this._readBalanced('<', '>');
      typeParamsRange = [from, this.pos];
      for (const part of this._splitTopLevel(raw.slice(1, -1), ',')) {
        const m = /^\s*([A-Za-z_$][\w$]*)\s*(?:extends\s+([\s\S]+?))?\s*(?:=\s*[\s\S]+)?$/.exec(part);
        if (m) typeParams.push({ name: m[1], constraint: m[2]?.trim() ?? null });
      }
    }

    // Params: (name, name: Type, name?: Type, name = default, name: Type<X> = default, ...rest)
    const params = [];
    this._ws();
    if (this.ts && this._peekChar() === '(') {
      // TypeScript reads the list: the types go, a default value stays and is read as JavaScript.
      let got;
      try { got = paramsAt(this.ts, this.source, this.pos); } catch (e) { throw this._eraseError(e); }
      this.source = got.code;
      for (const p of got.params) {
        const param = { name: p.name, type: p.type, at: p.at };
        if (p.typeRange) param.typeRange = p.typeRange;
        if (p.rest) param.rest = true;
        if (p.optional) param.optional = true;
        if (p.default) { this.pos = p.default[0]; param.default = this._written(this._parseJSAssign(), p.default[0], p.default[1]); }
        params.push(param);
      }
      const rest = got.params.findIndex((p) => p.rest);
      if (rest >= 0 && rest !== got.params.length - 1) throw this._error(`The rest parameter \`...${got.params[rest].name}\` must be the last one`, got.params[rest + 1].at);
      const twice = got.params.find((p, i) => got.params.findIndex((q) => q.name === p.name) !== i);
      if (twice) throw this._error(`Two parameters are called '${twice.name}'`, twice.at);
      this.pos = got.end - 1;
    } else {
    this._expect('(');
    for (;;) {
      this._ws();
      if (this._peekChar() === ')') break;
      // `...rest`: every attribute the caller passed that is not a parameter (1.3)
      const rest = this.source.startsWith('...', this.pos);
      if (rest) this.pos += 3;
      const paramName = this._expectIdent('parameter name');
      let paramType = null;
      this._ws();
      const param = { name: paramName, type: null };
      if (this._peekChar() === '?') { this.pos++; param.optional = true; this._ws(); }        // name?  : may be left out
      if (this._peekChar() === ':') {
        this.pos++;
        paramType = this._readTypeText().trim() || null;
      }
      param.type = paramType;
      if (rest) param.rest = true;
      this._ws();
      if (this._peekChar() === '=' && this.source[this.pos + 1] !== '=' && this.source[this.pos + 1] !== '>') {   // name = default
        if (rest) throw this._error(`The rest parameter \`...${paramName}\` takes what is left: it cannot have a default`, this.pos);
        this.pos++;
        param.default = this._parseJSAssign();
        param.optional = true;
      }
      params.push(param);
      this._ws();
      if (rest && this._peekChar() !== ')') throw this._error(`The rest parameter \`...${paramName}\` must be the last one`, this.pos);
      if (this._peekChar() === ',') { this.pos++; continue; }
      if (this._peekChar() !== ')') throw this._error("Expected ',' or ')' in component parameters", this.pos);
    }
    }
    this._expect(')');

    const body = this._parseComponentBody();
    const comp = node.component(name, params, body, loc, typeParams);
    if (typeParamsRange) comp.typeParamsRange = typeParamsRange;
    comp.endLoc = this._locAt(Math.max(0, this.pos - 1));        // its closing brace (an editor's outline wants to know where it ends)
    return comp;
  }

  /** Read a TS-ish type annotation up to a top-level ',' or ')', or the '=' of a default. (Without TypeScript at hand: by its brackets.) */
  _readTypeText() {
    const start = this.pos;
    let depth = 0;
    while (!this._eof()) {
      const c = this.source[this.pos];
      if (c === '=' && this.source[this.pos + 1] === '>') { this.pos += 2; continue; }       // the arrow of a function type
      if ('([{<'.includes(c)) depth++;
      else if (')]}>'.includes(c)) {
        if (depth === 0) break;
        depth--;
      } else if ((c === ',' || c === '=') && depth === 0) break;
      else if (c === '"' || c === "'") { this._skipString(c); continue; }
      this.pos++;
    }
    return this.source.slice(start, this.pos);
  }

  _parseComponentBody() {
    this._expect('{');
    const body = [];

    for (;;) {
      this._ws();
      if (this._eof()) throw this._error('Unterminated component body — missing `}`', this.pos);
      if (this._peekChar() === '}') { this.pos++; break; }
      if (this._peekChar() === ';') { this.pos++; continue; } // optional semicolons

      const loc = this._loc();
      const start = this.pos;
      const word = this._peekWord();

      switch (word) {
        case 'state': {
          this._word();
          const name = this._expectIdent('state name');
          const typeText = this._typeAfterName();
          this._expect('=');
          const typeRange = typeText ? this._typeRange : null;
          const decl = node.stateDecl(name, this._parseJSExpr(), loc);
          if (typeText) { decl.typeText = typeText; decl.typeRange = typeRange; }
          body.push(decl);
          break;
        }
        case 'computed': {
          this._word();
          const name = this._expectIdent('computed name');
          const typeText = this._typeAfterName();
          this._expect('=');
          const typeRange = typeText ? this._typeRange : null;
          const decl = node.computedDecl(name, this._parseJSExpr(), loc);
          if (typeText) { decl.typeText = typeText; decl.typeRange = typeRange; }
          body.push(decl);
          break;
        }
        case 'deferred': {
          // `deferred name = expr`: a computed that takes each new value at low priority (a keyword only here)
          this._word();
          const name = this._expectIdent('deferred name');
          const typeText = this._typeAfterName();
          this._expect('=');
          const typeRange = typeText ? this._typeRange : null;
          const decl = node.computedDecl(name, this._parseJSExpr(), loc);
          decl.deferred = true;
          if (typeText) { decl.typeText = typeText; decl.typeRange = typeRange; }
          body.push(decl);
          break;
        }
        case 'effect': {
          this._word();
          this._ws();
          const deps = [];
          let auto = true;
          if (this._peekWord() === 'on') {
            auto = false;
            this._word();
            this._expect('(');
            for (;;) {
              this._ws();
              if (this._peekChar() === ')') break;
              deps.push(this._expectIdent('effect dependency'));
              this._ws();
              if (this._peekChar() === ',') this.pos++;
            }
            this._expect(')');
          }
          body.push(node.effectDecl(deps, this._parseJSBlock(), loc, auto));
          break;
        }
        case 'render':
          body.push(this._parseRenderBlock());
          break;
        case 'server':
          body.push(this._parseServerBlock());
          break;
        case 'ai':
          if (/^ai\s*:/.test(this.source.slice(this.pos, this.pos + 8))) { body.push(this._parseAIDecl()); break; }
          throw this._unexpectedMember(start);
        case 'beforeMount':
          this._word();
          body.push(node.beforeMountBlock(this._parseJSBlock(), loc));
          break;
        case 'onMount':
          this._word();
          body.push(node.onMountBlock(this._parseJSBlock(), loc));
          break;
        case 'onCleanup':
          this._word();
          body.push(node.onCleanupBlock(this._parseJSBlock(), loc));
          break;
        case 'action':
          body.push(this._parseActionDecl());
          break;
        case 'ref': {
          this._word();
          const name = this._expectIdent('ref name');
          const typeText = this._typeAfterName();
          body.push(typeText ? { type: 'RefDecl', name, loc, typeText, typeRange: this._typeRange } : { type: 'RefDecl', name, loc });
          break;
        }
        case 'async': {
          const save = this.pos;
          this._word();
          if (this._peekWord() === 'state') {
            this._word();
            const name = this._expectIdent('async state name');
            const typeText = this._typeAfterName();
            this._expect('=');
            const typeRange = typeText ? this._typeRange : null;
            const decl = { type: 'AsyncStateDecl', name, init: this._parseJSExpr(), loc };
            if (typeText) { decl.typeText = typeText; decl.typeRange = typeRange; }
            body.push(decl);
          } else if (this._peekWord() === 'function') {
            this.pos = save;
            body.push(this._parseJSDecl(loc));
          } else {
            throw this._unexpectedMember(start);
          }
          break;
        }
        case 'style': {
          this._word();
          this._ws();
          if (this._peekWord() === 'scoped') this._word();
          this._ws();
          if (this._peekChar() !== '{') throw this._unexpectedMember(start);
          body.push({ type: 'StyleBlock', css: this._readCSSBlock(), loc });
          break;
        }
        case 'const': case 'let': case 'var': case 'function': case 'class':
          body.push(this._parseJSDecl(loc));
          break;
        default:
          if (this._typeOnlyAhead(word)) { body.push(this._parseTypeOnly()); break; }
          if (this.ts && word === 'abstract') { body.push(this._parseJSDecl(loc)); break; }       // abstract class
          if (this._inServer) { body.push(this._parseJSDecl(loc)); break; }                      // a server component's loader: any statement (`if (!post) throw notFound()`)
          throw this._unexpectedMember(start);
      }
    }

    return body;
  }

  _unexpectedMember(pos) {
    this.pos = pos;
    return this._error(
      `Unexpected ${this._describeHere()} in component body`,
      pos,
      'A component body contains declarations: state, computed, deferred, ref, effect, onMount, onCleanup, ' +
      'beforeMount, action, ai:*, style, server, const/let/function, and one render { } block.'
    );
  }

  /** A plain JS declaration inside a component body (const/let/var/function/class). */
  _parseJSDecl(loc) {
    const start = this.pos;
    const typed = this._erase(start, 'statement');
    let stmt;
    try {
      const p = new acorn.Parser(JS_OPTIONS, this.source, start);
      p.nextToken();
      stmt = p.parseStatement(null, true);
    } catch (e) {
      throw this._jsError(e, start);
    }
    this.pos = stmt.end;
    this._written(stmt, start, Math.max(stmt.end, typed?.end ?? 0));
    return { type: 'JSDecl', stmt, loc };
  }

  _parseRenderBlock() {
    const loc = this._loc();
    this._word(); // render
    this._expect('{');
    const roots = [];
    for (;;) {
      this._ws();
      if (this._eof()) throw this._error('Unterminated render block — missing `}`', this.pos);
      if (this._peekChar() === '}') { this.pos++; break; }
      if (this._peekChar() === '<') { roots.push(this._parseJSXElement()); continue; }
      if (this._peekChar() === '"' || this._peekChar() === "'") {
        const q = this._peekChar();
        const s = this.pos;
        this._skipString(q);
        roots.push(node.jsxText(JSON.parse(q === '"' ? this.source.slice(s, this.pos) : JSON.stringify(this.source.slice(s + 1, this.pos - 1))), this._locAt(s)));
        continue;
      }
      throw this._error('Expected a JSX element inside render { }', this.pos,
        'render { } holds markup such as <div>…</div>. Wrap dynamic values in an element: <span>{ value }</span>.');
    }
    if (roots.length === 0) throw this._error('Empty render block', this.pos);
    // Several roots → implicit fragment
    const root = roots.length === 1 ? roots[0] : node.jsxElement('', [], roots, false, roots[0].loc);
    return node.renderBlock(root, loc);
  }

  _parseServerBlock() {
    const loc = this._loc();
    this._word(); // server
    this._expect('{');
    const data = [];
    for (;;) {
      this._ws();
      if (this._peekChar() === '}') { this.pos++; break; }
      if (this._eof()) throw this._error('Unterminated server block', this.pos);
      const declLoc = this._loc();
      if (this._peekWord() !== 'data') throw this._error('Expected `data name = expr` inside server { }', this.pos);
      this._word();
      const name = this._expectIdent('data name');
      this._expect('=');
      data.push(node.serverDataDecl(name, this._parseJSExpr(), declLoc));
      this._ws();
      if (this._peekChar() === ';') this.pos++;
    }
    return node.serverBlock(data, loc);
  }

  _parseAIDecl() {
    const loc = this._loc();
    this._word(); // ai
    this._expect(':');
    const capability = this._expectIdent('AI capability (readable | actionable | forbidden)');
    this._ws();
    if (this._peekChar() === '=') this.pos++;
    this._expect('[');
    const targets = [];
    for (;;) {
      this._ws();
      if (this._peekChar() === ']') break;
      let target = this._expectIdent('AI target');
      while (this._peekChar() === '.') { this.pos++; target += '.' + this._expectIdent('member name'); }
      targets.push(target);
      this._ws();
      if (this._peekChar() === ',') { this.pos++; continue; }
      if (this._peekChar() !== ']') throw this._error("Expected ',' or ']' in ai: target list", this.pos);
    }
    this._expect(']');
    return node.aiDecl(capability, targets, loc);
  }

  /** action [async] name(params) { body } */
  _parseActionDecl() {
    const loc = this._loc();
    this._word(); // action
    let isAsync = false;
    if (this._peekWord() === 'async') { this._word(); isAsync = true; }
    const name = this._expectIdent('action name');
    this._ws();
    const start = this.pos;
    const typed = this._erase(start, 'function');
    let paramNodes, body;
    try {
      const p = new acorn.Parser(JS_OPTIONS, this.source, start);
      p.nextToken();
      p.expect(acorn.tokTypes.parenL);
      paramNodes = p.parseBindingList(acorn.tokTypes.parenR, false, true);
      if (p.type !== acorn.tokTypes.braceL) p.unexpected();
      body = p.parseBlock();
    } catch (e) {
      throw this._jsError(e, start);
    }
    this.pos = body.end;
    const params = paramNodes.map(p => p.type === 'Identifier' ? p.name : this.source.slice(p.start, p.end));
    const decl = node.actionDecl(name, params, paramNodes, body, isAsync, loc);
    decl.start = start;                                                                         // its opening parenthesis
    if (typed?.changed) decl.signature = this.original.slice(start, body.start).trim();        // (a: number, b?: string): void
    return decl;
  }

  // ── JavaScript (acorn) ──

  /** Parse one JS expression starting at the cursor; advances past it. */
  _parseJSExpr() {
    this._ws();
    const start = this.pos;
    const typed = this._erase(start, 'expression');
    let expr, end;
    try {
      const p = new acorn.Parser(JS_OPTIONS, this.source, start);
      p.nextToken();
      expr = p.parseExpression();
      // A parenthesised top-level expression keeps the inner node's range in
      // ESTree, so continue after the last consumed token (the closing paren).
      end = p.lastTokEnd;
    } catch (e) {
      throw this._jsError(e, start);
    }
    this.pos = Math.max(expr.end, end);
    this._written(expr, start, Math.max(this.pos, typed?.end ?? 0));
    return expr;
  }

  /** Parse a `{ ... }` JS block statement starting at the cursor. */
  _parseJSBlock() {
    this._ws();
    const start = this.pos;
    if (this._peekChar() !== '{') throw this._error("Expected '{'", start);
    this._erase(start, 'block');
    let block;
    try {
      const p = new acorn.Parser(JS_OPTIONS, this.source, start);
      p.nextToken();
      block = p.parseBlock();
    } catch (e) {
      throw this._jsError(e, start);
    }
    this.pos = block.end;
    return block;
  }

  /** One assignment expression at the cursor (a parameter's default: a comma ends it); advances past it. */
  _parseJSAssign() {
    this._ws();
    const start = this.pos;
    let expr, end;
    try {
      const p = new acorn.Parser(JS_OPTIONS, this.source, start);
      p.nextToken();
      expr = p.parseMaybeAssign();
      end = p.lastTokEnd;
    } catch (e) {
      throw this._jsError(e, start);
    }
    this.pos = Math.max(expr.end, end);
    return expr;
  }

  // ── TypeScript (1.4) ──

  /**
   * Where a piece of code stood as it was written, types and all: `written: [from, to]` in the original
   * text. (What acorn read has the types blanked, so a node that ends in `as Row[]` or `!` ends early.)
   * Not enumerable: a walk over the tree does not meet it.
   */
  _written(node, from, to) {
    Object.defineProperty(node, 'written', { value: [from, to], configurable: true });
    return node;
  }

  /**
   * Blanks the types of the piece of code that starts at `start` (when the file may hold TypeScript):
   * from here on `this.source` is JavaScript there, of the same length, and acorn reads it in place.
   */
  _erase(start, kind) {
    if (!this.ts) return null;
    let got;
    try { got = eraseTypesAt(this.ts, this.source, start, kind); } catch (e) { throw this._eraseError(e); }
    if (got.changed) this.source = got.code;
    return got;
  }

  _eraseError(e) {
    if (!(e instanceof TypeEraseError)) return e;
    return this._error(e.message, e.pos, 'A component may use TypeScript for its types: annotations, interfaces, `as`, generics. What also makes code at run time (enum, namespace, parameter properties, decorators) belongs in a .ts module.');
  }

  /** `: Type` after a declared name (state, computed, ref, store): the type as written, blanked from what is read on. */
  _typeAfterName() {
    this._ws();
    if (this._peekChar() !== ':') return null;
    const colon = this.pos;
    if (!this.ts) {
      throw this._error('A type is written here, and this file is being read as JavaScript', colon,
        'Types in a component need a tsconfig.json and TypeScript with its JavaScript API, which is TypeScript 5 or 6 (`npm i -D typescript@6`; TypeScript 7.0 has none yet, so beside it: `npm i -D typescript@npm:@typescript/typescript6`). Without it, leave the type out: `state count = 0`.');
    }
    const type = typeAt(this.ts, this.source, colon);
    if (!type) throw this._error('Expected a type after the colon', colon);
    this.source = this.source.slice(0, colon) + this.source.slice(colon, type.end).replace(/[^\n\r]/g, ' ') + this.source.slice(type.end);
    this.pos = type.end;
    this._typeRange = [type.start, type.end];        // (where it stood, for whoever asked: the type check maps back to it)
    return type.text;
  }

  /** Is what starts here a declaration that is only a type (interface, type alias, declare …)? */
  _typeOnlyAhead(word) {
    if (word !== 'interface' && word !== 'type' && word !== 'declare' && word !== 'enum' && word !== 'namespace' && word !== 'export') return false;
    const ahead = this.source.slice(this.pos, this.pos + 60);
    const is = /^(?:export\s+)?(?:interface\s+[A-Za-z_$]|type\s+[A-Za-z_$][\w$]*\s*(?:<[^=]*>)?\s*=|declare\s+[a-z]|(?:const\s+)?enum\s+[A-Za-z_$]|namespace\s+[A-Za-z_$])/.test(ahead);
    if (!is) return false;
    if (!this.ts) {
      throw this._error(`\`${word === 'export' ? ahead.split(/\s+/)[1] : word}\` is TypeScript, and this file is being read as JavaScript`, this.pos,
        'Types in a component need a tsconfig.json and TypeScript with its JavaScript API, which is TypeScript 5 or 6 (`npm i -D typescript@6`; TypeScript 7.0 has none yet, so beside it: `npm i -D typescript@npm:@typescript/typescript6`).');
    }
    return true;
  }

  /** A declaration that is only a type: kept as written (for the declarations file and the type check), and read past. */
  _parseTypeOnly() {
    const loc = this._loc(), start = this.pos;
    const got = this._erase(start, 'statement');
    if (!got.empty) throw this._error('Only a type can be declared here (interface, type, declare)', start);
    this.pos = got.end;
    return { type: 'TypeDecl', text: this.original.slice(start, got.end), start, end: got.end, loc };
  }

  _jsError(e, fallbackPos) {
    if (e instanceof ParseError) return e;
    const pos = typeof e.pos === 'number' ? e.pos : fallbackPos;
    const msg = String(e.message ?? e).replace(/\s*\(\d+:\d+\)\s*$/, '');
    return this._error(`Invalid JavaScript: ${msg}`, pos,
      'Expressions and statements inside Clarity must be valid JavaScript.');
  }

  // ── JSX Parsing ──
  _parseJSXElement() {
    const loc = this._loc();
    const openPos = this.pos;
    this._expectChar('<');

    // Fragment: <> … </>
    let tagName = '';
    if (this._peekChar() !== '>') {
      tagName = this._readTagName();
      if (!tagName) throw this._error('Expected a tag name after <', this.pos);
    }

    const attrs = tagName ? this._parseJSXAttrs() : [];
    this._jsxWS();

    if (this.source.startsWith('/>', this.pos)) {
      this.pos += 2;
      return node.jsxElement(tagName, attrs, [], true, loc);
    }
    this._expectChar('>');

    // Void element written without "/>" — has no children. Tolerate an
    // explicit (redundant) closing tag: <br></br>.
    if (VOID_ELEMENTS.has(tagName)) {
      const save = this.pos;
      this._jsxWS();
      const m = /^<\/\s*([A-Za-z][\w.:-]*)\s*>/.exec(this.source.slice(this.pos, this.pos + 40));
      if (m && m[1] === tagName) this.pos += m[0].length;
      else this.pos = save;
      return node.jsxElement(tagName, attrs, [], true, loc);
    }

    const children = this._parseJSXChildren(tagName, openPos);
    return node.jsxElement(tagName, attrs, children, false, loc);
  }

  _readTagName() {
    const start = this.pos;
    while (!this._eof() && /[A-Za-z0-9_$.:\-]/.test(this.source[this.pos])) this.pos++;
    return this.source.slice(start, this.pos);
  }

  _parseJSXAttrs() {
    const attrs = [];

    for (;;) {
      this._jsxWS();
      if (this._eof()) throw this._error('Unterminated tag', this.pos);
      const c = this._peekChar();
      if (c === '>' || this.source.startsWith('/>', this.pos)) break;
      const loc = this._loc();

      // Spread attribute: {...expr}
      if (c === '{') {
        this.pos++;
        this._ws();
        if (!this.source.startsWith('...', this.pos)) {
          throw this._error('Expected `{...expr}` spread attribute', this.pos);
        }
        this.pos += 3;
        const expr = this._parseJSExpr();
        this._expect('}');
        attrs.push({ type: 'SpreadAttr', expr, loc });
        continue;
      }

      const nameStart = this.pos;
      while (!this._eof() && !/[\s=/>{}"'<[\]]/.test(this.source[this.pos])) this.pos++;
      const name = this.source.slice(nameStart, this.pos);
      if (!name) throw this._error(`Unexpected ${JSON.stringify(c)} in tag`, this.pos);

      // let:binding — scoped-slot value binding
      if (name.startsWith('let:')) {
        const rest = name.slice(4);
        if (rest) {
          attrs.push(node.letAttr(rest, 'ident', loc));
        } else if (this._peekChar() === '{') {
          attrs.push(node.letAttr(this._readBalanced('{', '}').replace(/\s+/g, ' ').trim(), 'object', loc));
        } else if (this._peekChar() === '[') {
          attrs.push(node.letAttr(this._readBalanced('[', ']').replace(/\s+/g, ' ').trim(), 'array', loc));
        }
        continue;
      }

      // Value (optional)
      let value = null;       // null → boolean attribute
      let valueKind = null;   // 'string' | 'expr'
      this._jsxWS();
      if (this._peekChar() === '=') {
        this.pos++;
        this._jsxWS();
        const q = this._peekChar();
        if (q === '"' || q === "'") {
          const s = this.pos + 1;
          const e = this.source.indexOf(q, s);
          if (e < 0) throw this._error('Unterminated attribute string', this.pos);
          value = node.literal(decodeEntities(this.source.slice(s, e)));
          valueKind = 'string';
          this.pos = e + 1;
        } else if (q === '{') {
          this.pos++;
          value = this._parseJSExpr();
          this._expect('}');
          valueKind = 'expr';
        } else if (q && !/[\s>"'=`<]/.test(q) && !this.source.startsWith('/>', this.pos)) {
          // HTML-style unquoted value: <input type=text maxlength=5>
          const s0 = this.pos;
          while (!this._eof() && !/[\s>"'=`<]/.test(this.source[this.pos]) && !this.source.startsWith('/>', this.pos)) this.pos++;
          value = node.literal(decodeEntities(this.source.slice(s0, this.pos)));
          valueKind = 'string';
        } else {
          throw this._error(`Expected a "string" or {expression} value for attribute ${name}`, this.pos);
        }
      }

      if (name.startsWith('on:')) {
        const [eventName, ...modifiers] = name.slice(3).split('.');
        if (valueKind !== 'expr') {
          throw this._error(`Event handler ${name} needs an {expression} value`, nameStart,
            'Example: on:click={ count++ } or on:click={ (e) => save(e) }');
        }
        attrs.push(node.eventAttr(eventName, modifiers.filter(Boolean), value, loc));
        continue;
      }
      if (name.startsWith('bind:')) {
        if (valueKind !== 'expr') throw this._error(`${name} needs a {signal} value`, nameStart);
        attrs.push(node.bindAttr(name.slice(5), value, loc));
        continue;
      }
      if (name.startsWith(':') && name.length > 1) {
        // :prop={expr} — scoped-slot data / reactive attribute shorthand.
        // Bare `:prop` binds the identifier of the same name.
        const propName = name.slice(1);
        attrs.push(node.attr(name, value ?? { type: 'Identifier', name: propName }, loc));
        continue;
      }
      attrs.push(node.attr(name, value ?? node.literal(true), loc));
    }

    return attrs;
  }

  _parseJSXChildren(parentTag, openPos) {
    const raw = [];

    for (;;) {
      if (this._eof()) {
        throw this._error(`Unclosed <${parentTag || ''}> — expected </${parentTag}>`, openPos);
      }
      const c = this._peekChar();

      if (c === '<') {
        // Closing tag
        if (this.source[this.pos + 1] === '/') {
          const closePos = this.pos;
          this.pos += 2;
          this._jsxWS();
          const name = this._readTagName();
          this._jsxWS();
          this._expectChar('>');
          if (name !== parentTag) {
            const openLoc = this._locAt(openPos);
            throw this._error(
              `Mismatched closing tag </${name}> — expected </${parentTag}> (opened at line ${openLoc.line})`,
              closePos
            );
          }
          break;
        }
        // HTML comment
        if (this.source.startsWith('<!--', this.pos)) {
          const end = this.source.indexOf('-->', this.pos + 4);
          if (end < 0) throw this._error('Unterminated <!-- comment', this.pos);
          this.pos = end + 3;
          continue;
        }
        raw.push(this._parseJSXElement());
        continue;
      }

      if (c === '{') {
        const loc = this._loc();
        this.pos++;
        this._ws();
        if (this._peekChar() === '}') { this.pos++; continue; } // {} or {/* comment */}
        const expr = this._parseJSXChildExpr();
        this._expect('}');
        raw.push(node.jsxExpr(expr, loc));
        continue;
      }

      // Text run
      const loc = this._loc();
      const start = this.pos;
      while (!this._eof() && this.source[this.pos] !== '<' && this.source[this.pos] !== '{') {
        if (this.source[this.pos] === '}') {
          throw this._error('Unexpected `}` in JSX text — use {"}"} to render a brace', this.pos);
        }
        this.pos++;
      }
      raw.push({ type: '__text', raw: this.source.slice(start, this.pos), loc });
    }

    return this._normalizeText(raw);
  }

  /** `{ expr }` child — an expression, allowing a trailing comment before `}`. */
  _parseJSXChildExpr() {
    return this._parseJSExpr();
  }

  /**
   * JSX whitespace rules (HTML-like, single-line aware):
   *  • runs of spaces/tabs/newlines inside text collapse to one space;
   *  • whitespace-only text containing a newline is dropped (indentation);
   *  • whitespace-only text on a single line is kept as one space, so
   *    `{ a } <b>x</b>` renders "a x";
   *  • leading whitespace of the first child and trailing whitespace of the
   *    last child are trimmed;
   *  • entities are decoded after collapsing, so &nbsp; survives.
   */
  _normalizeText(raw) {
    const out = [];
    const last = raw.length - 1;
    raw.forEach((n, i) => {
      if (n.type !== '__text') { out.push(n); return; }
      let text = n.raw;
      if (/^[ \t\r\n\f]*$/.test(text)) {
        if (text === '' || /[\r\n]/.test(text) || i === 0 || i === last) return;
        out.push(node.jsxText(' ', n.loc));
        return;
      }
      text = text.replace(/[ \t\r\n\f]+/g, ' ');
      if (i === 0) text = text.replace(/^ /, '');
      if (i === last) text = text.replace(/ $/, '');
      out.push(node.jsxText(decodeEntities(text), n.loc));
    });
    return out;
  }

  // ── Raw readers ──

  /** Read a style { … } block verbatim; braces inside strings/comments are ignored. */
  _readCSSBlock() {
    const startPos = this.pos;
    this._expectChar('{');
    const start = this.pos;
    let depth = 1;
    while (!this._eof()) {
      const c = this.source[this.pos];
      if (c === '"' || c === "'") { this._skipString(c, true); continue; }
      if (c === '/' && this.source[this.pos + 1] === '*') {
        const end = this.source.indexOf('*/', this.pos + 2);
        this.pos = end < 0 ? this.source.length : end + 2;
        continue;
      }
      if (c === '{') depth++;
      else if (c === '}') {
        depth--;
        if (depth === 0) {
          const css = this.source.slice(start, this.pos);
          this.pos++;
          return css.trim();
        }
      }
      this.pos++;
    }
    throw this._error('Unterminated style block', startPos);
  }

  /** Read a balanced group starting at `open`, returning raw text including delimiters. */
  _readBalanced(open, close) {
    const start = this.pos;
    let depth = 0;
    while (!this._eof()) {
      const c = this.source[this.pos];
      if (c === '"' || c === "'" || c === '`') { this._skipString(c); continue; }
      if (c === open) depth++;
      else if (c === close) {
        depth--;
        if (depth === 0) { this.pos++; return this.source.slice(start, this.pos); }
      }
      this.pos++;
    }
    throw this._error(`Unbalanced ${open}…${close}`, start);
  }

  _skipString(q, allowNewline = false) {
    const start = this.pos;
    this.pos++;
    while (!this._eof()) {
      const c = this.source[this.pos];
      if (c === '\\') { this.pos += 2; continue; }
      if (c === q) { this.pos++; return; }
      if (c === '\n' && q !== '`' && !allowNewline) break;
      this.pos++;
    }
    throw this._error('Unterminated string', start);
  }

  _splitTopLevel(str, sep) {
    const parts = [];
    let depth = 0, cur = '';
    for (const c of str) {
      if ('([{<'.includes(c)) depth++;
      else if (')]}>'.includes(c)) depth--;
      if (c === sep && depth === 0) { parts.push(cur); cur = ''; continue; }
      cur += c;
    }
    if (cur.trim()) parts.push(cur);
    return parts;
  }

  // ── Low-level scanning ──

  _eof() { return this.pos >= this.source.length; }
  _peekChar(o = 0) { return this.source[this.pos + o] ?? ''; }

  /** Skip whitespace and JS comments (DSL / expression context). */
  _ws() {
    const s = this.source;
    for (;;) {
      const c = s[this.pos];
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f' || c === '\v' || c === '﻿' || c === ' ') { this.pos++; continue; }
      if (c === '/' && s[this.pos + 1] === '/') {
        while (this.pos < s.length && s[this.pos] !== '\n') this.pos++;
        continue;
      }
      if (c === '/' && s[this.pos + 1] === '*') {
        const end = s.indexOf('*/', this.pos + 2);
        if (end < 0) throw this._error('Unterminated /* comment', this.pos);
        this.pos = end + 2;
        continue;
      }
      return;
    }
  }

  /** Skip whitespace inside a tag (JS-style comments are allowed between attributes). */
  _jsxWS() { this._ws(); }

  _peekWord() {
    const save = this.pos;
    this._ws();
    const w = this._readIdentRaw();
    this.pos = save;
    return w;
  }

  _word() { this._ws(); return this._readIdentRaw(); }

  _readIdentRaw() {
    const start = this.pos;
    if (!IDENT_START.test(this.source[this.pos] ?? '')) return '';
    this.pos++;
    while (!this._eof() && IDENT_PART.test(this.source[this.pos])) this.pos++;
    return this.source.slice(start, this.pos);
  }

  _expectIdent(what = 'identifier') {
    this._ws();
    const start = this.pos;
    const id = this._readIdentRaw();
    if (!id) throw this._error(`Expected ${what}, found ${this._describeHere()}`, start);
    return id;
  }

  _expect(str) {
    this._ws();
    if (!this.source.startsWith(str, this.pos)) {
      throw this._error(`Expected '${str}', found ${this._describeHere()}`, this.pos);
    }
    this.pos += str.length;
  }

  _expectChar(ch) {
    if (this.source[this.pos] !== ch) throw this._error(`Expected '${ch}', found ${this._describeHere()}`, this.pos);
    this.pos++;
  }

  _describeHere() {
    if (this._eof()) return 'end of file';
    const w = /^[A-Za-z_$][\w$]*/.exec(this.source.slice(this.pos, this.pos + 40));
    if (w) return `'${w[0]}'`;
    return JSON.stringify(this.source[this.pos]);
  }

  _locAt(pos) {
    // binary search line starts
    let lo = 0, hi = this._lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this._lineStarts[mid] <= pos) lo = mid; else hi = mid - 1;
    }
    return { line: lo + 1, col: pos - this._lineStarts[lo] + 1 };
  }

  _loc() {
    const save = this.pos;
    try { this._ws(); } catch { /* unterminated comment — report at save */ this.pos = save; }
    const loc = this._locAt(this.pos);
    this.pos = save;
    return loc;
  }

  _error(message, pos, hint) {
    return new ParseError(message, this._locAt(pos ?? this.pos), this.original ?? this.source, hint);
  }
}

// ─── Convenience export ───────────────────────────────────────────────────────
export function parse(tokens, source, options) {
  return new Parser(tokens, source, options).parse();
}
