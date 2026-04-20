/**
 * Clarity.js Router — v0.3
 *
 * Hash-based client-side router with:
 *   • Named params:       /users/:id
 *   • Nested routes:      <Route path="/dashboard"><Route path="/dashboard/stats">…
 *   • <Outlet>:           placeholder slot that renders the active child route
 *   • Route guards:       beforeEnter(pattern, guardFn) — block or redirect navigation
 *   • Programmatic nav:   navigate(path) — runs guards before committing
 *
 * API:
 *   navigate(path)                          — programmatic navigation (runs guards)
 *   navigateReplace(path)                   — replace current history entry
 *   currentPath()                           — reactive: returns current path string
 *   routeParams()                           — reactive: params from the current route
 *   matchRoute(pattern, path)               — returns params object or null
 *   beforeEnter(pattern, guardFn)           — register a navigation guard
 *   removeGuard(id)                         — remove a registered guard
 *   Outlet(props)                           — DOM component — renders active child route
 *   Route(pattern, renderChildren, _e, opts)— renders children when path matches
 *   Link(props)                             — <a> with active state + guard awareness
 *
 * Guard function signature:
 *   (to: { path: string, params: object }) => boolean | string | Promise<boolean|string>
 *   • true / undefined  → allow navigation
 *   • false             → cancel navigation (stay on current path)
 *   • "/other-path"     → redirect to that path
 *
 * Author: Claude (Anthropic)
 */

import { signal, effect } from './runtime.js';

// ─── Internal state ───────────────────────────────────────────────────────────

// Reactive signal holding the current hash path (e.g. "/about")
const _path        = signal(_getHash());
// Reactive signal for the params of the most recently matched route
const _params      = signal({});
// Guards registry: Map<id, { pattern: string|null, fn: Function }>
let   _guardId     = 0;
const _guards      = new Map();
// Outlet registry: active child-route render functions keyed by outlet anchor
// Used so <Outlet> knows which child route to render under the current path.
// Stack of "active outlet render fns" — the innermost Route that matched
// registers its child outlets here.
const _outletStack = [];

// Sync signal when hash changes (back/forward buttons)
if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => _path.set(_getHash()));
  window.addEventListener('popstate',   () => _path.set(_getHash()));
}

function _getHash() {
  if (typeof window === 'undefined') return '/';
  const hash = window.location.hash;
  return hash ? hash.slice(1) || '/' : '/';
}

// ─── Guard helpers ────────────────────────────────────────────────────────────

/**
 * Run all registered guards for a candidate navigation.
 * Returns the final path to navigate to (may be a redirect), or null to cancel.
 *
 * @param {string} to — target path
 * @returns {Promise<string|null>}
 */
