// Written by scripts/gen-types.mjs from src/runtime.js. Do not edit: edit the source and run the script.
/**
 * Creates a reactive value.
 *
 * Usage:
 *   const count = signal(0)
 *   count.get()               // read (tracked inside effects/computeds)
 *   count.set(n + 1)          // write — returns the new value
 *   count.update(n => n + 1)  // update with function
 *   count.peek()              // read without tracking
 */
export function signal(initialValue: any): {
    get(): any;
    set(newValue: any): any;
    /**
     * Tell subscribers the value changed in place (an object field was set,
     * an array was pushed to …). The compiler calls this for you after
     * `user.name = x` or `items.push(x)` on a state; call it yourself after
     * mutating through another reference.
     */
    notify(): void;
    _notifyQuiet: () => void;
    update(fn: any): any;
    peek(): any;
    /** Subscribe outside the reactive graph: fn(value) runs on every change. Returns unsubscribe. */
    subscribe(fn: any): {
        (): void;
        _effect: Owner;
    };
    _type: string;
    _subscribers: Set<any>;
};
/**
 * Runs a function reactively — re-runs whenever its signal dependencies change.
 * The function may return a cleanup, called before the next run and on dispose.
 * Effects created inside another effect / component / branch are owned by it
 * and disposed with it. Returns a dispose function.
 */
export function effect(fn: any): {
    (): void;
    _effect: Owner;
};
/**
 * A derived signal — computes a value from other signals.
 * Lazy: only recomputes when read and a dependency has changed.
 */
export function computed(fn: any): {
    _type: string;
    _subscribers: Set<any>;
    _deps: Set<any>;
    _dirty: boolean;
    disposed: boolean;
    _mark(): void;
    get(): any;
    peek(): any;
};
/**
 * Batch multiple signal writes — dependent effects run once after all updates.
 * Returns fn's return value.
 */
export function batch(fn: any): any;
/** Run fn without tracking signal reads (no subscriptions are created). */
export function untrack(fn: any): any;
/**
 * Change state at low priority. The writes happen now; what they make the page
 * draw is drawn after everything urgent (typing, clicks, animation), a few
 * milliseconds at a time. Resolves once all of it is on the page.
 *
 *   on:input={ query = e.target.value; startTransition(() => results = search(query)) }
 */
export function startTransition(fn: any): Promise<any>;
/**
 * A computed that lags: it follows `fn`, but takes each new value in a
 * transition, so what reads it is drawn after what is urgent. While it is
 * behind, `pending.get()` is true. In a component: `deferred shown = filter(rows, query)`
 * and `shown.pending` in the markup.
 */
export function deferred(fn: any): {
    _type: string;
    _subscribers: Set<any>;
    _deps: Set<any>;
    disposed: boolean;
    _mark(): void;
    get(): any;
    peek(): any;
    pending: {
        _type: string;
        get: () => any;
        peek: () => any;
        readonly _subscribers: Set<any>;
    };
};
/**
 * Write what Clarity does to the browser's performance timeline, so the Performance panel of Chrome's
 * DevTools shows it in tracks of its own under "Clarity": Components (each component made, nested),
 * Updates (each round of effects), Transitions (each slice of low-priority work) and Lists (rows made and
 * gone). Off by default; the Vite plugin turns it on while developing. tracePerformance(false) stops it.
 * Uses console.timeStamp (cheap when nothing records), or performance.measure where that is missing.
 */
export function tracePerformance(on?: boolean): boolean;
/** True for signals and computeds (anything with a reactive .get()). */
export function isReactive(v: any): boolean;
/**
 * @internal — read a prop that may be a signal, a computed or a plain value. `orElse` makes the
 * parameter's default (`component Badge(tone = "warm")`): it stands in while the value is undefined.
 */
export function _read(v: any, orElse: any): any;
/** @internal — the value behind a state/prop about to be mutated in place. */
export function _mutRoot(v: any): any;
/** @internal — notify after an in-place mutation; returns the expression's value. */
export function _mutated(target: any, result: any): any;
/**
 * Create a root owner scope. Everything created inside `fn` (effects, nested
 * roots, components) is disposed when the `dispose` passed to fn is called.
 * The root inherits context (<Provider>) from the current owner but is not
 * disposed by it.
 */
