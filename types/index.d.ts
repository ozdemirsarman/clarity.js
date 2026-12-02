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
  /** What each action takes, by name, as written: { steer: ['x', 'z = 0'] }. */
  params: Record<string, string[]>;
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

/**
 * Change state at low priority: the writes happen now, and what they make the page draw is drawn
 * after everything urgent (typing, clicks, animation), a few milliseconds at a time. Resolves once
 * all of it is on the page.
 */
export declare function startTransition(fn: () => void): Promise<void>;

/** True while what startTransition() (and deferred values) changed is still being drawn. */
export declare const transitionPending: Computed<boolean>;

/** How long one slice of transition work may run before the browser is let in, in milliseconds (5). */
export declare const transitionSlice: { ms: number };

/** A computed that lags: it takes each new value at low priority; `pending` says it is behind. */
export interface Deferred<T> extends Computed<T> {
  readonly pending: Computed<boolean>;
}
/** `deferred x = …` in a component; from JavaScript, deferred(() => …). */
export declare function deferred<T>(fn: () => T): Deferred<T>;

/**
 * Write what Clarity does to the browser's performance timeline: Chrome's Performance panel shows it in
 * tracks under "Clarity" (Components, Updates, Transitions, Lists). The Vite plugin and `clarity dev` turn it
 * on while developing. Returns whether it is on.
 */
export declare function tracePerformance(on?: boolean): boolean;

/** What `<fragment ref={ group }>` puts in `group`: one handle to the elements at the fragment's top level. */
export interface FragmentInstance {
  readonly children: Element[];
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
  /** Dispatched from the fragment's parent. */
  dispatchEvent(event: Event): boolean;
  /** The first thing inside that takes the focus; false when there is none. */
  focus(options?: FocusOptions): boolean;
  focusLast(options?: FocusOptions): boolean;
  blur(): void;
  observeUsing(observer: { observe(el: Element): void; unobserve(el: Element): void }): void;
  unobserveUsing(observer: { observe(el: Element): void; unobserve(el: Element): void }): void;
  getClientRects(): DOMRect[];
  getRootNode(options?: GetRootNodeOptions): Node;
  compareDocumentPosition(node: Node): number;
  scrollIntoView(options?: boolean | ScrollIntoViewOptions): void;
}

/** A Clarity component function: receives props, returns a DOM element. */
export type ClarityComponent<P extends Record<string, unknown> = Record<string, unknown>> =
  (props?: P) => HTMLElement;

/** Mount a Clarity component into a container DOM element. */
export declare function mount<P extends Record<string, unknown> = Record<string, unknown>>(
  ComponentFn: ClarityComponent<P>,
  container: HTMLElement,
  props?: P
): () => void;

// ─── Hydration API ─────────────────────────────────────────────────────────────

export interface HydrationMismatch {
  /** CSS-like path of the element, e.g. "main#page > h1:nth-child(1)". */
  path: string;
  type: 'tag' | 'attribute' | 'text' | 'children';
  /** Attribute name (type 'attribute'). */
  name?: string;
  server: unknown;
  client: unknown;
}

export interface HydrateRootResult {
  /** Remove the component, dispose all effects, and clean up the container. */
  unmount: () => void;
  /** Differences between the server HTML and the client render (empty when they agree). */
  mismatches: HydrationMismatch[];
  /** Form controls whose user input (typed before the JS loaded) was carried over. */
  restored: number;
}

export interface HydrateRootOptions {
  /** Called with the differences, if there are any. */
  onMismatch?: (mismatches: HydrationMismatch[]) => void;
  /** Log differences with console.warn (default true). */
  warn?: boolean;
}

/** Compare two DOM trees the way hydrateRoot() does. */
export declare function diffDOM(server: Node, client: Node): HydrationMismatch[];

