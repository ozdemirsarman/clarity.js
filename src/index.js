/**
 * Clarity.js — Public API
 *
 * The full compiler pipeline:
 *   source (.clarity) → tokens → AST → JavaScript
 *
 * Author: Claude (Anthropic)
 */

import { Lexer, tokenize }    from './lexer.js';
import { Parser, parse }      from './parser.js';
import { CodeGenerator, generate } from './codegen.js';
import { TypeGenerator, generateTypes } from './typegen.js';

export { Lexer, tokenize, T } from './lexer.js';
export { Parser, parse }      from './parser.js';
export { CodeGenerator, generate } from './codegen.js';
export { TypeGenerator, generateTypes } from './typegen.js';

// Router — re-exported for convenience (also importable from 'clarity-js/router')
export {
  navigate, navigateReplace, currentPath, routeParams,
  matchRoute, Route, Link, Switch, Outlet,
  beforeEnter, removeGuard,
} from './router.js';

// Reactivity extras
export { reactive, createContext, useContext, _pushContext, _popContext,
         _withComponent, onMount, onCleanup } from './runtime.js';

// AI Agent SDK — audit log + permission enforcement
export { getAIAuditLog, clearAIAuditLog, onAIAction,
         _aiAuditRecord, _setAIActionContext, _protectedSignal } from './runtime.js';

// Error boundary
export { ErrorBoundary } from './runtime.js';

// SSR — server-side rendering utilities
export { renderToString, renderToStringAsync, renderToDocument, escapeHTML, escapeAttr, SSRElement } from './ssr.js';

// Hydration — client-side adoption of server-rendered HTML
export { hydrateRoot, isHydrated, getSSRData } from './hydrate.js';

// Async state — TanStack Query / SWR style reactive data fetching
export {
  createQuery, createMutation,
  invalidateQuery, prefetchQuery, clearQueryCache, getCacheEntry,
} from './async-state.js';

// Devtools — in-page overlay (Shadow DOM, no external deps)
export { initDevtools } from './devtools.js';

/**
 * Full compilation pipeline: .clarity source → JavaScript string
 *
 * @param {string} source   - Clarity source code
 * @param {object} options  - Compilation options
 * @returns {{ code: string, ast: object, tokens: array }}
 */
export function compile(source, options = {}) {
  const filename = options.filename ?? '<anonymous>';

  // Step 1: Lex
  const lexer  = new Lexer(source, filename);
  const tokens = lexer.tokenize();

  // Step 2: Parse
  const parser = new Parser(tokens, source);
  const ast    = parser.parse();

  // Step 3: Generate
  const codegen = new CodeGenerator({
    ...options,
    sourceFile:    filename,
    outputFile:    filename.replace(/\.clarity$/, '.js'),
    sourceContent: source,
  });
  const { code, map } = codegen.generate(ast);

  // Optionally generate TypeScript declarations
  const dts = options.types
    ? new TypeGenerator({ runtimePath: options.runtimePath }).generate(ast, { filename })
    : null;

  return { code, map, dts, ast, tokens };
}

/**
 * Quick compile — just returns the JavaScript string
 */
export function compileToJS(source, options = {}) {
  return compile(source, options).code;
}
