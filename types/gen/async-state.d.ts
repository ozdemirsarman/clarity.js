// Written by scripts/gen-types.mjs from src/async-state.js. Do not edit: edit the source and run the script.
/**
 * Create a reactive, cached, auto-fetching data source.
 *
 * @param {string | (() => string)}        key       - Cache key (string or reactive function)
 * @param {(key: string) => Promise<*>}    fetchFn   - Async data fetcher
 * @param {CreateQueryOptions}             [options]
 * @returns {QueryState}
 *
 * @typedef {object} CreateQueryOptions
 * @property {boolean}            [enabled=true]          - Set false to disable auto-fetch
 * @property {number}             [staleTime=30000]        - Ms until cached data is stale
 * @property {number}             [cacheTime=300000]       - Ms to keep data in cache
 * @property {number}             [retry=3]               - Retry count on failure
 * @property {number|Function}    [retryDelay]            - Ms or fn(attempt)→ms
 * @property {boolean}            [refetchOnWindowFocus=true] - Refetch on tab focus
 * @property {number|false}       [refetchInterval=false] - Polling interval (ms)
 * @property {Function}           [onSuccess]             - (data, key) → void
 * @property {Function}           [onError]               - (err, key) → void
 * @property {*}                  [initialData]           - Pre-seed data (skips first fetch)
 * @property {boolean}            [invalidateImmediately=true] - Fetch on invalidate()
 *
 * @example
 * const todos = createQuery(
 *   'todos',
 *   () => fetch('/api/todos').then(r => r.json()),
 *   { staleTime: 60_000 }
 * );
 *
 * // Dynamic key (re-fetches when userId changes)
 * const post = createQuery(
 *   () => `post/${userId.get()}`,
 *   (key) => fetch(`/api/${key}`).then(r => r.json())
 * );
 */
export function createQuery(key: string | (() => string), fetchFn: (key: string) => Promise<any>, options?: CreateQueryOptions): QueryState;
/**
 * useFetch — Nuxt-style alias over createQuery().
 *
 * A familiar entry point for developers coming from Nuxt. It is a thin wrapper
 * around createQuery() with one ergonomic addition: if the first argument is a
 * string or URL, it is treated as a URL to fetch (JSON), so the common case
 * needs no fetcher function at all.
 *
 * @example — URL shorthand (auto fetch + JSON parse)
 *   const posts = useFetch('/api/posts');
 *   //  posts.data() · posts.loading() · posts.error() · posts.refetch()
 *
 * @example — Reactive URL (re-fetches when the signal changes)
 *   const post = useFetch(() => `/api/posts/${id.get()}`);
 *
 * @example — Custom fetcher / options (identical to createQuery)
 *   const users = useFetch('users', () => api.getUsers(), { staleTime: 60_000 });
 *
 * @param {string | URL | Function} keyOrUrl — URL string, reactive URL fn, or query key
 * @param {Function | object} [fetchFn]       — fetcher (defaults to fetch+JSON for URLs)
 * @param {object} [options]                  — same options as createQuery()
 * @returns {QueryState}
 */
export function useFetch(keyOrUrl: string | URL | Function, fetchFn?: Function | object, options?: object): QueryState;
/**
 * Create a reactive mutation — for POST, PUT, DELETE operations.
 * Supports TanStack Query-style optimistic updates with automatic rollback.
 *
 * @param {(variables: *) => Promise<*>} mutateFn   — async operation
 * @param {object}   [options]
 * @param {Function} [options.onMutate]     — (variables) → Promise<context> | context
 *                                            Called before mutation fires.
 *                                            Return a context object for rollback.
 * @param {Function} [options.optimistic]   — (variables, currentData) → newData
 *                                            Instantly update data before server responds.
 *                                            Rolled back automatically on error.
 * @param {Function} [options.onSuccess]    — (data, variables, context) → void
 * @param {Function} [options.onError]      — (err, variables, context) → void
 *                                            Called with the rollback context.
 * @param {Function} [options.onSettled]    — (data|null, err|null, variables, context) → void
 * @param {string | string[]} [options.invalidates] — query keys to invalidate on success
 * @returns {{ mutate, mutateAsync, loading, error, data, reset, variables }}
 *
 * @example — Basic
 *   const addTodo = createMutation(
 *     (title) => fetch('/api/todos', { method: 'POST', body: JSON.stringify({ title }) }).then(r => r.json()),
 *     { onSuccess: () => todos.invalidate() }
 *   );
 *   addTodo.mutate('Buy milk');
 *
 * @example — Optimistic update
 *   const toggleTodo = createMutation(
 *     ({ id, done }) => fetch(`/api/todos/${id}`, { method: 'PATCH', body: JSON.stringify({ done }) }).then(r => r.json()),
 *     {
 *       optimistic: ({ id, done }, currentTodos) =>
 *         currentTodos.map(t => t.id === id ? { ...t, done } : t),
 *       onError: (err, vars, ctx) => {
 *         todos.mutate(ctx.previousData); // manual rollback if needed
 *       },
 *     }
 *   );
 *
 * @example — onMutate context
 *   const deleteTodo = createMutation(deleteApi, {
 *     onMutate: async (id) => {
 *       const prev = todos.data.peek();
 *       todos.mutate(prev.filter(t => t.id !== id)); // optimistic remove
 *       return { previousTodos: prev };              // rollback context
 *     },
 *     onError: (err, id, ctx) => {
 *       todos.mutate(ctx.previousTodos);             // undo on failure
 *     },
 *   });
 */