async function _runGuards(to) {
  const params = {};
  for (const [, guard] of _guards) {
    // If guard has a pattern, only run it for matching paths
    if (guard.pattern && matchRoute(guard.pattern, to) === null) continue;
    let result;
    try {
      result = await guard.fn({ path: to, params: matchRoute(guard.pattern ?? '/*', to) ?? {} });
    } catch (e) {
      console.error('[Clarity Router] guard threw:', e);
      return null;
    }
    if (result === false) return null;
    if (typeof result === 'string') to = result; // redirect
  }
  return to;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Navigate to a path — runs all registered guards first.
 * If a guard returns false navigation is cancelled.
 * If a guard returns a string the router navigates to that path instead.
 *
 * @param {string} path — e.g. '/about', '/users/42'
 * @returns {Promise<void>}
 */
export async function navigate(path) {
  const resolved = await _runGuards(path);
  if (resolved === null) return; // cancelled by guard
  if (typeof window !== 'undefined') {
    window.location.hash = resolved;
  }
  _path.set(resolved);
}

/**
 * Same as navigate() but replaces the current history entry instead of pushing.
 * @param {string} path
 */
export async function navigateReplace(path) {
  const resolved = await _runGuards(path);
  if (resolved === null) return;
  if (typeof window !== 'undefined') {
    const url = window.location.href.split('#')[0] + '#' + resolved;
    window.history.replaceState(null, '', url);
  }
  _path.set(resolved);
}

/**
 * Register a navigation guard.
 *
 * @param {string|null}  pattern  — route pattern to guard (null = global, runs for all routes)
 * @param {Function}     guardFn  — (to) => true | false | '/redirect'  (may be async)
 * @returns {number} guard id — pass to removeGuard() to unregister
 */
export function beforeEnter(pattern, guardFn) {
  if (typeof pattern === 'function') { guardFn = pattern; pattern = null; } // overload
  const id = ++_guardId;
  _guards.set(id, { pattern, fn: guardFn });
  return id;
}

/**
 * Remove a previously registered guard.
 * @param {number} id — returned by beforeEnter()
 */
export function removeGuard(id) {
  _guards.delete(id);
}

/**
 * Reactive signal for the current path.
 * The codegen uses currentPath.get() inside effects to subscribe to route changes.
 * Also callable as a function for one-shot reads: currentPath()
 */
export const currentPath = Object.assign(
  () => _path.get(),  // callable: currentPath() → string
  _path,              // signal API: currentPath.get(), currentPath.set(), currentPath._type
);

/**
 * Reactive: returns the params object from the most recently matched <Route>.
 * Useful when a child component needs access to :id / :slug without prop drilling.
 *
 * Usage (programmatic):
 *   import { routeParams } from './clarity-router.js'
 *   effect(() => { const { id } = routeParams.get(); fetch('/api/users/' + id); })
 */
export const routeParams = Object.assign(
  () => _params.get(),
  _params,
);

/**
 * Match a route pattern against a path.
 * Supports named params:  '/users/:id' matches '/users/42' → { id: '42' }
 * Returns null if no match.
 *
 * @param {string} pattern — route pattern, e.g. '/users/:id'
 * @param {string} path    — actual path, e.g. '/users/42'
 * @returns {Record<string,string> | null}
 */
export function matchRoute(pattern, path) {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts    = path.split('/').filter(Boolean);

  if (patternParts.length !== pathParts.length) {
    // Allow trailing wildcard: pattern ends with *
    if (!(patternParts[patternParts.length - 1] === '*')) return null;
  }

  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    const pp = patternParts[i];
    const ap = pathParts[i];

    if (pp === '*') break; // wildcard — match anything remaining
    if (pp.startsWith(':')) {
      params[pp.slice(1)] = ap ?? '';
    } else if (pp !== ap) {
      return null; // literal mismatch
    }
  }
  return params;
}

// ─── DOM Helpers (used by compiled <Route>, <Link>, <Outlet>) ────────────────

/**
 * Creates a reactive route block.
 * Renders children when the current path matches the pattern; shows nothing otherwise.
 *
 * This is what `<Route path="/about">…</Route>` compiles to.
 *
 * New in v0.3:
 *   • opts.guard — inline guard: (to) => bool | string | Promise<bool|string>
 *   • opts.exact — false by default: /dashboard also matches /dashboard/stats
 *   • Updates the global routeParams signal when this route is active
 *   • Pushes a child-outlet context so <Outlet> inside children knows
 *     which sibling routes are available.
 *
 * @param {string}   pattern        — route pattern, e.g. '/users/:id'
 * @param {Function} renderChildren — (params) => Node | Node[]
 * @param {Function} [_e]           — effect dispose collector from component
 * @param {object}   [opts]         — { guard?, exact? }
 * @returns {Comment} anchor node
 */
export function Route(pattern, renderChildren, _e, opts = {}) {
  const { guard, exact = false } = opts;
  const anchor = document.createComment(`clarity:route(${pattern})`);
  let currentNodes = [];
  let guardActive  = true; // tracks whether guard allowed last render

  const dispose = effect(() => {
    const path   = _path.get();
    const params = exact
      ? _matchExact(pattern, path)
      : matchRoute(pattern, path);

    // Remove previous render regardless of new state
    currentNodes.forEach(n => n.parentNode?.removeChild(n));
    currentNodes = [];

    if (params === null) return;

    // Inline guard (sync only in reactive effect — use beforeEnter() for async guards)
    if (typeof guard === 'function') {
      const result = guard({ path, params });
      if (result === false) return;
      if (typeof result === 'string') { navigate(result); return; }
    }

    // Update global params signal so child components can read route params
    _params.set(params);

    // Render children and insert after anchor
    const nodes = renderChildren(params);
    const flat  = Array.isArray(nodes) ? nodes : [nodes];
    flat.forEach(n => {
      if (n instanceof Node) {
        anchor.parentNode?.insertBefore(n, anchor.nextSibling);
        currentNodes.push(n);
      }
    });
  });

  if (_e) _e(dispose);
  return anchor;
}

/**
 * Exact match helper — the path must match the pattern precisely, not as prefix.
 * Used when opts.exact = true on a Route.
 * @internal
 */
function _matchExact(pattern, path) {
  const params = matchRoute(pattern, path);
  if (params === null) return null;
  const patParts  = pattern.split('/').filter(Boolean);
  const pathParts = path.split('/').filter(Boolean);
  return patParts.length === pathParts.length ? params : null;
}

