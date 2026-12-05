// Written by scripts/gen-types.mjs from src/codegen.js. Do not edit: edit the source and run the script.
export function generate(ast: any, options: any): {
    code: string;
    map: any;
};
export class CodegenError extends Error {
    constructor(message: any, node: any);
    node: any;
    line: any;
    col: any;
}
export class CodeGenerator {
    constructor(options?: {});
    runtimePath: string;
    routerPath: any;
    sourceMap: any;
    sourceFile: any;
    outputFile: any;
    sourceContent: any;
    options: {};
    _indent: number;
    _usedRuntime: Set<any>;
    _usedRouter: Set<any>;
    generate(ast: any): {
        code: string;
        map: any;
    };
    _storeNames: any;
    _importNames: any;
    _userLink: any;
    _moduleScope: Scope;
    _serverFile: {
        id: string;
        names: Set<any>;
        islands: Map<any, any>;
        imports: any;
    };
    _genImport(node: any): string;
    _expr(node: any, scope: any, opts: any): {
        code: string;
        reactive: boolean;
        dynamic: boolean;
        used: Set<string>;
        isFunction: boolean;
        hasAwait: boolean;
    };
    _stmts(stmts: any, scope: any): {
        code: string;
        lines: string[];
        reactive: boolean;
        used: Set<string>;
        hasAwait: boolean;
    };
    _genComponent(comp: any, isLast?: boolean): string;
    _currentSignals: any[];
    _currentParams: any;
    _scope: Scope;
    _serverRender: boolean;
    _tainted: Set<any>;
    /** What a server component may hold: code that runs once on the server (and may wait), a render and styles. */
    _checkServerComponent(comp: any): void;
    /** A component used inside a server component's view that becomes an island: one that is imported. */
    _islandOf(tag: any): any;
    _serverComponentsPath(): string;
    /** The browser's module for a file of server components: where each is, the islands it may need, its styles. */
    _genServerStubs(ast: any): {
        code: string;
        map: any;
    };
    _declNames(stmt: any): any;
    _scopeClass(name: any): string;
    /** Forbidden base names + computeds that (transitively) read them. */
    _taintedNames(comp: any, forbNames: any, signalNames: any): Set<any>;
    /** Compile-time checks for the AI contract. */
    _validateAIDecls(comp: any, aiDecls: any, forbNames: any, tainted: any, scope: any): void;
    _genAction(a: any, scope: any, aiComponent: any): string[];
    _genEffect(eff: any, scope: any): string[];
    _genAIBridge(comp: any, rootVar: any, aiDecls: any, actionDecls: any, forbNames: any): string[];
    /** The comment lines (// … or a block) just above a declaration, as one text; '' when there are none. */
    _commentAbove(loc: any): string;
    /** Read expression for an ai:readable target path (base signal + member path). */
    _aiReadExpr(target: any): any;
    _genJSX(jsxNode: any, ctx: any, isRoot?: boolean): any;
    /** `() => { …build children…; return node }` for a branch. */
    _renderFn(children: any, ctx: any): string;
    /** Statements that build `children` and return a single node (or fragment). */
    _renderBody(children: any, ctx: any): any;
    _genElementAttrs(jsxNode: any, el: any, ctx: any, applyScopeClass: any): string[];
    /**
     * Event handler → `(e) => { … }`.
     *   on:click={ count++ }          statement(s), `e` in scope
     *   on:click={ (e) => save(e) }   function value → called with the event
     *   on:click={ save }             function reference → called with the event
     */
    _genHandler(a: any, scope: any): string;
    _genBind(a: any, jsxNode: any, el: any, scope: any): string[];
    _genComponentProps(jsxNode: any, ctx: any): (string | any[])[];
    _genSuspense(jsxNode: any, varName: any, ctx: any): any[];
    _wrapWithModifiers(handlerCode: any, modifiers?: any[]): any;
    _scopeCSS(css: any, scopeClass: any): string;
    _i(str?: string): string;
    _capitalize(str: any): any;
    /** Known HTML boolean attributes — presence (not value) toggles them. */
    _isBooleanAttr(name: any): boolean;
    /** Emit an object-literal key, quoting it when it isn't a bare identifier. */
    _objKey(key: any): any;
    /**
     * Extract the identifier names a `let:` binding introduces into scope.
     *   { kind:'ident',  pattern:'item' }        → ['item']
     *   { kind:'object', pattern:'{ id, name }' } → ['id', 'name']
     *   { kind:'array',  pattern:'[a, , b]' }     → ['a', 'b']
     */
    _patternIdents(letAttr: any): any;
}
export namespace CodeGenerator {
    let BOOLEAN_ATTRS: Set<string>;
}
import { Scope } from './js-transform.js';
