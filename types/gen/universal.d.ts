// Written by scripts/gen-types.mjs from src/universal.js. Do not edit: edit the source and run the script.
/**
 * Full compilation pipeline: .clarity source → JavaScript string
 *
 * @param {string} source   - Clarity source code
 * @param {object} options  - Compilation options
 * @returns {{ code: string, ast: object, tokens: array }}
 */
export function compile(source: string, options?: object): {
    code: string;
    ast: object;
    tokens: any[];
};
/**
 * Quick compile — just returns the JavaScript string
 */
export function compileToJS(source: any, options?: {}): string;
export { createInput } from "./input.js";
export { Lexer, tokenize, T } from "./lexer.js";
export { Parser, parse } from "./parser.js";
export { CodeGenerator, generate } from "./codegen.js";
export { TypeGenerator, generateTypes } from "./typegen.js";
export { optimize, foldExpr } from "./optimizer.js";
export { navigate, navigateReplace, back, forward, currentPath, currentQuery, routeParams, matchRoute, Route, Link, Switch, Outlet, beforeEnter, removeGuard, createRouter, setServerPath, createSSRMiddleware, renderWithPath, prefetchRoute, registerRouteChunk, injectModulepreloads, useViewTransition } from "./router.js";
export { filePathToRoutePattern, routeScore, sortRoutes, selectRoute, buildRouteTable, createPagesRouter } from "./pages-router.js";
export { signal, computed, effect, batch, mount, h, memo, reactive, createContext, useContext, useId, _pushContext, _popContext, _withComponent, beforeMount, onMount, onCleanup, onUpdate, createRef, useRef, getAIAuditLog, clearAIAuditLog, onAIAction, _aiAuditRecord, _setAIActionContext, _aiCall, _protectedSignal, ClarityAIForbiddenError, _aiThrowForbidden, ErrorBoundary, onActivity, startTransition, transitionPending, transitionSlice, deferred, tracePerformance, createPortal, Suspense } from "./runtime.js";
export { createAuditStream, serializeAuditEntry, attachAuditStreamToServer, connectAuditStream } from "./ai-stream.js";
export { renderToString, renderToStringAsync, renderToDocument, renderToStream, escapeHTML, escapeAttr, SSRElement } from "./ssr.js";
export { hydrateRoot, isHydrated, getSSRData, diffDOM } from "./hydrate.js";
export { useServerData, renderWithServerData, renderToDocumentWithData } from "./server-data.js";
export { createGameLoop, useRaf, frame, clock } from "./game-loop.js";
export { reducedMotion, prefersReducedMotion, setReducedMotion } from "./motion.js";
export { createQuery, useFetch, createMutation, invalidateQuery, prefetchQuery, clearQueryCache, getCacheEntry } from "./async-state.js";
export { Transition, TransitionGroup, useTransition, injectTransitionStyles, viewTransition, ViewTransition } from "./transitions.js";
export { extractStyles, scopeCSS, injectScopeAttr, collectStyles, hashId, cssModules } from "./scoped-css.js";
export { createStore, getStoreRegistry, resetAllStores, disposeAllStores } from "./store.js";
export { createHead, getHead, useHead, renderHead, _setHeadLifecycleHook } from "./head.js";
export { ClarityImage, setImageLoader, createImageMiddleware, optimizeImages } from "./image.js";
export { GoogleFont, LocalFont, SystemFonts, renderFontHead, resetFontRegistry, getRegisteredFonts, downloadGoogleFonts, optimizeFonts, applyFontDisplay } from "./font.js";
export { createIsland, hydrateIslands, defineServerComponent, isServerComponent, renderPageWithIslands } from "./islands.js";
export { defineLayout, getLayout, resetLayoutRegistry, definePageMeta, buildLayoutChain, wrapWithLayouts, renderWithLayouts, scanAndRegisterLayouts, initLayoutRouter, BlankLayout, HTMLShellLayout } from "./layout.js";
export { formatCode, formatFile, lintCode, lintFile, processDirectory, formatLintReport, loadConfig, DEFAULT_FORMAT_OPTIONS, DEFAULT_LINT_RULES } from "./linter.js";
export { registerConventions, resolveConventions, resetConventionRegistry, wrapWithConventions, scanConventions, resolveNotFound, DefaultNotFound, DefaultLoading, createFileRouter, clarityConventionsPlugin, LOADING_FILE, ERROR_FILE, NOT_FOUND_FILE, LAYOUT_FILE, SPECIAL_FILES } from "./file-conventions.js";
export { init, createClarityTypeChecker, createClarityVolarPlugin, checkTemplateScope, TSCONFIG_PRESET, AMBIENT_DECLARATIONS } from "./ts-plugin.js";
export { detectEdgeRuntime, isEdgeRuntime, normalizeRequest, htmlResponse, jsonResponse, redirectResponse, streamResponse, renderEdge, createEdgeHandler, adaptFetchHandler, createEdgeCache, getGeo, getEnv, randomId, hmacSign } from "./edge.js";
export { defineServerAction, listServerActions, createActionRouter, createServerClient, useServerAction, registerServerModule, composeActionMiddleware, logActionMiddleware, createAuthMiddleware } from "./server-actions.js";
export { initDevtools, _devRecordSignalUpdate, _devRenderStart, _devRenderEnd, _devClearPerfData } from "./devtools.js";
export { initErrorOverlay, _overlayShowError, _overlayDismiss } from "./error-overlay.js";
export { createI18n, useI18n, t, getLocale, getIsRTL, isRTLLocale, RTL_LOCALES, applyDir, BiDiWrapper } from "./i18n.js";
export { sanitizeURL, sanitizeHTML, isURLAttr, URL_ATTRS, escapeHTML as escapeHTMLSafe, safeJSONForScript, createNonce, buildCSP, createCSP, createCSRFToken, validateCSRFToken, timingSafeEqual, csrfField, withCSRFProtection, getSecurityAuditLog, clearSecurityAuditLog, onSecurityEvent, setSecurityAuditCap, _recordSecurityEvent } from "./security.js";