export function createMutation(mutateFn: (variables: any) => Promise<any>, options?: {
    onMutate?: Function;
    optimistic?: Function;
    onSuccess?: Function;
    onError?: Function;
    onSettled?: Function;
    invalidates?: string | string[];
}): {
    mutate: any;
    mutateAsync: any;
    loading: any;
    error: any;
    data: any;
    reset: any;
    variables: any;
};
/**
 * Manually invalidate a cached query by key.
 * @param {string} key
 */
export function invalidateQuery(key: string): void;
/**
 * Pre-populate the cache with data (useful for SSR → client handoff).
 * @param {string} key
 * @param {*}      data
 */
export function prefetchQuery(key: string, data: any): void;
/**
 * Clear the entire query cache.
 */
export function clearQueryCache(): void;
/**
 * Read raw cache entry (useful for testing or SSR state transfer).
 * @param {string} key
 * @returns {{ data: *, timestamp: number } | undefined}
 */
export function getCacheEntry(key: string): {
    data: any;
    timestamp: number;
} | undefined;
/**
 * Create a reactive, cached, auto-fetching data source.
 */
export type CreateQueryOptions = {
    /**
     * - Set false to disable auto-fetch
     */
    enabled?: boolean;
    /**
     * - Ms until cached data is stale
     */
    staleTime?: number;
    /**
     * - Ms to keep data in cache
     */
    cacheTime?: number;
    /**
     * - Retry count on failure
     */
    retry?: number;
    /**
     * - Ms or fn(attempt)→ms
     */
    retryDelay?: number | Function;
    /**
     * - Refetch on tab focus
     */
    refetchOnWindowFocus?: boolean;
    /**
     * - Polling interval (ms)
     */
    refetchInterval?: number | false;
    /**
     * - (data, key) → void
     */
    onSuccess?: Function;
    /**
     * - (err, key) → void
     */
    onError?: Function;
    /**
     * - Pre-seed data (skips first fetch)
     */
    initialData?: any;
    /**
     * - Fetch on invalidate()
     */
    invalidateImmediately?: boolean;
};
declare class QueryState {
    constructor(key: any, fetchFn: any, options: any);
    _key: any;
    _fetchFn: any;
    _opts: any;
    data: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    error: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    loading: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    stale: {
        get(): any;
        set(newValue: any): any;
        notify(): void;
        _notifyQuiet: () => void;
        update(fn: any): any;
        peek(): any;
        subscribe(fn: any): {
            (): void;
            _effect: {
                id: number;
                parent: any;
                children: any;
                disposers: any;
                mounts: any;
                mounted: boolean;
                disposed: boolean;
                ctx: any;
                onError: any;
                disposeChildren(): void;
                dispose(): void;
            };
        };
        _type: string;
        _subscribers: Set<any>;
    };
    _inFlight: boolean;
    _retryCount: number;
    _lastFetched: number;
    _gcTimer: number;
    fetch({ force }?: {
        force?: boolean;
    }): Promise<void>;
    _fetchWithRetry(): Promise<void>;
    /** Force a refetch regardless of cache freshness. */
    refetch(): Promise<void>;
    /**
     * Optimistic update — set data immediately, optionally revalidate.
     *
     * @param {* | ((current: *) => *)} updater  - New value or updater function
     * @param {{ revalidate?: boolean }}  options
     */
    mutate(updater: any | ((current: any) => any), { revalidate }?: {
        revalidate?: boolean;
    }): void;
    /**
     * Mark as stale — triggers a background refetch on next read or immediately.
     */
    invalidate(): void;
    /** Cancel any pending in-flight request (best-effort via AbortController). */
    cancel(): void;
    /** Clean up timers and listeners. */
    dispose(): void;
    _scheduleGC(): void;
}
export {};
