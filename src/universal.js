/**
 * Clarity.js — Public API (everything that runs in both Node and the browser)
 *
 * index.js adds the Node-only SSG/ISR helpers; browser.js stubs them, so bundling
 * '@ozsarman/clarityjs' for the browser never pulls in node:fs / node:path.
 *
 * The full compiler pipeline:
 *   source (.clarity) → tokens → AST → JavaScript
 *
 * Author: Özdemir Şarman
 */

import { Lexer, tokenize }    from './lexer.js';
import { Parser, parse }      from './parser.js';
import { CodeGenerator, generate } from './codegen.js';
import { TypeGenerator, generateTypes } from './typegen.js';

export { Lexer, tokenize, T } from './lexer.js';
export { Parser, parse }      from './parser.js';
export { CodeGenerator, generate } from './codegen.js';
export { TypeGenerator, generateTypes } from './typegen.js';
export { optimize, foldExpr } from './optimizer.js';
import { optimize as _optimize } from './optimizer.js';
import { lintSecurity, stripForbidden } from './secure.js';

// Router — re-exported for convenience (also importable from '@ozsarman/clarityjs/router')
export {
  navigate, navigateReplace, back, forward,
  currentPath, currentQuery, routeParams,
  matchRoute, Route, Link, Switch, Outlet,
  beforeEnter, removeGuard,
  createRouter, setServerPath, createSSRMiddleware, renderWithPath,
  prefetchRoute, registerRouteChunk, injectModulepreloads,
  useViewTransition,
} from './router.js';

// File-based pages router — consumes the Vite `scanPages` virtual module
export {
  filePathToRoutePattern, routeScore, sortRoutes, selectRoute,
  buildRouteTable, createPagesRouter,
} from './pages-router.js';

// Core reactive primitives + DOM mount — the essentials every app needs from
// the package entry (also importable from '@ozsarman/clarityjs/runtime').
export { signal, computed, effect, batch, mount, h, memo } from './runtime.js';

// Reactivity extras
export { reactive, createContext, useContext, useId, _pushContext, _popContext,
         _withComponent, beforeMount, onMount, onCleanup, onUpdate,
         createRef, useRef } from './runtime.js';

// AI Agent SDK — audit log + permission enforcement
export { getAIAuditLog, clearAIAuditLog, onAIAction,
         _aiAuditRecord, _setAIActionContext, _aiCall, _protectedSignal,
         ClarityAIForbiddenError, _aiThrowForbidden } from './runtime.js';

// AI audit streaming — real-time feed of reads/acts/forbidden attempts
export { createAuditStream, serializeAuditEntry, attachAuditStreamToServer,
         connectAuditStream } from './ai-stream.js';

// Error boundary
export { ErrorBoundary, onActivity } from './runtime.js';
// Priority (1.11): low-priority writes, and computeds that lag behind
export { startTransition, transitionPending, transitionSlice, deferred, tracePerformance } from './runtime.js';

// Portal — render children outside the component tree
export { createPortal } from './runtime.js';

// Suspense — show fallback while lazy children load
export { Suspense } from './runtime.js';

// SSR — server-side rendering utilities
export { renderToString, renderToStringAsync, renderToDocument, renderToStream, escapeHTML, escapeAttr, SSRElement } from './ssr.js';

// Hydration — client-side adoption of server-rendered HTML
export { hydrateRoot, isHydrated, getSSRData, diffDOM } from './hydrate.js';

// Component-level SSR data fetching — server fetch + serialize + hydrate
export { useServerData, renderWithServerData, renderToDocumentWithData } from './server-data.js';

// Game / animation loop — requestAnimationFrame with fixed/variable timestep
export { createGameLoop, useRaf, frame, clock } from './game-loop.js';
export { createInput } from './input.js';
export { reducedMotion, prefersReducedMotion, setReducedMotion } from './motion.js';

// Async state — TanStack Query / SWR style reactive data fetching
export {
  createQuery, useFetch, createMutation,
  invalidateQuery, prefetchQuery, clearQueryCache, getCacheEntry,
} from './async-state.js';

// Transitions — Vue-compatible enter/leave animations + FLIP list animations
export { Transition, TransitionGroup, useTransition, injectTransitionStyles, viewTransition, ViewTransition } from './transitions.js';

// Scoped CSS — <style scoped> processor for .clarity files
export { extractStyles, scopeCSS, injectScopeAttr, collectStyles, hashId, cssModules } from './scoped-css.js';

// Global Store — Pinia/Zustand style cross-component reactive state
export { createStore, getStoreRegistry, resetAllStores, disposeAllStores } from './store.js';

// Head / Meta management — reactive <title>, <meta>, <og:*>, <link rel="canonical">
export { createHead, getHead, useHead, renderHead, _setHeadLifecycleHook } from './head.js';

// Image Optimization — next/image eşdeğeri: responsive srcset, lazy, blur placeholder, WebP/AVIF
export { ClarityImage, setImageLoader, createImageMiddleware, optimizeImages } from './image.js';

// Font Optimization — next/font eşdeğeri: Google Fonts self-hosting, lokal font, sıfır layout shift
export { GoogleFont, LocalFont, SystemFonts, renderFontHead, resetFontRegistry, getRegisteredFonts, downloadGoogleFonts, optimizeFonts, applyFontDisplay } from './font.js';

// SSG — Static Site Generation: getStaticProps/getStaticPaths, build-time HTML
// SSG / ISR: Node-only — exported from index.js (Node) and stubbed in browser.js.