export function createRoot(fn: any): any;
/** The current owner scope (or null). */
export function getOwner(): any;
/** Run fn with `owner` as the current owner (e.g. from an async callback). */
export function runWithOwner(owner: any, fn: any): any;
/** Register a cleanup on the current owner scope. */
export function onDispose(fn: any): any;
/** @internal — compiled `onCleanup { }` */
export function _onDispose(fn: any): any;
/** @internal — compiled `onMount { }`: runs once the owner's DOM is in the document. */
export function _onMount(fn: any): void;
/** @internal — run pending onMount callbacks of an owner subtree (children first). */
export function _flushMounts(owner: any): void;
/**
 * Query the AI contract for a DOM element (or its nearest Clarity ancestor).
 *
 * Usage (by an AI agent):
 *   const contract = aiQuery(document.getElementById('card'));
 *   contract.snapshot()          // { name: 'Ada', email: '...' }
 *   contract.act('follow')       // triggers declared action
 *   contract.forbidden           // ['balance', 'token']
 */
export function aiQuery(element: any): any;
/**
 * Discover all mounted Clarity components with AI contracts.
 *
 * Usage:
 *   aiDiscover().forEach(c => console.log(c.component, c.snapshot()))
 */
export function aiDiscover(): any[];
/**
 * Memoize a component: reuse the previously-rendered DOM node when props are
 * shallow-equal to the last render, skipping the rebuild. Because Clarity is
 * fine-grained, signal-driven updates inside the node still flow through — memo
 * only avoids re-constructing the subtree when the *inputs* are unchanged
 * (e.g. a row in a large list whose props didn't move).
 *
 *   const Row = memo(({ item }) => h('li', {}, [text(() => item.label)]));
 *
 * @param {(props: object) => Node} ComponentFn
 * @param {(prev: object, next: object) => boolean} [areEqual] custom comparator
 * @returns {(props: object) => Node}
 */
export function memo(ComponentFn: (props: object) => Node, areEqual?: (prev: object, next: object) => boolean): (props: object) => Node;
/**
 * Mount a Clarity component into a DOM element.
 *
 * - Calls component.__clarity_mount__() after DOM insertion (onMount hook)
 * - Returns an unmount() function that calls __clarity_cleanup__() and removes the node
 *
 * Usage:
 *   const unmount = mount(Counter, document.getElementById('app'))
 *   unmount() // later: removes component, disposes all effects
 */
/** @internal — empty an element without an HTML string. */
export function _clear(el: any): void;
/**
 * What a strict Content-Security-Policy needs from the runtime: the nonce for the <style> elements it
 * makes where a browser cannot construct style sheets (read from `<meta property="csp-nonce">` or the
 * page's scripts when not given).
 * @param {{ nonce?: string | null }} [options]
 */
export function configureCSP({ nonce }?: {
    nonce?: string | null;
}): void;
/** @internal — a component's scoped styles, once per id (a new text for the same id replaces it: hot reload). */
export function _css(id: any, css: any): void;
/**
 * @internal — HTML from this application's own server (a server component, a fill) as what an
 * `innerHTML` takes where the page enforces Trusted Types: through the policy named `clarity` (allow it:
 * `trusted-types clarity`).
 */
export function _trustedHTML(html: any): any;
export function mount(ComponentFn: any, container: any, props?: {}): () => void;
/**
 * @internal — invoke __clarity_mount__ on a node and every descendant, once each.
 * mount() and the pages router call this so nested components' onMount runs.
 */
export function _runMountHooks(root: any): void;
/**
 * @internal — invoke __clarity_cleanup__ on a node and every descendant, once each.
 */
export function _runCleanupHooks(root: any): void;
/** @internal — return a safe attribute value, blanking dangerous URLs. */
export function _safeAttrValue(key: any, value: any): any;
/**
 * Create a DOM element with reactive bindings.
 * This is what the code generator produces — never write it manually.
 *
 * Usage (generated code):
 *   const el = h('div', { class: 'card' }, [child1, child2])
 */
export function h(tag: any, props?: {}, children?: any[]): any;
/**
 * Append a child to an element — handles text, signals, nodes, and arrays.
 */