/**
 * Attach client-side reactivity to server-rendered HTML.
 *
 * Call this on the client entry point after importing the same component
 * that was used in `renderToDocument()` on the server.
 *
 * @example
 * ```ts
 * import { hydrateRoot } from '@ozsarman/clarityjs/hydrate';
 * import { App } from './App.js';
 *
 * hydrateRoot(document.getElementById('app')!, App);
 * ```
 */
export declare function hydrateRoot<P extends Record<string, unknown> = Record<string, unknown>>(
  container: Element,
  ComponentFn: ClarityComponent<P>,
  props?: Omit<P, '__ssr'>,
  options?: HydrateRootOptions
): HydrateRootResult;

/**
 * Returns true if the given container has already been hydrated by Clarity.
 */
export declare function isHydrated(container: Element | null | undefined): boolean;

/**
 * Read the server-serialised state object (`window.__CLARITY_DATA__`).
 * Returns an empty object when not available (client-only render, test env).
 */
export declare function getSSRData(): Record<string, unknown>;

// ─── Error Boundary ────────────────────────────────────────────────────────────

export interface ErrorBoundaryOptions {
  /**
   * Child component factory — called to produce the protected content.
   * Any error thrown here is caught by the boundary.
   */
  children: (() => HTMLElement | Node) | HTMLElement | Node;
  /**
   * Fallback UI to display when an error is caught.
   * Can be a function that receives the Error and returns a Node,
   * or a static Node.  Defaults to a styled dev-friendly error box.
   */
  fallback?: ((error: Error) => Node) | Node;
  /**
   * Called when an error is caught.  Use for logging or telemetry.
   */
  onError?: (error: Error) => void;
}

export interface ErrorBoundaryElement extends HTMLElement {
  /** Re-renders the child content, clearing any caught error state. */
  reset(): void;
  /** Returns the currently caught Error, or null when healthy. */
  getError(): Error | null;
}

/**
 * Wrap a component subtree in an error boundary.
 * Errors thrown during the child's initial render are caught and the
 * fallback UI is shown instead of crashing the page.
 *
 * @example
 * ```ts
 * mount(
 *   () => ErrorBoundary({
 *     children: () => MyComponent({ data }),
 *     fallback: (err) => h('p', {}, [err.message]),
 *     onError:  (err) => logger.error(err),
 *   }),
 *   document.getElementById('app')!
 * );
 * ```
 */
export declare function ErrorBoundary(options: ErrorBoundaryOptions): ErrorBoundaryElement;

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
  /**
   * The `typescript` module: the component is read as TypeScript (types are taken out as it is
   * compiled). Without it the component is JavaScript. A bundler plugin and the CLI hand it over
   * by themselves where the project is TypeScript (a tsconfig.json, and `typescript` installed).
   */
  typescript?: object | false | null;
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

// ─── Async State — createQuery / createMutation ────────────────────────────────

export interface CreateQueryOptions<T = unknown> {
  /** Set false to disable auto-fetch on creation (default: true). */
  enabled?: boolean;
  /** Milliseconds until cached data is considered stale (default: 30 000). */
  staleTime?: number;
  /** Milliseconds to keep data in the global cache after last use (default: 300 000). */
  cacheTime?: number;
  /** Number of automatic retries on fetch failure (default: 3). */
  retry?: number;
  /** Fixed delay in ms, or a function `(attempt) => ms` for exponential back-off. */
  retryDelay?: number | ((attempt: number) => number);
  /** Re-fetch when the browser tab regains focus (default: true). */
  refetchOnWindowFocus?: boolean;
  /** Polling interval in ms; false/0 to disable (default: false). */
  refetchInterval?: number | false;
  /** Called after a successful fetch. */
  onSuccess?: (data: T, key: string) => void;
  /** Called after all retries are exhausted. */
  onError?: (error: Error, key: string) => void;
  /** Pre-seed data — skips the first network fetch. */
  initialData?: T;
  /** When true, `invalidate()` triggers an immediate background refetch (default: true). */
  invalidateImmediately?: boolean;
}

