// Written by scripts/gen-types.mjs from src/ts-plugin.js. Do not edit: edit the source and run the script.
/**
 * TypeScript Language Service plugin factory.
 * TypeScript calls this when it finds the plugin in tsconfig.json.
 *
 * @param {{ typescript: any }} modules   TypeScript itself, as the language server hands it over
 * @returns {{ create(info: any): any }}  create(info) takes the server's PluginCreateInfo and gives a LanguageService
 */
export function init(modules: {
    typescript: any;
}): {
    create(info: any): any;
};
/**
 * Standalone Clarity type checker — no TypeScript server required.
 *
 * Parses .clarity files, generates virtual .d.ts, and reports type-level errors.
 *
 * @param {object} opts
 * @param {string} [opts.rootDir='./src']
 * @param {boolean}[opts.strict=false]
 * @returns {ClarityTypeChecker}
 */
export function createClarityTypeChecker({ rootDir, strict }?: {
    rootDir?: string;
    strict?: boolean;
}): ClarityTypeChecker;
/**
 * Type-check template expressions in every component of an AST. Pushes
 * `{ line, col, message, severity, code }` diagnostics for unknown identifiers.
 */
export function checkTemplateScope(ast: any, fileName: any, errors: any): void;
/**
 * Volar / Vue Language Tools plugin factory for .clarity files.
 *
 * Register this in volar.config.js (or .volarrc.js):
 *
 *   import { createClarityVolarPlugin } from '@ozsarman/clarityjs/ts-plugin';
 *   export default { plugins: [createClarityVolarPlugin()] };
 *
 * @returns {VolarPlugin}
 */
export function createClarityVolarPlugin(): VolarPlugin;
export namespace TSCONFIG_PRESET {
    namespace compilerOptions {
        let target: string;
        let module: string;
        let moduleResolution: string;
        let jsx: string;
        let strict: boolean;
        let noUnusedLocals: boolean;
        let noUnusedParameters: boolean;
        let exactOptionalPropertyTypes: boolean;
        let lib: string[];
        let types: string[];
        let paths: {
            '@ozsarman/clarityjs': string[];
            '@ozsarman/clarityjs/*': string[];
        };
        let plugins: {
            name: string;
        }[];
    }
    let include: string[];
    let exclude: string[];
}
/**
 * Ambient TypeScript declarations for Clarity's runtime types.
 * These are automatically included when users add "@ozsarman/clarityjs" to types[].
 */