// ISR — Incremental Static Regeneration: stale-while-revalidate, on-demand revalidation


// Islands Architecture — selective hydration, zero JS server components
export { createIsland, hydrateIslands, defineServerComponent, isServerComponent, renderPageWithIslands } from './islands.js';

// Layout System — nested layouts, definePageMeta, dosya tabanlı _layout.js konvansiyonu
export { defineLayout, getLayout, resetLayoutRegistry, definePageMeta, buildLayoutChain, wrapWithLayouts, renderWithLayouts, scanAndRegisterLayouts, initLayoutRouter, BlankLayout, HTMLShellLayout } from './layout.js';

// Formatter & Linter — clarity format / clarity lint
export { formatCode, formatFile, lintCode, lintFile, processDirectory, formatLintReport, loadConfig, DEFAULT_FORMAT_OPTIONS, DEFAULT_LINT_RULES } from './linter.js';

// File-based routing conventions — loading.js, error.js, not-found.js
export {
  registerConventions, resolveConventions, resetConventionRegistry,
  wrapWithConventions, scanConventions,
  resolveNotFound,
  DefaultNotFound, DefaultLoading,
  createFileRouter, clarityConventionsPlugin,
  LOADING_FILE, ERROR_FILE, NOT_FOUND_FILE, LAYOUT_FILE, SPECIAL_FILES,
} from './file-conventions.js';

// TypeScript Language Service Plugin + Volar integration
export { init, createClarityTypeChecker, createClarityVolarPlugin, checkTemplateScope, TSCONFIG_PRESET, AMBIENT_DECLARATIONS } from './ts-plugin.js';

// Edge Runtime — Cloudflare Workers, Deno Deploy, Vercel Edge, Bun support
export {
  detectEdgeRuntime, isEdgeRuntime,
  normalizeRequest,
  htmlResponse, jsonResponse, redirectResponse, streamResponse,
  renderEdge,
  createEdgeHandler, adaptFetchHandler,
  createEdgeCache,
  getGeo, getEnv,
  randomId, hmacSign,
} from './edge.js';

// Server Actions — type-safe client→server RPC, "use server" directive support
export {
  defineServerAction, listServerActions,
  createActionRouter,
  createServerClient,
  useServerAction,
  registerServerModule,
  composeActionMiddleware, logActionMiddleware, createAuthMiddleware,
} from './server-actions.js';

// Devtools — in-page overlay (Shadow DOM, no external deps)
export { initDevtools,
         _devRecordSignalUpdate, _devRenderStart, _devRenderEnd, _devClearPerfData } from './devtools.js';

// Error Overlay — dev mode compiler + runtime error UI (Shadow DOM)
export { initErrorOverlay, _overlayShowError, _overlayDismiss } from './error-overlay.js';

// i18n — Internationalization with RTL support
export { createI18n, useI18n, t, getLocale, getIsRTL,
         isRTLLocale, RTL_LOCALES, applyDir, BiDiWrapper } from './i18n.js';

// Security — XSS / CSP / CSRF hardening + security audit log.
// The natural companion to the AI permission model: ai:forbidden governs what
// an agent may touch; these helpers govern what untrusted data may become.
export {
  sanitizeURL, sanitizeHTML, isURLAttr, URL_ATTRS,
  escapeHTML as escapeHTMLSafe, safeJSONForScript,
  createNonce, buildCSP, createCSP,
  createCSRFToken, validateCSRFToken, timingSafeEqual, csrfField, withCSRFProtection,
  getSecurityAuditLog, clearSecurityAuditLog, onSecurityEvent, setSecurityAuditCap,
  _recordSecurityEvent,
} from './security.js';

/**
 * Full compilation pipeline: .clarity source → JavaScript string
 *
 * @param {string} source   - Clarity source code
 * @param {object} options  - Compilation options
 * @returns {{ code: string, ast: object, tokens: array }}
 */
export function compile(source, options = {}) {
  const filename = options.filename ?? '<anonymous>';

  // Step 1: Parse. The parser scans the source directly (DSL + JSX) and
  // parses embedded JavaScript with acorn, so a separate lexing pass is not
  // needed. `tokens` is still returned — computed lazily on first access.
  const parser = new Parser(null, source, { typescript: options.typescript });
  let ast      = parser.parse();
  let _tokens;
  const getTokens = () => {
    if (_tokens === undefined) {
      try { _tokens = new Lexer(source, filename).tokenize(); } catch { _tokens = []; }
    }
    return _tokens;
  };

  // Step 2.4: Optional compile-time security gate (leak/XSS lint + forbidden elimination)
  if (options.secure) {
    const issues = lintSecurity(ast, source);
    if (issues.length) {
      throw new Error('[Clarity secure] build blocked:\n  - ' + issues.join('\n  - '));
    }
    stripForbidden(ast);
  }

  // Step 2.5: Optional compile-time optimization (constant folding, dead-DOM)
  let optimizeStats = null;
  if (options.optimize) {
    const res = _optimize(ast, options);
    ast = res.ast;
    optimizeStats = res.stats;
  }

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

  const result = { code, map, dts, ast, optimizeStats };
  Object.defineProperty(result, 'tokens', { get: getTokens, enumerable: true, configurable: true });
  return result;
}

/**
 * Quick compile — just returns the JavaScript string
 */
export function compileToJS(source, options = {}) {
  return compile(source, options).code;
}
