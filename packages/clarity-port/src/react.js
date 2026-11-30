/**
 * @clarity-js/port — a React component, as a Clarity component.
 *
 * What a function component says can mostly be said again by rule: its props are parameters, a
 * `useState` is a `state`, a `useMemo` a `computed`, `{ ok && <p/> }` a `<when>`, a `.map()` a
 * `<list>`. This reads the component with TypeScript's parser (which reads JSX and TSX), writes the
 * `.clarity` file those rules give, and keeps a list of what it did and of what it could not do by
 * rule, each with its line. It does not guess: where a rule does not apply, the original code stays
 * in the output with a TODO, and the list says so.
 *
 * `typescript` is handed in. Nothing here touches the disk.
 *
 * Author: Özdemir Şarman
 */

import { createFiber, namedToHex } from './fiber.js';

/** React's names for attributes of plain elements → the DOM's. (What is not here is lower-cased when it starts a known pattern, else kept.) */
const ATTRIBUTE = {
  className: 'class', htmlFor: 'for', tabIndex: 'tabindex', autoFocus: 'autofocus', readOnly: 'readonly', maxLength: 'maxlength', minLength: 'minlength',
  colSpan: 'colspan', rowSpan: 'rowspan', srcSet: 'srcset', crossOrigin: 'crossorigin', autoComplete: 'autocomplete', spellCheck: 'spellcheck',
  autoCapitalize: 'autocapitalize', contentEditable: 'contenteditable', inputMode: 'inputmode', enterKeyHint: 'enterkeyhint', noValidate: 'novalidate',
  formAction: 'formaction', acceptCharset: 'accept-charset', httpEquiv: 'http-equiv', useMap: 'usemap', frameBorder: 'frameborder', allowFullScreen: 'allowfullscreen',
  cellPadding: 'cellpadding', cellSpacing: 'cellspacing', dateTime: 'datetime', encType: 'enctype', hrefLang: 'hreflang', playsInline: 'playsinline', autoPlay: 'autoplay',
  referrerPolicy: 'referrerpolicy', defaultValue: 'value', defaultChecked: 'checked',
  // SVG's presentation attributes (viewBox, gradientUnits and the like are camel-cased in SVG itself, and stay)
  strokeWidth: 'stroke-width', strokeLinecap: 'stroke-linecap', strokeLinejoin: 'stroke-linejoin', strokeDasharray: 'stroke-dasharray', strokeDashoffset: 'stroke-dashoffset',
  strokeMiterlimit: 'stroke-miterlimit', strokeOpacity: 'stroke-opacity', fillOpacity: 'fill-opacity', fillRule: 'fill-rule', clipPath: 'clip-path', clipRule: 'clip-rule',
  fontFamily: 'font-family', fontSize: 'font-size', fontWeight: 'font-weight', fontStyle: 'font-style', textAnchor: 'text-anchor', textDecoration: 'text-decoration',
  dominantBaseline: 'dominant-baseline', alignmentBaseline: 'alignment-baseline', stopColor: 'stop-color', stopOpacity: 'stop-opacity', markerEnd: 'marker-end',
  markerStart: 'marker-start', markerMid: 'marker-mid', pointerEvents: 'pointer-events', shapeRendering: 'shape-rendering', vectorEffect: 'vector-effect',
  letterSpacing: 'letter-spacing', wordSpacing: 'word-spacing', floodColor: 'flood-color', floodOpacity: 'flood-opacity', lightingColor: 'lighting-color',
  imageRendering: 'image-rendering', paintOrder: 'paint-order', colorInterpolationFilters: 'color-interpolation-filters', xlinkHref: 'xlink:href', xmlSpace: 'xml:space', xmlnsXlink: 'xmlns:xlink',
};
/** Style properties React leaves a bare number on; to every other one it adds `px`. */
const UNITLESS = new Set(['animationIterationCount', 'aspectRatio', 'borderImageOutset', 'borderImageSlice', 'borderImageWidth', 'boxFlex', 'boxFlexGroup', 'boxOrdinalGroup', 'columnCount', 'columns',
  'flex', 'flexGrow', 'flexPositive', 'flexShrink', 'flexNegative', 'flexOrder', 'gridArea', 'gridRow', 'gridRowEnd', 'gridRowSpan', 'gridRowStart', 'gridColumn', 'gridColumnEnd', 'gridColumnSpan',
  'gridColumnStart', 'fontWeight', 'lineClamp', 'lineHeight', 'opacity', 'order', 'orphans', 'scale', 'tabSize', 'widows', 'zIndex', 'zoom', 'fillOpacity', 'floodOpacity', 'stopOpacity',
  'strokeDasharray', 'strokeDashoffset', 'strokeMiterlimit', 'strokeOpacity', 'strokeWidth']);
/** React's event names that are not simply the DOM's with a capital. */
const EVENT = { doubleclick: 'dblclick' };
/** React's own types → what the DOM (or plain TypeScript) calls the same thing. `$1` is the first type argument. */
const REACT_TYPE = {
  MouseEvent: 'MouseEvent', KeyboardEvent: 'KeyboardEvent', FocusEvent: 'FocusEvent', DragEvent: 'DragEvent', PointerEvent: 'PointerEvent', TouchEvent: 'TouchEvent',
  WheelEvent: 'WheelEvent', ClipboardEvent: 'ClipboardEvent', AnimationEvent: 'AnimationEvent', TransitionEvent: 'TransitionEvent', UIEvent: 'UIEvent',
  SyntheticEvent: 'Event', FormEvent: 'SubmitEvent', ChangeEvent: 'Event & { target: $1; currentTarget: $1 }', InputEvent: 'InputEvent',
  CSSProperties: 'Partial<CSSStyleDeclaration>', ReactNode: 'unknown', ReactElement: 'Node', JSX: 'Node', Key: 'string | number',
  Dispatch: '(value: $1) => void', SetStateAction: '$1', RefObject: '$1 | null', MutableRefObject: '$1',
  MouseEventHandler: '(e: MouseEvent) => void', ChangeEventHandler: '(e: Event & { target: $1; currentTarget: $1 }) => void', KeyboardEventHandler: '(e: KeyboardEvent) => void',
  FormEventHandler: '(e: SubmitEvent) => void', FocusEventHandler: '(e: FocusEvent) => void',
};
const HOOKS_WITHOUT_A_RULE = new Set(['useThree', 'useLoader', 'useGLTF', 'useTexture', 'useAnimations', 'useImperativeHandle', 'useSyncExternalStore', 'useTransition', 'useDeferredValue', 'useInsertionEffect', 'useOptimistic', 'useActionState', 'useFormStatus', 'use']);

/**
 * @typedef {object} PortNote
 * @property {number} line                 the line of the React file it is about
 * @property {'done' | 'todo'} level       done: a rule was applied; todo: this needs a person (or an AI) to finish
 * @property {string} text
 */

/**
 * @typedef {object} PortResult
 * @property {string | null} clarity       the `.clarity` file; null when the file holds no component
 * @property {{ name: string, code: string } | null} shared   what stood beside the components (constants, helpers): a module of its own, for the `.clarity` file to import
 * @property {string[]} components         the components found, in order
 * @property {PortNote[]} notes
 */

/**
 * Ports the function components of one React file.
 *
 * @param {string} source
 * @param {object} options
 * @param {object} options.typescript      the `typescript` module
 * @param {string} [options.filename]      'Card.tsx': its ending says whether types are kept (.tsx) or there are none (.jsx)
 * @param {(specifier: string) => boolean} [options.isComponentFile]  is the file an import names being ported too? (then the import gets `.clarity`). Default: a relative import whose default name starts with a capital.
 * @returns {PortResult}
 */
