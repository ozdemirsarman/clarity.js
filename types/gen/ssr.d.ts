// Written by scripts/gen-types.mjs from src/ssr.js. Do not edit: edit the source and run the script.
export function escapeHTML(s: any): string;
export function escapeAttr(s: any): string;
export function safeJSONForScript(value: any): string;
/**
 * Renders a Clarity component to an HTML string on the server.
 *
 * The component function is called inside a sandboxed environment where:
 *   • `document` is replaced with a lightweight SSR fake DOM
 *   • `queueMicrotask` is stubbed to run tasks synchronously after the
 *     component returns (ensures <when> and <list> effects flush correctly)
 *   • `window` is stubbed to avoid ReferenceErrors
 *
 * @param {Function} componentFn  Compiled Clarity component function
 * @param {object}   [props={}]   Props to pass to the component
 * @param {object}   [options]
 * @param {string}   [options.idPrefix]  what useId() ids start with; give each root of one page its own
 * @returns {{ html: string, state: object, aiContracts: object[] }}
 */
export function renderToString(componentFn: Function, props?: object, options?: {
    idPrefix?: string;
}): {
    html: string;
    state: object;
    aiContracts: object[];
};
/**
 * Async variant of renderToString for components that have a `server { }` block.
 *
 * Calls `componentFn.__clarity_server__(props, ctx)` to fetch data, then passes
 * the result as `__ssr` into the component so signals are seeded with server data.
 *
 * @param {Function} componentFn  Compiled Clarity component function (with __clarity_server__)
 * @param {object}   [props={}]   Props to pass to the component
 * @param {object}   [ctx={}]     Server context (request, auth, etc.) forwarded to the loader
 * @returns {Promise<{ html: string, state: object, aiContracts: object[] }>}
 */
export function renderToStringAsync(componentFn: Function, props?: object, ctx?: object): Promise<{
    html: string;
    state: object;
    aiContracts: object[];
}>;
/**
 * renderToString for a tree with server components (1.14): renders in passes until every server
 * component's loader is done, and says which islands the page has (put them in the page's data as
 * `__islands`; renderPage() of @clarity-js/ssr does).
 *
 * @param {Function} componentFn
 * @param {object}   [props={}]
 * @param {object}   [options]
 * @param {object}   [options.ctx]       what serverContext() gives the server components
 * @param {string}   [options.ns]        what island ids start with
 * @param {string}   [options.idPrefix]
 * @returns {Promise<{ html: string, state: object, aiContracts: object[], islands: object, passes: number }>}
 */
export function renderServer(componentFn: Function, props?: object, options?: {
    ctx?: object;
    ns?: string;
    idPrefix?: string;
}): Promise<{
    html: string;
    state: object;
    aiContracts: object[];
    islands: object;
    passes: number;
}>;
/**
 * Like renderToString but wraps the output in a full HTML document shell.
 *
 * @param {Function} componentFn
 * @param {object}   [options={}]
 * @param {object}   [options.props={}]     Props for the component
 * @param {string}   [options.title='']     <title> tag content
 * @param {string}   [options.lang='en']    <html lang> attribute
 * @param {string}   [options.clientScript] Path to client-side JS bundle
 * @param {string}   [options.styles]       Inline CSS to inject
 * @returns {string}  Complete HTML document
 */
export function renderToDocument(componentFn: Function, { props, title, lang, clientScript, styles, }?: {
    props?: object;
    title?: string;
    lang?: string;
    clientScript?: string;
    styles?: string;
}): string;
/**
 * Streams a full HTML document to a Node.js Writable (or Web ReadableStream).
 *
 * The shell (head + opening body) is flushed immediately so the browser can
 * start downloading assets.  The component HTML follows as a second chunk,
 * then the closing tags.  This gives the "streaming SSR" behaviour of
 * Next.js App Router / React 18 without a virtual DOM.
 *
 * Node.js usage (Express):
 *
 *   import { renderToStream } from '@ozsarman/clarityjs/ssr';
 *   app.get('/', async (req, res) => {
 *     res.setHeader('Content-Type', 'text/html; charset=utf-8');
 *     res.setHeader('Transfer-Encoding', 'chunked');
 *     const stream = renderToStream(App, { props: { user: req.user }, title: 'Home' });
 *     stream.pipe(res);
 *   });
 *
 * Web Streams usage (Cloudflare Workers / Deno / Bun):
 *
 *   const stream = renderToStream(App, { webStream: true });
 *   return new Response(stream, { headers: { 'Content-Type': 'text/html' } });
 *
 * @param {Function} componentFn
 * @param {object}   [options={}]
 * @param {object}   [options.props={}]         Props for the component
 * @param {string}   [options.title='']         <title> tag
 * @param {string}   [options.lang='en']        <html lang>
 * @param {string}   [options.clientScript]     Path to client bundle
 * @param {string}   [options.styles]           Inline CSS
 * @param {boolean}  [options.webStream=false]  Return a Web ReadableStream
 * @returns {import('node:stream').Readable | ReadableStream}
 */
export function renderToStream(componentFn: Function, { props, title, lang, clientScript, styles, webStream, }?: {
    props?: object;
    title?: string;
    lang?: string;
    clientScript?: string;
    styles?: string;
    webStream?: boolean;
}): any | ReadableStream;
export class SSRElement {
    constructor(tag: any);
    nodeType: number;
    _parent: any;
    __clarity_ai__: any;
    __clarity_cleanup__: any;
    __clarity_mount__: any;
    get tagName(): string;
    get parentNode(): any;
    _childList(): any[];
    get nextSibling(): any;
    get previousSibling(): any;
    get isConnected(): boolean;
    get firstChild(): any;
    get lastChild(): any;
    get childNodes(): any[];
    get children(): any[];
    appendChild(child: any): any;
    insertBefore(newNode: any, refNode: any): any;
    removeChild(child: any): any;
    append(...nodes: any[]): void;
    replaceChildren(...nodes: any[]): void;
    replaceChild(newChild: any, oldChild: any): any;
    contains(node: any): boolean;
    setAttribute(k: any, v: any): void;
    removeAttribute(k: any): void;
    hasAttribute(k: any): boolean;
    getAttribute(k: any): any;
    /** DOMTokenList-like view of the class attribute (add/remove/toggle/contains). */
    get classList(): {
        add(...c: any[]): void;
        remove(...c: any[]): void;
        contains(c: any): boolean;
        toggle(c: any, force: any): boolean;
        readonly length: number;
        toString(): string;
    };
    set className(v: any);
    get className(): any;
    set id(v: any);
    get id(): any;
    set href(v: any);
    get href(): any;
    set src(v: any);
    get src(): any;
    set value(v: any);
    get value(): any;
    set checked(v: boolean);
    get checked(): boolean;
    set selected(v: boolean);
    get selected(): boolean;
    set disabled(v: boolean);
    get disabled(): boolean;
    get style(): SSRStyle;
    _syncStyle(): void;
    set textContent(v: string);
    get textContent(): string;
    set innerHTML(v: string);
    get innerHTML(): string;
    addEventListener(): void;
    removeEventListener(): void;
    dispatchEvent(): boolean;
    querySelector(): any;
    querySelectorAll(): any[];
    toHTML(): string;
    #private;
}
declare class SSRStyle {
    constructor(owner: any);
    set cssText(v: string);
    get cssText(): string;
    setProperty(k: any, v: any): void;
    removeProperty(k: any): void;
    #private;
}
export {};