/** Reactive data-fetching state object returned by `createQuery`. */
export interface QueryState<T = unknown> {
  /** Current data — `undefined` while the first fetch is in-flight. */
  readonly data: Signal<T | undefined>;
  /** Current error — `null` when healthy. */
  readonly error: Signal<Error | null>;
  /** `true` while the initial (loading) fetch is in-flight. */
  readonly loading: Signal<boolean>;
  /** `true` when serving stale cached data while a background refetch is running. */
  readonly stale: Signal<boolean>;
  /** Force a refetch regardless of cache freshness. */
  refetch(): Promise<void>;
  /**
   * Optimistic update — set data immediately, optionally revalidate.
   * @param updater New value, or an updater function `(current) => next`.
   */
  mutate(updater: T | ((current: T | undefined) => T), options?: { revalidate?: boolean }): void;
  /** Mark as stale and optionally trigger a background refetch. */
  invalidate(): void;
  /** Best-effort cancellation of any in-flight request. */
  cancel(): void;
  /** Dispose timers and event listeners. Call when unmounting. */
  dispose(): void;
}

/**
 * Create a reactive, cached, auto-fetching data source.
 *
 * @param key     Cache key string, or a reactive function `() => string` that
 *                re-fetches automatically when the returned key changes.
 * @param fetchFn Async function that receives the resolved key and returns data.
 * @param options Optional configuration.
 *
 * @example
 * ```ts
 * const todos = createQuery(
 *   'todos',
 *   () => fetch('/api/todos').then(r => r.json()),
 *   { staleTime: 60_000 }
 * );
 *
 * // Dynamic key — re-fetches when userId signal changes
 * const post = createQuery(
 *   () => `post/${userId.get()}`,
 *   (key) => fetch(`/api/${key}`).then(r => r.json())
 * );
 * ```
 */
export declare function createQuery<T = unknown>(
  key: string | (() => string),
  fetchFn: (key: string) => Promise<T>,
  options?: CreateQueryOptions<T>
): QueryState<T>;

export interface CreateMutationOptions<T = unknown, V = unknown> {
  /** Called after a successful mutation. */
  onSuccess?: (data: T, variables: V) => void;
  /** Called when the mutation throws. */
  onError?: (error: Error, variables: V) => void;
  /** Called after either success or failure. */
  onSettled?: (data: T | null, error: Error | null, variables: V) => void;
  /** Query key(s) to invalidate on success. */
  invalidates?: string | string[];
}

export interface MutationState<T = unknown, V = unknown> {
  /** Execute the mutation. Throws on failure so callers can catch. */
  mutate(variables: V): Promise<T>;
  /** `true` while the mutation is in-flight. */
  readonly loading: Signal<boolean>;
  /** Current error — `null` when healthy. */
  readonly error: Signal<Error | null>;
  /** Data returned by the last successful mutation. */
  readonly data: Signal<T | undefined>;
  /** Reset loading/error/data to their initial states. */
  reset(): void;
}

/**
 * Create a reactive mutation for POST / PUT / DELETE operations.
 *
 * @example
 * ```ts
 * const addTodo = createMutation(
 *   (title: string) =>
 *     fetch('/api/todos', { method: 'POST', body: JSON.stringify({ title }) })
 *       .then(r => r.json()),
 *   { invalidates: 'todos' }
 * );
 *
 * await addTodo.mutate('Buy milk');
 * ```
 */
export declare function createMutation<T = unknown, V = unknown>(
  mutateFn: (variables: V) => Promise<T>,
  options?: CreateMutationOptions<T, V>
): MutationState<T, V>;

// ─── Developer Tools ────────────────────────────────────────────────────────────

export interface DevtoolsOptions {
  /** Whether the panel starts in the open/visible state (default: false). */
  open?: boolean;
  /** Corner to anchor the panel: 'tl' | 'tr' | 'bl' | 'br' (default: 'br'). */
  position?: 'tl' | 'tr' | 'bl' | 'br';
  /** DOM element to mount the devtools into (default: document.body). */
  container?: HTMLElement;
  /**
   * `inspectScene` from @clarity-js/gl, for a page that is a build: the 3D tab's switches for effects and
   * lights. On a dev server the tab finds them itself; a build leaves them out unless the page names them.
   */
  inspect?: (scene: object) => Promise<object | null>;
}