export function appendChild(parent: any, child: any): void;
/**
 * Conditional rendering — like a ternary but for DOM nodes.
 *
 * Usage:
 *   when(() => isLoggedIn.get(), () => h('div', {}, ['Welcome!']), () => h('div', {}, ['Please log in']))
 */
export function when(conditionFn: any, thenFn: any, elseFn?: any): () => Comment;
/**
 * Reactive list rendering.
 *
 * Usage:
 *   list(items, item => h('li', {}, [item.name.get()]))
 */
export function list(itemsSignal: any, renderFn: any, keyFn?: (item: any, i: any) => any): () => Comment;
/**
 * Recursively calls __clarity_cleanup__ on a node and its children.
 *
 * Used by <when> and <list> to dispose effect subscriptions when nodes
 * are removed from the DOM.  Without this, effects keep running even after
 * the component is gone — a silent memory / CPU leak.
 *
 * Handles DocumentFragment by iterating its childNodes before removal,
 * since fragment.childNodes is live and empties once the fragment is inserted.
 */
export function _callCleanup(node: any): void;
/** @internal — used by generated <Suspense> code */
export function _pushSuspense(ctx: any): void;
/** @internal */
export function _popSuspense(): void;
/** @internal — called by lazy() when inside a <Suspense> boundary */
export function _registerLazy(promise: any): void;
/**
 * Lazily loads a component from a dynamic import.
 *
 * Usage:
 *   import { lazy } from './clarity-runtime.js'
 *   const HeavyChart = lazy(() => import('./HeavyChart.clarity'))
 *
 *   // In a component render:
 *   <Suspense fallback="Loading chart…">
 *     <HeavyChart data={myData} />
 *   </Suspense>
 *
 *   // Or without Suspense (self-managed):
 *   <HeavyChart data={myData} />   // shows a comment while loading, then swaps in
 *
 * The return value is a component function — it can be passed to
 * <Component is={...} /> for dynamic dispatch too.
 */
export function lazy(importFn: any): {
    (props?: {}): any;
    _clarityLazy: boolean;
    _loaded: {
        get(): any;
        set(newValue: any): any;
        /**
         * Tell subscribers the value changed in place (an object field was set,
         * an array was pushed to …). The compiler calls this for you after
         * `user.name = x` or `items.push(x)` on a state; call it yourself after
         * mutating through another reference.
         */
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        /** Subscribe outside the reactive graph: fn(value) runs on every change. Returns unsubscribe. */
        subscribe(fn: any): {
            (): void;
            _effect: Owner;
        };
        _type: string;
        _subscribers: Set<any>;
    };
    _promise: any;
};
/**
 * Creates a context token with an optional default value.
 * @param {*} defaultValue   — returned by useContext() when no Provider wraps the caller
 * @returns {{ id: symbol, _type: 'context', _default: * }}
 */
export function createContext(defaultValue: any): {
    id: symbol;
    _type: "context";
    _default: any;
};
/** @internal — emitted by <Provider ctx={} value={}> codegen */
export function _pushContext(ctx: any, value: any): void;
/** @internal — emitted by <Provider> codegen after children render */
export function _popContext(ctx: any): void;
/**
 * Reads the nearest provided context value.
 *
 * If the value on the stack is a Signal, its .get() is called so the
 * current effect subscribes to future changes.
 *
 * @param {{ id: symbol, _default: * }} ctx  — context token from createContext()
 * @returns {*} current context value
 */
export function useContext(ctx: {
    id: symbol;
    _default: any;
}): any;
/**
 * An id that no other element of the page has: to tie a `<label>` to its field, a tab to its panel,
 * a tooltip to the thing it describes. Call it once, in a `const` of the component:
 *
 *   const id = useId()            // 'c-1', 'c-2', …
 *   const id = useId('field')     // 'field-1', …
 *   render { <label for={ id }>Name</label> <input id={ id } /> }
 *
 * The server and the client that hydrates its HTML count the same way, so both arrive at the same ids
 * (they carry an `s`: 'c-s1'); what is drawn later on the page counts on from the page's own numbers.
 * With several roots rendered on the server for one page, give each a different `idPrefix`
 * (`renderToString(App, props, { idPrefix: 'a-' })`, `hydrateRoot(el, App, props, { idPrefix: 'a-' })`).
 *
 * @param {string} [name]  what the id starts with (default 'c')
 * @returns {string}
 */
