/**
 * Clarity.js — AI-Native UI Framework
 * TypeScript ambient declarations for the compiler/runtime API.
 *
 * The .clarity DSL is compiled to vanilla JS by the Clarity compiler.
 * These types describe the public API of the compiler and runtime that
 * TypeScript users interact with directly (e.g., calling compile() or
 * mounting components from JS/TS code).
 */

// ─── Runtime Types ────────────────────────────────────────────────────────────

/** A reactive value container. Read with .get(), write with .set(). */
export interface Signal<T> {
  get(): T;
  set(value: T): void;
  update(fn: (current: T) => T): void;
  peek(): T;
  readonly _type: 'signal';
  readonly _subscribers: Set<unknown>;
}

/** A read-only derived value. Recomputes lazily when dependencies change. */
export interface Computed<T> {
  get(): T;
  peek(): T;
  readonly _type: 'computed';
}

/** The AI contract attached to a mounted component's root DOM element. */
export interface AIContract {
  /** Component name for display / debugging. */
  component: string;
  /** Getters for each declared-readable signal. */
  readable: Record<string, () => unknown>;
  /** Returns a plain-object snapshot of all readable state. */
  snapshot(): Record<string, unknown>;
  /** Callable actions declared safe for AI agents. */
  actionable: Record<string, (...args: unknown[]) => unknown>;
  /** Invoke a declared action by name. */
  act(name: string, ...args: unknown[]): unknown;
  /** Names that AI agents must never read or modify. */
  forbidden: string[];
}

// ─── Runtime API ─────────────────────────────────────────────────────────────

/** Create a reactive signal with an initial value. */
export declare function signal<T>(initialValue: T): Signal<T>;

/** Run a function reactively; re-runs whenever its signal dependencies change. */
export declare function effect(fn: () => void | (() => void)): () => void;

/** Create a read-only computed value derived from other signals. */
export declare function computed<T>(fn: () => T): Computed<T>;

/** Batch multiple signal writes — effects flush once after all updates. */
export declare function batch(fn: () => void): void;

/** Mount a Clarity component into a container DOM element. */
export declare function mount(
  ComponentFn: (props?: Record<string, unknown>) => HTMLElement,
  container: HTMLElement,
  props?: Record<string, unknown>
): () => void;

/**
 * Query the AI contract for a DOM element (or its nearest Clarity ancestor).
 * Returns null if the element has no Clarity component above it.
 */
export declare function aiQuery(element: Element): AIContract | null;

/** Returns all live Clarity components that have declared AI contracts. */
export declare function aiDiscover(): AIContract[];

// ─── Compiler API ─────────────────────────────────────────────────────────────

export interface CompileOptions {
  /** Filename used in error messages and source maps. */
  filename?: string;
  /** Runtime import path (default: './clarity-runtime.js'). */
  runtimePath?: string;
  /** Emit a V3 source map inline in the output. */
  sourceMap?: boolean;
  /** Generate TypeScript .d.ts declarations. */
  types?: boolean;
}

export interface CompileResult {
  /** Generated JavaScript source. */
  code: string;
  /** V3 source map (populated when sourceMap: true). */
  map: object | null;
  /** TypeScript declaration string (populated when types: true). */
  dts: string;
  /** Parsed AST (useful for tooling). */
  ast: object;
  /** Flat token array (useful for tooling). */
  tokens: unknown[];
}

/** Compile a .clarity source string to JavaScript. */
export declare function compile(source: string, options?: CompileOptions): CompileResult;

/** Tokenize a .clarity source string (returns the raw token array). */
export declare function tokenize(source: string, filename?: string): unknown[];

/** Parse a token array to an AST. */
export declare function parse(tokens: unknown[], source?: string): object;