export const AMBIENT_DECLARATIONS: "\n// Clarity.js \u2014 Ambient Type Declarations\n// Auto-generated \u2014 do not edit manually.\n\ndeclare module '@ozsarman/clarityjs' {\n  // \u2500\u2500 Reactive primitives \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export interface Signal<T> {\n    get(): T;\n    set(value: T): void;\n    peek(): T;\n    subscribe(fn: (value: T) => void): () => void;\n  }\n\n  export function signal<T>(value: T): Signal<T>;\n  export function computed<T>(fn: () => T): Signal<T>;\n  export function effect(fn: () => void | (() => void)): () => void;\n  export function batch(fn: () => void): void;\n\n  // \u2500\u2500 Ref \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export interface Ref<T = unknown> {\n    current: T | null;\n    readonly __isRef: true;\n  }\n  export function createRef<T = unknown>(initialValue?: T): Ref<T>;\n\n  // \u2500\u2500 Lifecycle \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export function onMount(fn: () => void | (() => void)): void;\n  export function onCleanup(fn: () => void): void;\n  export function onUpdate(fn: () => void): void;\n\n  // \u2500\u2500 Context \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export interface Context<T> { readonly __contextId: symbol; defaultValue: T | undefined; }\n  export function createContext<T>(defaultValue?: T): Context<T>;\n  export function useContext<T>(ctx: Context<T>): T;\n  /** An id no other element of the page has: for a label and its field, a tab and its panel. */\n  export function useId(name?: string): string;\n\n  // \u2500\u2500 DOM helpers \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export function h(tag: string, attrs?: Record<string, unknown> | null, ...children: (Node | string | number | boolean | null | undefined)[]): Element;\n  export function mount(componentFn: (...args: unknown[]) => Node, target: Element | string, props?: Record<string, unknown>): void;\n  export function when(condition: () => boolean, then: () => Node, otherwise?: () => Node): Node;\n  export function list<T>(items: () => T[], render: (item: T, index: number) => Node, key?: (item: T, index: number) => string | number): Node;\n\n  // \u2500\u2500 Router \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export interface NavigateOptions { state?: unknown; scroll?: boolean; viewTransition?: boolean; }\n  export function navigate(path: string, opts?: NavigateOptions): Promise<boolean>;\n  export function navigateReplace(path: string, opts?: NavigateOptions): Promise<boolean>;\n  export function back(): void;\n  export function forward(): void;\n  export const currentPath:  Signal<string> & (() => string);\n  export const currentQuery: Signal<Record<string, string>> & (() => Record<string, string>);\n  export const routeParams:  Signal<Record<string, string>> & (() => Record<string, string>);\n  export function matchRoute(pattern: string, path: string): Record<string, string> | null;\n  export function useViewTransition(): { isTransitioning: Signal<boolean>; startTransition(cb: () => void): void };\n\n  // \u2500\u2500 Store \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export interface StoreConfig<S> {\n    state:    () => S;\n    getters?: Record<string, (state: S) => unknown>;\n    actions?: Record<string, (this: Store<S>, ...args: unknown[]) => unknown>;\n  }\n  export interface Store<S> {\n    state: S;\n    $patch(partial: Partial<S>): void;\n    $reset(): void;\n    $subscribe(fn: (state: S) => void): () => void;\n    [key: string]: unknown;\n  }\n  export function createStore<S>(config: StoreConfig<S>): Store<S>;\n\n  // \u2500\u2500 Server Actions \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export interface ServerClient { call<O>(name: string, input?: unknown): Promise<O>; }\n  export function createServerClient(opts?: { baseUrl?: string; prefix?: string; headers?: Record<string, string> }): ServerClient;\n  export interface UseServerActionResult<I, O> {\n    execute(input?: I): Promise<O>;\n    loading: Signal<boolean>;\n    error:   Signal<Error | null>;\n    data:    Signal<O | null>;\n    reset(): void;\n  }\n  export function useServerAction<I = unknown, O = unknown>(\n    client: ServerClient,\n    name: string,\n    opts?: { initialData?: O; optimistic?: (input: I, current: O | null) => O; onSuccess?: (data: O) => void; onError?: (err: Error) => void }\n  ): UseServerActionResult<I, O>;\n\n  // \u2500\u2500 Head management \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export interface HeadConfig {\n    title?:       string;\n    titleTemplate?: string;\n    meta?:        Array<Record<string, string>>;\n    link?:        Array<Record<string, string>>;\n    script?:      Array<Record<string, string>>;\n  }\n  export function useHead(config: HeadConfig): void;\n\n  // \u2500\u2500 SSR \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export function renderToString(componentFn: (...args: unknown[]) => Node, props?: Record<string, unknown>): { html: string; state: Record<string, unknown> };\n  export function renderToStringAsync(componentFn: (...args: unknown[]) => Node, props?: Record<string, unknown>): Promise<{ html: string; state: Record<string, unknown> }>;\n  export function hydrateRoot(componentFn: (...args: unknown[]) => Node, target?: Element, props?: Record<string, unknown>): void;\n\n  // \u2500\u2500 Edge \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export function createEdgeHandler(opts: { render: (req: unknown) => unknown; actions?: () => Promise<unknown>; }): { fetch: (req: Request, env?: unknown, ctx?: unknown) => Promise<Response> };\n  export function detectEdgeRuntime(): 'cloudflare' | 'deno' | 'bun' | 'vercel-edge' | 'node' | 'unknown';\n\n  // \u2500\u2500 i18n \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n  export function createI18n(opts: { locale: string; messages: Record<string, Record<string, string>>; fallbackLocale?: string }): unknown;\n  export function useI18n(): { t: (key: string, params?: Record<string, unknown>) => string; locale: Signal<string>; dir: Signal<'ltr' | 'rtl'> };\n}\n\ndeclare module '*.clarity' {\n  import type { Signal } from '@ozsarman/clarityjs';\n  const component: (...args: unknown[]) => Node;\n  export default component;\n}\n";
/**
 * What createClarityTypeChecker() gives.
 */
export type ClarityTypeChecker = Record<string, any>;
/**
 * A language plugin as Volar takes it.
 */
export type VolarPlugin = Record<string, any>;