export function portReact(source, options = {}) {
  const ts = options.typescript;
  if (typeof ts?.createSourceFile !== 'function') throw new Error('portReact needs the `typescript` module with its JavaScript API (TypeScript 5 or 6; TypeScript 7.0 has none): portReact(source, { typescript })');
  const filename = options.filename ?? 'Component.jsx';
  const typed = /\.tsx?$/.test(filename);
  const K = ts.SyntaxKind;
  const sf = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, typed ? ts.ScriptKind.TSX : ts.ScriptKind.JSX);

  const notes = [];
  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
  const note = (node, level, text) => { const line = lineOf(node); if (!notes.some((n) => n.line === line && n.level === level && n.text === text)) notes.push({ line, level, text }); };
  const done = (node, text) => note(node, 'done', text);
  const todo = (node, text) => note(node, 'todo', text);
  const raw = (node) => source.slice(node.getStart(sf), node.end);
  const isJsx = (n) => n && (n.kind === K.JsxElement || n.kind === K.JsxSelfClosingElement || n.kind === K.JsxFragment);
  const unparen = (n) => { while (n && n.kind === K.ParenthesizedExpression) n = n.expression; return n; };
  const holdsJsx = (n) => { let found = false; const walk = (x) => { if (found) return; if (isJsx(x)) { found = true; return; } ts.forEachChild(x, walk); }; walk(n); return found; };
  const calleeName = (call) => (call.expression.kind === K.Identifier ? call.expression.text : call.expression.kind === K.PropertyAccessExpression && call.expression.expression.kind === K.Identifier && call.expression.expression.text === 'React' ? call.expression.name.text : null);

  // ── which top-level things are components ──
  /** The function of a component declaration, and its name: `function X() {}`, `const X = () => {}`, `const X = memo(() => {})`, `forwardRef`. */
  function componentOf(statement) {
    const named = (name, fn, wrapper) => (fn && /^[A-Z]/.test(name) && (fn.kind === K.FunctionDeclaration || fn.kind === K.ArrowFunction || fn.kind === K.FunctionExpression) && holdsJsx(fn) ? { name, fn, wrapper, statement } : null);
    if (statement.kind === K.FunctionDeclaration && statement.name && statement.body) return named(statement.name.text, statement, null);
    if (statement.kind === K.VariableStatement && statement.declarationList.declarations.length === 1) {
      const d = statement.declarationList.declarations[0];
      if (d.name.kind !== K.Identifier || !d.initializer) return null;
      let init = unparen(d.initializer), wrapper = null;
      while (init.kind === K.CallExpression && ['memo', 'forwardRef', 'observer'].includes(calleeName(init) ?? '') && init.arguments[0]) { wrapper = calleeName(init); init = unparen(init.arguments[0]); }
      const got = named(d.name.text, init, wrapper);
      if (got) got.annotation = d.type ?? null;
      return got;
    }
    return null;
  }

  const fromReact = new Set();              // names this file imports from 'react' (ChangeEvent, FC, …)
  const keptForTypes = new Set();           // names of a props type that could not be read: their imports stay
  const ofReact = new Set();                // … `React` itself, and what it imports from react-dom (flushSync, createPortal)
  let isFiber = false;                      // the file draws with React Three Fiber
  const gl = new Set();                     // what the ported code needs from @clarity-js/gl
  let usesFrame = false;                    // … and `frame` from the game loop
  const components = [], imports = [], types = [], others = [];
  for (const s of sf.statements) {
    if (s.kind === K.ImportDeclaration) {
      if (s.moduleSpecifier.text === 'react') for (const e of s.importClause?.namedBindings?.elements ?? []) fromReact.add(e.name.text);
      if (/^react(-dom)?(\/client)?$/.test(s.moduleSpecifier.text)) { const c = s.importClause; for (const n of [c?.name?.text, c?.namedBindings?.name?.text, ...(s.moduleSpecifier.text === 'react' ? [] : c?.namedBindings?.elements?.map((e) => e.name.text) ?? [])]) if (n) ofReact.add(n); }
      if (/^@react-three\//.test(s.moduleSpecifier.text)) isFiber = true;
      imports.push(s); continue;
    }
    if (s.kind === K.InterfaceDeclaration || s.kind === K.TypeAliasDeclaration) { types.push(s); continue; }
    if (s.kind === K.ExportAssignment || s.kind === K.ExportDeclaration) continue;                    // `export default X`, `export { X }`: a .clarity file exports its components by itself
    if (s.kind === K.ClassDeclaration && s.heritageClauses?.some((h) => /Component\b/.test(raw(h)))) { todo(s, `class ${s.name?.text ?? ''} is a class component: there is no rule for one (its state, its lifecycle methods and \`this\` have to be read and written again as state, onMount and actions)`); continue; }
    const c = componentOf(s);
    if (c) components.push(c); else others.push(s);
  }

  if (!components.length) return { clarity: null, shared: null, components: [], notes };

  // A prop given another name inside the component (`{ rows: rawRows }`), while the component has a
  // `rows` of its own. A Clarity parameter is called what the prop is called, so the component's
  // own name moves out of its way: it is written again as `ownRows` in the source, everywhere in
  // that component (inside it `rows` never meant the prop), and the file is read anew.
  //
  // Two smaller things are said again in the source first, each in a round of its own:
  // `function Card(props) { const { title, tone = 'plain' } = props; … }` is `function Card({ title, tone = 'plain' })`
  // (the props taken apart in the body are the parameters), and `const a = 1, b = 2;` is two statements.
  const round = options.round ?? 0;
  const again = (edits, more = () => {}) => {
    let text = '', at = 0;
    for (const e of edits.sort((x, y) => x.from - y.from)) { text += source.slice(at, e.from) + e.text; at = e.to; }
    const r = portReact(text + source.slice(at), { ...options, round: round + 1 });
    more(r);
    r.notes.sort((x, y) => x.line - y.line);
    return r;
  };
  if (round < 6) {
    const moved = [], movedNotes = [];
    for (const c of components) {
      const first = c.fn.parameters[0];
      if (first?.name.kind !== K.Identifier || c.fn.body?.kind !== K.Block) continue;
      const name = first.name.text;
      const st = c.fn.body.statements.find((x) => x.kind === K.VariableStatement && x.declarationList.declarations.length === 1 && x.declarationList.declarations[0].name.kind === K.ObjectBindingPattern && x.declarationList.declarations[0].initializer?.kind === K.Identifier && x.declarationList.declarations[0].initializer.text === name);
      if (!st) continue;
      const pattern = st.declarationList.declarations[0].name;
      const reads = [];
      let whole = 0;
      (function find(n) {
        if (n === st) return;
        if (n.kind === K.Identifier && n.text === name) { const p = n.parent; if (p.kind === K.PropertyAccessExpression && p.expression === n) reads.push(p); else if (!(p.kind === K.PropertyAccessExpression && p.name === n) && !(p.kind === K.PropertyAssignment && p.name === n) && p.kind !== K.JsxAttribute) whole++; return; }
        ts.forEachChild(n, find);
      })(c.fn.body);
      if (whole) continue;                  // handed on whole somewhere: it is left as it is, and said below
      const keys = new Map();               // a prop's name → the name it has inside
      for (const e of pattern.elements) if (!e.dotDotDotToken) keys.set(e.propertyName ? (e.propertyName.kind === K.StringLiteral ? e.propertyName.text : e.propertyName.getText(sf)) : e.name.getText(sf), e.name.kind === K.Identifier ? e.name.text : null);
      const declared = new Set();
      (function find(n) { if ((n.kind === K.VariableDeclaration || n.kind === K.Parameter || n.kind === K.BindingElement) && n.name.kind === K.Identifier) declared.add(n.name.text); if (n.kind === K.FunctionDeclaration && n.name) declared.add(n.name.text); ts.forEachChild(n, find); })(c.fn.body);
      const extra = [], local = [];
      let ok = true;
      for (const r of reads) {
        const key = r.name.text;
        if (keys.has(key)) { if (keys.get(key)) local.push({ from: r.getStart(sf), to: r.end, text: keys.get(key) }); else ok = false; }
        else if (declared.has(key)) ok = false;                        // `props.rows` beside a `rows` of the component's own: left for the rule that says it
        else { if (!extra.includes(key)) extra.push(key); local.push({ from: r.getStart(sf), to: r.end, text: key }); }
      }
      if (!ok) continue;
      // (written from its parts, on one line: a remark between two of them would swallow the rest of the line)
      const parts = pattern.elements.map((e) => ({ rest: !!e.dotDotDotToken, text: raw(e).replace(/\s*\n\s*/g, ' ') }));
      if (parts.some((x) => /\/\/|\/\*/.test(x.text))) continue;
      const text = `{ ${[...parts.filter((x) => !x.rest).map((x) => x.text), ...extra, ...parts.filter((x) => x.rest).map((x) => x.text)].join(', ')} }`;
      moved.push({ from: first.name.getStart(sf), to: first.name.end, text }, { from: st.getStart(sf), to: st.end, text: '\n'.repeat(raw(st).split('\n').length - 1) }, ...local);
      movedNotes.push({ line: lineOf(st), level: 'done', text: `\`${name}\` taken apart at the top of ${c.name}: its parts are the parameters` });
    }
    if (moved.length) return again(moved, (r) => r.notes.push(...movedNotes));

    const split = [];
    for (const c of components) for (const st of c.fn.body?.kind === K.Block ? c.fn.body.statements : []) {
      if (st.kind !== K.VariableStatement || st.declarationList.declarations.length < 2) continue;
      const ds = st.declarationList.declarations, word = st.declarationList.flags & ts.NodeFlags.Const ? 'const' : st.declarationList.flags & ts.NodeFlags.Let ? 'let' : 'var';
      for (let i = 1; i < ds.length; i++) split.push({ from: ds[i - 1].end, to: ds[i].getStart(sf), text: `; ${word} ` });
    }
    if (split.length) return again(split);

    const edits = [], renamed = [];
    for (const c of components) {
      const first = c.fn.parameters[0];
      if (first?.name.kind !== K.ObjectBindingPattern || !c.fn.body) continue;
      const given = new Map();              // the prop's name → the name it has inside
      for (const e of first.name.elements) if (e.propertyName?.kind === K.Identifier && e.name.kind === K.Identifier && e.propertyName.text !== e.name.text) given.set(e.propertyName.text, e.name.text);
      if (!given.size) continue;
      const declared = new Set();
      (function find(n) {
        if ((n.kind === K.VariableDeclaration || n.kind === K.Parameter || n.kind === K.BindingElement) && n.name.kind === K.Identifier) declared.add(n.name.text);
        if ((n.kind === K.FunctionDeclaration || n.kind === K.ClassDeclaration) && n.name) declared.add(n.name.text);
        ts.forEachChild(n, find);
      })(c.fn.body);
      const taken = new Set([...declared, ...first.name.elements.map((e) => (e.name.kind === K.Identifier ? e.name.text : ''))]);
      for (const [prop, inside] of given) {
        if (!declared.has(prop)) continue;
        let own = `own${prop[0].toUpperCase()}${prop.slice(1)}`;
        while (taken.has(own)) own += '_';
        taken.add(own);
        renamed.push({ line: lineOf(first), prop, inside, own, component: c.name });
        (function find(n) {
          if (n.kind === K.Identifier && n.text === prop) {
            const p = n.parent;
            const isKey = (p.kind === K.PropertyAccessExpression && p.name === n) || (p.kind === K.PropertyAssignment && p.name === n) || (p.kind === K.BindingElement && p.propertyName === n) || p.kind === K.JsxAttribute || (p.kind === K.MethodDeclaration && p.name === n) || (p.kind === K.PropertySignature && p.name === n) || (p.kind === K.QualifiedName && p.right === n);
            if (!isKey) edits.push({ from: n.getStart(sf), to: n.end, text: p.kind === K.ShorthandPropertyAssignment || (p.kind === K.BindingElement && !p.propertyName && p.parent.kind === K.ObjectBindingPattern) ? `${prop}: ${own}` : own });
            return;
          }
          ts.forEachChild(n, find);
        })(c.fn.body);
      }
    }
    if (edits.length) return again(edits, (r) => { for (const x of renamed) r.notes.push({ line: x.line, level: 'done', text: `the prop \`${x.prop}\` was called \`${x.inside}\` inside ${x.component}, which has its own \`${x.prop}\`: a parameter keeps the prop's name, so the component's own is \`${x.own}\` now. Give it a better name` }); });
  }

  // A name this file has of its own (a component called Scene, a helper called Mesh) keeps it: what
  // @clarity-js/gl calls the same is imported under another name (`Scene as GlScene`).
  const taken = new Set(components.map((c) => c.name));
  for (const s of others) { if (s.kind === K.VariableStatement) for (const d of s.declarationList.declarations) { if (d.name.kind === K.Identifier) taken.add(d.name.text); } else if (s.name?.text) taken.add(s.name.text); }
  for (const s of imports) { if (/^@react-three\/|^three$|^react(-dom)?(\/|$)/.test(s.moduleSpecifier.text)) continue; const c = s.importClause; if (c?.name) taken.add(c.name.text); for (const e of c?.namedBindings?.elements ?? []) taken.add(e.name.text); }
  const local = (name) => (taken.has(name) ? `Gl${name}` : name);
  for (const name of options.gl ?? []) gl.add(name);

  // ── what stood beside the components goes to a module of its own ──
  const base = filename.replace(/^.*[\\/]/, '').replace(/\.[jt]sx?$/, '');
  const namesOf = (pattern, out = []) => {
    if (pattern.kind === K.Identifier) out.push(pattern.text);
    else for (const e of pattern.elements ?? []) if (e.name) namesOf(e.name, out);
    return out;
  };
  const sharedNames = [];
  let sharedCode = '';
  for (const s of others) {
    const text = raw(s);
    let declared = [];
    if (s.kind === K.VariableStatement) declared = s.declarationList.declarations.flatMap((d) => namesOf(d.name));
    else if ((s.kind === K.FunctionDeclaration || s.kind === K.ClassDeclaration || s.kind === K.EnumDeclaration) && s.name) declared = [s.name.text];
    sharedNames.push(...declared);
    sharedCode += (declared.length && !/^export\b/.test(text) ? 'export ' : '') + text.replace(/^export\s+default\s+/, 'export ') + '\n\n';
  }
  const sharedName = `${base}.shared.${typed ? 'ts' : 'js'}`;

  // ── imports ──
  const coreNames = new Set();               // what the ported code needs from Clarity.js
  const out = [];
  const usedInShared = (name) => new RegExp(`\\b${name}\\b`).test(sharedCode);
  let sharedImports = '';
  for (const imp of imports) {
    const spec = imp.moduleSpecifier.text;
    if (spec === 'react' || spec === 'react-dom' || spec === 'react-dom/client' || spec === 'react/jsx-runtime') continue;
    if (/^@react-three\/(fiber|drei)$/.test(spec) || (isFiber && spec === 'three')) continue;        // what they gave is @clarity-js/gl's now
    let text = raw(imp);
    const clause = imp.importClause;
    const relative = spec.startsWith('.');
    const isComponent = options.isComponentFile ? options.isComponentFile(spec) : relative && !/\.(css|scss|sass|less|svg|png|jpe?g|gif|webp|json)$/.test(spec) && !!clause?.name && /^[A-Z]/.test(clause.name.text) && !/\.(js|ts)$/.test(spec);
    if (isComponent) {
      text = text.replace(/(['"])([^'"]+?)(?:\.[jt]sx?)?\1\s*;?\s*$/, (all, q, p) => `${q}${p}.clarity${q}`);
      done(imp, `import of ${spec}: taken to be a component that is ported too, so it now names ${spec.replace(/\.[jt]sx?$/, '')}.clarity`);
    }
    out.push({ imp, text: text.replace(/;\s*$/, '') });
    const locals = [clause?.name?.text, ...(clause?.namedBindings?.elements?.map((e) => e.name.text) ?? []), clause?.namedBindings?.name?.text].filter(Boolean);
    if (locals.some(usedInShared)) sharedImports += raw(imp) + '\n';
  }

  // ── a component ──
  function component(c) {
    const fn = c.fn;
    const lines = [];
    const state = new Map();                  // setter → state name
    const writers = new Map();                // a call that writes a state (its setter, a reducer's dispatch) → that state
    const follows = new Map();                // a computed → the states it is worked out from
    const snaps = [];                         // the functions being written that read a state after setting it
    const kept = new Map();                   // a const that holds markup → the markup (written where it is shown)
    const slots = new Set();                  // props whose type says they are markup: named slots
    const reactive = new Set();               // names whose reading follows a change: params, state, computed
    const elementRefs = new Set(), boxes = new Set();
    let propsName = null;                     // `props`, when the parameter is one name
    let restProps = false;                    // … and it is handed on whole: it stays, as the rest parameter
    const subst = new Map();                  // an identifier → what to write for it (the parts of a destructured list row)

    // refs put on an element are element refs; the others are boxes for a value
    const onElement = new Set();
    (function find(n) { if (n.kind === K.JsxAttribute && n.name.getText(sf) === 'ref' && n.initializer?.kind === K.JsxExpression && n.initializer.expression?.kind === K.Identifier) onElement.add(n.initializer.expression.text); ts.forEachChild(n, find); })(fn);

    // ── code, said again: setters are assignments, a ref is its element, props are names ──
    function code(node, inside = false) {
      const start = node.getStart(sf);
      const edits = [];
      const visit = (n) => {
        const e = edit(n);
        if (e !== null) { edits.push({ from: n.getStart(sf), to: n.end, text: e }); return; }
        ts.forEachChild(n, visit);
      };
      const whole = inside ? null : edit(node);
      if (whole !== null) return whole;
      ts.forEachChild(node, visit);
      let text = '', at = start;
      for (const e of edits.sort((a, b) => a.from - b.from)) { text += source.slice(at, e.from) + e.text; at = e.to; }
      return text + source.slice(at, node.end);
    }

    const isFunction = (n) => n.kind === K.ArrowFunction || n.kind === K.FunctionExpression || n.kind === K.FunctionDeclaration || n.kind === K.MethodDeclaration;
    const functionOf = (n) => { for (let p = n.parent; p; p = p.parent) if (isFunction(p)) return p; return null; };
    const isRead = (n) => { const p = n.parent; return !((p.kind === K.PropertyAccessExpression && p.name === n) || (p.kind === K.PropertyAssignment && p.name === n) || (p.kind === K.Parameter && p.name === n) || (p.kind === K.VariableDeclaration && p.name === n) || p.kind === K.BindingElement || p.kind === K.JsxAttribute || (p.kind === K.CallExpression && p.expression === n)); };
    /**
     * In React a function sees the values of the render it was made in: after `setCount(count + 1)`,
     * `count` is still the old value until the next render. Here an assignment is seen at once. So a
     * function that reads a state (or something worked out from it) after setting it keeps the value
     * from before: `{ name → { alias, after } }` for the names it has to read that way.
     */
    function staleReads(f) {
      const firstWrite = new Map();                    // state → where its first write ends
      (function walk(n) {
        if (n !== f && isFunction(n)) return;          // what a function inside does, it does later
        if (n.kind === K.CallExpression && n.expression.kind === K.Identifier && writers.has(n.expression.text)) { const st = writers.get(n.expression.text); if (!firstWrite.has(st)) firstWrite.set(st, n.end); }
        ts.forEachChild(n, walk);
      })(f.body);
      const alias = new Map();
      if (!firstWrite.size) return alias;
      (function walk(n) {
        if (n !== f && isFunction(n)) return;
        if (n.kind === K.Identifier && isRead(n)) {
          const states = firstWrite.has(n.text) ? [n.text] : [...(follows.get(n.text) ?? [])].filter((st) => firstWrite.has(st));
          const after = Math.min(...states.map((st) => firstWrite.get(st)));
          if (states.length && n.getStart(sf) >= after && !alias.has(n.text)) alias.set(n.text, { alias: `${n.text}Before`, after });
        }
        ts.forEachChild(n, walk);
      })(f.body);
      return alias;
    }
    /** A function's block, with the values it must read as they were taken at its top. */
    function bodyOf(f) {
      const alias = staleReads(f);
      if (!alias.size) return block(f.body);
      snaps.push({ fn: f, alias });
      const text = block(f.body);
      snaps.pop();
      const names = [...alias.keys()];
      done(f, `this function reads ${names.map((n) => `\`${n}\``).join(', ')} after setting ${names.length === 1 ? 'it' : 'state'}: in React that read gave the value from before the change, so the port reads ${names.map((n) => `\`${alias.get(n).alias}\``).join(', ')}, taken when the function starts. If the new value was meant, read \`${names[0]}\``);
      return text.replace(/^\{/, `{\n  ${names.map((n) => `const ${alias.get(n).alias} = ${n}`).join('; ')}`);
    }

    /** What to write instead of a node, or null to keep it (and look inside it). */
    function edit(n) {
      if (n.kind === K.CallExpression && n.expression.kind === K.Identifier && state.has(n.expression.text)) {
        const name = state.get(n.expression.text), arg = n.arguments[0] ? unparen(n.arguments[0]) : null;
        let value;
        if (!arg) value = 'undefined';
        else if ((arg.kind === K.ArrowFunction || arg.kind === K.FunctionExpression) && arg.parameters.length <= 1) {
          const param = arg.parameters[0]?.name;
          if (arg.kind === K.ArrowFunction && arg.body.kind !== K.Block && (!param || param.kind === K.Identifier)) {
            // setN((n) => n + 1): the value it gives, with the old value read by its name
            if (param && param.text !== name) subst.set(param.text, name);
            value = code(unparen(arg.body));
            if (param && param.text !== name) subst.delete(param.text);
            if (unparen(arg.body).kind === K.ObjectLiteralExpression) value = `(${value})`.replace(/^\(\((.*)\)\)$/s, '($1)');
          } else value = `(${code(arg)})(${name})`;
        } else value = code(arg);
        const statementLike = n.parent.kind === K.ExpressionStatement || (n.parent.kind === K.ArrowFunction && n.parent.body === n);
        return statementLike ? `${name} = ${value}` : `(${name} = ${value})`;
      }
      // a setter handed on as a value (`onOpen={setOpen}`): a function that sets, as React's did (a function it is given works the new value out from the old)
      if (n.kind === K.Identifier && state.has(n.text) && isRead(n) && n.parent.kind !== K.ShorthandPropertyAssignment) {
        const name = state.get(n.text);
        done(n, `${n.text} is handed on as a value: written as a function that sets \`${name}\``);
        return `((next) => { ${name} = typeof next === 'function' ? next(${name}) : next })`;
      }
      if (n.kind === K.PropertyAccessExpression && n.name.text === 'current' && n.expression.kind === K.Identifier && (elementRefs.has(n.expression.text) || boxes.has(n.expression.text))) return n.expression.text;
      if (n.kind === K.PropertyAccessExpression && propsName && !restProps && n.expression.kind === K.Identifier && n.expression.text === propsName) return n.name.text === 'children' ? 'children' : n.name.text;
      // a 3D node's place: `.rotation.y` there is `.rotation[1]` here (a node's position, rotation and scale are arrays)
      if (isFiber && n.kind === K.PropertyAccessExpression && /^[xyz]$/.test(n.name.text) && n.expression.kind === K.PropertyAccessExpression && /^(position|rotation|scale)$/.test(n.expression.name.text)) return `${code(n.expression)}[${'xyz'.indexOf(n.name.text)}]`;
      if (isFiber && n.kind === K.CallExpression && n.expression.kind === K.PropertyAccessExpression && /^set(Scalar)?$/.test(n.expression.name.text) && n.expression.expression.kind === K.PropertyAccessExpression && /^(position|rotation|scale)$/.test(n.expression.expression.name.text)) {
        const args = n.arguments.map((a) => code(a));
        return n.expression.name.text === 'setScalar' ? `${code(n.expression.expression)}.fill(${args[0]})` : `Object.assign(${code(n.expression.expression)}, [${args.join(', ')}])`;
      }
      if (isFiber && n.kind === K.CallExpression && /^THREE\.MathUtils\.degToRad$/.test(raw(n.expression)) && n.arguments[0]) return `((${code(n.arguments[0])}) * Math.PI / 180)`;
      if (n.kind === K.Identifier && snaps.length) {
        const snap = snaps[snaps.length - 1], hit = snap.alias.get(n.text);
        if (hit && n.getStart(sf) >= hit.after && functionOf(n) === snap.fn && isRead(n)) return n.parent.kind === K.ShorthandPropertyAssignment ? `${n.text}: ${hit.alias}` : hit.alias;
      }
      if ((n.kind === K.ArrowFunction || n.kind === K.FunctionExpression) && n.body.kind === K.Block && !snaps.some((x) => x.fn === n)) {
        const alias = staleReads(n);
        if (alias.size) {
          snaps.push({ fn: n, alias });
          const text = code(n, true);
          snaps.pop();
          const names = [...alias.keys()];
          done(n, `this function reads ${names.map((x) => `\`${x}\``).join(', ')} after setting state: the port reads the value from before the change (${names.map((x) => alias.get(x).alias).join(', ')}), as React did`);
          const at = n.body.getStart(sf) - n.getStart(sf);
          return text.slice(0, at + 1) + ` ${names.map((x) => `const ${alias.get(x).alias} = ${x}`).join('; ')};` + text.slice(at + 1);
        }
      }
      if (n.kind === K.Identifier && subst.has(n.text)) {
        const p = n.parent;
        const isName = (p.kind === K.PropertyAccessExpression && p.name === n) || (p.kind === K.PropertyAssignment && p.name === n) || (p.kind === K.Parameter && p.name === n) || (p.kind === K.VariableDeclaration && p.name === n) || p.kind === K.BindingElement || p.kind === K.JsxAttribute;
        if (p.kind === K.ShorthandPropertyAssignment) return `${n.text}: ${subst.get(n.text)}`;
        if (!isName) return subst.get(n.text);
      }
      if (n.kind === K.PropertyAssignment && n.parent.kind === K.ObjectLiteralExpression && n.parent.parent?.kind === K.JsxExpression && n.parent.parent.parent?.kind === K.JsxAttribute && n.parent.parent.parent.name.getText(sf) === 'style') {
        const key = n.name.kind === K.Identifier ? n.name.text : n.name.kind === K.StringLiteral ? n.name.text : null;
        const v = n.initializer.kind === K.PrefixUnaryExpression ? n.initializer.operand : n.initializer;
        if (key && !key.startsWith('--') && !UNITLESS.has(key)) {
          if (v.kind === K.NumericLiteral) { if (Number(v.text) !== 0) return `${raw(n.name)}: '${raw(n.initializer)}px'`; }
          else if (v.kind !== K.StringLiteral && v.kind !== K.NoSubstitutionTemplateLiteral && v.kind !== K.TemplateExpression) done(n, `style: React adds \`px\` to a bare number; here a value is written as it is. If \`${key}\` is a number, add the unit`);
        }
      }
      if (n.kind === K.TypeReference) {
        const name = n.typeName.kind === K.QualifiedName && n.typeName.left.kind === K.Identifier && n.typeName.left.text === 'React' ? n.typeName.right.text
          : n.typeName.kind === K.Identifier && fromReact.has(n.typeName.text) ? n.typeName.text : null;
        if (name) {
          const to = REACT_TYPE[name];
          if (to) return to.replace(/\$1/g, n.typeArguments?.[0] ? code(n.typeArguments[0]) : 'HTMLElement');
          todo(n, `the React type ${name} has no counterpart here: say what it is in the DOM's own terms`);
          return 'unknown';
        }
      }
      if (isJsx(n)) { todo(n, 'JSX kept in a value (a variable, an argument, a function\'s result): in Clarity markup lives in `render { }`. Make it a component, or a <when> where it is shown'); return `/* TODO(port): markup in a value */ null`; }
      return null;
    }
    /** The states a piece of code is worked out from (through other computeds too). */
    const statesIn = (node) => { const found = new Set(); (function walk(n) { if (n.kind === K.Identifier && isRead(n)) { if ([...writers.values()].includes(n.text)) found.add(n.text); for (const st of follows.get(n.text) ?? []) found.add(st); } ts.forEachChild(n, walk); })(node); return found; };
    const reads = (node) => { let hit = false; (function walk(n) { if (hit) return; if (n.kind === K.Identifier && (reactive.has(n.text) || reactive.has(subst.get(n.text)) || (propsName && n.text === propsName)) && !(n.parent.kind === K.PropertyAccessExpression && n.parent.name === n) && !(n.parent.kind === K.PropertyAssignment && n.parent.name === n)) { hit = true; return; } ts.forEachChild(n, walk); })(node); return hit; };
    /** How a part of a pattern is read from the whole: `.name`, or `['aria-label']` for a key that is not a name. */
    const memberOf = (e) => { const key = e.propertyName ?? e.name; const text = key.kind === K.StringLiteral ? key.text : key.getText(sf); return /^[A-Za-z_$][\w$]*$/.test(text) ? `.${text}` : key.kind === K.ComputedPropertyName ? `[${code(key.expression)}]` : `[${JSON.stringify(text)}]`; };
    const typeText = (t) => (typed && t ? `: ${code(t)}` : '');
    const indent = (text, by) => text.split('\n').map((l, i) => (i === 0 || !l.trim() ? l : by + l)).join('\n');
    /** A block's text, its lines moved left so that its closing brace is under its first line. (Whoever uses it indents it.) */
    const block = (node) => {
      const text = code(node);
      const lineStart = source.lastIndexOf('\n', node.getStart(sf)) + 1;
      const own = /^[ \t]*/.exec(source.slice(lineStart))[0].length;
      return text.split('\n').map((l, i) => (i === 0 ? l : l.slice(Math.min(own, /^[ \t]*/.exec(l)[0].length)))).join('\n');
    };

    // ── parameters ──
    const params = [];
    const propTypes = new Map();              // a prop's name → { type, optional }
    let propsInterface = null;
    const readPropTypes = (typeNode) => {
      if (!typeNode) return;
      let members = typeNode.kind === K.TypeLiteral ? typeNode.members : null;
      if (!members && typeNode.kind === K.TypeReference && typeNode.typeName.kind === K.Identifier) {
        const name = typeNode.typeName.text;
        if ((name === 'FC' || name === 'FunctionComponent' || name === 'PropsWithChildren') && typeNode.typeArguments?.[0]) return readPropTypes(typeNode.typeArguments[0]);
        const decl = types.find((t) => t.name.text === name);
        if (decl) { propsInterface = decl; members = decl.kind === K.InterfaceDeclaration ? decl.members : decl.type.kind === K.TypeLiteral ? decl.type.members : null; }
      }
      if (typeNode.kind === K.TypeReference && typeNode.typeName.kind === K.QualifiedName && /^(FC|FunctionComponent|PropsWithChildren)$/.test(typeNode.typeName.right.text) && typeNode.typeArguments?.[0]) return readPropTypes(typeNode.typeArguments[0]);
      for (const m of members ?? []) if (m.kind === K.PropertySignature && m.name && m.type) propTypes.set(m.name.getText(sf), { type: code(m.type), optional: !!m.questionToken, markup: /\b(ReactNode|ReactElement|JSX\.Element)\b/.test(raw(m.type)) && !/=>/.test(raw(m.type)) });
    };
    const first = fn.parameters[0];
    readPropTypes(first?.type ?? c.annotation);
    // types that could not be read from this file: the parameters are written without them, and it is said
    if (typed && (first?.type ?? c.annotation) && !propTypes.size && first) (function find(n) { if (n.kind === K.Identifier) keptForTypes.add(n.text); ts.forEachChild(n, find); })(first.type ?? c.annotation);       // (its import stays, for whoever writes them)
    if (typed && (first?.type ?? c.annotation) && !propTypes.size && first) todo(first, `the props' type (\`${raw(first.type ?? c.annotation).replace(/\s+/g, ' ').slice(0, 60)}\`) is not written out in this file (it is imported, or built from other types): the parameters have no types yet. Write them on the parameters`);
    const typedParam = (name) => { const t = propTypes.get(name); return typed && t ? `${name}${t.optional ? '?' : ''}: ${t.type}` : name; };
    let takesChildren = false;
    if (first?.name.kind === K.ObjectBindingPattern) {
      for (const e of first.name.elements) {
        const name = e.name.kind === K.Identifier ? e.name.text : null;
        if (!name) { todo(e, 'a prop taken apart in the parameter list: take the whole prop and read its parts in the component'); continue; }
        const prop = e.propertyName ? (e.propertyName.kind === K.StringLiteral ? e.propertyName.text : e.propertyName.getText(sf)) : name;
        if (e.dotDotDotToken) { params.push(`...${name}`); continue; }
        if (!/^[A-Za-z_$][\w$]*$/.test(prop)) { todo(e, `the prop '${prop}' is not a name a parameter can have: here it arrives with what is left (\`...rest\`), so \`${name}\` is \`rest['${prop}']\``); continue; }
        if (prop === 'children') { takesChildren = true; continue; }
        if (propTypes.get(prop)?.markup) { slots.add(name); done(e, `the prop ${prop} is markup (by its type): it is the named slot "${prop}", which a caller fills with <template slot="${prop}">…</template>`); continue; }
        if (prop !== name) subst.set(name, prop);              // { title: heading } → the parameter is `title`
        const t = propTypes.get(prop);
        const initial = e.initializer ? (isFiber && /colou?r$/i.test(prop) ? namedToHex(code(e.initializer)) : code(e.initializer)) : null;       // (a 3D colour here is '#rrggbb')
        params.push(e.initializer ? `${prop}${typed && t ? `: ${t.type}` : ''} = ${initial}` : typedParam(prop));
        reactive.add(prop);
      }
    } else if (first?.name.kind === K.Identifier) {
      propsName = first.name.text;
      // `props` handed on whole to one element (`<mesh {...props}>`): it is the rest parameter, and `props.x` reads from it
      let whole = 0, spread = 0;
      (function find(n) { if (n.kind === K.Identifier && n.text === propsName && n.parent !== first && !(n.parent.kind === K.PropertyAccessExpression && n.parent.expression === n)) { whole++; if (n.parent.kind === K.JsxSpreadAttribute) spread++; } ts.forEachChild(n, find); })(fn.body);
      if (whole && whole === spread) { restProps = true; params.push(`...${propsName}`); done(first, `\`${propsName}\` is handed on whole: it is the rest parameter \`...${propsName}\``); }
    }
    if (restProps) {
      /* nothing more to name */
    } else if (first?.name.kind === K.Identifier) {
      const used = new Set();
      (function find(n) { if (n.kind === K.PropertyAccessExpression && n.expression.kind === K.Identifier && n.expression.text === propsName) used.add(n.name.text); ts.forEachChild(n, find); })(fn.body);
      const names = propTypes.size ? [...propTypes.keys()] : [...used];
      for (const name of names) {
        if (name === 'children') { takesChildren = true; continue; }
        if (!/^[A-Za-z_$][\w$]*$/.test(name)) continue;            // 'aria-label', 'data-testid': not a name a parameter can have (they arrive with `...rest`)
        if (propTypes.get(name)?.markup) { slots.add(name); done(first, `the prop ${name} is markup (by its type): it is the named slot "${name}"`); continue; }
        params.push(typedParam(name)); reactive.add(name);
      }
      // `props` handed on whole (`{...props}`, `fn(props)`) has no name to become
      (function find(n) { if (n.kind === K.Identifier && n.text === propsName && !(n.parent.kind === K.PropertyAccessExpression && n.parent.expression === n) && n.parent !== first) todo(n, `\`${propsName}\` is used whole here: a Clarity component names its parameters (\`...rest\` takes what is left)`); ts.forEachChild(n, find); })(fn.body);
    }
    if (c.wrapper === 'forwardRef') todo(fn, 'forwardRef: in Clarity a `ref` written on a component reaches the element that spreads `...rest`, so the second parameter is not needed; check where it was used');
    if (c.wrapper === 'memo') done(fn, 'memo(): dropped. A Clarity component runs once; only what reads a changed value is updated');

    // ── the body ──
    const body = fn.body.kind === K.Block ? [...fn.body.statements] : [];
    const returns = [];                         // [{ test: node | null, jsx: node }]
    const decl = [];                            // lines of declarations, in order
    const say = (text) => decl.push(text);

    /** The hook a value comes from, seen through `(…)`, `!`, `as T` and `satisfies T`. */
    const hookOf = (init) => { let e = init ? unparen(init) : null; while (e && (e.kind === K.NonNullExpression || e.kind === K.AsExpression || e.kind === K.SatisfiesExpression)) e = unparen(e.expression); return e?.kind === K.CallExpression ? { call: e, name: calleeName(e) } : null; };
    const fnBodyAsBlock = (f) => (f.body.kind === K.Block ? bodyOf(f) : `{ return ${code(f.body)} }`);

    for (const s of body) {
      // return <jsx>, and the early ones
      if (s.kind === K.ReturnStatement) { returns.push({ test: null, node: s.expression ? unparen(s.expression) : null, at: s }); continue; }
      if (s.kind === K.IfStatement && !s.elseStatement) {
        const inner = s.thenStatement.kind === K.Block ? (s.thenStatement.statements.length === 1 ? s.thenStatement.statements[0] : null) : s.thenStatement;
        if (inner?.kind === K.ReturnStatement) { returns.push({ test: s.expression, node: inner.expression ? unparen(inner.expression) : null, at: s }); continue; }
      }

      if (s.kind === K.VariableStatement && s.declarationList.declarations.length === 1) {
        const d = s.declarationList.declarations[0];
        const hook = hookOf(d.initializer);
        const args = hook?.call.arguments ?? [];

        if (hook?.name === 'useState' && d.name.kind === K.ArrayBindingPattern) {
          const [value, setter] = d.name.elements;
          const name = value?.name?.text;
          if (name) {
            if (setter?.name) { state.set(setter.name.text, name); writers.set(setter.name.text, name); }
            const init = args[0] ? unparen(args[0]) : null;
            const lazy = init && init.kind === K.ArrowFunction && !init.parameters.length;
            const first = !init ? 'undefined' : lazy ? (init.body.kind === K.Block ? `(${code(init)})()` : code(init.body)) : code(init);
            say(`state ${name}${typeText(hook.call.typeArguments?.[0])} = ${first}`);
            reactive.add(name);
            continue;
          }
        }
        if (hook?.name === 'useReducer' && d.name.kind === K.ArrayBindingPattern && args.length >= 2) {
          const [value, dispatch] = d.name.elements;
          if (value?.name && dispatch?.name) {
            const name = value.name.text;
            say(`state ${name} = ${args[2] ? `(${code(args[2])})(${code(args[1])})` : code(args[1])}`);
            const reducerText = args[0].kind === K.Identifier ? code(args[0]) : `(${code(args[0])})`;
            say(`action ${dispatch.name.text}(action${typed && args[0].kind === K.Identifier ? `: Parameters<typeof ${reducerText}>[1]` : ''}) { ${name} = ${reducerText}(${name}, action) }`);
            reactive.add(name); writers.set(dispatch.name.text, name);
            done(s, `useReducer: ${name} is a state, and ${dispatch.name.text}(action) an action that runs the reducer`);
            continue;
          }
        }
        if (hook?.name === 'useMemo' && d.name.kind === K.Identifier && args[0]) {
          const f = unparen(args[0]);
          const value = (f.kind === K.ArrowFunction || f.kind === K.FunctionExpression) ? (f.body.kind === K.Block ? `(${code(f)})()` : code(unparen(f.body))) : `(${code(f)})()`;
          say(`computed ${d.name.text}${typeText(d.type ?? hook.call.typeArguments?.[0])} = ${/^\{/.test(value) ? `(${value})` : value}`);
          reactive.add(d.name.text); follows.set(d.name.text, statesIn(f));
          continue;
        }
        // const { rows, count } = useMemo(…), const [a, b] = useMemo(…): worked out once, and each part read from it
        if (hook?.name === 'useMemo' && args[0] && (d.name.kind === K.ObjectBindingPattern || d.name.kind === K.ArrayBindingPattern) && d.name.elements.every((e) => e.kind === K.BindingElement && e.name.kind === K.Identifier && !e.dotDotDotToken && !e.initializer)) {
          const f = unparen(args[0]);
          const value = (f.kind === K.ArrowFunction || f.kind === K.FunctionExpression) ? (f.body.kind === K.Block ? `(${code(f)})()` : code(unparen(f.body))) : `(${code(f)})()`;
          const names = d.name.elements.map((e) => e.name.text);
          let whole = names.length <= 2 ? names.map((n, i) => (i ? n[0].toUpperCase() + n.slice(1) : n)).join('And') : `${names[0]}AndOthers`;
          while (reactive.has(whole) || names.includes(whole)) whole += '_';
          say(`computed ${whole} = ${/^\{/.test(value) ? `(${value})` : value}`);
          reactive.add(whole); follows.set(whole, statesIn(f));
          d.name.elements.forEach((e, i) => { say(`computed ${e.name.text} = ${whole}${d.name.kind === K.ArrayBindingPattern ? `[${i}]` : `${memberOf(e)}`}`); reactive.add(e.name.text); follows.set(e.name.text, statesIn(f)); });
          done(s, `useMemo taken apart: the value is \`${whole}\`, and ${names.map((n) => `\`${n}\``).join(', ')} are read from it`);
          continue;
        }
        // useEffectEvent(fn): a function that always sees the latest values. Every function does, here
        if (hook?.name === 'useEffectEvent' && d.name.kind === K.Identifier && args[0]) {
          const f = unparen(args[0]);
          if (f.kind === K.ArrowFunction || f.kind === K.FunctionExpression) { say(functionAsAction(d.name.text, f)); continue; }
          if (f.kind === K.Identifier) { say(`const ${d.name.text} = ${code(f)}`); continue; }           // a function that has a name already
        }
        if (hook?.name === 'useCallback' && d.name.kind === K.Identifier && args[0]) {
          const f = unparen(args[0]);
          if (f.kind === K.ArrowFunction || f.kind === K.FunctionExpression) { say(functionAsAction(d.name.text, f)); continue; }
        }
        if (hook?.name === 'useRef' && d.name.kind === K.Identifier) {
          const name = d.name.text, t = hook.call.typeArguments?.[0];
          if (onElement.has(name)) { elementRefs.add(name); say(`ref ${name}${typeText(t)}`); }
          else { boxes.add(name); say(`let ${name}${typed && t ? `: ${code(t)}${args[0] ? '' : ' | undefined'}` : ''} = ${args[0] ? code(args[0]) : 'undefined'}`); done(s, `useRef: ${name} is not put on an element, so it is a plain variable (\`${name}.current\` is \`${name}\`)`); }
          continue;
        }
        if ((hook?.name === 'useContext' || hook?.name === 'useId') && (d.name.kind === K.Identifier || d.name.kind === K.ObjectBindingPattern || d.name.kind === K.ArrayBindingPattern)) {
          coreNames.add(hook.name);
          say(`const ${code(d.name)} = ${hook.name}(${args.map(code).join(', ')})`);
          continue;
        }
        if (hook?.name && HOOKS_WITHOUT_A_RULE.has(hook.name)) {
          todo(s, `${hook.name}: there is no rule for it`);
          say(`// TODO(port): ${raw(s).split('\n')[0]}`);
          continue;
        }
        if (hook?.name && /^use[A-Z]/.test(hook.name)) {
          if (fromReact.has(hook.name) || (hook.call.expression.kind === K.PropertyAccessExpression && /^React\./.test(raw(hook.call.expression)))) todo(s, `${hook.name} is React's, and ${d.name.kind === K.Identifier ? 'there is no rule for it' : 'what it gives is taken apart here in a way there is no rule for'}. The call is kept as it is, and will not run`);
          else todo(s, `${hook.name}() is a hook of this project: if it keeps state or runs effects it has to become a store, a plain function, or be written into the component. The call is kept as it is`);
          say(`const ${code(d.name)} = ${code(d.initializer)}        // TODO(port): a custom hook`);
          for (const n of namesOf(d.name)) reactive.add(n);
          continue;
        }

        // a function kept in a const
        const init = d.initializer ? unparen(d.initializer) : null;
        if (d.name.kind === K.Identifier && init && (isJsx(init) || ((init.kind === K.ConditionalExpression || init.kind === K.BinaryExpression) && holdsJsx(init)))) {
          kept.set(d.name.text, init);
          done(s, `${d.name.text} held markup: it is written where it is shown`);
          continue;
        }
        if (d.name.kind === K.Identifier && init && (init.kind === K.ArrowFunction || init.kind === K.FunctionExpression)) { say(functionAsAction(d.name.text, init)); continue; }

        // a value worked out while rendering: React works it out again on every render
        if (init && reads(init)) {
          if (d.name.kind === K.Identifier) { const value = code(init); say(`computed ${d.name.text}${typeText(d.type)} = ${/^\s*\{/.test(value) ? `(${value})` : value}`); reactive.add(d.name.text); follows.set(d.name.text, statesIn(init)); continue; }
          if (d.name.kind === K.ObjectBindingPattern && d.name.elements.every((e) => e.name.kind === K.Identifier && !e.dotDotDotToken && !e.initializer)) {
            const from = init.kind === K.Identifier ? code(init) : `(${code(init)})`;
            for (const e of d.name.elements) { say(`computed ${e.name.text} = ${from}${memberOf(e)}`); reactive.add(e.name.text); follows.set(e.name.text, statesIn(init)); }
            continue;
          }
          todo(s, 'a value taken apart from something that changes: it would be read once. Make each part a `computed`');
        }
        say(code(s).replace(/;\s*$/, ''));
        continue;
      }

      // useEffect(…) and its kin, as statements
      if (s.kind === K.ExpressionStatement) {
        const hook = hookOf(s.expression);
        if (hook && (hook.name === 'useEffect' || hook.name === 'useLayoutEffect') && hook.call.arguments[0]) {
          const f = unparen(hook.call.arguments[0]), deps = hook.call.arguments[1] ? unparen(hook.call.arguments[1]) : null;
          if (f.kind === K.ArrowFunction || f.kind === K.FunctionExpression) {
            let bodyText = fnBodyAsBlock(f);
            const touched = [...elementRefs].filter((r) => new RegExp(`\\b${r}\\b`).test(bodyText));
            if (deps?.kind === K.ArrayLiteralExpression && deps.elements.length === 0) say(`onMount ${bodyText}`);
            else {
              const plain = deps?.kind === K.ArrayLiteralExpression && deps.elements.every((e) => e.kind === K.Identifier && reactive.has(e.text));
              // An element is not there yet when an effect first runs: it waits for it.
              if (touched.length) { bodyText = bodyText.replace(/^\{/, `{\n  if (${touched.map((r) => `!${r}`).join(' || ')}) return`); done(s, `this effect reads the element ${touched.join(', ')}: it now waits until the element is there`); }
              if (plain && !touched.length) say(`effect on (${deps.elements.map((e) => e.text).join(', ')}) ${bodyText}`);
              else {
                say(`effect ${bodyText}`);
                if (deps && !plain) done(s, `useEffect with the dependencies ${raw(deps)}: written as \`effect { }\`, which follows whatever it reads. Check that it reads nothing it should not follow`);
              }
            }
            continue;
          }
        }
        if (hook?.name === 'useFrame' && hook.call.arguments[0]) {
          const f = unparen(hook.call.arguments[0]);
          if ((f.kind === K.ArrowFunction || f.kind === K.FunctionExpression) && f.parameters.every((p) => p.name.kind === K.Identifier)) {
            const st = f.parameters[0]?.name.text ?? null, dt = f.parameters[1]?.name.text ?? 'dt';
            let text = f.body.kind === K.Block ? bodyOf(f) : `{ ${code(f.body)} }`;
            // the time since the start: three's clock there, the second argument here
            let elapsed = false;
            if (st) { text = text.replace(new RegExp(`\\b${st}\\.clock\\.(?:elapsedTime|getElapsedTime\\(\\))`, 'g'), () => { elapsed = true; return 'elapsed'; }); if (new RegExp(`\\b${st}\\b`).test(text)) todo(s, `useFrame's first argument (\`${st}\`: three.js's state) is used for more than the clock: the camera, the pointer and the renderer come from <Scene onCreated={ (api) => … }> here`); }
            usesFrame = true;
            say(`onMount {\n  frame((${dt}${elapsed ? ', elapsed' : ''}) => ${text.split('\n').map((l, i) => (i ? '  ' + l : l)).join('\n')})\n}`);
            done(s, 'useFrame: `frame((dt, elapsed) => …)` in onMount. A node\'s position, rotation and scale are arrays here, and a rotation is [pitch, heading, roll]');
            continue;
          }
        }
        if (hook?.name && (HOOKS_WITHOUT_A_RULE.has(hook.name) || /^use[A-Z]/.test(hook.name))) { todo(s, `${hook.name}: there is no rule for it`); say(`// TODO(port): ${raw(s).split('\n')[0]}`); continue; }
        todo(s, 'a statement that ran on every render: in Clarity a component\'s body runs once. If it must follow a change, it is an `effect { }`');
        say(`onMount { ${code(s).replace(/;\s*$/, '')} }        // TODO(port): this ran on every render`);
        continue;
      }

      if (s.kind === K.FunctionDeclaration && s.name) { say(functionAsAction(s.name.text, s)); continue; }
      if (s.kind === K.InterfaceDeclaration || s.kind === K.TypeAliasDeclaration) { if (typed) say(raw(s)); continue; }

      todo(s, 'this statement has no rule: it is kept as a comment');
      say(raw(s).split('\n').map((l) => `// TODO(port): ${l}`).join('\n'));
    }
    if (fn.body.kind !== K.Block) returns.push({ test: null, node: unparen(fn.body), at: fn.body });

    /** A function of the component: an action when it is statements, a const when it is one expression. */
    function functionAsAction(name, f) {
      const isAsync = !!f.modifiers?.some((m) => m.kind === K.AsyncKeyword);
      const paramsText = f.parameters.map((p) => code(p)).join(', ');
      const ret = typed && f.type ? `: ${code(f.type)}` : '';
      if (f.body.kind === K.Block) return `action ${isAsync ? 'async ' : ''}${name}(${paramsText})${ret} ${bodyOf(f)}`;
      return `const ${name} = ${isAsync ? 'async ' : ''}(${paramsText})${ret} => ${code(f.body)}`;
    }

    // ── the markup ──
    const PAD = '  ';

    /** A handler: `() => setN(n + 1)` is the statement itself; anything else is the function. */
    function handlerText(e) {
      const f = unparen(e);
      if (f.kind === K.ArrowFunction && f.body.kind !== K.Block && !f.modifiers?.length) {
        const param = f.parameters[0]?.name;
        if (f.parameters.length === 0 || (f.parameters.length === 1 && param.kind === K.Identifier && param.text === 'e')) {
          const text = code(unparen(f.body));
          // (a statement in a handler is not parenthesised, and an object literal there would be a block)
          if (unparen(f.body).kind !== K.ObjectLiteralExpression) return text;
        }
      }
      return code(f);
    }

    function attributes(el, tag, isComponent) {
      const list = el.attributes.properties;
      const outAttrs = [];
      const get = (name) => list.find((a) => a.kind === K.JsxAttribute && a.name.getText(sf) === name);
      const exprOf = (a) => (a?.initializer?.kind === K.JsxExpression ? a.initializer.expression : null);

      // value + onChange that writes it back: two-way
      const skip = new Set();
      if (!isComponent && (tag === 'input' || tag === 'textarea' || tag === 'select')) {
        for (const [prop, field] of [['value', 'value'], ['checked', 'checked']]) {
          const v = exprOf(get(prop)), h = exprOf(get('onChange'));
          const f = h ? unparen(h) : null;
          if (v?.kind !== K.Identifier || !f || f.kind !== K.ArrowFunction || f.parameters.length !== 1 || f.parameters[0].name.kind !== K.Identifier) continue;
          const param = f.parameters[0].name.text;
          const call = unparen(f.body.kind === K.Block && f.body.statements.length === 1 && f.body.statements[0].kind === K.ExpressionStatement ? f.body.statements[0].expression : f.body);
          const written = (x) => { while (x && (x.kind === K.AsExpression || x.kind === K.NonNullExpression || x.kind === K.ParenthesizedExpression || x.kind === K.SatisfiesExpression)) x = x.expression; return x; };
          const writes = call.kind === K.CallExpression && call.expression.kind === K.Identifier && state.get(call.expression.text) === v.text && call.arguments.length === 1
            && new RegExp(`^${param}\\.(?:target|currentTarget)\\.${field}$`).test(raw(written(call.arguments[0])).replace(/\s+/g, ''));
          if (writes) { outAttrs.push(`bind:${prop}={ ${v.text} }`); skip.add(get(prop)); skip.add(get('onChange')); done(el, `<${tag}> value and onChange that writes it back: \`bind:${prop}\``); }
        }
      }

      for (const a of list) {
        if (skip.has(a)) continue;
        if (a.kind === K.JsxSpreadAttribute) { outAttrs.push(`{...${code(a.expression)}}`); continue; }
        const name = a.name.getText(sf), init = a.initializer;
        const value = !init ? null : init.kind === K.StringLiteral ? raw(init) : init.expression ? init.expression : null;
        if (name === 'key') { if (!el.__listKey) done(a, 'key on an element outside a list: dropped (only a <list> has a key)'); continue; }
        if (name === 'children') { todo(a, 'children handed over as a prop: write them inside the tag'); continue; }
        if (name === 'dangerouslySetInnerHTML') { todo(a, 'dangerouslySetInnerHTML: set it yourself in onMount (`ref el`, then `el.innerHTML = …`), after making sure the text is safe'); continue; }
        const event = /^on([A-Z]\w*)$/.exec(name);
        if (event && typeof value !== 'string' && value) {
          let type = event[1].toLowerCase();
          type = EVENT[type] ?? type;
          // React's onChange on a text field is the DOM's `input`
          if (!isComponent && type === 'change' && (tag === 'textarea' || (tag === 'input' && !/^["'](checkbox|radio|file|range|color)["']$/.test(get('type')?.initializer ? raw(get('type').initializer) : '')))) type = 'input';
          const written = isComponent ? event[1][0].toLowerCase() + event[1].slice(1) : type;
          outAttrs.push(`on:${written}={ ${handlerText(value)} }`);
          continue;
        }
        const attr = isComponent ? name : ATTRIBUTE[name] ?? name;
        if (value === null) outAttrs.push(attr);
        else if (typeof value === 'string') outAttrs.push(`${attr}=${value}`);
        else {
          if (holdsJsx(value) && isComponent) { todo(a, `the prop ${name} is handed markup: in Clarity that is a named slot (<template slot="${name}">…</template> inside the tag, <slot name="${name}" /> in the component)`); continue; }
          outAttrs.push(`${attr}={ ${code(value)} }`);
        }
      }
      return outAttrs.length ? ' ' + outAttrs.join(' ') : '';
    }

    // Markup is first a small tree: { text } | { code } | { open, close, children }. How it is laid
    // out on the page is decided when it is printed, because in Clarity (as in HTML) a line break
    // beside a piece of text is a space: an element that holds text is written on one line, so
    // that "{ n }. { name }" does not become "1 . Ada".
    const el = (open, close, children = []) => ({ open, close, children });

    const fiber = isFiber ? createFiber({ ts, sf, code, raw, todo, done, handlerText, unparen, el, tree: (x) => tree(x), gl, local }) : null;

    /** JSX text as React reads it: lines trimmed and joined by one space, blank lines gone. */
    function jsxText(textNode) {
      const lines = source.slice(textNode.pos, textNode.end).split(/\r\n|\n|\r/);        // (from `pos`: the node's own start skips the white space that matters here)
      const kept = [];
      lines.forEach((line, i) => {
        let l = line.replace(/\t/g, ' ');
        if (i !== 0) l = l.replace(/^ +/, '');
        if (i !== lines.length - 1) l = l.replace(/ +$/, '');
        if (l) kept.push(l);
      });
      return kept.join(' ');
    }

    /** The tree of a piece of markup: a list of nodes. */
    function tree(n) {
      n = unparen(n);
      if (!n || n.kind === K.NullKeyword || (n.kind === K.Identifier && n.text === 'undefined') || n.kind === K.FalseKeyword) return [];
      if (n.kind === K.JsxText) { const text = jsxText(n); return text ? [{ text }] : []; }
      if (n.kind === K.JsxExpression) return n.expression ? child(unparen(n.expression)) : [];
      if (n.kind === K.JsxFragment) return [el('<>', '</>', n.children.flatMap(tree))];
      if (n.kind === K.JsxSelfClosingElement || n.kind === K.JsxElement) {
        const open = n.kind === K.JsxElement ? n.openingElement : n;
        const tag = open.tagName.getText(sf);
        const isComponent = /^[A-Z]/.test(tag) || tag.includes('.');
        if (tag === 'React.Fragment' || tag === 'Fragment') return n.kind === K.JsxElement ? [el('<>', '</>', n.children.flatMap(tree))] : [];
        if (fiber?.handles(tag)) return fiber.node(n);
        const attrs = attributes(open, tag, isComponent);
        if (n.kind === K.JsxSelfClosingElement) return [el(`<${tag}${attrs} />`, null)];
        return [el(`<${tag}${attrs}>`, `</${tag}>`, n.children.flatMap(tree))];
      }
      return child(n);
    }

    /** What stands in `{ }` among children. */
    function child(e) {
      if (!e) return [];
      if (isJsx(e)) return tree(e);
      if (e.kind === K.JsxExpression) return child(unparen(e.expression));
      if (e.kind === K.NullKeyword || e.kind === K.FalseKeyword || e.kind === K.TrueKeyword || (e.kind === K.Identifier && e.text === 'undefined')) return [];
      if (e.kind === K.Identifier && e.text === 'children' && takesChildren) return [el('<slot />', null)];
      if (e.kind === K.Identifier && kept.has(e.text)) return child(kept.get(e.text));
      if (e.kind === K.Identifier && slots.has(e.text)) return [el(`<slot name="${e.text}" />`, null)];
      const slotProp = e.kind === K.PropertyAccessExpression && propsName && e.expression.kind === K.Identifier && e.expression.text === propsName ? e.name.text : null;
      if (slotProp && slots.has(slotProp)) return [el(`<slot name="${slotProp}" />`, null)];
      // renderFooter(user), children(user): a function handed over that gives markup
      if (e.kind === K.CallExpression) {
        const called = e.expression.kind === K.Identifier ? e.expression.text : e.expression.kind === K.PropertyAccessExpression && propsName && e.expression.expression.kind === K.Identifier && e.expression.expression.text === propsName ? e.expression.name.text : null;
        if (called && (/^render[A-Z]/.test(called) || called === 'children') && (reactive.has(called) || called === 'children')) {
          const slot = called === 'children' ? null : called.replace(/^render/, '').replace(/^./, (c) => c.toLowerCase());
          todo(e, `${called}(…) is a function that gives markup (a render prop): in Clarity that is a slot that hands values over: <slot${slot ? ` name="${slot}"` : ''} :value={ … } /> here, and <template${slot ? ` slot="${slot}"` : ''} let:value>…</template> where the component is used`);
        }
      }
      if (e.kind === K.PropertyAccessExpression && propsName && e.expression.kind === K.Identifier && e.expression.text === propsName && e.name.text === 'children') return [el('<slot />', null)];
      // a && <b/>
      if (e.kind === K.BinaryExpression && e.operatorToken.kind === K.AmpersandAmpersandToken && holdsJsx(e.right)) return [el(`<when test={ ${code(e.left)} }>`, '</when>', child(unparen(e.right)))];
      // a ? <b/> : <c/>
      if (e.kind === K.ConditionalExpression && (holdsJsx(e.whenTrue) || holdsJsx(e.whenFalse))) {
        const yes = child(unparen(e.whenTrue)), no = child(unparen(e.whenFalse));
        if (!yes.length) return no.length ? [el(`<when test={ !(${code(e.condition)}) }>`, '</when>', no)] : [];
        return [el(`<when test={ ${code(e.condition)} }>`, '</when>', no.length ? [...yes, el('<else>', '</else>', no)] : yes)];
      }
      // items.map((item, i) => <li key={item.id}>…</li>)
      if (e.kind === K.CallExpression && e.expression.kind === K.PropertyAccessExpression && e.expression.name.text === 'map' && e.arguments.length >= 1) {
        const f = unparen(e.arguments[0]);
        if ((f.kind === K.ArrowFunction || f.kind === K.FunctionExpression) && f.parameters.length >= 1 && f.parameters.length <= 2) {
          let row = f.body.kind === K.Block ? (f.body.statements.length === 1 && f.body.statements[0].kind === K.ReturnStatement ? f.body.statements[0].expression : null) : f.body;
          row = row ? unparen(row) : null;
          if (row && holdsJsx(row) && (isJsx(row) || row.kind === K.ConditionalExpression || row.kind === K.BinaryExpression)) {
            const p0 = f.parameters[0].name, p1 = f.parameters[1]?.name;
            let as = 'item';
            const added = [];
            if (p0.kind === K.Identifier) as = p0.text;
            else if (p0.kind === K.ObjectBindingPattern && p0.elements.every((x) => x.name.kind === K.Identifier && !x.dotDotDotToken && !x.initializer)) {
              for (const x of p0.elements) { subst.set(x.name.text, `${as}${memberOf(x)}`); added.push(x.name.text); }
              done(f.parameters[0], `a list row taken apart (${raw(p0)}): the row is \`${as}\`, and its parts are read from it`);
            } else todo(f.parameters[0], 'a list row taken apart in a way there is no rule for: the row is `item`, read its parts from it');
            const index = p1?.kind === K.Identifier ? p1.text : null;
            // the key comes off the row's first element and onto the list
            let keyText = '';
            const top = isJsx(row) ? (row.kind === K.JsxElement ? row.openingElement : row.kind === K.JsxSelfClosingElement ? row : null) : null;
            const keyAttr = top?.attributes.properties.find((a) => a.kind === K.JsxAttribute && a.name.getText(sf) === 'key');
            if (keyAttr?.initializer?.kind === K.JsxExpression && keyAttr.initializer.expression) {
              const k = keyAttr.initializer.expression;
              keyText = k.kind === K.Identifier && k.text === index ? '' : ` key={ ${code(k)} }`;
              top.__listKey = true;
            }
            const made = el(`<list items={ ${code(e.expression.expression)} } as="${as}"${index ? ` index="${index}"` : ''}${keyText}>`, '</list>', child(row));
            for (const name of added) subst.delete(name);
            return [made];
          }
        }
      }
      if (holdsJsx(e)) { todo(e, 'markup inside an expression there is no rule for (a function that returns JSX, a switch, an object of elements): write it with <when>, <list> or a component'); return [{ code: '/* TODO(port) */ null' }]; }
      return [{ code: code(e) }];
    }

    /** A node on one line. */
    const inline = (n) => (n.text !== undefined ? n.text.replace(/[{}]/g, (c) => `{ "${c}" }`) : n.code !== undefined ? `{ ${n.code} }` : n.close === null ? n.open : n.open + n.children.map(inline).join('') + n.close);
    /** The pieces of an opening tag: ['<Mesh', 'geometry="box"', 'args={ [1, 1, 1] }', '/>']. A space inside braces or quotes does not part two attributes. */
    function pieces(open) {
      const end = open.endsWith('/>') ? '/>' : '>';
      const text = open.slice(0, -end.length).trimEnd(), out = [];
      let depth = 0, quote = null, from = 0;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = null; continue; }
        if (ch === '"' || ch === "'" || ch === '`') quote = ch;
        else if (ch === '{') depth++;
        else if (ch === '}') depth--;
        else if (ch === ' ' && depth === 0) { if (i > from) out.push(text.slice(from, i)); from = i + 1; }
      }
      if (from < text.length) out.push(text.slice(from));
      return [...out, end];
    }
    /** An opening tag as lines: on one line when it fits in 100 columns, else one attribute to a line. */
    function opening(open, pad, after = '') {
      if ((pad + open + after).length <= 100 || open.includes('\n')) return [pad + open];
      const parts = pieces(open);
      if (parts.length < 4) return [pad + open];                  // a name and one attribute: there is nothing to part
      return [pad + parts[0], ...parts.slice(1, -1).map((a) => pad + PAD + a), pad + parts[parts.length - 1]];
    }
    /** Nodes as lines at `pad`. */
    function print(nodes, pad) {
      return nodes.flatMap((n) => {
        if (n.text !== undefined || n.code !== undefined) return [pad + inline(n)];
        if (n.close === null) return opening(n.open, pad);
        if (!n.children.length) { const lines = opening(n.open, pad, n.close); lines[lines.length - 1] += n.close; return lines; }
        // text among the children: on one line with the tag's end, as written (a line break beside text would be a space)
        if (n.children.some((c) => c.text !== undefined)) { const rest = n.children.map(inline).join('') + n.close, lines = opening(n.open, pad, rest); lines[lines.length - 1] += rest; return lines; }
        const one = inline(n);
        if (n.children.length === 1 && n.children[0].code !== undefined && (pad + one).length <= 100) return [pad + one];
        return [...opening(n.open, pad), ...print(n.children, pad + PAD), pad + n.close];
      });
    }

    // the returns: the early ones are tests around what follows
    const finalReturn = returns.find((r) => !r.test) ?? null;
    const early = returns.filter((r) => r.test && returns.indexOf(r) < (finalReturn ? returns.indexOf(finalReturn) : returns.length));
    function rendered(i) {
      if (i >= early.length) return finalReturn?.node ? tree(finalReturn.node) : [];
      const r = early[i];
      const yes = r.node ? tree(r.node) : [], rest = rendered(i + 1);
      if (!yes.length) return rest.length ? [el(`<when test={ !(${code(r.test)}) }>`, '</when>', rest)] : [];
      return [el(`<when test={ ${code(r.test)} }>`, '</when>', rest.length ? [...yes, el('<else>', '</else>', rest)] : yes)];
    }
    if (early.length) done(early[0].at, `${early.length === 1 ? 'an early return' : `${early.length} early returns`}: written as <when> around what follows`);
    const view = print(rendered(0), PAD + PAD);

    lines.push(`component ${c.name}${typed && fn.typeParameters?.length ? `<${fn.typeParameters.map((t) => code(t)).join(', ')}>` : ''}(${params.join(', ')}) {`);
    for (const d of decl) lines.push(PAD + indent(d, PAD));
    if (decl.length) lines.push('');
    lines.push(`${PAD}render {`);
    lines.push(...(view.length ? view : [`${PAD + PAD}<></>`]));
    lines.push(`${PAD}}`);
    lines.push('}');
    return { text: lines.join('\n'), propsInterface };
  }

  const made = components.map(component);

  // ── the file ──
  const body = made.map((m) => m.text).join('\n\n');
  const mentions = (name, text) => new RegExp(`\\b${name}\\b`).test(text);
  const isProps = (t) => made.some((m) => m.propsInterface === t) && !mentions(t.name.text, body + sharedCode);
  const kept = typed ? types.filter((t) => !isProps(t)) : [];
  // a type the module beside needs lives there (said once), and the component imports it when it uses it too
  const inShared = sharedCode.trim() ? kept.filter((t) => mentions(t.name.text, sharedCode) || kept.some((u) => u !== t && mentions(u.name.text, sharedCode) && mentions(t.name.text, raw(u)))) : [];
  const here = kept.filter((t) => !inShared.includes(t));

  const top = [];
  if (coreNames.size) top.push(`import { ${[...coreNames].sort().join(', ')} } from '@ozsarman/clarityjs'`);
  if (gl.size) top.push(`import { ${[...gl].sort().map((n) => (local(n) === n ? n : `${n} as ${local(n)}`)).join(', ')} } from '@clarity-js/gl'`);
  if (usesFrame) top.push(`import { frame } from '@ozsarman/clarityjs/game-loop'`);
  // An import the React file used and the port no longer does (a hook that became a rule, a type that
  // went with the props, a helper that moved to the module beside) is left out, name by name. One the
  // React file never used is none of the port's business: it stays.
  const usedBefore = new Set();
  for (const st of sf.statements) if (st.kind !== K.ImportDeclaration) (function find(n) { if (n.kind === K.Identifier) usedBefore.add(n.text); ts.forEachChild(n, find); })(st);
  const after = body + '\n' + here.map(raw).join('\n');
  const stays = (name) => mentions(name, after) || !usedBefore.has(name) || keptForTypes.has(name);
  for (const { imp, text } of out) {
    const clause = imp.importClause;
    if (!clause) { top.push(text); continue; }                         // imported for what it does (a stylesheet)
    const def = clause.name && stays(clause.name.text) ? clause.name.text : null;
    const nb = clause.namedBindings;
    const names = nb?.kind === K.NamespaceImport ? (stays(nb.name.text) ? `* as ${nb.name.text}` : null) : nb ? (nb.elements.some((e) => stays(e.name.text)) ? `{ ${nb.elements.filter((e) => stays(e.name.text)).map(raw).join(', ')} }` : null) : null;
    const all = (!clause.name || def) && (!nb || (nb.kind === K.NamespaceImport ? names : nb.elements.every((e) => stays(e.name.text))));
    if (all) { top.push(text); continue; }
    if (!def && !names) continue;
    top.push(`import ${clause.isTypeOnly ? 'type ' : ''}${[def, names].filter(Boolean).join(', ')} from ${/from\s*(['"][^'"]+['"])\s*$/.exec(text)?.[1] ?? raw(imp.moduleSpecifier)}`);
  }
  // What is React's own and is still used after the rules (flushSync, createPortal, a hook called in
  // a way no rule reads) would not run: it is said, at the line it is used.
  const plain = body.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const name of new Set([...fromReact, ...ofReact])) {
    if (coreNames.has(name) || !new RegExp(`(?<![.\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`).test(plain) || notes.some((n) => n.level === 'todo' && n.text.includes(name))) continue;
    let at = null;
    for (const c of components) (function find(n) { if (at) return; if (n.kind === K.Identifier && n.text === name) { at = n; return; } ts.forEachChild(n, find); })(c.fn);
    notes.push({ line: at ? lineOf(at) : 1, level: 'todo', text: `\`${name}\` is React's and is still used in the ported code: there is no rule for it here, and it is not imported any more` });
  }
  const sharedFrom = `./${typed ? sharedName.replace(/\.ts$/, '') : sharedName}`;
  const fromShared = sharedNames.filter((n) => mentions(n, body));
  const typesFromShared = inShared.map((t) => t.name.text).filter((n) => mentions(n, body + here.map(raw).join('\n')));
  if (fromShared.length) top.push(`import { ${fromShared.join(', ')} } from '${sharedFrom}'`);
  if (typesFromShared.length) top.push(`import type { ${typesFromShared.join(', ')} } from '${sharedFrom}'`);
  const typeText = here.length ? here.map(raw).join('\n\n') + '\n\n' : '';
  const clarity = (top.length ? top.join('\n') + '\n\n' : '') + typeText + body + '\n';

  let shared = null;
  if (sharedCode.trim()) {
    const sharedPlain = sharedCode.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    const inCore = [], lost = [];
    for (const name of new Set([...fromReact, ...ofReact])) if (new RegExp(`(?<![.\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`).test(sharedPlain)) (/^(createContext|useContext|useId)$/.test(name) ? inCore : lost).push(name);
    if (inCore.length) sharedImports = `import { ${inCore.sort().join(', ')} } from '@ozsarman/clarityjs'\n` + sharedImports;
    if (lost.length) notes.push({ line: lineOf(others[0]), level: 'todo', text: `${lost.map((n) => `\`${n}\``).join(', ')} (React's) ${lost.length === 1 ? 'is' : 'are'} used in what stood beside the component, now in ${sharedName}: there is no rule for ${lost.length === 1 ? 'it' : 'them'} there` });
    const exported = (t) => (/^export\b/.test(raw(t)) ? raw(t) : 'export ' + raw(t));
    shared = { name: sharedName, code: sharedImports + (sharedImports ? '\n' : '') + (inShared.length ? inShared.map(exported).join('\n') + '\n\n' : '') + sharedCode.trimEnd() + '\n' };
    notes.push({ line: lineOf(others[0]), level: 'done', text: `what stood beside the component${components.length > 1 ? 's' : ''} (${sharedNames.join(', ') || 'statements'}) is in ${sharedName}: a .clarity file holds imports, types, stores and components` });
  }
  notes.sort((a, b) => a.line - b.line);
  return { clarity, shared, components: components.map((c) => c.name), notes };
}