export interface DevtoolsHandle {
  /** Remove the devtools overlay from the DOM and clean up all listeners. */
  dispose(): void;
}

/**
 * Mount the Clarity in-page developer tools overlay.
 *
 * The panel is encapsulated in a Shadow DOM so it never conflicts with
 * the host page's styles.  Keyboard shortcut: Ctrl+Shift+D / ⌘⇧D.
 *
 * This is a no-op in environments without `document` (SSR / Node.js).
 *
 * @example
 * ```ts
 * import { initDevtools } from '@ozsarman/clarityjs/devtools';
 * if (import.meta.env.DEV) initDevtools({ open: true });
 * ```
 */
export declare function initDevtools(options?: DevtoolsOptions): DevtoolsHandle;

/** Manually remove a query from the global cache by key. */
export declare function invalidateQuery(key: string): void;

/** Pre-populate the global cache (useful for SSR → client state transfer). */
export declare function prefetchQuery<T = unknown>(key: string, data: T): void;

/** Clear the entire query cache. */
export declare function clearQueryCache(): void;

/** Read a raw cache entry (useful for testing or SSR state inspection). */
export declare function getCacheEntry<T = unknown>(key: string): { data: T; timestamp: number } | undefined;

// ─── Frame clock (0.12) ─────────────────────────────────────────────────────────

/**
 * Run fn(dt, elapsed) on every frame of the shared clock (seconds; dt clamped to 0.1 s
 * and scaled by clock.timeScale). Inside a component it stops on unmount.
 * Returns a function that stops it.
 */
export declare function frame(fn: (dt: number, elapsed: number) => void, options?: { priority?: number }): () => void;

export interface FrameClock {
  /** Reactive. */
  readonly paused: boolean;
  pause(): void;
  resume(): void;
  toggle(): void;
  /** 1 = real time, 0.5 = slow motion, 0 = frozen (frames still render). */
  timeScale: number;
  /** Seconds of game time so far. It can be set: a replay starts where its recording did. */
  elapsed: number;
  readonly running: boolean;
  /** Number of active frame() callbacks. */
  readonly callbacks: number;
  /** Advance one frame by hand (works while paused). */
  step(dt?: number): void;
  /** Fast-forward: run frame callbacks in fixed dt steps, render once. Returns the step count. */
  advance(seconds: number, dt?: number): number;
  /** Ask for one frame (renderers call this when something changed). */
  request(): void;
  /**
   * Take frames from another source instead of the window: `source(callback)` calls `callback(now)`
   * once, with a time in milliseconds, when its next frame comes (an XRSession's
   * requestAnimationFrame does). `null`: the window again.
   */
  drive(source: ((callback: (now: number) => void) => unknown) | null): void;
  /** Whether frames come from somewhere other than the window. */
  readonly driven: boolean;
}
export declare const clock: FrameClock;

// ─── Input (0.12) ───────────────────────────────────────────────────────────────

export interface PointerState { x: number; y: number; down: boolean; type: string; }
export interface GamepadState { index: number; id: string; axes: number[]; buttons: boolean[]; }
export interface StickState { x: number; y: number; active: boolean; }
/** A finger (pen, mouse button) that is down: x and y are -1…1 over the target, px and py in its pixels. */
export interface TouchState { id: number; x: number; y: number; px: number; py: number; type: string; }
/** Two fingers, against when the second one landed: scale (1: as far apart as then), rotation in radians, and their middle. */
export interface PinchState { active: boolean; scale: number; rotation: number; x: number; y: number; }

