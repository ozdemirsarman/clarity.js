// Written by scripts/gen-types.mjs from src/parser.js. Do not edit: edit the source and run the script.
export function parse(tokens: any, source: any): {
    type: string;
    imports: any;
    components: any;
    stores: any;
    loc: any;
};
export class ParseError extends Error {
    /**
     * @param {string} message
     * @param {object} where   — a token ({line,col,type,value}) or a loc ({line,col})
     * @param {string} source
     */
    constructor(message: string, where: object, source: string, hint: any);
    token: any;
    line: any;
    col: any;
}
export const VOID_ELEMENTS: Set<string>;
export class Parser {
    /**
     * @param {Array|string} tokens  token array from tokenize() (its `.source` is used)
     *                               or the source string itself
     * @param {string} [source]      the original .clarity source
     */
    constructor(tokens: any[] | string, source?: string);
    source: any;
    pos: number;
    _lineStarts: number[];
    parse(): {
        type: string;
        imports: any;
        components: any;
        stores: any;
        loc: any;
    };
    _parseImport(): {
        type: string;
        names: any;
        source: any;
        specifiers: any;
        default: any;
        namespace: any;
        estree: any;
        loc: {
            line: number;
            col: number;
        };
    };
    _parseComponent(): {
        type: string;
        name: any;
        params: any;
        body: any;
        loc: any;
        typeParams: any;
    };
    /** Read a TS-ish type annotation up to a top-level ',' or ')'. */
    _readTypeText(): any;
    _parseComponentBody(): ({
        type: string;
        name: any;
        init: any;
        loc: any;
    } | {
        type: string;
        name: any;
        expr: any;
        loc: any;
    } | {
        type: string;
        root: any;
        loc: any;
    } | {
        type: string;
        data: any;
        loc: any;
    } | {
        type: string;
        capability: any;
        targets: any;
        loc: any;
    } | {
        type: string;
        body: any;
        loc: any;
    } | {
        type: string;
        stmt: any;
        loc: any;
    } | {
        type: string;
        name: any;
        loc: {
            line: number;
            col: number;
        };
        css?: undefined;
    } | {
        type: string;
        css: any;
        loc: {
            line: number;
            col: number;
        };
        name?: undefined;
    })[];
    _unexpectedMember(pos: any): ParseError;
    /** A plain JS declaration inside a component body (const/let/var/function/class). */
    _parseJSDecl(loc: any): {
        type: string;
        stmt: any;
        loc: any;
    };
    _parseRenderBlock(): {
        type: string;
        root: any;
        loc: any;
    };
    _parseServerBlock(): {
        type: string;
        data: any;
        loc: any;
    };
    _parseAIDecl(): {
        type: string;
        capability: any;
        targets: any;
        loc: any;
    };
    /** action [async] name(params) { body } */
    _parseActionDecl(): {
        type: string;
        name: any;
        params: any;
        paramNodes: any;
        body: any;
        async: boolean;
        loc: any;
    };
    /** Parse one JS expression starting at the cursor; advances past it. */
    _parseJSExpr(): any;
    /** Parse a `{ ... }` JS block statement starting at the cursor. */
    _parseJSBlock(): any;
    _jsError(e: any, fallbackPos: any): ParseError;
    _parseJSXElement(): any;
    _readTagName(): any;
    _parseJSXAttrs(): ({
        type: string;
        pattern: any;
        kind: any;
        loc: any;
    } | {
        type: string;
        event: any;
        modifiers: any;
        handler: any;
        loc: any;
    } | {
        type: string;
        prop: any;
        signal: any;
        loc: any;
    } | {
        type: string;
        name: any;
        value: any;
        loc: any;
    } | {
        type: string;
        expr: any;
        loc: {
            line: number;
            col: number;
        };
    })[];
    _parseJSXChildren(parentTag: any, openPos: any): any;
    /** `{ expr }` child — an expression, allowing a trailing comment before `}`. */
    _parseJSXChildExpr(): any;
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
    _normalizeText(raw: any): any[];
    /** Read a style { … } block verbatim; braces inside strings/comments are ignored. */
    _readCSSBlock(): any;
    /** Read a balanced group starting at `open`, returning raw text including delimiters. */
    _readBalanced(open: any, close: any): any;
    _skipString(q: any, allowNewline?: boolean): void;
    _splitTopLevel(str: any, sep: any): string[];
    _eof(): boolean;
    _peekChar(o?: number): any;
    /** Skip whitespace and JS comments (DSL / expression context). */
    _ws(): void;
    /** Skip whitespace inside a tag (JS-style comments are allowed between attributes). */
    _jsxWS(): void;
    _peekWord(): any;
    _word(): any;
    _readIdentRaw(): any;
    _expectIdent(what?: string): any;
    _expect(str: any): void;
    _expectChar(ch: any): void;
    _describeHere(): string;
    _locAt(pos: any): {
        line: number;
        col: number;
    };
    _loc(): {
        line: number;
        col: number;
    };
    _error(message: any, pos: any, hint: any): ParseError;
}