export function useId(name?: string): string;
/** @internal — one server render, or the client render of one hydration: ids count from one inside it. */
export function _idScoped(prefix: any, fn: any): any;
/**
 * Creates a reactive proxy around a plain object.
 * Every own enumerable key is backed by a signal so reading a property
 * inside an effect creates a subscription and writing triggers re-renders.
 *
 * Equivalent to Vue 3's reactive().
 *
 * Usage:
 *   const state = reactive({ count: 0, name: 'Clarity' })
 *   effect(() => console.log(state.count))   // logs 0
 *   state.count++                            // logs 1
 *
 * Notes:
 *   • Deep nesting is NOT tracked — nested objects require their own reactive()
 *   • Adding new keys after creation creates a new signal for that key
 *   • Symbol keys are passed through to the target without signal wrapping
 *
 * @param {object} obj  — plain object to make reactive
 * @returns {Proxy}
 */
export function reactive(obj: object): ProxyConstructor;
/** @internal */
export function _withComponent(renderFn: any): any;
/**
 * Create an imperative ref — a mutable container for a DOM node or any value.
 *
 * Unlike signals, refs do NOT trigger reactivity. They are used for:
 *   • Storing a reference to a DOM element (for focus, animations, measurements)
 *   • Holding mutable instance values that don't affect rendering
 *
 * Usage in a component:
 *   const inputRef = createRef();
 *
 *   // In JSX:
 *   <input ref={inputRef} />
 *
 *   // In onMount or an effect:
 *   onMount(() => inputRef.current?.focus());
 *
 * Usage as a callback ref:
 *   const inputRef = createRef();
 *   <input ref={(el) => inputRef.current = el} />
 *
 * @template T
 * @param {T} [initialValue=null]  — initial value (default: null)
 * @returns {{ current: T | null, readonly __isRef: true }}
 */
export function createRef<T>(initialValue?: T): {
    current: T | null;
    readonly __isRef: true;
};
/**
 * Register a callback to run after EACH reactive update of the component
 * (but NOT on the initial mount — use onMount for that).
 *
 * Equivalent to React's useEffect with deps, or Vue's onUpdated hook.
 *
 * Must be called at the top level of a component function.
 *
 * @param {() => void} fn
 */
export function onUpdate(fn: () => void): void;
/**
 * Register a callback to run AFTER the component has rendered but BEFORE its
 * root node is inserted into the DOM (equivalent to Vue's onBeforeMount).
 *
 * Runs synchronously: state is initialised and the DOM subtree exists, but it
 * is not yet attached to the document — so measurements that require layout
 * are not available (use onMount for those). Good for last-moment state setup,
 * reading initial props, or kicking off data loads before paint.
 *
 * Must be called at the top level of a component function.
 *
 * @param {() => void} fn
 */
export function beforeMount(fn: () => void): void;
/**
 * Register a callback to run after the component's root node is inserted
 * into the DOM (equivalent to React useEffect(fn, []) or Vue onMounted).
 *
 * Must be called at the top level of a component function, NOT inside an
 * effect or async callback.
 *
 * @param {() => void} fn
 */
export function onMount(fn: () => void): void;
/**
 * Register a callback to run when the component is removed from the DOM
 * (equivalent to the cleanup return from useEffect, or Vue onUnmounted).
 *
 * Must be called at the top level of a component function.
 *
 * @param {() => void} fn
 */
export function onCleanup(fn: () => void): void;
/**
 * @internal — what an AI read returns: a detached copy of the value, so an agent
 * can never change state by mutating what it read (writes go through actions).
 * Values that cannot be cloned (functions, DOM nodes) are returned frozen.
 */
export function _aiCopy(v: any): any;
/**
 * @internal — an agent called an `action` that is not listed in ai:actionable. Since 0.13 that
 * is refused: the call is recorded and nothing runs. (Code compiled by 0.12 calls this too, so
 * a page built before the upgrade follows the same rule the moment the runtime is updated.)
 */
export function _aiUnlisted(component: any, action: any): void;
/** @internal — called by generated AI contract code on every read / act */
export function _aiAuditRecord(entry: any): any;
/** @internal — set/clear the AI-action execution context */
export function _setAIActionContext(val: any): void;
/**
 * @internal — run an agent action. The forbidden-state guard is active only
 * for the synchronous call frame of the action; effects triggered by its
 * writes are batched and flushed AFTER the guard is lifted, so the app's own
 * render effects never trip over the guard. (Async continuations of an
 * action are guarded by the compiled `$ai` action variant instead.)
 */