export interface InputOptions {
  target?: EventTarget;
  /** Key codes whose default action is cancelled (default: arrows and Space). false = none. */
  preventDefault?: string[] | false;
  /** Poll gamepads on the frame clock while one is connected (default true). */
  gamepad?: boolean;
  /** Extra or replaced axes: { name: { neg: ['KeyQ'], pos: ['KeyE'], pad?: 2 } } */
  axes?: Record<string, { neg?: string[]; pos?: string[]; pad?: number; stick?: 'x' | 'y'; tilt?: 'x' | 'y' }>;
}

export interface Input {
  /** Is the key held? Accepts codes ('KeyA', 'Space', 'ArrowLeft') or keys ('a', ' '). */
  key(key: string): Computed<boolean>;
  isDown(key: string): boolean;
  /** Edge-triggered: fn runs when the key goes down (not on auto-repeat). Returns unsubscribe. */
  onPress(key: string, fn: (e: KeyboardEvent) => void): () => void;
  /** -1…1 from keys, the left stick and the on-screen joystick. Built-in axes: 'x', 'y'. */
  axis(name: string): Computed<number>;
  pointer: Signal<PointerState>;
  gamepads: Signal<GamepadState[]>;
  stick: Signal<StickState>;
  /** Every finger down now, in the order they came. */
  touches: Signal<TouchState[]>;
  /** Two fingers as a gesture: pinch and turn. */
  pinch: Signal<PinchState>;
  /** How the device is tilted, -1…1, once createTilt(input).enable() has been called. It joins the x and y axes. */
  tilt: Signal<StickState>;
  /** Make an element a touch/mouse joystick. Returns detach. */
  joystick(el: Element, options?: { radius?: number }): () => void;
  releaseAll(): void;
  /** Put a key down as a real press would (its onPress handlers run). For tests, agents and replays. */
  press(key: string): void;
  release(key: string): void;
  /** Hear every change of input: fn('key', code, 1 | 0), fn('pointer', state), fn('stick', state), fn('pads', list), fn('touches', list), fn('tilt', state). Returns the way to stop. */
  listen(fn: (kind: 'key' | 'pointer' | 'stick' | 'pads' | 'touches' | 'tilt', ...data: any[]) => void): () => void;
  /** Make a change of input by hand: the same arguments listen() hears. */
  feed(kind: 'key' | 'pointer' | 'stick' | 'pads' | 'touches' | 'tilt', ...data: any[]): void;
  /** mute(true): stop hearing the real devices (a replay is playing); feed() still works. */
  mute(on?: boolean): void;
  readonly muted: boolean;
  dispose(): void;
}
export declare function createInput(options?: InputOptions): Input;
/**
 * Steer by tilting the device: what it reads joins the x and y axes of `input`. max: degrees that
 * count as full (30). Call enable() from a tap (iOS asks the person); false where it cannot be done.
 */
export declare function createTilt(input: Input, options?: { max?: number }): { enable(): Promise<boolean>; disable(): void; calibrate(): void };
/** Shake the phone (milliseconds or a pattern [on, off, on, …]) and the gamepads (strength 0…1). True when something could. */
export declare function vibrate(pattern?: number | number[], options?: { strength?: number }): boolean;

// ─── Reduced motion (0.12) ──────────────────────────────────────────────────────

/** Reactive: true while animations should be skipped (OS setting or app override). */
export declare const reducedMotion: Computed<boolean>;
export declare function prefersReducedMotion(): boolean;
/** true / false overrides the OS setting; null follows it again. */
export declare function setReducedMotion(value: boolean | null): void;

// ─── The simulation kit (0.13) — '@ozsarman/clarityjs/sim' ─────────────────────

