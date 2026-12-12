/**
 * Clarity.js Code Generator
 *
 * Transforms a Clarity AST into vanilla JavaScript that uses the Clarity runtime.
 * Output is clean, readable, and debuggable — not minified soup.
 * Every generated component is traceable to the original .clarity source.
 *
 * Expressions are standard ESTree nodes (parsed by acorn); they are rewritten
 * by the scope-aware transform in ./js-transform.js:
 *   state/computed/ref/store → signal reads (.get()) and writes (.set())
 *   props                    → _read(p) (a prop may be a signal, a computed or a plain value)
 *   locals                   → untouched
 *
 * Control flow (<when>, <list>, <Route>, <catch>, <Provider>, <portal>,
 * <Component is>) compiles to runtime helpers that own their children through
 * reactive owner scopes, so every effect created inside a branch/row is
 * disposed when the branch/row goes away.
 */

import { processSourceMarkers } from './sourcemap.js';
import { Scope, compileExpr, compileStatements, printJS, patternNames, freeIdentifiers } from './js-transform.js';
import { VERSION } from './version.js';
import { scopeStylesheet, hashId } from './scoped-css.js';
import { nameParts } from './part-names.js';

// ─── CodegenError ─────────────────────────────────────────────────────────────
export class CodegenError extends Error {
  constructor(message, node) {
    const line = node?.loc?.line ?? node?.loc?.start?.line ?? '?';
    const col  = node?.loc?.col ?? (node?.loc?.start ? node.loc.start.column + 1 : '?');
    super(
      `[Clarity Codegen] ${message}\n` +
      `  → Node: ${node?.type ?? 'unknown'} at ${line}:${col}\n` +
      `  LLM-hint: Check the construct at this position.`
    );
    this.name = 'CodegenError';
    this.node = node;
    this.line = line;
    this.col = col;
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg';

// Elements that only exist in SVG — created in the SVG namespace even when they
// are the root of a component rendered inside an <svg> elsewhere.
const SVG_ONLY_TAGS = new Set([
  'svg', 'g', 'path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect', 'text', 'tspan',
  'textPath', 'defs', 'symbol', 'use', 'marker', 'mask', 'pattern', 'clipPath', 'linearGradient',
  'radialGradient', 'stop', 'filter', 'feBlend', 'feColorMatrix', 'feComponentTransfer', 'feComposite',
  'feConvolveMatrix', 'feDiffuseLighting', 'feDisplacementMap', 'feDropShadow', 'feFlood', 'feGaussianBlur',
  'feImage', 'feMerge', 'feMergeNode', 'feMorphology', 'feOffset', 'feSpecularLighting', 'feTile',
  'feTurbulence', 'feFuncA', 'feFuncB', 'feFuncG', 'feFuncR', 'fePointLight', 'feSpotLight',
  'feDistantLight', 'animate', 'animateMotion', 'animateTransform', 'set', 'mpath', 'desc',
  'foreignObject', 'switch', 'view', 'metadata',
]);

// DOM properties that must be set as properties (not attributes) to reflect
// the live state of form controls.
const PROP_ATTRS = new Set(['value', 'checked', 'selected', 'indeterminate', 'muted']);

const URL_ATTRS = new Set([
  'href', 'src', 'action', 'formaction', 'poster', 'background',
  'cite', 'longdesc', 'usemap', 'xlink:href', 'ping',
]);
const DANGEROUS_URL = /^(javascript|vbscript|data):/i;
const SAFE_DATA_IMG = /^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;

// ─── Code Generator ───────────────────────────────────────────────────────────
export class CodeGenerator {
  constructor(options = {}) {
    // (written into the module as it is: a Windows path handed over with its own `\\` would be read as escapes)
    this.runtimePath    = String(options.runtimePath ?? './clarity-runtime.js').replace(/\\/g, '/');
    this.routerPath     = options.routerPath  ?? './clarity-router.js';
    this.sourceMap      = options.sourceMap   ?? false;
    this.sourceFile     = options.sourceFile  ?? options.filename ?? '<anonymous>';
    this.outputFile     = options.outputFile  ?? '<output>';
    this.sourceContent  = options.sourceContent ?? '';
    this.options        = options;
    this._indent        = 0;
    this._usedRuntime   = new Set();
    this._usedRouter    = new Set(); // router symbols used in this file
  }

  generate(ast) {
    this._usedRuntime = new Set(['signal', 'effect', 'computed', 'mount', 'batch', 'untrack', '_component']);
    this._usedRouter  = new Set();

    // Store names are signals visible to every component in the file.
    const storeDecls = ast.stores ?? [];
    this._storeNames = storeDecls.map(s => s.name);

    // Imported bindings are plain locals (never rewritten).
    this._importNames = (ast.imports ?? []).flatMap(i => i.names ?? []);
    // <Link> is the router link unless this file defines/imports its own Link.
    this._userLink = ast.components.some(c => c.name === 'Link') ||
      (ast.imports ?? []).some(i => (i.names ?? []).includes('Link') && !/router/.test(String(i.source)));

    // Module-level scope: stores are signals.
    this._moduleScope = new Scope(null, [
      ...this._importNames.map(n => [n, 'local']),
      ...this._storeNames.map(n => [n, 'signal']),
    ]);

    // Server components (1.14): a file that has one holds only server components. For the browser
    // ('client') the file becomes a small module that says where they are; elsewhere ('server', the
    // default) each becomes a loader that may wait, and a view drawn from what it loaded.
    this._serverFile = null;
    const serverComps = ast.components.filter(c => c.server);
    if (serverComps.length) {
      const other = ast.components.find(c => !c.server);
      if (other) throw new CodegenError(`\`${other.name}\` is in a file with a server component. A file with a \`server component\` holds only server components (its code never reaches the browser): move \`${other.name}\` to a file of its own and import it — imported components come alive in the browser as islands.`, other);
      if (storeDecls.length) throw new CodegenError('A file with a `server component` has no `store`: a store lives in the browser. Put it in a file of its own.', storeDecls[0]);
      const file = this.options.scopeKey ?? (this.sourceFile && this.sourceFile !== '<anonymous>' ? this.sourceFile : '');
      this._serverFile = { id: hashId(file || 'anonymous') + '-' + hashId((file || 'anonymous') + '#'), names: new Set(serverComps.map(c => c.name)), islands: new Map(), imports: ast.imports ?? [] };
      for (const c of serverComps) this._checkServerComponent(c);
      if ((this.options.serverComponents ?? 'server') === 'client') return this._genServerStubs(ast);
      this._usedRuntime.delete('mount');
    }

    // Process all components — only the last one gets `export default`
    const lastIdx = ast.components.length - 1;
    const componentCode = ast.components.map((c, i) => this._genComponent(c, i === lastIdx)).join('\n\n');

    // Store declarations — emitted as exported signals before components
    const storeCode = storeDecls.length > 0
      ? storeDecls.map(s => `export const ${s.name} = signal(${this._expr(s.init, this._moduleScope).code});`).join('\n')
      : null;

    let runtimeImports = `import { ${[...this._usedRuntime].join(', ')} } from '${this.runtimePath}';`;
    if (this._serverFile) runtimeImports += `\nimport { _serverComponent, _island } from '${this._serverComponentsPath()}';`;

    // Router imports — internal names are aliased to avoid clashing with user code.
    const routerAlias = {
      navigate:        '_clarityNavigate',
      navigateReplace: '_clarityNavReplace',
      currentPath:     '_clarityCurrentPath',
      routeParams:     '_clarityRouteParams',
      matchRoute:      '_clarityMatchRoute',
      Switch:          '_claritySwitch',
      Outlet:          '_clarityOutlet',
      beforeEnter:     '_clarityBeforeEnter',
      Link:            '_clarityLink',
    };
    let routerImports = '';
    if (this._usedRouter.size > 0) {
      const needed = [...this._usedRouter].map(alias => {
        const original = Object.entries(routerAlias).find(([, v]) => v === alias)?.[0] ?? alias;
        return `${original} as ${alias}`;
      });
      routerImports = `import { ${needed.join(', ')} } from '${this.routerPath}';`;
    }

    const userImports = (ast.imports ?? []).map(i => this._genImport(i)).join('\n');

    const parts = [
      `// Generated by Clarity.js compiler v${VERSION}`,
      `// DO NOT EDIT — edit the .clarity source file instead`,
      ``,
      runtimeImports,
      routerImports || null,
      userImports || null,
      ``,
      storeCode || null,
      storeCode ? `` : null,
      componentCode,
    ].filter(p => p !== null);

    const annotatedCode = parts.join('\n');

    if (this.sourceMap) {
      return processSourceMarkers(annotatedCode, {
        filename:      this.outputFile,
        sourceFile:    this.sourceFile,
        sourceContent: this.sourceContent,
        inline:        true,
      });
    }

    const cleanCode = annotatedCode.replace(/^[ \t]*\/\/@ SM:\d+[ \t]*\r?\n?/gm, '');
    return { code: cleanCode, map: null };
  }

  // ── Import ──
  _genImport(node) {
    if (node.estree) return printJS(node.estree);
    return `import { ${node.names.join(', ')} } from '${node.source}';`;
  }

  // ── Expression helpers ──
  _expr(node, scope, opts) {
    const r = compileExpr(node, scope, opts);
    for (const u of r.used) this._usedRuntime.add(u);
    return r;
  }

  _stmts(stmts, scope) {
    const r = compileStatements(stmts, scope);
    for (const u of r.used) this._usedRuntime.add(u);
    return r;
  }

  // ── Component ──
  _genComponent(comp, isLast = true) {
    const compParamNames = comp.params.map(p => p.name);
    const restParam = comp.params.find(p => p.rest)?.name ?? null;      // `...rest`: a plain object, not a prop

    const styleBlocks     = comp.body.filter(n => n.type === 'StyleBlock');
    const hasScopedCSS    = styleBlocks.length > 0;
    const scopeClass      = this._scopeClass(comp.name);

    const stateDecls      = comp.body.filter(n => n.type === 'StateDecl');
    const asyncStateDecls = comp.body.filter(n => n.type === 'AsyncStateDecl');
    const refDecls        = comp.body.filter(n => n.type === 'RefDecl');
    const computedDecls   = comp.body.filter(n => n.type === 'ComputedDecl');
    const effectDecls     = comp.body.filter(n => n.type === 'EffectDecl');
    const jsDecls         = comp.body.filter(n => n.type === 'JSDecl');
    const renderBlock     = comp.body.find(n => n.type === 'RenderBlock');
    const serverBlock     = comp.body.find(n => n.type === 'ServerBlock');
    const serverVarNames  = new Set(serverBlock?.data?.map(d => d.name) ?? []);
    const aiDecls         = comp.body.filter(n => n.type === 'AIDecl');
    const beforeMountBlocks = comp.body.filter(n => n.type === 'BeforeMountBlock');
    const onMountBlocks   = comp.body.filter(n => n.type === 'OnMountBlock');
    const onCleanupBlocks = comp.body.filter(n => n.type === 'OnCleanupBlock');
    const actionDecls     = comp.body.filter(n => n.type === 'ActionDecl');

    // Destructured prop list — always include 'children' so <slot /> works.
    const destructuredParams = compParamNames.filter(n => n !== restParam);
    if (!destructuredParams.includes('children')) destructuredParams.push('children');
    if (serverVarNames.size > 0) destructuredParams.push('__ssr');
    if (restParam) destructuredParams.push('...' + restParam);          // last: what is left after the names above
    const paramStr = `{ ${destructuredParams.join(', ')} } = {}`;

    // ── Component scope ──
    const asyncStateSignalNames = asyncStateDecls.flatMap(a => [a.name, `${a.name}Loading`, `${a.name}Error`]);
    const signalNames = [
      ...stateDecls.map(s => s.name),
      ...asyncStateSignalNames,
      ...refDecls.map(r => r.name),
      ...computedDecls.map(c => c.name),
      ...(this._storeNames ?? []),
    ];
    const scope = this._moduleScope.child();
    for (const p of compParamNames) scope.declare(p, p === restParam ? 'rest' : p === 'children' ? 'local' : 'prop');
    const defaulted = comp.params.filter(p => p.default && !p.rest);
    if (defaulted.length) scope.defaults = new Set(defaulted.map(p => p.name));
    if (refDecls.length) scope.elements = new Set(refDecls.map(r => r.name));        // (what holds an element: changing the element is not changing data)
    if (computedDecls.some(c => c.deferred)) scope.deferreds = new Set(computedDecls.filter(c => c.deferred).map(c => c.name));   // (`x.pending` on these)
    scope.declare('children', 'local');
    scope.declare('__ssr', 'local');
    for (const n of signalNames) scope.declare(n, 'signal');
    for (const a of actionDecls) scope.declare(a.name, 'local');
    for (const d of jsDecls) for (const n of this._declNames(d.stmt)) scope.declare(n, 'local');
    this._currentSignals = signalNames;
    this._currentParams  = compParamNames;
    this._scope = scope;

    const lines = [];
    const sm = (loc) => loc?.line ? `//@ SM:${loc.line}` : null;

    sm(comp.loc) && lines.push(sm(comp.loc));
    const isServer = !!(comp.server && this._serverFile);
    if (isServer) {
      // The loader runs first and may wait (`const posts = await db.posts()`); what it returns draws the
      // view, at once, from what was loaded — so the page is rendered in one synchronous pass.
      lines.push(`async function ${comp.name}$load(${paramStr}) {`);
      this._indent++;
      for (const d of jsDecls) {
        sm(d.loc) && lines.push(this._i(sm(d.loc)));
        for (const l of this._stmts([d.stmt], scope).lines) lines.push(this._i(l));
      }
      if (jsDecls.length) lines.push('');
      lines.push(this._i(`return () => _component(() => {`));
      this._serverRender = true;
    } else {
      lines.push(`export function ${comp.name}(${paramStr}) {`);
      this._indent++;
      lines.push(this._i(`return _component(() => {`));
      this._serverRender = false;
    }
    this._indent++;

    // Parameter defaults: made when a read finds nothing was handed over (so one may use an earlier parameter)
    if (defaulted.length) {
      for (const p of defaulted) lines.push(this._i(`const _d_${p.name} = () => (${this._expr(p.default, scope).code});`));
      lines.push('');
    }

    // Scoped CSS — injected once per component type
    if (hasScopedCSS) {
      const rawCSS    = styleBlocks.map(s => s.css).join('\n');
      const scopedCSS = this._scopeCSS(rawCSS, `.${scopeClass}`);
      const styleId   = `clarity-scope-${scopeClass.slice(3)}`;
      // (a constructed style sheet, or a <style> with the page's nonce: a strict CSP lets it through)
      lines.push(this._i(`// Scoped CSS — injected once per component type`));
      lines.push(this._i(`_css('${styleId}', ${JSON.stringify(scopedCSS)});`));
      this._usedRuntime.add('_css');
      lines.push('');
    }

    if (aiDecls.length > 0) {
      lines.push(this._i(`// AI Contract`));
      for (const ai of aiDecls) lines.push(this._i(`// ai:${ai.capability} = [${ai.targets.join(', ')}]`));
      lines.push('');
    }

    const forbNames = new Set(aiDecls.filter(a => a.capability === 'forbidden').flatMap(a => a.targets));
    // Taint: forbidden state + every computed derived (transitively) from it.
    const tainted = this._taintedNames(comp, forbNames, signalNames);
    this._validateAIDecls(comp, aiDecls, forbNames, tainted, scope);
    this._tainted = tainted;

    // Declarations in source order (state / async state / ref / computed / JS)
    const declOrder = isServer ? [] : comp.body.filter(n => ['StateDecl', 'AsyncStateDecl', 'RefDecl', 'ComputedDecl', 'JSDecl'].includes(n.type));
    if (declOrder.length) lines.push(this._i(`// State`));
    for (const d of declOrder) {
      sm(d.loc) && lines.push(this._i(sm(d.loc)));
      if (d.type === 'StateDecl') {
        // Initialisers read props/signals by value (untracked: component setup
        // never subscribes) — `state c = initialProp` stores the value, not the signal.
        const defaultExpr = this._expr(d.init, scope).code;
        const initExpr = serverVarNames.has(d.name)
          ? `(__ssr !== undefined && __ssr.${d.name} !== undefined) ? __ssr.${d.name} : ${defaultExpr}`
          : defaultExpr;
        if (forbNames.has(d.name)) {
          lines.push(this._i(`const ${d.name} = _protectedSignal(signal(${initExpr}), '${comp.name}', '${d.name}');`));
          this._usedRuntime.add('_protectedSignal');
        } else {
          lines.push(this._i(`const ${d.name} = signal(${initExpr});`));
        }
      } else if (d.type === 'AsyncStateDecl') {
        lines.push(this._i(`const ${d.name} = signal(${this._expr(d.init, scope).code});`));
        lines.push(this._i(`const ${d.name}Loading = signal(true);`));
        lines.push(this._i(`const ${d.name}Error = signal("");`));
      } else if (d.type === 'RefDecl') {
        lines.push(this._i(`const ${d.name} = signal(null);`));
      } else if (d.type === 'ComputedDecl') {
        if (d.deferred) this._usedRuntime.add('_deferred');
        const c = `${d.deferred ? '_deferred' : 'computed'}(() => ${this._expr(d.expr, scope).code})`;
        if (tainted.has(d.name)) {
          // Derived from ai:forbidden state — guarded like the source itself.
          lines.push(this._i(`const ${d.name} = _protectedSignal(${c}, '${comp.name}', '${d.name}');`));
          this._usedRuntime.add('_protectedSignal');
        } else {
          lines.push(this._i(`const ${d.name} = ${c};`));
        }
      } else if (d.type === 'JSDecl') {
        for (const l of this._stmts([d.stmt], scope).lines) lines.push(this._i(l));
      }
    }
    if (declOrder.length) lines.push('');

    // Actions — plain functions closing over the component's signals.
    if (actionDecls.length > 0) {
      lines.push(this._i(`// Actions`));
      for (const a of actionDecls) {
        sm(a.loc) && lines.push(this._i(sm(a.loc)));
        for (const l of this._genAction(a, scope)) lines.push(this._i(l));
      }
      // Agent variants: same bodies, but every access to ai:forbidden (or
      // derived) state throws — statically, so async continuations stay
      // guarded after the agent call frame has returned.
      if (tainted.size > 0) {
        const aiScope = scope.child([
          ...[...tainted].map(n => [n, 'forbidden']),
          ...actionDecls.map(a => [a.name, `alias:${a.name}$ai`]),
        ]);
        for (const a of actionDecls) {
          for (const l of this._genAction({ ...a, name: `${a.name}$ai` }, aiScope, comp.name)) lines.push(this._i(l));
        }
      }
      lines.push('');
    }

    if (renderBlock) {
      lines.push(this._i(`// Render`));
      const ctx = {
        scope, counter: { n: 0 }, svg: false,
        rootScopeClass: hasScopedCSS ? scopeClass : null,
        // <style scoped> (Vite/Rollup/webpack plugins): root gets data-c-<id>
        rootScopeAttr: this.options.scopeId ? `data-c-${this.options.scopeId}` : null,
      };
      // an export build: every element carries its part name (data-part), for the tools that carry the page elsewhere
      if (this.options.partNames) nameParts(renderBlock.root);
      const [renderLines, rootVar] = this._genJSX(renderBlock.root, ctx, true);
      lines.push(...renderLines.map(l => this._i(l)));
      lines.push('');

      // Effects run after the DOM is built so refs are populated on first run.
      if (effectDecls.length > 0) {
        lines.push(this._i(`// Effects`));
        for (const eff of effectDecls) {
          sm(eff.loc) && lines.push(this._i(sm(eff.loc)));
          for (const l of this._genEffect(eff, scope)) lines.push(this._i(l));
        }
        lines.push('');
      }

      // Lifecycle — registered on the component's owner scope. onMount runs
      // once the component (including <when>/<list> content) is in the document;
      // a function returned from onMount is called on cleanup.
      for (const block of onMountBlocks) {
        lines.push(this._i(`// onMount — runs after the component is inserted into the document`));
        const r = this._stmts(block.body.body, scope);
        lines.push(this._i(`_onMount(${r.hasAwait ? 'async ' : ''}() => {`));
        lines.push(...r.lines.map(l => this._i('  ' + l)));
        lines.push(this._i(`});`));
        this._usedRuntime.add('_onMount');
      }
      for (const block of onCleanupBlocks) {
        lines.push(this._i(`// onCleanup — runs on unmount (effects are disposed automatically)`));
        const r = this._stmts(block.body.body, scope);
        lines.push(this._i(`_onDispose(${r.hasAwait ? 'async ' : ''}() => {`));
        lines.push(...r.lines.map(l => this._i('  ' + l)));
        lines.push(this._i(`});`));
        this._usedRuntime.add('_onDispose');
      }
      if (onMountBlocks.length || onCleanupBlocks.length) lines.push('');

      if (aiDecls.length > 0 || actionDecls.length > 0) {
        lines.push(...this._genAIBridge(comp, rootVar, aiDecls, actionDecls, forbNames).map(l => this._i(l)));
        lines.push('');
      }

      // beforeMount — after render, before the node is returned / inserted.
      for (const block of beforeMountBlocks) {
        lines.push(this._i(`// beforeMount — runs after render, before DOM insertion`));
        const r = this._stmts(block.body.body, scope);
        lines.push(this._i(`{`));
        lines.push(...r.lines.map(l => this._i('  ' + l)));
        lines.push(this._i(`}`));
      }

      // Development (hot reload): this instance's state, so an edited component can start from it.
      if (this.options.hmr && stateDecls.length) lines.push(this._i(`${rootVar}.__clarity_state__ = { component: '${comp.name}', state: { ${stateDecls.map(s => s.name).join(', ')} } };`));

      lines.push(this._i(`return ${rootVar};`));
    } else {
      if (effectDecls.length > 0) {
        for (const eff of effectDecls) for (const l of this._genEffect(eff, scope)) lines.push(this._i(l));
      }
      lines.push(this._i(`return document.createComment('${comp.name}: no render block');`));
    }

    this._indent--;
    lines.push(this._i(`}, '${comp.name}');`));
    this._indent--;
    lines.push(`}`);
    if (isServer) lines.push(`export const ${comp.name} = _serverComponent(${JSON.stringify(comp.name)}, ${JSON.stringify(this._serverFile.id)}, ${comp.name}$load);`);
    this._serverRender = false;
    lines.push('');

    // __clarity_server__ — async data loader called by renderToStringAsync (SSR).
    if (serverBlock && serverBlock.data && serverBlock.data.length > 0) {
      const serverScope = this._moduleScope.child(compParamNames.map(n => [n, 'local']));
      lines.push(`${comp.name}.__clarity_server__ = async function(_props = {}, _ctx = {}) {`);
      this._indent++;
      if (compParamNames.length > 0) lines.push(this._i(`const { ${compParamNames.map(n => (n === restParam ? '...' + n : n)).join(', ')} } = _props;`));
      for (const d of serverBlock.data) {
        lines.push(this._i(`const ${d.name} = ${this._expr(d.init, serverScope).code};`));
        serverScope.declare(d.name, 'local');
      }
      lines.push(this._i(`return { ${serverBlock.data.map(d => d.name).join(', ')} };`));
      this._indent--;
      lines.push(`};`);
      lines.push('');
    }

    if (isLast) lines.push(`export default ${comp.name};`);

    return lines.join('\n');
  }

  // ── Server components (1.14) ──
  /** What a server component may hold: code that runs once on the server (and may wait), a render and styles. */
  _checkServerComponent(comp) {
    const ALLOWED = new Set(['JSDecl', 'RenderBlock', 'StyleBlock']);
    const WHAT = { StateDecl: '`state`', AsyncStateDecl: '`async state`', RefDecl: '`ref`', ComputedDecl: '`computed`', EffectDecl: '`effect`', OnMountBlock: '`onMount`', OnCleanupBlock: '`onCleanup`', BeforeMountBlock: '`beforeMount`', ActionDecl: 'an `action`', AIDecl: 'an `ai:` contract', ServerBlock: 'a `server { }` block' };
    for (const n of comp.body) {
      if (ALLOWED.has(n.type)) continue;
      const what = WHAT[n.type] ?? n.type;
      throw new CodegenError(
        `Server component \`${comp.name}\` has ${what}. A server component runs once, on the server, and sends the browser HTML and no code: ` +
        (n.type === 'ServerBlock' ? 'its own code already runs on the server — write `const x = await …` in it directly.' : `nothing in it changes after it is drawn. Put what changes in a component of its own and use it here: it comes alive in the browser as an island.`), n);
    }
    if (comp.params.some(p => p.rest)) throw new CodegenError(`Server component \`${comp.name}\` takes \`...${comp.params.find(p => p.rest).name}\`: name the props it takes — they are what the browser asks for when it needs this component again.`, comp);
  }

  /** A component used inside a server component's view that becomes an island: one that is imported. */
  _islandOf(tag) {
    const sf = this._serverFile;
    if (!sf || sf.names.has(tag)) return null;
    const head = tag.split('.')[0];
    for (const imp of sf.imports) {
      for (const sp of imp.specifiers ?? []) {
        if (sp.local !== head) continue;
        const rest = tag.split('.').slice(1);
        if (sp.kind === 'namespace' && !rest.length) return null;
        const path = [sp.kind === 'default' ? 'default' : sp.kind === 'named' ? sp.imported : null, ...rest].filter(Boolean);
        const pick = 'm' + path.map(k => `[${JSON.stringify(k)}]`).join('');
        sf.islands.set(tag, `() => import(${JSON.stringify(String(imp.source))}).then((m) => ${pick})`);
        return tag;
      }
    }
    return null;
  }

  _serverComponentsPath() {
    if (this.options.serverComponentsPath) return String(this.options.serverComponentsPath).replace(/\\/g, '/');
    const r = String(this.runtimePath);
    return /runtime(\.js)?$/.test(r) ? r.replace(/runtime(\.js)?$/, 'server-components$1') : r.replace(/\/?$/, '/server-components');
  }

  /** The browser's module for a file of server components: where each is, the islands it may need, its styles. */
  _genServerStubs(ast) {
    const sf = this._serverFile;
    // The islands are the imported components the views use: found by generating the server's code.
    const probe = new CodeGenerator({ ...this.options, serverComponents: 'server', sourceMap: false });
    probe.generate(ast);
    const islands = probe._serverFile.islands;
    const STYLE_FILE = /\.(css|scss|sass|less|styl|pcss)(\?|$)/;
    const styleImports = (ast.imports ?? []).filter(i => !(i.names ?? []).length && !(i.specifiers ?? []).length && STYLE_FILE.test(String(i.source))).map(i => `import ${JSON.stringify(String(i.source))};`);
    const out = [
      `// Generated by Clarity.js compiler v${VERSION}`,
      `// DO NOT EDIT — edit the .clarity source file instead`,
      `// Server components: their code runs on the server. The browser gets their HTML, and this module.`,
      ``,
      `import { _serverStub, _islands } from '${this._serverComponentsPath()}';`,
      ...styleImports,
      ``,
    ];
    if (islands.size) {
      out.push(`_islands(${JSON.stringify(sf.id)}, {`);
      for (const [name, loader] of islands) out.push(`  ${JSON.stringify(name)}: ${loader},`);
      out.push(`});`, ``);
    }
    for (const comp of ast.components) {
      const styleBlocks = comp.body.filter(n => n.type === 'StyleBlock');
      if (styleBlocks.length) {
        const scopeClass = this._scopeClass(comp.name);
        const css = this._scopeCSS(styleBlocks.map(b => b.css).join('\n'), `.${scopeClass}`);
        const styleId = `clarity-scope-${scopeClass.slice(3)}`;
        out.push(`_css('${styleId}', ${JSON.stringify(css)});`);
        if (!out.some(l => l.startsWith('import { _css }'))) out.splice(out.indexOf(``, 4), 0, `import { _css } from '${this.runtimePath}';`);
      }
      out.push(`export const ${comp.name} = _serverStub(${JSON.stringify(comp.name)}, ${JSON.stringify(sf.id)});`);
    }
    out.push(`export default ${ast.components[ast.components.length - 1].name};`, ``);
    return { code: out.join('\n'), map: null };
  }

  _declNames(stmt) {
    if (!stmt) return [];
    if (stmt.type === 'VariableDeclaration') return stmt.declarations.flatMap(d => patternNames(d.id));
    if ((stmt.type === 'FunctionDeclaration' || stmt.type === 'ClassDeclaration') && stmt.id) return [stmt.id.name];
    return [];
  }

  _scopeClass(name) {
    // Hash the source path in, so two files with a same-named component never
    // share (and leak) scoped styles. The bundlers pass scopeKey, the path from the
    // project's root, so a build does not depend on where the project sits on a disk.
    const file = this.options.scopeKey ?? (this.sourceFile && this.sourceFile !== '<anonymous>' ? this.sourceFile : '');
    return file ? `_c-${name}-${hashId(file)}` : `_c-${name}`;
  }

  /** Forbidden base names + computeds that (transitively) read them. */
  _taintedNames(comp, forbNames, signalNames) {
    const tainted = new Set([...forbNames].map(t => t.split('.')[0]).filter(n => signalNames.includes(n)));
    const computeds = comp.body.filter(n => n.type === 'ComputedDecl');
    let changed = true;
    while (changed) {
      changed = false;
      for (const c of computeds) {
        if (tainted.has(c.name)) continue;
        const refs = freeIdentifiers(c.expr).map(i => i.name);
        if (refs.some(r => tainted.has(r))) { tainted.add(c.name); changed = true; }
      }
    }
    return tainted;
  }

  /** Compile-time checks for the AI contract. */
  _validateAIDecls(comp, aiDecls, forbNames, tainted, scope) {
    // ai:actionable must name something callable: an action, a callback prop, an
    // imported or local function. A missing name used to compile and only fail when an agent called it.
    for (const a of aiDecls.filter(d => d.capability === 'actionable')) {
      for (const t of a.targets) {
        const kind = scope?.lookup(t);
        if (kind === undefined) {
          throw new CodegenError(`${comp.name}: ai:actionable '${t}' is not defined — declare \`action ${t}(…) { … }\` or remove it from the list.`, a);
        }
        if (kind === 'signal') {
          throw new CodegenError(`${comp.name}: ai:actionable '${t}' is state, not an action — list it under ai:readable, or wrap the change in an action.`, a);
        }
      }
    }
    const readable = aiDecls.filter(a => a.capability === 'readable').flatMap(a => a.targets.map(t => ({ t, a })));
    const forbidden = [...forbNames];
    for (const { t, a } of readable) {
      const base = t.split('.')[0];
      for (const f of forbidden) {
        if (t === f || t.startsWith(f + '.') || f.startsWith(t + '.')) {
          throw new CodegenError(
            `${comp.name}: '${t}' is declared ai:readable but ` +
            (t === f ? 'also ai:forbidden' : f.startsWith(t + '.') ? `exposes ai:forbidden '${f}'` : `is inside ai:forbidden '${f}'`) +
            ` — forbidden always wins; remove one of the declarations.`, a);
        }
      }
      if (tainted.has(base) && !forbNames.has(base)) {
        throw new CodegenError(`${comp.name}: ai:readable '${t}' is derived from ai:forbidden state — it would leak the secret.`, a);
      }
    }
    for (const a of aiDecls) {
      if (!['readable', 'actionable', 'forbidden'].includes(a.capability)) {
        throw new CodegenError(`${comp.name}: unknown AI capability 'ai:${a.capability}' (use readable, actionable or forbidden)`, a);
      }
    }
  }

  _genAction(a, scope, aiComponent) {
    const fnNode = {
      type: 'FunctionDeclaration',
      id: { type: 'Identifier', name: a.name },
      params: a.paramNodes ?? a.params.map(p => ({ type: 'Identifier', name: p })),
      body: a.body,
      async: !!a.async,
      generator: false,
    };
    // Await at the top level of the body makes the action async.
    const probe = compileStatements(a.body.body, scope.child((a.paramNodes ?? []).flatMap(p => patternNames(p)).map(n => [n, 'local'])));
    if (probe.hasAwait) fnNode.async = true;
    const r = compileStatements([fnNode], scope, { component: aiComponent });
    for (const u of r.used) this._usedRuntime.add(u);
    return r.lines;
  }

  // ── Effect ──
  _genEffect(eff, scope) {
    const lines = [];
    const body = this._stmts(eff.body.body, scope);
    const bodyFn = `${body.hasAwait ? 'async ' : ''}() => {`;
    if (eff.auto) {
      // effect { … } — auto-tracks every signal read in the body
      lines.push(`effect(${bodyFn}`);
      lines.push(...body.lines.map(l => '  ' + l));
      lines.push(`});`);
      return lines;
    }
    // effect on (a, b) { … } — re-runs only when a listed dependency changes;
    // reads inside the body are untracked (no accidental extra deps / loops).
    lines.push(`effect(() => {`);
    for (const dep of eff.deps) {
      const kind = scope.lookup(dep);
      if (kind === 'signal') lines.push(`  ${dep}.get();`);
      else {
        lines.push(`  _read(${dep});`);
        this._usedRuntime.add('_read');
      }
    }
    lines.push(`  return untrack(${bodyFn}`);
    lines.push(...body.lines.map(l => '    ' + l));
    lines.push(`  });`);
    lines.push(`});`);
    return lines;
  }

  // ── AI bridge ──
  _genAIBridge(comp, rootVar, aiDecls, actionDecls, forbNames) {
    const lines = [];
    const name = comp.name;
    lines.push(`// AI Runtime Bridge`);
    lines.push(`${rootVar}.__clarity_ai__ = {`);
    lines.push(`  component: '${name}',`);

    const readTargets = [...new Set(aiDecls.filter(a => a.capability === 'readable').flatMap(a => a.targets))];
    if (readTargets.length) {
      const entries = readTargets.map(t => {
        const base = t.split('.')[0];
        const val = this._aiReadExpr(t);
        void base;
        return `'${t}': () => { const _v = _aiCopy(${val}); _aiAuditRecord({ type: 'read', component: '${name}', field: '${t}', value: _v }); return _v; }`;
      });
      lines.push(`  readable: { ${entries.join(', ')} },`);
      const snapFields = readTargets.map(t => `'${t}': _aiCopy(${this._aiReadExpr(t)})`).join(', ');
      lines.push(`  snapshot: () => { const _s = { ${snapFields} }; _aiAuditRecord({ type: 'snapshot', component: '${name}', value: _s }); return _s; },`);
      this._usedRuntime.add('_aiAuditRecord');
      this._usedRuntime.add('_aiCopy');
    } else {
      lines.push(`  readable: {},`);
      lines.push(`  snapshot: () => ({}),`);
    }

    lines.push(`  read(name) { if (Object.prototype.hasOwnProperty.call(this.readable, name)) return this.readable[name](); _aiThrowForbidden('${name}', name, 'read'); },`);
    this._usedRuntime.add('_aiThrowForbidden');

    const explicitActionNames = actionDecls.map(a => a.name);
    const hasAiVariants = (this._tainted?.size ?? 0) > 0;
    const declaredActionNames = aiDecls.filter(a => a.capability === 'actionable').flatMap(a => a.targets);
    // 0.13: ai:actionable is the whole list of what an agent may call. An `action` that is
    // not on it belongs to the page: people reach it through the page, agents do not.
    const callable = [...new Set(declaredActionNames)];
    const unlisted = explicitActionNames.filter(n => !callable.includes(n));
    const refuseUnlisted = unlisted.length
      ? `    if (${JSON.stringify(unlisted)}.includes(name)) _aiUnlisted('${name}', name);`
      : null;
    if (refuseUnlisted) this._usedRuntime.add('_aiUnlisted');

    if (callable.length > 0) {
      const entries = callable.map(t => {
        const target = hasAiVariants && explicitActionNames.includes(t) ? `${t}$ai` : t;
        return `'${t}': (...args) => { ` +
          `_aiAuditRecord({ type: 'act', component: '${name}', action: '${t}', args }); ` +
          `return _aiCall(() => ${target}(...args)); }`;
      }).join(', ');
      lines.push(`  actionable: { ${entries} },`);
      lines.push(`  act(name, ...args) {`);
      lines.push(`    if (Object.prototype.hasOwnProperty.call(this.actionable, name)) return this.actionable[name](...args);`);
      if (refuseUnlisted) lines.push(refuseUnlisted);
      lines.push(`    _aiAuditRecord({ type: 'unknown_action', component: '${name}', action: name });`);
      lines.push(`    throw new Error('[Clarity AI] Unknown action \\'' + name + '\\' on ${name}. Declared: ${callable.join(', ')}');`);
      lines.push(`  },`);
      this._usedRuntime.add('_aiAuditRecord');
      this._usedRuntime.add('_aiCall');
    } else {
      lines.push(`  actionable: {},`);
      lines.push(`  act(name) {`);
      if (refuseUnlisted) lines.push(refuseUnlisted);
      lines.push(`    _aiAuditRecord({ type: 'unknown_action', component: '${name}', action: name }); throw new Error('[Clarity AI] No actions declared on ${name}');`);
      lines.push(`  },`);
      this._usedRuntime.add('_aiAuditRecord');
    }

    // 0.15: what each action takes, by name, so an agent (or the MCP server) can say how to call it
    const taken = callable.map((t) => { const d = actionDecls.find((a) => a.name === t); return d ? `'${t}': ${JSON.stringify(d.params)}` : null; }).filter(Boolean);
    lines.push(`  params: { ${taken.join(', ')} },`);
    // 1.11: a comment written just above an action is what it does, in words, for an agent (WebMCP, clarity mcp)
    const docs = callable.map((t) => { const d = actionDecls.find((a) => a.name === t); const text = d && this._commentAbove(d.loc); return text ? `'${t}': ${JSON.stringify(text)}` : null; }).filter(Boolean);
    if (docs.length) lines.push(`  docs: { ${docs.join(', ')} },`);
    lines.push(`  batch(fn) { return fn(this); },`);
    const forbList = [...new Set([...forbNames, ...(this._tainted ?? [])])];
    lines.push(`  forbidden: [${forbList.map(t => `'${t}'`).join(', ')}],`);
    lines.push(`};`);
    return lines;
  }

  /** The comment lines (// … or a block) just above a declaration, as one text; '' when there are none. */
  _commentAbove(loc) {
    if (!loc || !this.sourceContent) return '';
    const lines = this.sourceContent.split('\n'), out = [];
    let i = loc.line - 2;
    while (i >= 0) {
      const t = lines[i].trim();
      if (t.startsWith('//')) { out.unshift(t.replace(/^\/\/+\s?/, '')); i--; continue; }
      if (t.endsWith('*/')) {
        const block = [];
        for (; i >= 0; i--) { const u = lines[i].trim(); block.unshift(u.replace(/^\/\*+\s?|\s?\*+\/$|^\*\s?/g, '').trim()); if (u.startsWith('/*')) { i--; break; } }
        out.unshift(...block.filter(Boolean));
        continue;
      }
      break;
    }
    return out.join(' ').replace(/\s+/g, ' ').trim().slice(0, 500);
  }

  /** Read expression for an ai:readable target path (base signal + member path). */
  _aiReadExpr(target) {
    const [base, ...path] = target.split('.');
    const kind = this._scope.lookup(base);
    let code = kind === 'signal' ? `${base}.get()` : kind === 'prop' ? `_read(${base})` : base;
    if (kind === 'prop') this._usedRuntime.add('_read');
    for (const p of path) code += `?.${p}`;
    return code;
  }

  // ── JSX → DOM construction ──
  // Returns [lines, varName]. ctx = { scope, counter, svg, rootScopeClass }
  _genJSX(jsxNode, ctx, isRoot = false) {
    if (!jsxNode) return [[`const _el${ctx.counter.n++} = document.createComment('empty');`], `_el${ctx.counter.n - 1}`];

    const varName = `_el${ctx.counter.n++}`;
    const scope = ctx.scope;

    if (jsxNode.type === 'JSXText') {
      return [[`const ${varName} = document.createTextNode(${JSON.stringify(jsxNode.value)});`], varName];
    }

    if (jsxNode.type === 'JSXExpr') {
      const e = jsxNode.expr;
      if (e.type === 'Literal' && (typeof e.value === 'string' || typeof e.value === 'number')) {
        return [[`const ${varName} = document.createTextNode(${JSON.stringify(String(e.value))});`], varName];
      }
      const r = this._expr(e, scope);
      this._usedRuntime.add('_child');
      if (r.dynamic) return [[`const ${varName} = _child(() => ${r.code});`], varName];
      return [[`const ${varName} = _child(${r.code});`], varName];
    }

    if (jsxNode.type !== 'JSXElement') {
      return [[`const ${varName} = document.createComment('unknown node');`], varName];
    }

    const tag = jsxNode.tag;
    const attr = (n) => jsxNode.attrs.find(a => a.type === 'Attr' && a.name === n);

    // ── <slot /> ─────────────────────────────────────────────────────────────
    if (tag === 'slot') {
      const nameAttr  = attr('name');
      const slotName  = nameAttr?.value?.type === 'Literal' ? nameAttr.value.value : null;
      // name={ expression }: the slot whose name is worked out (read once, when this is drawn). It used to
      // fall back to the default slot without a word.
      const namedBy   = nameAttr && slotName == null && nameAttr.value ? this._expr(nameAttr.value, scope).code : null;
      const dataAttrs = jsxNode.attrs.filter(a => a.type === 'Attr' && a.name.startsWith(':') && a.name !== ':key');
      const slotRef = slotName ? `children?.[${JSON.stringify(slotName)}]` : namedBy ? `children?.[${namedBy}]` : `children?.default`;
      if (dataAttrs.length > 0) {
        const dataExpr = dataAttrs.map(a => this._expr(a.value, scope).code).join(', ');
        return [[
          `const ${varName} = document.createDocumentFragment();`,
          `if (typeof ${slotRef} === 'function') {`,
          `  [${slotRef}(${dataExpr})].flat(Infinity).forEach(_n => _n && ${varName}.appendChild(_n));`,
          `} else if (Array.isArray(${slotRef})) {`,
          `  ${slotRef}.forEach(_c => _c && ${varName}.appendChild(_c));`,
          `}`,
        ], varName];
      }
      const contentExpr = (slotName || namedBy)
        ? `(${slotRef} ?? [])`
        : `(children?.default ?? (Array.isArray(children) ? children : []))`;
      return [[
        `const ${varName} = document.createDocumentFragment();`,
        `(Array.isArray(${contentExpr}) ? ${contentExpr} : [${contentExpr}]).forEach(_c => _c && ${varName}.appendChild(_c));`,
      ], varName];
    }

    // ── <when test={…}> then <else> otherwise </else> </when> ───────────────
    if (tag === 'when') {
      const condAttr = attr('test') ?? attr('cond');
      const cond = condAttr ? this._expr(condAttr.value, scope).code : 'true';
      const elseIdx = jsxNode.children.findIndex(c => c.type === 'JSXElement' && c.tag === 'else');
      const thenChildren = elseIdx >= 0 ? jsxNode.children.slice(0, elseIdx) : jsxNode.children;
      const elseChildren = elseIdx >= 0 ? (jsxNode.children[elseIdx].children ?? []) : [];
      const lines = [`const ${varName} = _when(() => ${cond}, ${this._renderFn(thenChildren, ctx)}${elseChildren.length ? `, ${this._renderFn(elseChildren, ctx)}` : ''});`];
      this._usedRuntime.add('_when');
      return [lines, varName];
    }

    // ── <activity mode={ 'visible' | 'hidden' }> kept children </activity> (1.11) ──
    // ── <fragment ref={ group }> children </fragment>: one handle to the elements inside ──
    if (tag === 'fragment') {
      const refAttr = attr('ref');
      const ref = refAttr ? this._expr(refAttr.value, scope, { raw: true }).code : 'null';
      this._usedRuntime.add('_fragment');
      return [[`const ${varName} = _fragment(${this._renderFn(jsxNode.children, ctx)}, ${ref});`], varName];
    }

    if (tag === 'activity' || tag === 'Activity') {
      const modeAttr = attr('mode'), visibleAttr = attr('visible');
      const mode = modeAttr ? this._expr(modeAttr.value, scope).code
        : visibleAttr ? `(${this._expr(visibleAttr.value, scope).code}) ? 'visible' : 'hidden'` : `'visible'`;
      this._usedRuntime.add('_activity');
      return [[`const ${varName} = _activity(() => ${mode}, ${this._renderFn(jsxNode.children, ctx)});`], varName];
    }

    // ── <catch fallback={…}> risky children </catch> ────────────────────────
    if (tag === 'catch') {
      const fbAttr = attr('fallback');
      let fb;
      if (fbAttr) {
        const fbScope = scope.child([['err', 'local'], ['error', 'local']]);
        fb = `(err) => { const error = err; return ${this._expr(fbAttr.value, fbScope).code}; }`;
      } else {
        fb = `(err) => '[render error: ' + (err?.message ?? err) + ']'`;
      }
      this._usedRuntime.add('_catch');
      return [[`const ${varName} = _catch(${this._renderFn(jsxNode.children, ctx)}, ${fb});`], varName];
    }

    // ── <Provider ctx={Ctx} value={v}> children </Provider> ─────────────────
    if (tag === 'Provider') {
      const ctxAttr = attr('ctx') ?? attr('context');
      const valAttr = attr('value');
      const ctxExpr = ctxAttr ? this._expr(ctxAttr.value, scope, { raw: true }).code : 'undefined';
      const valExpr = valAttr ? this._expr(valAttr.value, scope, { raw: true }).code : 'undefined';
      this._usedRuntime.add('_provide');
      return [[`const ${varName} = _provide(${ctxExpr}, ${valExpr}, ${this._renderFn(jsxNode.children, ctx)});`], varName];
    }

    // ── <Outlet /> ───────────────────────────────────────────────────────────
    if (tag === 'Outlet') {
      const routesAttr   = attr('routes');
      const fallbackAttr = attr('fallback');
      if (routesAttr || fallbackAttr) {
        const routesExpr   = routesAttr   ? this._expr(routesAttr.value, scope).code   : '[]';
        const fallbackExpr = fallbackAttr ? this._expr(fallbackAttr.value, scope).code : 'null';
        this._usedRouter.add('_clarityOutlet');
        return [[`const ${varName} = _clarityOutlet({ routes: ${routesExpr}, fallback: ${fallbackExpr} });`], varName];
      }
      return [[`const ${varName} = document.createComment('clarity:outlet');`], varName];
    }

    // ── <Route path="/x/:id" exact guard={fn}> children </Route> ────────────
    if (tag === 'Route') {
      const pathAttr  = attr('path');
      const guardAttr = attr('guard');
      const exactAttr = attr('exact');
      const pattern   = pathAttr  ? this._expr(pathAttr.value, scope).code  : '"/"';
      const guardExpr = guardAttr ? this._expr(guardAttr.value, scope).code : 'null';
      const exactExpr = exactAttr ? this._expr(exactAttr.value, scope).code : 'false';
      const childCtx = { ...ctx, scope: scope.child([['_rparams', 'signal'], ['params', 'signal']]) };
      const body = this._renderBody(jsxNode.children, childCtx);
      const lines = [
        `const ${varName} = _keyed(() => {`,
        `  const _rpath = _clarityCurrentPath.get();`,
        `  const _pat = ${pattern};`,
        `  let _p = _clarityMatchRoute(_pat, _rpath);`,
        `  if (_p && (${exactExpr}) && String(_pat).split('/').filter(Boolean).length !== String(_rpath).split('/').filter(Boolean).length) _p = null;`,
        `  return _p ? JSON.stringify(_p) : null;`,
        `}, (_rkey) => {`,
        `  if (_rkey === null) return null;`,
        `  const _rparams = signal(JSON.parse(_rkey));`,
        `  const params = _rparams;`,
        `  const _guard = ${guardExpr};`,
        `  if (typeof _guard === 'function') {`,
        `    const _gr = _guard({ path: _clarityCurrentPath.peek(), params: _rparams.peek() });`,
        `    if (_gr === false) return null;`,
        `    if (typeof _gr === 'string') { queueMicrotask(() => _clarityNavigate(_gr)); return null; }`,
        `  }`,
        ...body.map(l => '  ' + l),
        `});`,
      ];
      this._usedRuntime.add('_keyed');
      this._usedRouter.add('_clarityCurrentPath');
      this._usedRouter.add('_clarityMatchRoute');
      this._usedRouter.add('_clarityNavigate');
      return [lines, varName];
    }

    // ── <Link to="/about"> label </Link> → router Link (pushState) ─────────
    if (tag === 'Link' && !this._userLink) {
      const attrs = jsxNode.attrs.map(a => (a.type === 'Attr' && a.name === 'href') ? { ...a, name: 'to' } : a);
      const [propLines, propsObj] = this._genComponentProps({ ...jsxNode, attrs }, ctx);
      this._usedRouter.add('_clarityLink');
      return [[...propLines, `const ${varName} = _clarityLink(${propsObj});`], varName];
    }

    // ── <list items={arr} key="id" as="item" index="i"> template </list> ────
    if (tag === 'list') {
      const itemsAttr = attr('items') ?? attr('each') ?? attr('of');
      const items = itemsAttr ? this._expr(itemsAttr.value, scope).code : '[]';
      // A plain state as the source: `item.done = true` in a row notifies it too.
      const srcKind = itemsAttr?.value?.type === 'Identifier' ? scope.lookup(itemsAttr.value.name) : null;
      const source = (srcKind === 'signal' || srcKind === 'prop') ? `, ${itemsAttr.value.name}` : '';
      const asAttr = attr('as');
      const idxAttr = attr('index');
      const itemName = asAttr?.value?.type === 'Literal' ? String(asAttr.value.value) : 'item';
      const indexName = idxAttr?.value?.type === 'Literal' ? String(idxAttr.value.value) : null;
      const keyAttr = attr('key');
      let keyFn = 'null';
      if (keyAttr) {
        if (keyAttr.value?.type === 'Literal' && typeof keyAttr.value.value === 'string') {
          const path = keyAttr.value.value.split('.').filter(Boolean).map(p => `?.[${JSON.stringify(p)}]`).join('');
          keyFn = `(_it) => _it${path}`;
        } else if (keyAttr.value?.type === 'ArrowFunctionExpression' || keyAttr.value?.type === 'FunctionExpression') {
          keyFn = this._expr(keyAttr.value, scope).code;
        } else {
          const kScope = scope.child([[itemName, 'local'], ...(indexName ? [[indexName, 'local']] : [])]);
          keyFn = `(${itemName}, ${indexName ?? '_i'}) => ${this._expr(keyAttr.value, kScope).code}`;
        }
      }
      const rowScope = scope.child([[itemName, 'signal'], ...(indexName ? [[indexName, 'signal']] : [])]);
      const body = this._renderBody(jsxNode.children, { ...ctx, scope: rowScope });
      // <list virtual rowHeight={ 32 } overscan={ 6 }>: only the rows in view are drawn
      const virtualAttr = attr('virtual');
      let virtual = '';
      if (virtualAttr && !(virtualAttr.value?.type === 'Literal' && virtualAttr.value.value === false)) {
        const num = (name) => { const a = attr(name); return a ? (a.value?.type === 'Literal' ? JSON.stringify(Number(a.value.value)) : `untrack(() => ${this._expr(a.value, scope).code})`) : 'undefined'; };
        virtual = `, { virtual: _virtualState, rowHeight: ${num('rowHeight')}, overscan: ${num('overscan')}, initial: ${num('initial')} }`;
        this._usedRuntime.add('_virtualState');
        if (virtual.includes('untrack(')) this._usedRuntime.add('untrack');
      }
      const lines = [
        `const ${varName} = _list(() => ${items}, ${keyFn}, (${itemName}, ${indexName ?? '_index'}) => {`,
        ...body.map(l => '  ' + l),
        `}${source || (virtual ? ', undefined' : '')}${virtual});`,
      ];
      this._usedRuntime.add('_list');
      return [lines, varName];
    }

    // ── <portal target="#modal-root"> children </portal> ────────────────────
    if (tag === 'portal' || tag === 'Portal') {
      const targetAttr = attr('target') ?? attr('to');
      const target = targetAttr ? this._expr(targetAttr.value, scope).code : '"body"';
      this._usedRuntime.add('_portal');
      return [[`const ${varName} = _portal(${target}, ${this._renderFn(jsxNode.children, ctx)});`], varName];
    }

    // ── <defer> what depends on the request </defer> (partial prerendering) ─
    if (tag === 'defer') {
      const isFallbackSlot = (c) => c.type === 'JSXElement' && c.attrs?.some(a => a.type === 'Attr' && a.name === 'slot' && a.value?.value === 'fallback');
      const fbChild = jsxNode.children.find(isFallbackSlot);
      const fbAttr = attr('fallback');
      const content = jsxNode.children.filter(c => !isFallbackSlot(c));
      const fb = fbChild ? this._renderFn([{ ...fbChild, attrs: fbChild.attrs.filter(a => a.name !== 'slot') }], ctx)
        : fbAttr ? `() => ${this._expr(fbAttr.value, scope).code}` : 'null';
      const file = this.options.scopeKey ?? (this.sourceFile && this.sourceFile !== '<anonymous>' ? this.sourceFile : '');
      const sid = `${hashId(file || 'anonymous')}:${jsxNode.loc?.line ?? 0}:${jsxNode.loc?.col ?? 0}`;
      this._usedRuntime.add('_defer');
      return [[`const ${varName} = _defer(${this._renderFn(content, ctx)}, ${fb}, ${JSON.stringify(sid)});`], varName];
    }

    // ── <Suspense fallback="…"> lazy children </Suspense> ───────────────────
    if (tag === 'Suspense') {
      return this._genSuspense(jsxNode, varName, ctx);
    }

    // ── <Component is={expr} …props /> ──────────────────────────────────────
    if (tag === 'Component') {
      const isAttr = attr('is');
      if (!isAttr) {
        return [[`const ${varName} = document.createComment('clarity:dynamic:missing-is');`, `console.warn('[Clarity] <Component> requires an \`is\` prop');`], varName];
      }
      const passNode = { ...jsxNode, attrs: jsxNode.attrs.filter(a => !(a.type === 'Attr' && a.name === 'is')) };
      const is = this._expr(isAttr.value, scope);
      const [propLines, propsObj] = this._genComponentProps(passNode, ctx);
      if (!is.reactive) {
        return [[...propLines, `const ${varName} = (${is.code})(${propsObj});`], varName];
      }
      const lines = [
        `const ${varName} = _keyed(() => ${is.code}, (_C) => {`,
        ...propLines.map(l => '  ' + l),
        `  return typeof _C === 'function' ? _C(${propsObj}) : null;`,
        `});`,
      ];
      this._usedRuntime.add('_keyed');
      return [lines, varName];
    }

    // ── Fragment <> … </> ───────────────────────────────────────────────────
    if (tag === '') {
      const lines = [];
      if (jsxNode.loc?.line) lines.push(`//@ SM:${jsxNode.loc.line}`);
      lines.push(`const ${varName} = document.createDocumentFragment();`);
      for (const child of jsxNode.children) {
        // A fragment root: every top-level element carries the scope.
        const [cl, cv] = this._genJSX(child, ctx, isRoot && child.type === 'JSXElement');
        lines.push(...cl);
        lines.push(`${varName}.appendChild(${cv});`);
      }
      return [lines, varName];
    }

    const isComponent = /^[A-Z]/.test(tag) || tag.includes('.');
    if (isComponent) {
      const [propLines, propsObj] = this._genComponentProps(jsxNode, ctx);
      const kind = scope.lookup(tag.split('.')[0]);
      let callee = tag;
      if (!tag.includes('.') && (kind === 'signal' || kind === 'prop')) callee = this._expr({ type: 'Identifier', name: tag }, scope).code;
      const lines = [];
      if (jsxNode.loc?.line) lines.push(`//@ SM:${jsxNode.loc.line}`);
      lines.push(...propLines);
      const island = this._serverRender ? this._islandOf(tag) : null;
      if (island) lines.push(`const ${varName} = _island(${callee}, ${propsObj}, ${JSON.stringify(tag)}, ${JSON.stringify(this._serverFile.id)});`);
      else lines.push(`const ${varName} = ${callee}(${propsObj});`);
      return [lines, varName];
    }

    // ── HTML / SVG element ──────────────────────────────────────────────────
    const isSvg = ctx.svg || SVG_ONLY_TAGS.has(tag);
    const childCtx = { ...ctx, svg: isSvg && tag !== 'foreignObject', rootScopeClass: null, rootScopeAttr: null };
    const lines = [];
    if (jsxNode.loc?.line) lines.push(`//@ SM:${jsxNode.loc.line}`);

    const childVars = [];
    for (const child of jsxNode.children) {
      const [cl, cv] = this._genJSX(child, childCtx);
      lines.push(...cl);
      childVars.push(cv);
    }

    lines.push(isSvg
      ? `const ${varName} = document.createElementNS('${SVG_NS}', '${tag}');`
      : `const ${varName} = document.createElement('${tag}');`);

    // A <select> gets its options first: its value (bind:value, value={…}) can only choose an option
    // that is already in it. (It used to be chosen a moment later, which hydration saw as a difference.)
    const optionsFirst = tag === 'select';
    if (optionsFirst) for (const cv of childVars) lines.push(`${varName}.appendChild(${cv});`);
    lines.push(...this._genElementAttrs(jsxNode, varName, { ...ctx, svg: isSvg }, isRoot && !!ctx.rootScopeClass));
    if (isRoot && ctx.rootScopeAttr) lines.push(`${varName}.setAttribute('${ctx.rootScopeAttr}', '');`);
    if (jsxNode.part && this.options.partNames) lines.push(`${varName}.setAttribute('data-part', ${JSON.stringify(jsxNode.part)});`);

    if (!optionsFirst) for (const cv of childVars) lines.push(`${varName}.appendChild(${cv});`);
    return [lines, varName];
  }

  /** `() => { …build children…; return node }` for a branch. */
  _renderFn(children, ctx) {
    const body = this._renderBody(children, ctx);
    return `() => {\n${body.map(l => '  ' + l).join('\n')}\n}`;
  }

  /** Statements that build `children` and return a single node (or fragment). */
  _renderBody(children, ctx) {
    const lines = [];
    const vars = [];
    for (const child of children) {
      const [cl, cv] = this._genJSX(child, { ...ctx, rootScopeClass: null, rootScopeAttr: null });
      lines.push(...cl);
      vars.push(cv);
    }
    this._usedRuntime.add('_nodes');
    lines.push(`return _nodes(${vars.join(', ')});`);
    return lines;
  }

  // ── Element attributes ──
  _genElementAttrs(jsxNode, el, ctx, applyScopeClass) {
    const lines = [];
    const scope = ctx.scope;
    const tag = jsxNode.tag;
    const svg = !!ctx.svg;
    let hasClassAttr = false;

    // Spreads ({...rest}) on this element. Its own class and style are handed to the spread, which merges them
    // with any the spread carries (a caller's class="mine" is added to the component's, not put in its place);
    // everything is set in one effect, so a value that is live (a prop handed on) keeps the element up to date.
    const spreads = jsxNode.attrs.filter(a => a.type === 'SpreadAttr');
    const bare = (a) => (a.name.startsWith(':') ? a.name.slice(1) : a.name);
    const ownClass = spreads.length ? jsxNode.attrs.find(a => a.type === 'Attr' && (bare(a) === 'class' || bare(a) === 'className')) : null;
    const ownStyle = spreads.length ? jsxNode.attrs.find(a => a.type === 'Attr' && bare(a) === 'style') : null;
    const valueCode = (v) => (v?.type === 'Literal' && !v.regex ? JSON.stringify(v.value === true || v.value == null ? '' : String(v.value)) : this._expr(v, scope).code);
    let spreadDone = false;
    // Order decides who wins, as in JavaScript's own spread: an attribute written BEFORE the spread is a
    // default the caller may replace, one written AFTER it is the element's last word. A live attribute
    // written before goes into the same call (it would otherwise come back over the caller's whenever
    // its own value changed); the names written after are told to the spread, which leaves them alone.
    const firstSpread = spreads.length ? jsxNode.attrs.indexOf(spreads[0]) : -1;
    const plain = (a) => a.type === 'Attr' && a !== ownClass && a !== ownStyle && bare(a) !== 'ref' && !(tag === 'form' && bare(a) === 'action');
    const folded = new Map(), keep = [];
    jsxNode.attrs.forEach((a, i) => {
      if (firstSpread < 0 || !plain(a)) return;
      if (i > firstSpread) keep.push(bare(a));
      else if (!(a.value?.type === 'Literal' && !a.value.regex)) { const r = this._expr(a.value, scope); if (r.dynamic) folded.set(a, r.code); }
    });

    for (const a of jsxNode.attrs) {
      if (a.type === 'SpreadAttr') {
        if (spreadDone) continue;                      // one call sets them all, at the place of the first
        spreadDone = true;
        const objs = spreads.map(s => this._expr(s.expr, scope).code);
        if (folded.size) objs.unshift(`{ ${[...folded].map(([f, code]) => `${this._objKey(bare(f))}: ${code}`).join(', ')} }`);
        const extra = applyScopeClass ? ctx.rootScopeClass : null, own = [], cls = [];
        if (ownClass) cls.push(valueCode(ownClass.value));
        if (extra) cls.push(JSON.stringify(extra));
        if (cls.length) { own.push(`class: [${cls.join(', ')}]`); hasClassAttr = true; }
        if (ownStyle) own.push(`style: ${valueCode(ownStyle.value)}`);
        if (keep.length) own.push(`keep: ${JSON.stringify(keep)}`);
        this._usedRuntime.add('_spread');
        lines.push(`effect(() => _spread(${el}, ${objs.length === 1 ? objs[0] : `[${objs.join(', ')}]`}${own.length ? `, { ${own.join(', ')} }` : ''}));`);
        continue;
      }
      if (spreads.length && (a === ownClass || a === ownStyle)) { if (a === ownClass) hasClassAttr = true; continue; }
      if (folded.has(a)) continue;
      if (a.type === 'EventAttr') {
        lines.push(`${el}.addEventListener('${a.event}', ${this._genHandler(a, scope)});`);
        continue;
      }
      if (a.type === 'BindAttr') {
        lines.push(...this._genBind(a, jsxNode, el, scope));
        continue;
      }
      if (a.type === 'LetAttr') continue;
      if (a.type !== 'Attr') continue;

      let name = a.name.startsWith(':') ? a.name.slice(1) : a.name;

      if (name === 'ref') {
        const r = this._expr(a.value, scope, { raw: true });
        this._usedRuntime.add('_ref');
        lines.push(`_ref(${r.code}, ${el});`);
        continue;
      }

      if (tag === 'form' && name === 'action' && a.value && a.value.type !== 'Literal') {
        const actionExpr = this._expr(a.value, scope).code;
        lines.push(`${el}.addEventListener('submit', (e) => {`);
        lines.push(`  e.preventDefault();`);
        lines.push(`  const _data = Object.fromEntries(new FormData(${el}).entries());`);
        lines.push(`  const _act = ${actionExpr};`);
        lines.push(`  const _fn = (_act && typeof _act.execute === 'function') ? _act.execute.bind(_act) : _act;`);
        lines.push(`  Promise.resolve(typeof _fn === 'function' ? _fn(_data) : undefined)`);
        lines.push(`    .catch((_err) => console.error('[Clarity] form action failed:', _err));`);
        lines.push(`});`);
        continue;
      }

      const v = a.value;
      const isLit = v?.type === 'Literal' && !v.regex;

      if (name === 'class' || name === 'className') {
        hasClassAttr = true;
        const extra = applyScopeClass ? ctx.rootScopeClass : null;
        if (isLit) {
          const cls = [v.value === true ? '' : String(v.value ?? ''), extra].filter(Boolean).join(' ');
          lines.push(svg ? `${el}.setAttribute('class', ${JSON.stringify(cls)});` : `${el}.className = ${JSON.stringify(cls)};`);
        } else {
          const r = this._expr(v, scope);
          this._usedRuntime.add('_class');
          const callCode = `_class(${el}, ${r.code}${extra ? `, ${JSON.stringify(extra)}` : ''})`;
          lines.push(r.dynamic ? `effect(() => ${callCode});` : `${callCode};`);
        }
        continue;
      }

      if (name === 'style' && !isLit) {
        const r = this._expr(v, scope);
        this._usedRuntime.add('_style');
        lines.push(r.dynamic ? `effect(() => _style(${el}, ${r.code}));` : `_style(${el}, ${r.code});`);
        continue;
      }

      if (isLit) {
        // Static attribute
        if (v.value === true) {
          if (PROP_ATTRS.has(name)) lines.push(`${el}.${name} = true;`);
          lines.push(`${el}.setAttribute('${name}', '');`);
          continue;
        }
        if (v.value === false || v.value === null) continue;
        let str = String(v.value);
        if (URL_ATTRS.has(name.toLowerCase())) {
          const stripped = str.replace(/[\u0000- ]+/g, '');
          if (DANGEROUS_URL.test(stripped) && !SAFE_DATA_IMG.test(stripped)) str = '';
        }
        if (name.startsWith('xlink:')) {
          lines.push(`${el}.setAttributeNS('http://www.w3.org/1999/xlink', '${name}', ${JSON.stringify(str)});`);
        } else if (name === 'style') {
          lines.push(`${el}.style.cssText = ${JSON.stringify(str)};`);        // the CSSOM: a strict CSP allows it
        } else {
          lines.push(`${el}.setAttribute('${name}', ${JSON.stringify(str)});`);
        }
        continue;
      }

      const r = this._expr(v, scope);
      let setCode;
      if (PROP_ATTRS.has(name) && !svg) {
        this._usedRuntime.add('_prop');
        setCode = `_prop(${el}, '${name}', ${r.code})`;
      } else if (name === 'hidden') {
        // hidden="until-found" (1.11): closed, but the browser's find-in-page can still reach it
        setCode = `{ const _h = (${r.code}); _h ? ${el}.setAttribute('hidden', _h === 'until-found' ? _h : '') : ${el}.removeAttribute('hidden'); }`;
      } else if (this._isBooleanAttr(name)) {
        setCode = `(${r.code}) ? ${el}.setAttribute('${name}', '') : ${el}.removeAttribute('${name}')`;
      } else {
        this._usedRuntime.add('_attr');
        setCode = `_attr(${el}, '${name}', ${r.code})`;
      }
      lines.push(r.dynamic ? `effect(() => { ${setCode}; });` : `${setCode};`);
    }

    if (applyScopeClass && !hasClassAttr) {
      lines.push(svg
        ? `${el}.setAttribute('class', ${JSON.stringify(ctx.rootScopeClass)});`
        : `${el}.className = ${JSON.stringify(ctx.rootScopeClass)};`);
    }
    return lines;
  }

  /**
   * Event handler → `(e) => { … }`.
   *   on:click={ count++ }          statement(s), `e` in scope
   *   on:click={ (e) => save(e) }   function value → called with the event
   *   on:click={ save }             function reference → called with the event
   */
  _genHandler(a, scope) {
    const h = a.handler;
    const hScope = scope.child([['e', 'local']]);
    let body;
    if (h.type === 'ArrowFunctionExpression' || h.type === 'FunctionExpression') {
      body = `(${this._expr(h, scope).code})(e);`;
    } else if (h.type === 'Identifier' || h.type === 'MemberExpression' || (h.type === 'ChainExpression' && h.expression.type === 'MemberExpression')) {
      const callee = h.type === 'ChainExpression' ? h.expression : h;
      const callNode = { type: 'CallExpression', callee, arguments: [{ type: 'Identifier', name: 'e' }], optional: true };
      body = this._stmts([{ type: 'ExpressionStatement', expression: { type: 'ChainExpression', expression: callNode } }], hScope).code;
    } else {
      body = this._stmts([{ type: 'ExpressionStatement', expression: h }], hScope).code.replace(/\n/g, ' ');
    }
    return `(e) => { ${this._wrapWithModifiers(body, a.modifiers ?? [])} }`;
  }

  _genBind(a, jsxNode, el, scope) {
    const lines = [];
    const sigExpr = this._expr(a.signal, scope, { raw: true }).code;
    const typeAttr = jsxNode.attrs.find(x => x.type === 'Attr' && x.name === 'type' && x.value?.type === 'Literal');
    const inputType = String(typeAttr?.value?.value ?? '').toLowerCase();
    const tag = jsxNode.tag;
    const S = `(${sigExpr})`;

    if (a.prop === 'group') {
      lines.push(`effect(() => {`);
      lines.push(`  const _gv = ${S}.get();`);
      lines.push(`  ${el}.checked = Array.isArray(_gv) ? _gv.includes(${el}.value) : _gv === ${el}.value;`);
      lines.push(`});`);
      lines.push(`${el}.addEventListener('change', () => {`);
      lines.push(`  const _prev = ${S}.peek() ?? [];`);
      lines.push(`  if (!Array.isArray(_prev)) { if (${el}.checked) ${S}.set(${el}.value); return; }`);
      lines.push(`  if (${el}.checked) ${S}.set([..._prev, ${el}.value]);`);
      lines.push(`  else ${S}.set(_prev.filter(_v => _v !== ${el}.value));`);
      lines.push(`});`);
    } else if (a.prop === 'checked') {
      lines.push(`effect(() => { ${el}.checked = !!${S}.get(); });`);
      lines.push(`${el}.addEventListener('change', () => { ${S}.set(${el}.checked); });`);
    } else if (tag === 'select') {
      lines.push(`effect(() => {`);
      lines.push(`  const _sv = ${S}.get();`);
      lines.push(`  if (Array.isArray(_sv)) { [...${el}.options].forEach(o => { o.selected = _sv.includes(o.value); }); }`);
      lines.push(`  else { ${el}.value = _sv ?? ''; }`);
      lines.push(`});`);
      lines.push(`${el}.addEventListener('change', () => {`);
      lines.push(`  if (${el}.multiple) ${S}.set([...${el}.selectedOptions].map(o => o.value));`);
      lines.push(`  else ${S}.set(${el}.value);`);
      lines.push(`});`);
      // Options are appended after this point — re-apply once the subtree exists.
      lines.push(`queueMicrotask(() => { const _sv = ${S}.peek(); if (!Array.isArray(_sv)) ${el}.value = _sv ?? ''; });`);
    } else if (inputType === 'number' || inputType === 'range') {
      lines.push(`effect(() => { ${el}.value = String(${S}.get() ?? ''); });`);
      lines.push(`${el}.addEventListener('input', () => {`);
      lines.push(`  const _nv = ${el}.valueAsNumber;`);
      lines.push(`  ${S}.set(isNaN(_nv) ? '' : _nv);`);
      lines.push(`});`);
    } else if (tag === 'textarea') {
      lines.push(`effect(() => { ${el}.value = ${S}.get() ?? ''; });`);
      lines.push(`${el}.addEventListener('input', () => { ${S}.set(${el}.value); });`);
    } else {
      lines.push(`effect(() => { ${el}.value = String(${S}.get() ?? ''); });`);
      lines.push(`${el}.addEventListener('input', () => { ${S}.set(${el}.value); });`);
    }
    return lines;
  }

  // ── Component props ──
  // Returns [lines, propsObjectCode]
  _genComponentProps(jsxNode, ctx) {
    const scope = ctx.scope;
    const lines = [];
    const props = [];

    for (const a of jsxNode.attrs) {
      if (a.type === 'SpreadAttr') {
        props.push(`...(${this._expr(a.expr, scope).code} ?? {})`);
        continue;
      }
      if (a.type === 'EventAttr') {
        props.push(`${JSON.stringify('on' + this._capitalize(a.event))}: ${this._genHandler(a, scope)}`);
        continue;
      }
      if (a.type === 'BindAttr') {
        props.push(`${this._objKey(a.prop)}: ${this._expr(a.signal, scope, { raw: true }).code}`);
        continue;
      }
      if (a.type !== 'Attr') continue;
      const key = this._objKey(a.name.startsWith(':') ? a.name.slice(1) : a.name);
      const v = a.value;
      // Prop reactivity strategy:
      //  • direct signal / prop reference → passed by reference (child stays live)
      //  • function value                 → passed as-is
      //  • expression reading signals     → wrapped in computed()
      //  • anything else                  → plain value
      if (v?.type === 'Identifier' && ['signal', 'prop'].includes(scope.lookup(v.name))) {
        props.push(`${key}: ${v.name}`);
        continue;
      }
      const r = this._expr(v, scope);
      if (r.isFunction || !r.reactive) props.push(`${key}: ${r.code}`);
      else props.push(`${key}: computed(() => ${r.code})`);
    }

    // Children, categorised by slot name.
    const slotGroups = {};
    for (const child of jsxNode.children) {
      // <template slot="name"> (optionally let: bindings → scoped slot render fn)
      if (child.type === 'JSXElement' && child.tag === 'template' && child.attrs?.some(a => a.type === 'Attr' && a.name === 'slot')) {
        const slotAttr = child.attrs.find(a => a.type === 'Attr' && a.name === 'slot');
        const slotName = String(slotAttr.value?.value ?? 'default');
        const letAttrs = child.attrs.filter(a => a.type === 'LetAttr');
        if (letAttrs.length) {
          const letIdents = letAttrs.flatMap(a => this._patternIdents(a));
          const inner = { ...ctx, scope: scope.child(letIdents.map(n => [n, 'local'])) };
          const vars = [];
          const innerLines = [];
          for (const tc of child.children) {
            const [cl, cv] = this._genJSX(tc, inner);
            innerLines.push(...cl);
            vars.push(cv);
          }
          const fnVar = `_el${ctx.counter.n++}`;
          lines.push(`const ${fnVar} = (${letAttrs.map(a => a.pattern).join(', ')}) => {`);
          lines.push(...innerLines.map(l => '  ' + l));
          lines.push(`  return [${vars.join(', ')}];`);
          lines.push(`};`);
          slotGroups[slotName] = { fn: fnVar };
          continue;
        }
        const fragVar = `_el${ctx.counter.n++}`;
        lines.push(`const ${fragVar} = document.createDocumentFragment();`);
        for (const tc of child.children) {
          const [cl, cv] = this._genJSX(tc, ctx);
          lines.push(...cl);
          lines.push(`${fragVar}.appendChild(${cv});`);
        }
        if (!slotGroups[slotName] || slotGroups[slotName].fn) slotGroups[slotName] = [];
        slotGroups[slotName].push(fragVar);
        continue;
      }
      const [cl, cv] = this._genJSX(child, ctx);
      lines.push(...cl);
      let slotName = 'default';
      if (child.type === 'JSXElement') {
        const slotAttr = child.attrs?.find(a => a.type === 'Attr' && a.name === 'slot' && a.value?.type === 'Literal');
        if (slotAttr) slotName = String(slotAttr.value.value);
      }
      if (!slotGroups[slotName] || slotGroups[slotName].fn) slotGroups[slotName] = [];
      slotGroups[slotName].push(cv);
    }
    const slotEntries = Object.entries(slotGroups);
    if (slotEntries.length > 0) {
      const childrenObj = slotEntries.map(([n, val]) => val.fn
        ? `${this._objKey(n)}: ${val.fn}`
        : `${this._objKey(n)}: [${val.join(', ')}]`).join(', ');
      props.push(`children: { ${childrenObj} }`);
    }
    return [lines, `{ ${props.join(', ')} }`];
  }

  // ── <Suspense> ──
  _genSuspense(jsxNode, varName, ctx) {
    const scope = ctx.scope;
    const fallbackAttr = jsxNode.attrs.find(a => a.type === 'Attr' && a.name === 'fallback');
    const isFallbackSlot = (c) => c.type === 'JSXElement' && c.attrs?.some(a => a.type === 'Attr' && a.name === 'slot' && a.value?.value === 'fallback');
    const contentChildren = jsxNode.children.filter(c => !isFallbackSlot(c));
    const fbChild = jsxNode.children.find(isFallbackSlot);
    let fbFn;
    if (fbChild) {
      fbFn = this._renderFn([{ ...fbChild, attrs: fbChild.attrs.filter(a => a.name !== 'slot') }], ctx);
    } else if (fallbackAttr) {
      fbFn = `() => ${this._expr(fallbackAttr.value, scope).code}`;
    } else {
      fbFn = `() => 'Loading…'`;
    }
    this._usedRuntime.add('_suspense');
    return [[`const ${varName} = _suspense(${this._renderFn(contentChildren, ctx)}, ${fbFn});`], varName];
  }

  // ── Event modifier wrapper ──
  _wrapWithModifiers(handlerCode, modifiers = []) {
    const KEY_MAP = { enter: 'Enter', escape: 'Escape', esc: 'Escape', space: ' ', tab: 'Tab', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', delete: 'Delete', backspace: 'Backspace' };
    let code = handlerCode;
    const keyMods = modifiers.filter(m => KEY_MAP[m]);
    if (keyMods.length > 0) {
      const checks = keyMods.map(m => `e.key !== ${JSON.stringify(KEY_MAP[m])}`).join(' && ');
      code = `if (${checks}) return; ${code}`;
    }
    if (modifiers.includes('self')) code = `if (e.target !== e.currentTarget) return; ${code}`;
    if (modifiers.includes('stop'))    code = `e.stopPropagation(); ${code}`;
    if (modifiers.includes('prevent')) code = `e.preventDefault(); ${code}`;
    return code;
  }

  // ── CSS scoper ──
  _scopeCSS(css, scopeClass) {
    return scopeStylesheet(css, scopeClass);
  }

  _i(str = '') {
    return '  '.repeat(this._indent) + str;
  }

  _capitalize(str) {
    return str ? str[0].toUpperCase() + str.slice(1) : str;
  }

  /** Known HTML boolean attributes — presence (not value) toggles them. */
  _isBooleanAttr(name) {
    return CodeGenerator.BOOLEAN_ATTRS.has(String(name).toLowerCase());
  }

  /** Emit an object-literal key, quoting it when it isn't a bare identifier. */
  _objKey(key) {
    return /^[A-Za-z_$][\w$]*$/.test(String(key)) ? key : JSON.stringify(String(key));
  }

  /**
   * Extract the identifier names a `let:` binding introduces into scope.
   *   { kind:'ident',  pattern:'item' }        → ['item']
   *   { kind:'object', pattern:'{ id, name }' } → ['id', 'name']
   *   { kind:'array',  pattern:'[a, , b]' }     → ['a', 'b']
   */
  _patternIdents(letAttr) {
    const { kind, pattern } = letAttr;
    if (kind === 'ident') return [pattern];
    const inner = pattern.replace(/^[{[]/, '').replace(/[}\]]$/, '');
    const names = [];
    for (let part of inner.split(',')) {
      part = part.trim();
      if (!part) continue;
      part = part.replace(/^\.\.\./, '');
      part = part.split('=')[0].trim();
      if (kind === 'object' && part.includes(':')) part = part.split(':')[1].trim();
      if (/^[{[]/.test(part)) {
        names.push(...this._patternIdents({ kind: part[0] === '{' ? 'object' : 'array', pattern: part }));
        continue;
      }
      const m = part.match(/^[A-Za-z_$][\w$]*/);
      if (m) names.push(m[0]);
    }
    return names;
  }
}

// HTML boolean attributes — the attribute's presence toggles the state, so a
// falsy bound value must remove the attribute rather than set it to "false".
CodeGenerator.BOOLEAN_ATTRS = new Set([
  'disabled', 'checked', 'selected', 'readonly', 'required', 'multiple',
  'hidden', 'open', 'autofocus', 'autoplay', 'controls', 'loop', 'muted',
  'default', 'defer', 'async', 'novalidate', 'formnovalidate', 'ismap', 'reversed',
  'inert', 'playsinline', 'allowfullscreen', 'itemscope', 'nomodule',
]);

// ─── Convenience export ───────────────────────────────────────────────────────
export function generate(ast, options) {
  return new CodeGenerator(options).generate(ast);
}
