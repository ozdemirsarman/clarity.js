// Written by scripts/gen-types.mjs from src/store.js. Do not edit: edit the source and run the script.
/**
 * Define a global reactive store.
 *
 * Returns a factory function (useXxxStore) that can be called anywhere to get
 * the singleton store instance — all callers share the same reactive signals.
 *
 * @template {object} S
 * @template {object} G
 * @template {object} A
 *
 * @param {string} id        — Unique store identifier (used by DevTools)
 * @param {object} definition
 * @param {() => S}   definition.state    — Factory that returns initial state
 * @param {G}         [definition.getters]  — Derived values (computed signals)
 * @param {A}         [definition.actions]  — Methods that mutate state
 *
 * @returns {() => StoreInstance<S, G, A>}
 */
export function createStore<S extends unknown, G extends unknown, A extends unknown>(id: string, { state: stateFn, getters, actions }: {
    state: () => S;
    getters?: G;
    actions?: A;
}): () => StoreInstance<S, G, A>;
/**
 * Get the registry of all active stores (for DevTools).
 * @returns {Map<string, object>}
 */
export function getStoreRegistry(): Map<string, object>;
/**
 * Reset all registered stores to their initial state.
 * Useful in tests: call between each test case.
 */
export function resetAllStores(): void;
/**
 * Dispose (destroy) all registered stores.
 * Used in SSR per-request isolation to avoid state leaking between requests.
 */
export function disposeAllStores(): void;
/**
 * A store in use: its state, its getters and its actions together.
 */
export type StoreInstance<S, G, A> = S & G & A & Record<string, any>;