export interface Rng {
  (): number;
  seed: number | string; state: number;
  range(min: number, max: number): number;
  int(min: number, max?: number): number;
  chance(p?: number): boolean;
  sign(): 1 | -1;
  pick<T>(list: T[]): T;
  shuffle<T>(list: T[]): T[];
  fork(label?: string): Rng;
}
export declare function createRng(seed?: number | string): Rng;
export interface SimContext { rng: Rng; seed: number | string; t: number; emit(event: any): void }
export interface Sim<S = any, R = any> {
  seed: number | string; rng: Rng; state: S; t: number; steps: number;
  events: any[]; log: { t: number; act: string; args: any[] }[]; actions: string[];
  step(dt: number): void;
  act(name: string, ...args: any[]): any;
  report(): R;
  on(fn: (event: any) => void): () => void;
  snapshot(): object;
  restore(snapshot: object): this;
  [action: string]: any;
}
export declare function createSim<S = any, R = any>(rules: {
  seed?: number | string;
  setup?: (ctx: SimContext) => S;
  step?: (state: S, dt: number, ctx: SimContext) => void;
  actions?: Record<string, (state: S, ctx: SimContext, ...args: any[]) => any>;
  report?: (state: S, ctx: SimContext) => R;
}): Sim<S, R>;
export interface RunOptions { seed?: number | string; seconds?: number; dt?: number; every?: number; policy?: (report: any, t: number, sim: Sim) => any; until?: (report: any, sim: Sim) => boolean }
export declare function runSim(make: (options: { seed: number | string }) => Sim, options?: RunOptions): { seed: number | string; t: number; steps: number; done: boolean; acts: number; report: any };
export declare function balance(make: (options: { seed: number | string }) => Sim, options?: RunOptions & { seeds?: number | (number | string)[]; measure?: (report: any) => Record<string, number> }): { runs: any[]; summary: { games: number; done: number; rate: number; time: object | null; measures: Record<string, object> } };

// ─── Recording and replay (0.14) — '@ozsarman/clarityjs/replay' ────────────────

/** A run as plain data: it goes through JSON. frames: [length, count, …]; events: [frame, kind, …data]. */
export interface Tape {
  v: 1; kind: 'sim' | 'page'; seed?: number | string; start: number;
  frames: number[]; events: any[][];
  end: { frames: number; t: number; check?: string };
  from?: object | null;
}
/** Record a simulation from now: every step and every action. stop() gives the tape. */
export declare function recordSim(sim: Sim): { readonly frames: number; stop(): Tape };
/** Take a simulation through a recorded run; throws if it does not end where the recording did (unless verify is false). */
export declare function replaySim<T extends Sim = Sim>(make: ((options: { seed: number | string }) => T) | T, tape: Tape, options?: { frames?: number; verify?: boolean; onFrame?: (sim: T, frame: number) => void }): T;
/** Record the page from now: every frame of the shared clock and every change of `input`. */
export declare function recordPage(options?: { input?: Input | null; seed?: number | string }): { readonly frames: number; note(kind: string, ...data: any[]): void; stop(): Tape };
/** Play a page tape: the clock is paused and stepped by the tape, `input` is fed its changes. Resolves with the frames played; the clock is left paused. */
export declare function replayPage(tape: Tape, options?: { input?: Input | null; speed?: number; frames?: number; on?: Record<string, (...data: any[]) => void>; onFrame?: (frame: number) => void }): Promise<number>;
export declare function checksum(value: any): string;

// ─── Golden frames (0.14) — '@ozsarman/clarityjs/golden' ───────────────────────

/** RGBA bytes, top row first; `data` may be base64 text (packFrame() in @clarity-js/gl). */
export interface GoldenFrame { width: number; height: number; data: Uint8Array | string }
export interface FrameComparison { pass: boolean; different: number; ratio: number; max: number; message: string; diff?: { width: number; height: number; data: Uint8Array } }
/** threshold: how far a channel (0 … 255) may be off before a pixel counts; tolerance: the share of pixels (0 … 1) that may differ. */
export declare function compareFrames(a: GoldenFrame, b: GoldenFrame, options?: { threshold?: number; tolerance?: number; diff?: boolean }): FrameComparison;
/** Compare a frame with the PNG kept in `file` (Node). No file yet, or update / CLARITY_UPDATE_GOLDEN=1: it is written. */
export declare function matchGolden(file: string, frame: GoldenFrame, options?: { threshold?: number; tolerance?: number; update?: boolean }): Promise<Omit<FrameComparison, 'diff'> & { created?: boolean; actual?: string; diff?: string }>;
export declare function encodePNG(frame: GoldenFrame): Promise<Uint8Array>;
export declare function decodePNG(file: Uint8Array | ArrayBuffer): Promise<{ width: number; height: number; data: Uint8Array }>;