export function _aiCall(fn: any): any;
/** @internal — read the AI-action context flag */
export function _isInAIAction(): boolean;
/**
 * Returns a copy of the full audit log.
 * @returns {ReadonlyArray<object>}
 */
export function getAIAuditLog(): ReadonlyArray<object>;
/**
 * Clears the in-memory audit log (does not affect future entries).
 */
export function clearAIAuditLog(): void;
/**
 * Subscribe to real-time AI action events.
 * The listener is called synchronously for every read, act, or forbidden attempt.
 * @param {(entry: object) => void} fn
 * @returns {() => void}  unsubscribe function
 */
export function onAIAction(fn: (entry: object) => void): () => void;
/**
 * @internal — record a forbidden-access violation in the audit log and throw.
 * Used by `_protectedSignal` (runtime guard) and by the generated contract
 * `read()` method. Never returns.
 */
export function _aiThrowForbidden(componentName: any, fieldName: any, kind?: string): void;
/**
 * Wraps a signal declared `ai:forbidden` so that BOTH reads and writes are
 * blocked while inside an AI `act()` call (i.e. while _inAIAction === true).
 *
 * Normal component, user, and effect code is completely unaffected — the guard
 * only fires in AI-action context. Together with the contract (which never
 * exposes forbidden fields through `readable`/`snapshot`/`read`), this makes
 * `ai:forbidden` a real, enforced boundary rather than a declaration.
 *
 * @param {object} sig           — original signal created by signal()
 * @param {string} componentName — component name for error / audit messages
 * @param {string} fieldName     — signal name for error / audit messages
 */
export function _protectedSignal(sig: object, componentName: string, fieldName: string): {
    get: () => any;
    peek: () => any;
    set: (v: any) => any;
    subscribe: (fn: any) => any;
    readonly _subscribers: any;
    update: (fn: any) => any;
    _type: string;
    _forbidden: boolean;
    _component: string;
    _field: string;
};
/** @internal — allows hydrate.js to register adopted elements without circular import */
export function _aiRegistryAdd(el: any): void;
/**
 * ErrorBoundary — catches errors thrown during child component rendering and
 * displays a fallback UI instead of crashing the whole application.
 *
 * Equivalent to React's class-based componentDidCatch / getDerivedStateFromError,
 * but implemented as a plain Clarity component function.
 *
 * Usage:
 *
 *   mount(
 *     () => ErrorBoundary({
 *       children: () => MyComponent({ data }),
 *       fallback: (err) => h('div', { class: 'error-box' }, [err.message]),
 *       onError:  (err) => console.error('[App] render error:', err),
 *     }),
 *     document.getElementById('app')
 *   );
 *
 * In .clarity files (once the compiler supports it):
 *
 *   <ErrorBoundary fallback={<p>Something went wrong.</p>}>
 *     <MyComponent />
 *   </ErrorBoundary>
 *
 * @param {object}   options
 * @param {Function|Node} options.children  - Component factory or pre-rendered node
 * @param {Function|Node} [options.fallback] - Fallback: function(Error)→Node, or static Node
 * @param {Function}     [options.onError]  - Called with the Error when one is caught
 * @returns {Element}
 */
export function ErrorBoundary({ children, fallback, onError }?: {
    children: Function | Node;
    fallback?: Function | Node;
    onError?: Function;
}): Element;
/**
 * Renders `children` into a DOM node that exists outside the component's
 * own DOM hierarchy — equivalent to React's `createPortal`.
 *
 * Primary use-cases: modals, drawers, tooltips, toasts, dropdowns.
 *
 * Usage in .clarity files:
 *
 *   import { createPortal } from '@ozsarman/clarityjs/runtime';
 *
 *   component Modal(open: Boolean) {
 *     render {
 *       <when cond={open}>
 *         { createPortal(
 *             <div class="modal-backdrop">...</div>,
 *             document.body
 *           )
 *         }
 *       </when>
 *     }
 *   }
 *
 * Or use the <Portal to="body"> JSX directive (compiler sugar):
 *
 *   <Portal to="body">
 *     <div class="modal">Hello</div>
 *   </Portal>
 *
 * Returns an anchor comment node that acts as a placeholder in the original
 * tree. Cleanup removes the portal children from the target element.
 *
 * @param {Node | Node[] | Function} children - Node(s) or factory function
 * @param {Element | string}  [target]  - Target element or CSS selector (default: document.body)
 * @returns {Comment}  - Anchor comment in the original tree (for unmount tracking)
 */