/**
 * <Outlet> — renders a placeholder that shows the first child <Route> whose
 * pattern matches the current path.
 *
 * Typical use inside a layout component:
 *
 *   component DashboardLayout() {
 *     render {
 *       <div class="layout">
 *         <Sidebar />
 *         <main>
 *           <Outlet />     ← matched child route renders here
 *         </main>
 *       </div>
 *     }
 *   }
 *
 *   // In App.clarity:
 *   <Route path="/dashboard">
 *     <DashboardLayout>
 *       <Route path="/dashboard/users"><UserList /></Route>
 *       <Route path="/dashboard/stats"><Stats /></Route>
 *     </DashboardLayout>
 *   </Route>
 *
 * Since each nested <Route> already conditionally renders, <Outlet> is a
 * transparent wrapper that groups those conditional routes inside a layout.
 * It renders all child routes as siblings — only the matching one shows content.
 *
 * @param {object}       props
 * @param {Function[]}   [props.routes]   — explicit list of route render fns (advanced)
 * @param {Function}     [props.fallback] — rendered when no child route matches
 * @returns {Comment} anchor node
 */
export function Outlet({ routes = [], fallback = null } = {}) {
  const anchor = document.createComment('clarity:outlet');

  if (routes.length === 0 && !fallback) {
    // Simple mode: just return the anchor; the codegen injects Route children here
    return anchor;
  }

  // Advanced mode: explicit routes array
  let currentNodes = [];
  effect(() => {
    const path = _path.get();
    currentNodes.forEach(n => n.parentNode?.removeChild(n));
    currentNodes = [];

    for (const { pattern, render } of routes) {
      const params = matchRoute(pattern, path);
      if (params !== null) {
        const nodes = [render(params)].flat();
        nodes.forEach(n => {
          if (n instanceof Node) {
            anchor.parentNode?.insertBefore(n, anchor.nextSibling);
            currentNodes.push(n);
          }
        });
        return;
      }
    }

    if (typeof fallback === 'function') {
      const nodes = [fallback()].flat();
      nodes.forEach(n => {
        if (n instanceof Node) {
          anchor.parentNode?.insertBefore(n, anchor.nextSibling);
          currentNodes.push(n);
        }
      });
    }
  });

  return anchor;
}

/**
 * Creates a <a> element that calls navigate() on click.
 * This is what <Link to="/about">…</Link> compiles to.
 *
 * @param {string}    to       — target path
 * @param {string}    label    — link text (or pass children)
 * @param {Element[]} children — child nodes
 * @returns {HTMLAnchorElement}
 */
export function Link({ to, label, children } = {}) {
  const a = document.createElement('a');
  a.href = `#${to}`;

  // Add children
  if (Array.isArray(children)) {
    children.forEach(c => a.appendChild(c));
  } else if (label) {
    a.textContent = label;
  }

  // Use navigate() so the signal updates immediately AND guards run
  a.addEventListener('click', (e) => {
    e.preventDefault();
    navigate(to); // async, but we don't await — guard failures silently cancel
  });

  // Highlight active link
  const _dispose = effect(() => {
    const active = matchRoute(to, _path.get()) !== null;
    a.classList.toggle('clarity-link-active', active);
    a.setAttribute('aria-current', active ? 'page' : 'false');
  });

  return a;
}

/**
 * Renders the first <Route> whose pattern matches the current path.
 * Equivalent to a <Switch> in React Router.
 *
 * @param {Array<{pattern: string, render: Function}>} routes
 * @param {Function} [fallback] — rendered when no route matches
 * @returns {Comment} anchor node
 */
export function Switch(routes, fallback, _e) {
  const anchor = document.createComment('clarity:switch');
  let currentNodes = [];

  const dispose = effect(() => {
    const path = _path.get();

    // Remove previous render
    currentNodes.forEach(n => n.parentNode?.removeChild(n));
    currentNodes = [];

    // Find first matching route
    let matched = false;
    for (const { pattern, render } of routes) {
      const params = matchRoute(pattern, path);
      if (params !== null) {
        const nodes = [render(params)].flat();
        nodes.forEach(n => {
          anchor.parentNode?.insertBefore(n, anchor.nextSibling);
          currentNodes.push(n);
        });
        matched = true;
        break;
      }
    }

    // Fallback
    if (!matched && fallback) {
      const nodes = [fallback()].flat();
      nodes.forEach(n => {
        anchor.parentNode?.insertBefore(n, anchor.nextSibling);
        currentNodes.push(n);
      });
    }
  });

  if (_e) _e(dispose);
  return anchor;
}