// ─── A door for agents (@ozsarman/clarityjs/agent, @ozsarman/clarityjs/mcp) ───────────────────

export interface PageControl { role: string; name: string; level?: number; value?: string; state?: string }
/** What is on the page, in words: what a person could use or would be told, and the text showing. */
export declare function describePage(root?: Element | null, options?: { limit?: number; text?: number }): { title: string; url: string; controls: PageControl[]; text: string; /** All of it, as lines to read. */ lines: string };
export interface AgentCommands {
  games(): { title: string; url: string; components: Array<{ component: string; readable: string[]; actions: string[] }>; clock: { paused: boolean; elapsed: number } };
  read(args: { component: string; keys?: string[]; index?: number }): Record<string, unknown>;
  act(args: { component: string; action: string; args?: unknown[]; index?: number }): Promise<{ result: unknown; state: Record<string, unknown> }>;
  clock(args?: { do?: 'status' | 'pause' | 'resume' | 'step'; frames?: number; dt?: number }): { paused: boolean; elapsed: number };
  wait(args: { component: string; key: string; is?: '==' | '!=' | '>' | '>=' | '<' | '<='; value: unknown; timeout?: number; index?: number }): Promise<{ met: boolean; value: unknown; waited: number }>;
  view(): { page: { title: string; url: string; controls: PageControl[] }; scenes: unknown[]; text: string };
  screenshot(args?: { index?: number; quality?: number }): { mimeType: string; data: string };
}
/** What an agent can ask of the page, by name: what connectAgent() answers for `clarity mcp`. */
export declare function agentCommands(options?: { view?: (() => unknown) | null }): AgentCommands;
/**
 * Let an agent in, through `clarity mcp` on this computer. when: 'asked' (only when the address
 * has ?agent) | 'always'. view: () => describeView(scene), so a 3D scene can be told in words.
 */
export declare function connectAgent(options?: { when?: 'asked' | 'always'; port?: number; host?: string; view?: (() => unknown) | null }): { connected: boolean; stop(): void };

export interface McpTool { name: string; title: string; description: string; inputSchema: object; annotations?: { readOnlyHint?: boolean } }
export interface McpServer {
  /** The pages connected now, by id. */
  pages: Map<string, { id: string; title: string; url: string; origin: string; since: number }>;
  readonly port: number;
  /** Start listening for pages. Resolves to the port. */
  listen(): Promise<number>;
  /** One JSON-RPC message in, its answer out (null for a notification). */
  handle(message: object): Promise<object | null>;
  /** Speak MCP over a pair of streams (stdin and stdout unless others are given). Ends when the input does. */
  serveStdio(input?: { on(event: string, listener: (...args: any[]) => void): unknown }, output?: { write(chunk: string): unknown }): Promise<void>;
  /** Ask a page to do something and wait for its answer. */
  ask(page: string | null | undefined, op: string, args?: object, timeout?: number): Promise<unknown>;
  close(): Promise<void>;
}
/** An MCP server for Clarity pages (Node). `clarity mcp` runs it. */
export declare function createMcpServer(options?: { port?: number; host?: string; allow?: string[]; log?: (text: string) => void }): McpServer;
export declare const TOOLS: McpTool[];
export declare const MODERN: string[];
export declare const LEGACY: string[];

// Every other name the package exports, typed from the source and its JSDoc (scripts/gen-types.mjs).
// What is declared above comes first: a name written by hand there is not replaced by what is read here.
export * from "./gen/index.js";