export function createPortal(children: Node | Node[] | Function, target?: Element | string): Comment;
/**
 * Suspense boundary — wraps lazy-loaded children and shows a fallback while
 * they are loading.
 *
 * Usage (component function):
 *
 *   import { Suspense, lazy } from '@ozsarman/clarityjs/runtime';
 *   const HeavyChart = lazy(() => import('./HeavyChart.clarity'));
 *
 *   render {
 *     <Suspense fallback={ <Spinner /> }>
 *       <HeavyChart data={data} />
 *     </Suspense>
 *   }
 *
 * @param {object} options
 * @param {Function | Node} options.children  - Component factory or node
 * @param {Function | Node} [options.fallback] - Shown while loading
 * @returns {Element}
 */
export function Suspense({ children, fallback }?: {
    children: Function | Node;
    fallback?: Function | Node;
}): Element;
/** @internal — normalise a render result into a single Node (or null). */
export function _toNode(v: any): any;
/** @internal — what the server's render pass is making: a shell (holes show their fallback) or the fills. */
export function _setPPR(state: any): any;
/** @internal — compiled `<defer>`: `sid` is where it is written, so a hole has the same id in the shell and the fill. */
export function _defer(render: any, fallback: any, sid: any): any;
/** @internal — combine branch nodes into one node. */
export function _nodes(...ns: any[]): any;
/** @internal — component wrapper: owner scope + untracked setup + lifecycle hooks. */
export function _component(fn: any, name: any): any;
/**
 * @internal — keyed conditional block: re-renders `render(key)` only when
 * `keyFn()` changes (Object.is). The previous branch's owner is disposed.
 */
export function _keyed(keyFn: any, render: any, label?: string): DocumentFragment;
/**
 * @internal — <fragment ref={ group }> … </fragment>: the children with no element round them, and one handle
 * to the elements at its top level (see _fragmentInstance).
 */
export function _fragment(render: any, ref: any): DocumentFragment;
/** @internal — <when test={…}> … <else> … </else> </when> */
export function _when(condFn: any, thenFn: any, elseFn: any): DocumentFragment;
/**
 * @internal — <list items={…} key="…">: keyed reconciliation.
 *
 * Rows are identified by key (default: the item itself). Existing rows are
 * reused and moved (minimal moves via longest increasing subsequence), new
 * rows are created in place, removed rows are disposed. Each row receives its
 * item and index as signals, so a row whose key is unchanged but whose item
 * object was replaced updates in place.
 */
export function _list(itemsFn: any, keyFn: any, renderRow: any, source: any, opts: any): DocumentFragment;
/** @internal — the compiler hands this to _list for <list virtual> */
export function _virtualState(opts: any): {
    items: any;
    keys: any[];
    owner: any;
    rows: any;
    start: any;
    end: any;
    setTail: any;
};
/**
 * @internal — dynamic child `{ expr }`. Strings/numbers render as a text node
 * (updated in place); Nodes and arrays are inserted; null/undefined render
 * nothing.
 */
export function _child(valueOrFn: any): any;
/** @internal — <catch fallback={…}>: error boundary for render + reactive updates. */
export function _catch(render: any, fallback: any): DocumentFragment;
/** @internal — <Provider ctx={C} value={v}>: context visible to the whole subtree, including later re-renders. */
export function _provide(ctx: any, value: any, render: any): any;
/** @internal — <portal target="…">: render children into another element. */
export function _portal(target: any, render: any): Comment;
/** @internal — <Suspense>: show fallback while lazy() children load. */
/**
 * @internal — <activity mode={ … }>: its children are made once and kept, with their state. Hidden
 * (mode 'hidden', or false), they are not shown (display: none, inert, focus moved out) and their
 * updates wait: what changes meanwhile is drawn once, when they are shown again. (1.11)
 */
export function _activity(modeFn: any, render: any): HTMLDivElement;
/**
 * Be told when the <activity> this component is in is shown or hidden: fn(true) when it shows, fn(false)
 * when it hides (and at the start, when it starts hidden) — at once, not when updates resume. For what updates do not cover: a video to pause, a
 * game loop to hold. Outside any <activity> it is never called. Returns a function that stops it.
 */
export function onActivity(fn: any): () => void;
export function _suspense(render: any, fallback: any): DocumentFragment;
/** @internal — ref={target}: signal → set, function → call, { current } → assign. */
export function _ref(target: any, el: any): void;
/**
 * @internal — set/remove an attribute from a dynamic value.
 * `true` writes the attribute and `false` takes it away, except where the attribute itself says
 * "true" or "false": an ARIA state (`aria-pressed={ on }` is aria-pressed="true" or ="false"; an
 * empty or missing one means something else to a screen reader), `draggable`, `spellcheck` and
 * `contenteditable`. `null` and `undefined` take any attribute away.
 */
export function _attr(el: any, name: any, value: any): void;
/** @internal — DOM property (value / checked / selected / …). */
export function _prop(el: any, name: any, value: any): void;
/** @internal — class={…} (keeps the scoped-CSS class when given). */
export function _class(el: any, value: any, extra: any): void;
/** @internal — style={…}: string or object ({ color: 'red', fontSize: '2px', '--x': 1 }). */
export function _style(el: any, value: any): void;
/**
 * @internal — {...obj} on an element (several: an array, the later wins). A value that is a signal is read
 * here, inside the caller's effect, so it stays live. `own`: the element's own class and style, which are
 * merged with the spread's, not replaced by them, and `keep`, the attributes the element writes after the
 * spread (those win over it). `onClick`-style functions become listeners; `ref` is bound.
 */
export function _spread(el: any, obj: any, own: any): void;
export namespace transitionSlice {
    let ms: number;
}
export namespace transitionPending {
    let _type: string;
    function get(): any;
    function peek(): any;
    const _subscribers: any;
}
/**
 * Create an imperative ref — a mutable container for a DOM node or any value.
 *
 * Unlike signals, refs do NOT trigger reactivity. They are used for:
 *   • Storing a reference to a DOM element (for focus, animations, measurements)
 *   • Holding mutable instance values that don't affect rendering
 *
 * Usage in a component:
 *   const inputRef = createRef();
 *
 *   // In JSX:
 *   <input ref={inputRef} />
 *
 *   // In onMount or an effect:
 *   onMount(() => inputRef.current?.focus());
 *
 * Usage as a callback ref:
 *   const inputRef = createRef();
 *   <input ref={(el) => inputRef.current = el} />
 *
 * @template T
 * @param {T} [initialValue=null]  — initial value (default: null)
 * @returns {{ current: T | null, readonly __isRef: true }}
 */
export function useRef<T>(initialValue?: T): {
    current: T | null;
    readonly __isRef: true;
};
/**
 * Distinct error thrown when an AI agent (any code running inside an `act()`
 * call, or a contract read of a non-readable field) touches `ai:forbidden`
 * state. Catchable by type so hosts can handle agent violations specifically.
 */
export class ClarityAIForbiddenError extends Error {
    constructor(message: any, info?: {});
    component: any;
    field: any;
    kind: any;
}
export namespace __dev__ {
    export { VERSION as version };
    export function inspect(sig: any): {
        type: string;
        value: any;
        subscriberCount: any;
    } | {
        type: string;
        value?: undefined;
        subscriberCount?: undefined;
    };
}
export type Signal<T> = {
    get(): T;
    set(v: T): void;
    update(fn: (v: T) => T): void;
    peek(): T;
};
export type Computed<T> = {
    get(): T;
    peek(): T;
};
/** @internal — an owner scope. Effects are owners too. */
declare class Owner {
    constructor(parent?: any);
    id: number;
    parent: any;
    children: any;
    disposers: any;
    mounts: any;
    mounted: boolean;
    disposed: boolean;
    ctx: any;
    onError: any;
    /** Dispose everything owned (children first, then own cleanups). */
    disposeChildren(): void;
    dispose(): void;
}
import { VERSION } from './version.js';
export { untrack as untracked, deferred as _deferred, isReactive as _isReactive };
