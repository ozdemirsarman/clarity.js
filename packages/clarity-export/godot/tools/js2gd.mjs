// Clarity → Godot: plain JavaScript (the rules of a game: numbers, state, no drawing) as GDScript, by rule.
//   node tools/js2gd.mjs <file.js> <out.gd>
// It carries what it understands and refuses what it does not: a refusal names the line, and that file is one for
// a person or an agent. Whatever it writes is then held to the JavaScript by traces (see rules_test.gd): this tool
// does not ask to be trusted.
//
// How JavaScript's habits are kept:
//   numbers      every number is written as a float (1/120 is not 0), an index is turned into an int where it is used
//   truthiness   `if (x)` becomes x != 0.0, x != "" or JS.truthy(x), by what x is known to be
//   a || b       as a value: JS.or_(a, b);  as a test: or
//   %            fmod (JavaScript's % keeps the sign of the left side, as fmod does)
//   objects      Dictionary; arrays: Array; a module: one class, its functions its methods
//   names        kept as they are, so the two files can be read side by side; a name GDScript owns gets a _ after it
//
// A scene's own files (what moves the picture each frame) need more, and get it when a class name is given:
//   node tools/js2gd.mjs <file.js> <out.gd> --class Name --keep createRider:root,update
//   (--uses <file.json>: what the kept code calls of the files it was given as --module, by file. When the kept code
//   reaches a name from another of the scene's files that was not given, it says which ({"$needs": "./sky.js"}, exit
//   3): the exporter carries that file too and asks again. A file the kept code never reaches is not carried at all.)
//   a function that makes things   function makeX(){ let n; function step(){…}; return {step} } becomes a class: what
//                                  it keeps between calls are the class's variables, its inner functions the methods
//   a function inside a function   becomes a method of the same class; the outer function's variables it uses
//                                  move to the class, so both still see one value
//   what is kept                   only what the named parts (--keep) need to run: the code that builds meshes and
//                                  shader text is left behind, because the exporter already carried those as data
//   drawing objects                new Node / Geometry / Texture, material(), loadTexture() become their stand-ins
//                                  in clarity.gd, which are tied to the Godot scene's nodes by name
//   waiting                        promise.then(f): nothing waits for a file here, so f runs at once; but a promise a
//                                  thing holds in a field (voice.ended.then(f)) comes true later: JS.then_ hands f to it
//   await, try                     await x is x (nothing here waits); try { … } is its body (nothing here throws)
//   Map, Set                       a Dictionary: has, get, set, delete, add, clear, size; a Set's items are its keys
//   sound                          @clarity-js/audio becomes ClarityAudio (clarity_audio.gd); a clip's samples are data
//                                  the exporter wrote as files (trace-play.mjs), so the code that makes them stays behind
//   document.hidden                Clarity.hidden(): the window is minimised
//   what a making function holds   (--made <made.json> --as <file>) where the making itself cannot be carried (it
//                                  hangs on what the code that builds the meshes worked out: which part got a lamp,
//                                  where each section starts), the things the kept code holds on to are taken as the
//                                  play wrote them down (trace-play.mjs): the class starts with Clarity.made(…) and
//                                  its names are filled from there; none of the function's own statements is carried
// A page's script (component-of.mjs --page) needs the page's own few things, which ClarityPage (clarity_page.gd) stands in for:
//   window / document listeners    addEventListener('keydown' | 'keyup' | 'blur' | 'visibilitychange', f) and remove…:
//                                  ClarityPage.listen / unlisten; the page's runtime hands them Godot's keys and focus
//   matchMedia(q)                  ClarityPage.media(q): what the browser would answer (reduced motion: no)
//   document.querySelector(sel)    ClarityPage.query(sel): the part of the page with that class (a dialog: showModal, close, open)
//   document.documentElement.x =   left out: the page's language is in its words here
//   localStorage                   getItem / setItem / removeItem: JS.store_get / store_set / store_remove, a file in
//                                  the game's own user:// folder, so what a page keeps (a best time) is there next time
//   location, URLSearchParams      ClarityPage.location (a game has no address: its search is empty) and ClarityPage.Query
//   document.activeElement         ClarityPage.focused(): nothing holds the focus here; a part's focus() does nothing
//   a thing handed in later        let c; … c = given; c.m(…): JS.invoke, which calls m on an object or a table of functions
import fs from 'node:fs';
import { createRequire } from 'node:module';
const acorn = createRequire((process.env.CLARITY_REPO || '/home/claude/clarity-dev') + '/')('acorn');

const RESERVED = new Set('and as assert await break breakpoint class class_name const continue elif else enum extends for func if in is match namespace not or pass preload return self signal static super trait var void while yield PI TAU INF NAN true false null'.split(' '));
const GLOBALS = new Set('clamp min max abs sign floor ceil round sin cos tan asin acos atan atan2 sqrt pow exp log lerp step smoothstep fmod print range len str int float bool hash typeof wrap snapped move_toward get set call free load connect disconnect'.split(' '));
const MATH = { sin: 'sin', cos: 'cos', tan: 'tan', asin: 'asin', acos: 'acos', atan: 'atan', atan2: 'atan2', sqrt: 'sqrt', exp: 'exp', log: 'log', abs: 'absf', floor: 'floorf', ceil: 'ceilf', pow: 'pow', sign: 'signf', trunc: 'JS.trunc', hypot: 'JS.hypot', min: 'minf', max: 'maxf' };
const PREC = { '||': 1, '??': 1, '&&': 2, '==': 4, '!=': 4, '===': 4, '!==': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 8, '-': 8, '*': 9, '/': 9, '%': 9, '**': 11 };

class Refusal extends Error { constructor(what, node) { super(what); this.node = node; } }

export function js2gd(source, { name = 'Module', from = '', className = '', keep = null, modules = {}, made = null } = {}) {
  const CLASS = className;
  const ast = acorn.parse(source, { ecmaVersion: 2023, sourceType: 'module', locations: true });
  const notes = [], renamed = new Map(), fieldType = new Map(), fnReturn = new Map(), moduleNames = new Set();
  // a refusal over a name from another of the scene's own files (./sky.js) says which file: the exporter carries that
  // one too and asks again with it given (--module), so only what the kept code reaches is carried
  const refuse = (what, node, needs) => { const r = new Refusal(`${what} (line ${node?.loc?.start.line ?? '?'})`, node); if (needs) r.needs = needs; throw r; };
  const ownFile = (source) => (source.startsWith('./') || source.startsWith('../') ? source : undefined);
  const safe = (id) => { if (renamed.has(id)) return renamed.get(id); const to = id === '_' ? 'unused_' : RESERVED.has(id) || GLOBALS.has(id) ? id + '_' : id; renamed.set(id, to); return to; };       // a lone _ is not a name in GDScript
  const join = (a, b) => (a === b ? a : a == null ? b : b == null ? a : 'unknown');
  const num = (raw, asIndex) => { const n = Number(raw); if (asIndex && Number.isInteger(n)) return String(n); return Number.isInteger(n) && Math.abs(n) < 1e15 ? n + '.0' : String(n); };

  // ── a first look: what kind of thing each name and each field holds, wherever that can be seen ──
  const scopes = [new Map()];
  const typeOfName = (id) => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(id)) return scopes[i].get(id); return 'unknown'; };
  const setName = (id, t) => { const s = classScope && typeof member === 'function' && member(id) ? classScope : scopes.at(-1); s.set(id, s.has(id) ? join(s.get(id), t) : t); };
  function typeOf(n) {
    if (!n) return 'unknown';
    switch (n.type) {
      case 'Literal': return typeof n.value === 'number' ? 'float' : typeof n.value === 'string' ? 'string' : typeof n.value === 'boolean' ? 'bool' : 'unknown';
      case 'TemplateLiteral': return 'string';
      case 'ArrayExpression': return 'array';
      case 'ObjectExpression': return 'dict';
      case 'ArrowFunctionExpression': case 'FunctionExpression': return 'function';
      case 'NewExpression': return /^(Float32|Float64|Uint8|Uint16|Uint32|Int16|Int32)Array$/.test(n.callee.name ?? '') ? 'floats' : n.callee.name === 'Map' ? 'map' : n.callee.name === 'Set' ? 'set' : 'unknown';
      case 'AwaitExpression': return typeOf(n.argument);
      case 'Identifier': return typeOfName(n.name);
      case 'UnaryExpression': return n.operator === '!' ? 'bool' : n.operator === '-' || n.operator === '+' ? 'float' : 'unknown';
      case 'UpdateExpression': return 'float';
      case 'BinaryExpression': {
        if (['==', '!=', '===', '!==', '<', '>', '<=', '>=', 'in', 'instanceof'].includes(n.operator)) return 'bool';
        if (n.operator === '+') { const a = typeOf(n.left), b = typeOf(n.right); return a === 'string' || b === 'string' ? 'string' : a === 'float' || b === 'float' || a === 'int' || b === 'int' ? 'float' : 'unknown'; }
        return 'float';
      }
      case 'LogicalExpression': { const a = typeOf(n.left), b = typeOf(n.right); return a === b ? a : n.operator === '&&' && a === 'bool' ? b : 'unknown'; }
      case 'ConditionalExpression': { const a = typeOf(n.consequent), b = typeOf(n.alternate); return a === b ? a : 'unknown'; }
      case 'AssignmentExpression': return typeOf(n.right);
      case 'MemberExpression':
        if (n.object.type === 'Identifier' && n.object.name === 'Math') return 'float';
        if (!n.computed && n.property.name === 'length') return 'int';
        if (!n.computed) return fieldType.get(n.property.name) ?? 'unknown';
        return 'unknown';
      case 'CallExpression':
        if (n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && n.callee.object.name === 'Math') return 'float';
        if (n.callee.type === 'Identifier') return fnReturn.get(n.callee.name) ?? 'unknown';
        if (n.callee.type === 'MemberExpression' && ['some', 'every', 'includes', 'has'].includes(n.callee.property.name)) return 'bool';
        if (n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && n.callee.object.name === 'Number' && ['isFinite', 'isNaN', 'isInteger'].includes(n.callee.property.name)) return 'bool';
        if (n.callee.type === 'MemberExpression' && ['map', 'filter', 'slice', 'concat'].includes(n.callee.property.name)) return 'array';
        return 'unknown';
    }
    return 'unknown';
  }
  // fields: every value given to a property of that name, anywhere in the file (two passes, so that s.a = s.b settles)
  const walk = (n, fn) => { if (!n || typeof n.type !== 'string') return; fn(n); for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach((c) => walk(c, fn)); else if (v && typeof v.type === 'string') walk(v, fn); } };
  for (const top of ast.body) { const d = top.type === 'ExportNamedDeclaration' ? top.declaration : top; if (d?.type === 'FunctionDeclaration') moduleNames.add(d.id.name); if (d?.type === 'VariableDeclaration') for (const v of d.declarations) if (v.id.type === 'Identifier') { moduleNames.add(v.id.name); scopes[0].set(v.id.name, v.init?.type === 'ArrowFunctionExpression' ? 'function' : typeOf(v.init)); } }
  for (let pass = 0; pass < 3; pass++) {
    walk(ast, (n) => {
      if (n.type === 'ObjectExpression') for (const p of n.properties) if (p.type === 'Property' && !p.computed) { const key = p.key.name ?? p.key.value; fieldType.set(key, join(fieldType.get(key), p.shorthand ? 'unknown' : typeOf(p.value))); }
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && !n.left.computed) { const key = n.left.property.name; fieldType.set(key, join(fieldType.get(key), n.operator === '=' ? typeOf(n.right) : n.operator === '+=' ? join(fieldType.get(key) ?? 'float', typeOf(n.right) === 'string' ? 'string' : 'float') : 'float')); }
      if (n.type === 'UpdateExpression' && n.argument.type === 'MemberExpression' && !n.argument.computed) fieldType.set(n.argument.property.name, join(fieldType.get(n.argument.property.name), 'float'));
    });
    // what each function of the file gives back
    for (const top of ast.body) { const d = top.type === 'ExportNamedDeclaration' ? top.declaration : top; const fns = d?.type === 'FunctionDeclaration' ? [[d.id.name, d]] : d?.type === 'VariableDeclaration' ? d.declarations.filter((v) => v.init?.type === 'ArrowFunctionExpression').map((v) => [v.id.name, v.init]) : []; for (const [id, fn] of fns) { let t = null; if (fn.body.type !== 'BlockStatement') t = typeOf(fn.body); else walk(fn.body, (n) => { if (n.type === 'ReturnStatement') t = join(t, n.argument ? typeOf(n.argument) : 'unknown'); }); fnReturn.set(id, t ?? 'unknown'); } }
  }

  // ── for a scene's file: who declares what, what sits inside what, and what the kept parts need ──
  const GL = '@clarity-js/gl', AUDIO = '@clarity-js/audio', LOOP = '@ozsarman/clarityjs/game-loop';
  // the scene's other files, carried already: a class (--module ./sky.js=SkateSky) or a script of functions
  // (--module ./ride.js=res://skate/game/ride_auto.gd), held once by the class that uses it
  const moduleVars = new Map();
  const calledOf = new Map();         // what the kept code calls of the scene's other files: source → the names
  const moduleOf = (source) => { const to = modules[source]; if (!to) return null; if (!to.startsWith('res://')) return to;
    if (!moduleVars.has(source)) moduleVars.set(source, { name: '_' + to.split('/').pop().replace(/\.gd$/, '').replace(/\W/g, '_'), path: to });
    return CLASS ? `${CLASS}.${moduleVars.get(source).name}` : moduleVars.get(source).name; };
  const imports = new Map();          // local name → { source, imported }
  for (const top of ast.body) if (top.type === 'ImportDeclaration') for (const sp of top.specifiers) imports.set(sp.local.name, { source: top.source.value, imported: sp.imported?.name ?? 'default' });
  const isFn = (n) => !!n && (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression');
  const infos = new Map();            // function node → what is known about it
  const MODULE = { node: ast, parent: null, name: '', locals: new Map(), nested: [], top: null, all: [] };
  const declNames = (pattern, out) => { if (!pattern) return; if (pattern.type === 'Identifier') out.push(pattern.name); else if (pattern.type === 'AssignmentPattern') declNames(pattern.left, out); else if (pattern.type === 'ArrayPattern') pattern.elements.forEach((e) => declNames(e, out)); else if (pattern.type === 'ObjectPattern') pattern.properties.forEach((q) => declNames(q.value ?? q.argument, out)); else if (pattern.type === 'RestElement') declNames(pattern.argument, out); };
  const inlinedFns = new Set();       // callbacks written out in place: list.forEach(x => …) as a loop
  function build(node, info) {
    if (!node || typeof node.type !== 'string') return;
    if (isFn(node)) {
      const me = { node, parent: info, name: node.id?.name ?? '', locals: new Map(), nested: [], top: null, all: [] };
      me.top = info === MODULE ? me : info.top; infos.set(node, me); info.nested.push(me); if (me.top !== me) me.top.all.push(me);
      if (node.type === 'FunctionDeclaration') info.locals.set(node.id.name, { name: node.id.name, fn: info, kind: 'function', fnNode: node });
      const names = []; node.params.forEach((q) => declNames(q, names)); names.forEach((x) => me.locals.set(x, { name: x, fn: me, kind: 'param' }));
      node.params.forEach((q) => { if (q.type === 'AssignmentPattern') build(q.right, me); });
      build(node.body, me);
      const last = node.body.type === 'BlockStatement' ? node.body.body.at(-1) : null;
      if (last?.type === 'ReturnStatement' && last.argument?.type === 'ObjectExpression') { me.returns = last.argument; me.returnStatement = last; for (const q of last.argument.properties) if (q.type === 'Property' && isFn(q.value)) infos.get(q.value).returnedMethod = true; }
      return;
    }
    if (node.type === 'VariableDeclarator') {
      const names = []; declNames(node.id, names);
      for (const x of names) info.locals.set(x, { name: x, fn: info, kind: 'var', init: node.init, fnNode: node.id.type === 'Identifier' && isFn(node.init) ? node.init : null, declarator: node });
      build(node.init, info); if (node.id.type === 'Identifier' && isFn(node.init)) infos.get(node.init).name = node.id.name;
      return;
    }
    if (node.type === 'Property' && isFn(node.value) && !node.computed) { build(node.value, info); infos.get(node.value).name = node.key.name ?? String(node.key.value); return; }
    if (node.type === 'ExpressionStatement' && node.expression.type === 'CallExpression' && node.expression.callee.type === 'MemberExpression' && node.expression.callee.property.name === 'forEach' && isFn(node.expression.arguments[0])) inlinedFns.add(node.expression.arguments[0]);
    for (const k in node) { if (k === 'loc') continue; const v = node[k]; if (Array.isArray(v)) v.forEach((c) => build(c, info)); else if (v && typeof v.type === 'string') build(v, info); }
  }
  build(ast, MODULE);
  // a making function whose things the play wrote down (--made): its kept code is carried, what it holds is taken from there
  if (made) for (const T of MODULE.nested) if (T.name && made.held[T.name] && T.returns) T.captured = true;
  const capturedNames = {};
  const classNames = new Set(ast.body.map((top) => (top.type === 'ExportNamedDeclaration' ? top.declaration : top)).filter((d) => d?.type === 'ClassDeclaration').map((d) => d.id.name));
  // x.field.then(f): a promise a thing keeps in a field (a voice's `ended`) comes true later, unlike a file being loaded
  const later = (callee) => callee.object.type === 'MemberExpression' && !callee.object.computed;
  const resolve = (id, info) => { for (let f = info; f; f = f.parent) if (f.locals.has(id)) return f.locals.get(id); return null; };
  const lifted = (f) => f !== MODULE && f.parent !== MODULE && !inlinedFns.has(f.node) && (f.node.type === 'FunctionDeclaration' || !!f.returnedMethod || f.isThen || (!f.isLater && f.node.body.type === 'BlockStatement' && !(f.node.body.body.length === 1 && f.node.body.body[0].type === 'ReturnStatement')));
  // every name `node` uses (not the ones it declares): cb(identifier, info, role), role 'read' | 'write' | 'mutate'
  function uses(node, info, cb, role = 'read') {
    if (!node || typeof node.type !== 'string') return;
    switch (node.type) {
      case 'Identifier': return cb(node, info, role);
      case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression': { const me = infos.get(node); node.params.forEach((q) => { if (q.type === 'AssignmentPattern') uses(q.right, me, cb); }); return uses(node.body, me, cb); }
      case 'MemberExpression': uses(node.object, info, cb, role === 'read' ? 'read' : 'mutate'); if (node.computed) uses(node.property, info, cb); return;
      case 'Property': if (node.computed) uses(node.key, info, cb); return uses(node.value, info, cb);
      case 'VariableDeclarator': return uses(node.init, info, cb);
      case 'AssignmentExpression': uses(node.left, info, cb, 'write'); return uses(node.right, info, cb);
      case 'UpdateExpression': return uses(node.argument, info, cb, 'write');
      case 'CallExpression': if (node.callee.type === 'MemberExpression' && node.callee.property.name === 'then' && isFn(node.arguments[0])) { if (later(node.callee)) infos.get(node.arguments[0]).isLater = true; else infos.get(node.arguments[0]).isThen = true; } break;
      case 'BreakStatement': case 'ContinueStatement': case 'ImportDeclaration': return;
    }
    for (const k in node) { if (k === 'loc') continue; const v = node[k]; if (Array.isArray(v)) v.forEach((c) => uses(c, info, cb)); else if (v && typeof v.type === 'string') uses(v, info, cb); }
  }
  uses(ast, MODULE, (id, info, role) => { const v = resolve(id.name, info); if (!v || v.fn === MODULE || v.fn === info) return; (v.capturedBy ??= new Set()).add(info); if (role === 'write') v.writtenInside = true; });
  for (const f of infos.values()) if (f.returns && f.top === f) for (const q of f.returns.properties) if (q.type === 'Property' && q.value.type === 'Identifier') { const v = resolve(q.value.name, f); if (v && v.fn === f) v.returned = q.key.name ?? String(q.key.value); }

  // what is kept: start from the named parts and follow what they read, call and change
  const keepsTeardown = !!keep && Object.values(keep).some((list) => list.some((k) => k === 'dispose' || k === 'destroy'));
  const DCE = !!keep, liveVars = new Set(), liveFns = new Set(), mentioned = new Set();
  const PURE = new Set(['Math', 'Object', 'Array', 'Number', 'String', 'JSON', 'Boolean', 'Promise']);
  const PURE_METHODS = new Set(['map', 'filter', 'slice', 'concat', 'reduce', 'some', 'every', 'includes', 'indexOf', 'join', 'at', 'find', 'findIndex', 'flat', 'keys', 'values', 'entries', 'toFixed', 'padStart', 'split', 'trim']);
  const rootOf = (n) => { while (n && (n.type === 'MemberExpression' || n.type === 'CallExpression' || n.type === 'ChainExpression')) n = n.type === 'MemberExpression' ? n.object : n.type === 'ChainExpression' ? n.expression : n.callee; return n; };
  const propOf = (o, key) => (o?.type === 'ObjectExpression' ? o.properties.find((q) => q.type === 'Property' && !q.computed && (q.key.name ?? q.key.value) === key)?.value : null);
  const audioOf = (n, info) => (n?.type === 'Identifier' && !resolve(n.name, info) && imports.get(n.name)?.source === AUDIO ? imports.get(n.name).imported : null);
  // audio.sound(samples, options): the samples are data the exporter carried (trace-play.mjs), so only the options are needed
  const audioSound = (n, info) => n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && n.callee.property.name === 'sound' && audioOf(n.callee.object, info) === 'audio';
  const glOf = (callee, info) => (callee?.type === 'Identifier' && !resolve(callee.name, info) && imports.get(callee.name)?.source === GL ? imports.get(callee.name).imported : null);
  // a mesh is carried as data already; of its attributes only those the scene rewrites each frame matter here
  const dynamicAttributes = (o) => { const a = propOf(o, 'attributes'); if (a?.type !== 'ObjectExpression') return []; return a.properties.filter((q) => q.type === 'Property' && propOf(q.value, 'dynamic')?.value === true).map((q) => ({ name: q.key.name ?? String(q.key.value), value: propOf(q.value, 'data') })); };
  const callFn = (fi) => { if (fi) liveFns.add(fi); };
  function reads(node, info) {        // everything `node` needs in order to be worked out is kept
    if (!node || typeof node.type !== 'string') return;
    if (audioSound(node, info)) return reads(node.arguments[1], info);
    if (node.type === 'NewExpression' || node.type === 'CallExpression') {
      const g = glOf(node.callee, info);
      if (g === 'Geometry') { for (const d of dynamicAttributes(node.arguments[0])) reads(d.value, info); return; }
      if (g === 'Node') { const geo = node.arguments[0]; if (geo && glOf(geo.callee, info) === 'Geometry') reads(geo, info); return reads(node.arguments[1], info); }      // a node's mesh is data already: it is kept only if something else here works on it
      if (g === 'material') return reads(propOf(node.arguments[0], 'uniforms'), info);
      if (g === 'loadTexture') return reads(node.arguments[0], info);
    }
    if (isFn(node)) return callFn(infos.get(node));
    if (node.type === 'Identifier') { const v = resolve(node.name, info); if (v) { liveVars.add(v); if (v.fnNode) callFn(infos.get(v.fnNode)); } return; }
    if (node.type === 'MemberExpression') { reads(node.object, info); if (node.computed) reads(node.property, info); else mentioned.add(node.property.name); return; }
    if (node.type === 'Property') { if (node.computed) reads(node.key, info); return reads(node.value, info); }
    for (const k in node) { if (k === 'loc') continue; const v = node[k]; if (Array.isArray(v)) v.forEach((c) => reads(c, info)); else if (v && typeof v.type === 'string') reads(v, info); }
  }
  // drawing objects, and the lists and tables that hold them: changing something through such a list reaches the scene
  const isGL = (v) => (v?.init?.type === 'NewExpression' || v?.init?.type === 'CallExpression') && !!glOf(v.init.callee, v.fn);
  const holders = new Set();
  { const every = (node, info, cb) => { if (!node || typeof node.type !== 'string') return; if (isFn(node)) info = infos.get(node); cb(node, info); for (const k in node) { if (k === 'loc') continue; const v = node[k]; if (Array.isArray(v)) v.forEach((c) => every(c, info, cb)); else if (v && typeof v.type === 'string') every(v, info, cb); } };
    const scene = (n, info) => { if (n?.type !== 'Identifier') return false; const v = resolve(n.name, info); return isGL(v) || holders.has(v); };
    for (let again = true; again;) { again = false; const add = (v) => { if (v && !isGL(v) && !holders.has(v)) { holders.add(v); again = true; } };
      every(ast, MODULE, (n, info) => {
        if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && ['push', 'unshift', 'add', 'set'].includes(n.callee.property.name) && n.arguments.some((x) => scene(x, info))) { const r = rootOf(n.callee.object); if (r?.type === 'Identifier') add(resolve(r.name, info)); }
        if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && scene(n.right, info)) { const r = rootOf(n.left); if (r?.type === 'Identifier') add(resolve(r.name, info)); }
        if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && (n.init?.type === 'ArrayExpression' ? n.init.elements : n.init?.type === 'ObjectExpression' ? n.init.properties.map((q) => q.value) : []).some((x) => scene(x, info))) add(resolve(n.id.name, info));
      }); } }
  // made on the spot and held by this name only; a part of the page asked for (document.querySelector) is the page's, not made here
  const fresh = (v) => v.kind === 'var' && !!v.init && !['Identifier', 'MemberExpression', 'ConditionalExpression', 'LogicalExpression', 'ChainExpression', 'AwaitExpression'].includes(v.init.type)
    && !(v.init.type === 'CallExpression' && ['document', 'window'].includes(rootOf(v.init.callee)?.name) && !resolve(rootOf(v.init.callee).name, v.fn));
  const inside = (f, frame) => { for (; f; f = f.parent) if (f === frame) return true; return false; };
  const busy = new Set();
  function mutatesParam(fi, index, depth = 0) {       // may a call change what it is handed in this place?
    const p = fi.node.params[index]; const name = p?.type === 'Identifier' ? p.name : p?.type === 'AssignmentPattern' ? p.left.name : null;
    if (!name || depth > 4) return true;
    let yes = false;
    uses(fi.node.body, fi, (id, at, role) => { if (id.name === name && resolve(id.name, at) === fi.locals.get(name) && role === 'mutate') yes = true; });
    if (yes) return true;
    walk(fi.node.body, (n) => {
      if (n.type !== 'CallExpression') return;
      if (n.callee.type === 'MemberExpression' && rootOf(n.callee.object)?.name === name && !PURE_METHODS.has(n.callee.property.name)) yes = true;
      n.arguments.forEach((a, i) => { if (a.type === 'Identifier' && a.name === name && n.callee.type === 'Identifier') { const v = resolve(n.callee.name, fi); if (v?.kind === 'param') return; if (!v?.fnNode || mutatesParam(infos.get(v.fnNode), i, depth + 1)) yes = true; } });
    });
    return yes;
  }
  function bodyEffect(fi, frame = fi) {           // does calling it change anything kept, or anything outside itself (or outside `frame`, the function it is weighed for)?
    if (!inside(fi, frame)) frame = fi;
    if (busy.has(fi)) return false; busy.add(fi);
    let yes = false; const b = fi.node.body;
    if (b.type !== 'BlockStatement') yes = effect(b, fi, frame); else { const visit = (st) => { if (yes || !st || typeof st.type !== 'string' || isFn(st)) return; if (st.type === 'ExpressionStatement') { if (effect(st.expression, fi, frame)) yes = true; return; } if (st.type === 'VariableDeclaration') { for (const d of st.declarations) if (effect(d.init, fi, frame)) yes = true; return; } for (const k in st) { if (k === 'loc') continue; const v = st[k]; if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') { if (/Statement$/.test(v.type) || v.type === 'VariableDeclaration') visit(v); else if (effect(v, fi, frame)) yes = true; } } }; b.body.forEach(visit); }
    busy.delete(fi); return yes;
  }
  function effect(e, info, frame) { const r = effect_(e, info, frame); if (r && process.env.JS2GD_TRACE && e?.loc && (e.type === 'CallExpression' || e.type === 'AssignmentExpression')) console.log(`  effect: line ${e.loc.start.line} ${e.type} in ${info.name} for ${frame?.name ?? '-'}: ${source.slice(e.start, Math.min(e.end, e.start + 60)).replace(/\n/g, ' ')}`); return r; }
  function effect_(e, info, frame) {   // does working out `e` change something kept (or something not this file's)?
    if (!e || typeof e.type !== 'string' || isFn(e)) return false;
    switch (e.type) {
      case 'AssignmentExpression': case 'UpdateExpression': {
        const target = e.type === 'UpdateExpression' ? e.argument : e.left, r = rootOf(target);
        if (e.type === 'AssignmentExpression' && effect(e.right, info, frame)) return true;
        if (r?.type !== 'Identifier') return true;
        const v = resolve(r.name, info); if (!v) return true;
        if (frame && inside(v.fn, frame)) return target.type !== 'Identifier' && !fresh(v) && v.kind !== 'param';       // its own; what was handed in is weighed where it is handed over
        if (target.type === 'Identifier') return liveVars.has(v);
        return liveVars.has(v) || !fresh(v) || (holders.has(v) && target.object !== r);
      }
      case 'NewExpression': return e.arguments.some((a) => effect(a, info, frame));
      case 'CallExpression': {
        if (e.arguments.some((a) => effect(a, info, frame))) return true;
        // a function handed over may be called there: what it does counts here
        const weigh = (fi) => bodyEffect(fi, frame ?? fi);
        if (e.arguments.some((a) => (isFn(a) ? weigh(infos.get(a)) : a.type === 'Identifier' && !!resolve(a.name, info)?.fnNode && weigh(infos.get(resolve(a.name, info).fnNode))))) return true;
        const c = e.callee;
        if (c.type === 'Identifier') {
          const v = resolve(c.name, info);
          if (!v) {
            if (!imports.has(c.name)) return !['Number', 'String', 'Boolean', 'parseFloat', 'parseInt', 'isNaN'].includes(c.name);
            const from = imports.get(c.name).source;
            if (moduleOf(from) || from === LOOP) return true;
            // a function of another of the scene's files that was not given (its code is not read here): it may change
            // what it is handed. What a kept function was itself handed from outside (the scene's api in update(state,
            // api)) is reached that way, so such a call counts, and the file is then asked for; a call that is handed
            // only what the making code made on the spot is part of the making
            return !!ownFile(from) && e.arguments.some((a) => { const r = a.type === 'Identifier' ? a : a.type === 'MemberExpression' ? rootOf(a) : null; if (r?.type !== 'Identifier') return false;
              const av = resolve(r.name, info); return !!av && av.kind === 'param' && av.fn.top !== av.fn && !(frame && inside(av.fn, frame)); });
          }
          if (!v.fnNode) { if (v.kind === 'param') return !!(keep && v.fn?.parent === MODULE && keep[v.fn.name]);        // handed in: counted where it was handed over; but what the host handed a component (onLoad, onStatus) reaches the host

            return frame && inside(v.fn, frame) ? !fresh(v) : liveVars.has(v) || !fresh(v); }      // one made here and kept in a name: its doing stays with it
          const fi = infos.get(v.fnNode);
          if (weigh(fi)) return true;
          return e.arguments.some((a, i) => { if (a.type !== 'Identifier') return false; const av = resolve(a.name, info); return !!av && (liveVars.has(av) || !fresh(av)) && !(frame && inside(av.fn, frame) && (fresh(av) || av.kind === 'param')) && mutatesParam(fi, i); });
        }
        if (c.type === 'MemberExpression') {
          if (c.property.name === 'then' || c.property.name === 'catch') return (isFn(e.arguments[0]) && weigh(infos.get(e.arguments[0]))) || effect(c.object, info, frame);
          const r = rootOf(c.object);
          if (r?.type === 'Identifier') {
            if (PURE.has(r.name) && !resolve(r.name, info)) return false;
            const v = resolve(r.name, info); if (!v) return !imports.has(r.name);
            if (PURE_METHODS.has(c.property.name)) return false;
            if (v.fnNode && c.object === r) return weigh(infos.get(v.fnNode));
            if (isGL(v)) return true;      // a drawing object: asking it to do something reaches the screen
            // a thing a function of another of the scene's files made (const sound = makeAudio()): asking it to do something reaches what that file holds
            if (v.init?.type === 'CallExpression' && v.init.callee.type === 'Identifier' && !resolve(v.init.callee.name, v.fn) && !!ownFile(imports.get(v.init.callee.name)?.source ?? '')) return true;
            if (frame && inside(v.fn, frame)) return !fresh(v) && v.kind !== 'param';
            return liveVars.has(v) || !fresh(v);
          }
          return effect(c.object, info, frame);        // something made on the spot: [..].reverse(), f(x).join()
        }
        return true;
      }
    }
    for (const k in e) { if (k === 'loc') continue; const v = e[k]; if (Array.isArray(v)) { if (v.some((c) => effect(c, info, frame))) return true; } else if (v && typeof v.type === 'string' && effect(v, info, frame)) return true; }
    return false;
  }
  const prunable = (f) => !!f.returns && f.top === f && f.returns.properties.some((q) => q.type === 'Property' && (isFn(q.value) || (q.value.type === 'Identifier' && resolve(q.value.name, f)?.fnNode)));
  // putting things away (dispose) is not part of a frame: it is kept only when asked for by name
  const TEARDOWN = new Set(['dispose', 'destroy']);
  const propLive = (f, q) => { const key = q.key.name ?? String(q.key.value); return !DCE || !prunable(f) || (keep[f.name]?.includes(key) ?? false) || (keep[f.name]?.includes('*') ?? false) || (mentioned.has(key) && (!TEARDOWN.has(key) || keepsTeardown)); };
  // a teardown asked for by name (dispose) takes the teardowns of the things it was made of with it
  function declLive(d, info, mark) {
    if (!DCE) return true;
    const names = []; declNames(d.id, names);
    const live = names.some((x) => liveVars.has(resolve(x, info))) || effect(d.init, info, null);
    if (live && mark) reads(d.init, info);
    return live;
  }
  // is a statement kept? `loop`: it sits in a loop that is kept, so its break / continue matter
  function stmtLive(st, info, mark, loop) {
    if (!DCE) return true;
    switch (st.type) {
      case 'EmptyStatement': case 'FunctionDeclaration': return false;
      case 'BreakStatement': case 'ContinueStatement': return !!loop;
      case 'ReturnStatement':
        if (mark) { if (info.returnStatement === st && prunable(info)) { for (const q of st.argument.properties) if (q.type === 'Property' && propLive(info, q)) reads(q.value, info); } else reads(st.argument, info); }
        return true;
      case 'VariableDeclaration': { let any = false; for (const d of st.declarations) if (declLive(d, info, mark)) any = true; return any; }
      case 'ExpressionStatement': { const live = effect(st.expression, info, null); if (live && mark) reads(st.expression, info); return live; }
      case 'BlockStatement': { let any = false; for (const c of st.body) if (stmtLive(c, info, mark, loop)) any = true; return any; }
      case 'TryStatement': { const a = stmtLive(st.block, info, mark, loop), b = st.finalizer ? stmtLive(st.finalizer, info, mark, loop) : false; return a || b; }
      case 'IfStatement': { const a = stmtLive(st.consequent, info, mark, loop), b = st.alternate ? stmtLive(st.alternate, info, mark, loop) : false, live = a || b || effect(st.test, info, null); if (live && mark) reads(st.test, info); return live; }
      case 'ForStatement': case 'ForOfStatement': case 'ForInStatement': case 'WhileStatement': case 'DoWhileStatement': {
        const head = [st.init, st.test, st.update].some((x) => x && x.type !== 'VariableDeclaration' && effect(x, info, null));
        const live = stmtLive(st.body, info, false, false) || head;
        if (live && mark) { stmtLive(st.body, info, true, true); for (const x of [st.init, st.test, st.update, st.right]) if (x) { if (x.type === 'VariableDeclaration') x.declarations.forEach((d) => reads(d.init, info)); else reads(x, info); } const names = []; for (const x of [st.init, st.left]) if (x?.type === 'VariableDeclaration') x.declarations.forEach((d) => declNames(d.id, names)); names.forEach((x) => liveVars.add(resolve(x, info))); }
        return live;
      }
    }
    if (mark) reads(st, info);
    return true;
  }
  if (DCE) {
    for (const k of Object.keys(keep)) { const v = MODULE.locals.get(k); if (!v) refuse(`--keep ${k}: there is no such function or value in this file`, ast); if (v.fnNode) callFn(infos.get(v.fnNode)); liveVars.add(v); }       // a value another file reads (spacing) is kept as it is
    let size = -1;
    while (size !== liveVars.size + liveFns.size + mentioned.size) {
      size = liveVars.size + liveFns.size + mentioned.size;
      for (const fi of [...liveFns]) { const b = fi.node.body;
        if (fi.captured) { stmtLive(fi.returnStatement, fi, true, false); continue; }       // only what it hands back: what it holds comes from the play
        if (fi.top?.captured) reads(b, fi);         // its kept code whole: every name of the making function it touches is one the play wrote down
        fi.node.params.forEach((q) => { if (q.type === 'AssignmentPattern') reads(q.right, fi); }); if (b.type !== 'BlockStatement') reads(b, fi); else for (const st of b.body) stmtLive(st, fi, true, false); }
      for (const v of [...liveVars]) if (v.fn === MODULE && v.init && !v.fnNode) reads(v.init, MODULE);
    }
  }
  if (process.env.JS2GD_DEBUG) console.log('kept functions:', [...liveFns].map((f) => `${f.name || '(unnamed)'}@${f.node.loc.start.line}`).join(' '), '\nkept names:', [...liveVars].filter(Boolean).map((v) => `${v.name}@${v.fn.name || 'file'}`).join(' '), '\nmentioned:', [...mentioned].join(' '));
  if (process.env.JS2GD_DEBUG) console.log('changes things outside itself:', [...infos.values()].filter((f) => f.name && bodyEffect(f)).map((f) => f.name + '@' + f.node.loc.start.line).join(' '));
  const fnLive = (fi) => !DCE || liveFns.has(fi);
  const varLive = (v) => !DCE || liveVars.has(v);
  // which top-level functions become classes, and what their methods and variables are called
  const crossesLift = (R, D) => { for (let f = R; f && f !== D; f = f.parent) if (lifted(f)) return true; return false; };
  const isMember = (v) => !!v && v.fn !== MODULE && !!v.fn.top.isClass && !(v.fnNode && lifted(infos.get(v.fnNode))) && ((!!v.fn.top.captured && v.fn === v.fn.top) || (v.returned && v.fn === v.fn.top) || !!v.writtenInside || [...(v.capturedBy ?? [])].some((R) => crossesLift(R, v.fn)));
  const methodNames = new Map();
  if (CLASS) for (const T of MODULE.nested) {
    const within = T.all.filter(fnLive);
    T.isClass = (!!T.captured && fnLive(T)) || within.some(lifted) || [T, ...within].some((f) => [...f.locals.values()].some((v) => v.writtenInside && varLive(v)));
    if (!T.isClass) continue;
    for (const f of within) if (f.returns && f.returns.properties.some((q) => q.type === 'Property' && isFn(q.value))) refuse(`${f.name || 'a function'} makes things with methods, inside ${T.name}: one level of that is carried, not two`, f.node);
    const used = new Set(); let n = 0;
    for (const f of within) if (lifted(f)) { let id = f.name && !used.has(f.name) ? f.name : `${f.isThen ? '_then' : '_part'}${++n}`; used.add(id); methodNames.set(f, id); }
    T.className = T.name[0].toUpperCase() + T.name.slice(1) + (T.name[0] === T.name[0].toUpperCase() ? '_' : '');
  }

  // ── writing ──
  let temp = 0;
  const hoisted = [];   // statements an expression needs written before the statement it is in
  const after = [];     // and after it: i++ used as a value
  let cur = MODULE;     // the function being written (class mode)
  let inForEach = 0;
  let asTarget = false;
  let classScope = null;
  const member = (id) => CLASS && isMember(resolve(id, cur));
  const truthy = (n) => { const t = typeOf(n), e = expr(n, 3); return t === 'bool' ? e : t === 'float' || t === 'int' ? `${expr(n, 4)} != 0.0` : t === 'string' ? `${expr(n, 4)} != ""` : `JS.truthy(${expr(n)})`; };
  const test = (n) => {            // an expression where JavaScript asks "is it truthy?"
    if (n.type === 'LogicalExpression' && n.operator !== '??') { const op = n.operator === '&&' ? 'and' : 'or', p = n.operator === '&&' ? 2 : 1; const side = (c) => { const s = test(c); return c.type === 'LogicalExpression' && (c.operator === '&&' ? 2 : 1) < p ? `(${s})` : s; }; return `${side(n.left)} ${op} ${side(n.right)}`; }
    if (n.type === 'UnaryExpression' && n.operator === '!') { const inner = n.argument; const t = typeOf(inner); if (t === 'float' || t === 'int') return `${expr(inner, 4)} == 0.0`; if (t === 'string') return `${expr(inner, 4)} == ""`; if (inner.type === 'UnaryExpression' && inner.operator === '!') return inner.argument.type === 'MemberExpression' ? `JS.truthy(${expr(inner.argument)})` : test(inner.argument); return `not ${t === 'bool' ? expr(inner, 3) : `JS.truthy(${expr(inner)})`}`; }
    return truthy(n);
  };
  const wrap = (s, mine, outer) => (mine < outer ? `(${s})` : s);
  const lambda = (fn) => {
    const mine = infos.get(fn);
    if (CLASS && mine && lifted(mine) && methodNames.has(mine)) return safe(methodNames.get(mine));
    const was = cur; if (CLASS && mine) cur = mine;
    try { return lambda_(fn); } finally { cur = was; }
  };
  const lambda_ = (fn) => {
    const subst = new Map(), params = fn.params.map((p, i) => { if (p.type === 'Identifier') return safe(p.name); if (p.type === 'ArrayPattern') { const id = `p${temp++}_`; p.elements.forEach((e, k) => { if (e) subst.set(e.name, `${id}[${k}]`); }); return id; } if (p.type === 'AssignmentPattern' && p.left.type === 'Identifier') return `${safe(p.left.name)} = ${expr(p.right)}`; refuse('a parameter of this shape', p); });
    scopes.push(new Map()); substitutions.push(subst);
    for (const p of fn.params) if (p.type === 'Identifier') setName(p.name, 'unknown');
    let out;
    if (fn.body.type !== 'BlockStatement') out = `func(${params.join(', ')}): return ${expr(fn.body)}`;
    else if (fn.body.body.length === 1 && fn.body.body[0].type === 'ReturnStatement') out = `func(${params.join(', ')}): return ${expr(fn.body.body[0].argument)}`;
    else refuse('a function of several statements used as a value', fn);
    scopes.pop(); substitutions.pop();
    return out;
  };
  const substitutions = [];
  const ident = (id) => {
    for (let i = substitutions.length - 1; i >= 0; i--) if (substitutions[i].has(id)) return substitutions[i].get(id);
    if (CLASS) {
      const v = resolve(id, cur);
      if (v) { if (v.fnNode && lifted(infos.get(v.fnNode)) && methodNames.has(infos.get(v.fnNode))) return safe(methodNames.get(infos.get(v.fnNode))); return v.fn === MODULE ? `${CLASS}.${safe(id)}` : safe(id); }
      if (classNames.has(id)) refuse(`the class ${id}: a class of the file's own is not carried`, null);
      if (imports.has(id)) { const im = imports.get(id); if (/\.(webp|png|jpe?g|svg)(\?.*)?$/.test(im.source)) return JSON.stringify(im.source.split('/').pop());
        if (im.source === AUDIO && im.imported === 'audio') return 'ClarityAudio';
        // a value of another of the scene's files that was carried (spacing of ./race.js): that file's own
        const carried = moduleOf(im.source);
        if (carried) { if (!calledOf.has(im.source)) calledOf.set(im.source, new Set()); calledOf.get(im.source).add(im.imported); return `${carried}.${safe(im.imported)}`; }
        refuse(`${id}, which comes from ${im.source}: the tool carries one file and the drawing objects`, null, ownFile(im.source)); }
    }
    return id === 'undefined' ? 'null' : id === 'Infinity' ? 'INF' : id === 'NaN' ? 'NAN' : safe(id);
  };
  // the drawing objects of @clarity-js/gl, as their stand-ins in clarity.gd
  function standin(n) {
    const what = imports.get(n.callee.name).imported, a = n.arguments;
    const carried = moduleOf(imports.get(n.callee.name).source);
    if (carried) { const src = imports.get(n.callee.name).source; if (!calledOf.has(src)) calledOf.set(src, new Set()); calledOf.get(src).add(what); return `${carried}.${safe(what)}(${a.map((x) => expr(x)).join(', ')})`; }
    if (imports.get(n.callee.name).source === LOOP && what === 'frame') return `Clarity.frame(${isFn(a[0]) ? lambda(a[0]) : expr(a[0])})`;       // the page's frame loop: the host's _process
    if (imports.get(n.callee.name).source === AUDIO) refuse(`${n.callee.name}() of ${AUDIO} is kept here: a sound made from numbers is the exporter's (trace-play.mjs writes it as a file), so only what the clip is called and how it is played may reach Godot`, n);
    if (what === 'Node') { if (!a.length) return 'Clarity.node()'; const g = a[0], keepIt = (g.type === 'Identifier' && varLive(resolve(g.name, cur))) || glOf(g.callee, cur) === 'Geometry'; return `Clarity.node(${keepIt ? expr(g) : 'null'}${a[1] ? ', ' + expr(a[1]) : ''})`; }
    if (what === 'Geometry') return `Clarity.geometry({${dynamicAttributes(a[0]).map((d) => `${JSON.stringify(d.name)}: ${expr(d.value)}`).join(', ')}})`;
    if (what === 'Texture') return `Clarity.texture(${expr(a[0])})`;
    if (what === 'material') { const u = propOf(a[0], 'uniforms'); return `Clarity.material(${u ? expr(u) : '{}'})`; }
    if (what === 'loadTexture') return `Clarity.picture(${expr(a[0])})`;
    refuse(`${n.callee.name}, which comes from ${imports.get(n.callee.name).source}: there is no Godot stand-in for it`, n, ownFile(imports.get(n.callee.name).source));
  }
  // what a promise will hold: nothing waits here
  function promised(n) {
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression') {
      const o = n.callee.object, m = n.callee.property.name;
      if (o.type === 'Identifier' && o.name === 'Promise' && m === 'all') return expr(n.arguments[0]);
      if (o.type === 'Identifier' && o.name === 'Promise' && m === 'resolve') return n.arguments[0] ? expr(n.arguments[0]) : 'null';
      if (m === 'catch') return promised(o);
    }
    if (n.type === 'CallExpression' && glOf(n.callee, cur) === 'loadTexture') return standin(n);
    if (n.type === 'Identifier') return expr(n);
    refuse('a promise of this kind', n);
  }
  // the source text of a node, for a note
  const src = (x) => source.slice(x.start, x.end);
  // a name holding what a carried file made: const audio = makeSkateSound() with makeSkateSound of a --module
  const carriedInstance = (o) => { if (o.type !== 'Identifier') return false; const v = resolve(o.name, cur); const init = v?.init;
    return !!init && init.type === 'CallExpression' && init.callee.type === 'Identifier' && imports.has(init.callee.name) && !!modules[imports.get(init.callee.name).source]; };
  // a name declared with nothing in it and given its value later (let controller; … controller = c)
  const handedLater = (o) => { if (o.type !== 'Identifier') return false; const v = resolve(o.name, cur); return !!v && v.kind === 'var' && v.fn !== MODULE && (v.init == null || (v.init.type === 'Literal' && v.init.value === null)); };
  // a?.b and a?.b(): nothing there gives nothing
  // a method called as Godot's every object has one of its own (connect, disconnect) is written with a _ on a stand-in
  const godotOwn = (m) => (['connect', 'disconnect'].includes(m) ? m + '_' : m);
  function optional(n) {
    if (n.type === 'ChainExpression') return optional(n.expression);
    if (n.type === 'MemberExpression' && !n.computed) return `JS.dot(${optional(n.object)}, ${JSON.stringify(n.property.name)})`;
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.optional) return `JS.call_value(${expr(n.callee)}, [${n.arguments.map((x) => expr(x)).join(', ')}])`;
    // a call that is not itself asked with ?. and has no ?. under it is a plain call: document.querySelector('.a')?.focus()
    const asked = (x) => !!x && ((x.type === 'MemberExpression' && (x.optional || asked(x.object))) || (x.type === 'CallExpression' && (x.optional || asked(x.callee))));
    if (n.type === 'CallExpression' && !asked(n)) return expr(n, 12);
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed) return `JS.call_opt(${optional(n.callee.object)}, ${JSON.stringify(godotOwn(n.callee.property.name))}, [${n.arguments.map((x) => expr(x)).join(', ')}])`;
    return expr(n, 12);
  }


  function expr(n, outer = 0, asIndex = false) {
    switch (n.type) {
      case 'Literal': if (n.regex) refuse(`/${n.regex.pattern}/: a regular expression is carried only as /…/.test(text)`, n);
        if (typeof n.value === 'number') return num(n.raw, asIndex); if (typeof n.value === 'string') return JSON.stringify(n.value); if (n.value === null) return 'null'; return String(n.value);
      case 'TemplateLiteral': { const parts = []; n.quasis.forEach((q, i) => { if (q.value.cooked) parts.push(JSON.stringify(q.value.cooked)); if (n.expressions[i]) parts.push(typeOf(n.expressions[i]) === 'string' ? expr(n.expressions[i], 8) : `JS.str_(${expr(n.expressions[i])})`); }); return wrap(parts.join(' + ') || '""', 8, outer); }
      case 'Identifier': return ident(n.name);
      case 'ThisExpression': refuse('`this`', n); break;
      case 'ArrayExpression': {
        if (!n.elements.some((e) => e?.type === 'SpreadElement')) return `[${n.elements.map((e) => expr(e)).join(', ')}]`;
        const parts = []; let run = [];
        for (const e of n.elements) { if (e.type === 'SpreadElement') { if (run.length) { parts.push(`[${run.join(', ')}]`); run = []; } const t = typeOf(e.argument); if (t === 'map') refuse('a Map spread into a list', e); parts.push(t === 'set' ? `${expr(e.argument, 12)}.keys()` : expr(e.argument, 8)); } else run.push(expr(e)); }
        if (run.length) parts.push(`[${run.join(', ')}]`);
        return wrap(parts.join(' + '), 8, outer);
      }
      case 'ObjectExpression': {
        const plain = [], spreads = [];
        for (const p of n.properties) { if (p.type === 'SpreadElement') { spreads.push([plain.length, expr(p.argument)]); continue; } if (p.computed || p.kind !== 'init' || p.method) refuse('a property of this kind', p); plain.push(`${JSON.stringify(p.key.name ?? String(p.key.value))}: ${expr(p.value)}`); }
        const dict = `{${plain.join(', ')}}`;
        if (!spreads.length) return dict;
        if (spreads.length === 1 && spreads[0][0] === 0) return `JS.merged(${spreads[0][1]}, ${dict})`;
        // { a: 1, ...x, b: 2, ...y }: each spread over what came before it, in order
        let made = null, at = 0;
        const fold = (next) => { made = made == null ? (next.startsWith('{') ? next : `JS.merged({}, ${next})`) : `JS.merged(${made}, ${next})`; };
        for (const [where, value] of spreads) { if (where > at) fold(`{${plain.slice(at, where).join(', ')}}`); fold(value); at = where; }
        if (at < plain.length) fold(`{${plain.slice(at).join(', ')}}`);
        return made;
      }
      case 'ArrowFunctionExpression': case 'FunctionExpression': return lambda(n);
      case 'UnaryExpression':
        if (n.operator === '!') return wrap(test(n), 3, outer);
        if (n.operator === '-') return wrap('-' + expr(n.argument, 10), 10, outer);
        if (n.operator === '+') return `float(${expr(n.argument)})`;
        refuse(`the operator ${n.operator}`, n); break;
      case 'BinaryExpression': {
        const op = n.operator, p = PREC[op];
        if (p == null) refuse(`the operator ${op}`, n);
        if (op === '%') return `fmod(${expr(n.left)}, ${expr(n.right)})`;
        if (op === '**') return `pow(${expr(n.left)}, ${expr(n.right)})`;
        if (op === '+' && (typeOf(n.left) === 'string' || typeOf(n.right) === 'string')) { const side = (c) => (typeOf(c) === 'string' ? expr(c, 8) : `JS.str_(${expr(c)})`); return wrap(`${side(n.left)} + ${side(n.right)}`, 8, outer); }
        const o = op === '===' ? '==' : op === '!==' ? '!=' : op;
        let left = expr(n.left, p), right = expr(n.right, p + 1);
        if (['+', '-', '*', '/'].includes(op)) { if (typeOf(n.left) === 'bool') left = `float(${expr(n.left)})`; if (typeOf(n.right) === 'bool') right = `float(${expr(n.right)})`; }
        if (op === '/' && typeOf(n.left) !== 'float' && typeOf(n.right) !== 'float') left = `float(${expr(n.left)})`;
        return wrap(`${left} ${o} ${right}`, p, outer);
      }
      case 'LogicalExpression': {
        const a = typeOf(n.left), b = typeOf(n.right);
        if (n.operator === '??') return `JS.or_null(${maybeAt(n.left) ?? maybe(n.left)}, ${maybeAt(n.right) ?? expr(n.right)})`;
        if (a === 'bool' && b === 'bool') return wrap(test(n), n.operator === '&&' ? 2 : 1, outer);
        if (n.operator === '||') return `JS.or_(${maybeAt(n.left) ?? maybe(n.left)}, ${maybeAt(n.right) ?? expr(n.right)})`;
        return `JS.and_(${expr(n.left)}, ${expr(n.right)})`;
      }
      case 'ConditionalExpression': return wrap(`${expr(n.consequent, 1)} if ${test(n.test)} else ${expr(n.alternate, 1)}`, 0.5, outer);
      case 'MemberExpression': {
        // import.meta.env: what a build tool tells a page of itself (its base address). No build tool here: nothing
        if (n.object.type === 'MetaProperty') return 'null';
        if (n.object.type === 'MemberExpression' && n.object.object.type === 'MetaProperty') return 'null';
        if (n.object.type === 'Identifier' && n.object.name === 'Math') { if (n.property.name === 'PI') return 'PI'; if (n.property.name === 'E') return 'exp(1.0)'; refuse(`Math.${n.property.name}`, n); }
        if (n.object.type === 'Identifier' && n.object.name === 'document' && !resolve('document', cur)) { if (!n.computed && n.property.name === 'hidden') return 'Clarity.hidden()'; if (CLASS && !n.computed && n.property.name === 'activeElement') return 'ClarityPage.focused()'; refuse(`document.${n.property.name ?? '[…]'}: the page is not here`, n); }
        if (CLASS && n.object.type === 'Identifier' && n.object.name === 'location' && !resolve('location', cur) && !n.computed) { if (!['search', 'pathname', 'hash', 'href', 'origin', 'host'].includes(n.property.name)) refuse(`location.${n.property.name}: a game has no address`, n); return `ClarityPage.location.${n.property.name}`; }
        if (n.object.type === 'Identifier' && n.object.name === 'window' && !resolve('window', cur)) refuse(`window.${n.property.name ?? '[…]'}: the page is not here`, n);
        if (!n.computed && n.property.name === 'size' && ['map', 'set'].includes(typeOf(n.object))) return `${expr(n.object, 12)}.size()`;
        const o = expr(n.object, 12);
        if (n.computed) { const it = typeOf(n.property); if (CLASS && !asTarget && it === 'string' && n.property.type !== 'Literal') return `${o}.get(${expr(n.property)})`;
          // a table written out with its names ({boreal: […], ember: […]}) asked by a name that came from elsewhere: the name is a word, not a place in a list
          if (CLASS && !asTarget && it === 'unknown' && n.property.type === 'Identifier' && typeOf(n.object) === 'dict') return `${o}.get(${expr(n.property)})`;
          return `${o}[${n.property.type === 'Literal' ? expr(n.property, 0, true) : it === 'int' || it === 'string' ? expr(n.property) : `int(${expr(n.property)})`}]`; }
        if (n.property.name === 'length') return typeOf(n.object) === 'string' ? `${o}.length()` : `${o}.size()`;
        // what was handed in may lack the field (JavaScript gives undefined, GDScript would stop): ask for it
        if (CLASS && !asTarget && n.object.type === 'Identifier' && resolve(n.object.name, cur)?.kind === 'param') return `${o}.get(${JSON.stringify(n.property.name)})`;
        // so may a thing taken out of a list (const design = works.find(…)): it is data, and one item need not have what another has
        if (CLASS && !asTarget && n.object.type === 'Identifier') { const v = resolve(n.object.name, cur), i = v?.kind === 'var' ? v.init : null;
          if (i?.type === 'CallExpression' && i.callee.type === 'MemberExpression' && !i.callee.computed && ['find', 'findLast', 'at'].includes(i.callee.property.name)) return `${o}.get(${JSON.stringify(n.property.name)})`; }
        return `${o}.${n.property.name}`;
      }
      case 'CallExpression': return call(n, outer);
      case 'UpdateExpression': {
        const it = expr(n.argument), step = `${it} ${n.operator === '++' ? '+=' : '-='} 1.0`;
        if (n.prefix) hoisted.push(step); else after.push(step);
        return it;
      }
      case 'ChainExpression': return optional(n);
      case 'AwaitExpression': return expr(n.argument, outer);       // nothing here waits
      case 'AssignmentExpression': refuse('an assignment inside an expression', n); break;
      case 'SequenceExpression': refuse('a comma expression inside an expression', n); break;
      case 'NewExpression': {
        const cn = n.callee.name ?? '', a = n.arguments;
        if (/^Float(32|64)Array$/.test(cn)) return a[0] && (a[0].type === 'ArrayExpression' || typeOf(a[0]) === 'array') ? `PackedFloat32Array(${expr(a[0])})` : `JS.floats(${a[0] ? expr(a[0]) : '0'})`;
        if (CLASS && glOf(n.callee, cur)) return standin(n);
        if (cn === 'ResizeObserver' && !resolve(cn, cur)) return `Clarity.Resize.new(${isFn(a[0]) ? lambda(a[0]) : expr(a[0])})`;       // the window's size changing
        if (cn === 'URLSearchParams' && !resolve(cn, cur)) return `ClarityPage.Query.new(${a[0] ? expr(a[0]) : '""'})`;              // what comes after the ? of an address
        if ((cn === 'Map' || cn === 'Set') && !resolve(cn, cur)) { if (a.length) refuse(`new ${cn} with things in it`, n); return '{}'; }
        refuse(`new ${cn}`, n); break;
      }
    }
    refuse(`what is written here (${n.type})`, n);
  }
  // x.k || d and x.k ?? d: the field may not be there at all
  const maybe = (n) => (n.type === 'MemberExpression' && !n.computed && !(n.object.type === 'Identifier' && n.object.name === 'Math') && n.property.name !== 'length' ? `${expr(n.object, 12)}.get(${JSON.stringify(n.property.name)})` : expr(n));
  // list[i] where the code itself allows for nothing being there (a || list[0], list[i] ?? d): past the end gives nothing, as in JavaScript
  const maybeAt = (n) => (n.type === 'MemberExpression' && n.computed && typeOf(n.property) !== 'string' && !(n.object.type === 'Identifier' && n.object.name === 'Math') ? `JS.at(${expr(n.object)}, ${expr(n.property)})` : null);

  function call(n, outer) {
    const args = () => n.arguments.map((a) => { if (a.type === 'SpreadElement') refuse('a spread argument', a); return expr(a); });
    const c = n.callee;
    if (c.type === 'MemberExpression' && c.object.type === 'Identifier' && c.object.name === 'Math') {
      const f = c.property.name;
      if (f === 'round') return `floorf(${expr(n.arguments[0], 8)} + 0.5)`;
      if (f === 'hypot' && n.arguments.length === 1 && n.arguments[0].type === 'SpreadElement') return `JS.hypot(${expr(n.arguments[0].argument)})`;
      if (f === 'hypot') return `JS.hypot([${args().join(', ')}])`;
      if ((f === 'min' || f === 'max') && n.arguments.length !== 2) { if (n.arguments.length === 1 && n.arguments[0].type === 'SpreadElement') return `JS.${f}_of(${expr(n.arguments[0].argument)})`; return `${f}(${args().join(', ')})`; }
      if (!MATH[f]) refuse(`Math.${f}`, n);
      return `${MATH[f]}(${args().join(', ')})`;
    }
    if (c.type === 'Identifier') {
      // Number(x): of a number or a yes/no, the number; of anything else as JavaScript reads it (nothing is 0, words that are not a number are NaN)
      if (c.name === 'Number') return ['float', 'int', 'bool'].includes(typeOf(n.arguments[0])) || !CLASS || (n.arguments[0]?.type === 'Identifier' && resolve(n.arguments[0].name, cur)?.kind === 'param') ? `float(${args().join(', ')})` : `JS.num(${args().join(', ')})`;
      if (c.name === 'Boolean') return test(n.arguments[0]);
      if (c.name === 'String') return `JS.str_(${args().join(', ')})`;
      if (CLASS && !resolve(c.name, cur) && !imports.has(c.name)) {
        const valueOf = (x) => (isFn(x) ? lambda(x) : expr(x));
        if (c.name === 'setTimeout') return `JS.set_timeout(${valueOf(n.arguments[0])}, ${n.arguments[1] ? expr(n.arguments[1]) : '0.0'})`;
        if (c.name === 'clearTimeout') return `JS.clear_timeout(${args().join(', ')})`;
        if (c.name === 'matchMedia') return `ClarityPage.media(${args().join(', ')})`;
      }
      if (CLASS) {
        const v = resolve(c.name, cur);
        if (!v && imports.has(c.name)) return standin(n);
        if (v) {
          if (v.fnNode && (v.fn === MODULE || (lifted(infos.get(v.fnNode)) && methodNames.has(infos.get(v.fnNode))))) return `${ident(c.name)}(${args().join(', ')})`;
          return `${ident(c.name)}.call(${args().join(', ')})`;      // a function held in a variable, or handed in
        }
      }
      const isLocalCallable = typeOfName(c.name) === 'function' && !moduleNames.has(c.name);
      return `${ident(c.name)}${isLocalCallable ? '.call' : ''}(${args().join(', ')})`;
    }
    if (c.type === 'MemberExpression' && !c.computed) {
      const m = c.property.name, a = n.arguments;
      if (c.object.type === 'Identifier' && c.object.name === 'Number' && !resolve('Number', cur)) { if (m === 'isFinite') return `JS.finite(${expr(a[0])})`; if (m === 'isNaN') return `JS.nan(${expr(a[0])})`; if (m === 'isInteger') return `JS.whole(${expr(a[0])})`; refuse(`Number.${m}()`, n); }
      // what a page keeps between visits: a file of the game's own
      if (c.object.type === 'Identifier' && c.object.name === 'localStorage' && !resolve('localStorage', cur)) { const to = { getItem: 'store_get', setItem: 'store_set', removeItem: 'store_remove' }[m]; if (!to) refuse(`localStorage.${m}()`, n); return `JS.${to}(${args().join(', ')})`; }
      if (c.object.type === 'Identifier' && c.object.name === 'Array' && !resolve('Array', cur)) {
        if (m === 'isArray') return `(${expr(a[0])} is Array)`;
        // Array.from({length: n}, f): n things, f(nothing, i) each;  Array.from(x): a list of what x holds
        const len = a[0]?.type === 'ObjectExpression' && a[0].properties.length === 1 ? propOf(a[0], 'length') : null;
        if (m === 'from' && len && a[1]) return `JS.times(${expr(len)}, ${isFn(a[1]) ? lambda(a[1]) : expr(a[1])})`;
        if (m === 'from' && a.length === 1 && !len) return `JS.list(${expr(a[0])})`;
        refuse(`Array.${m}() of this shape`, n);
      }
      if (c.object.type === 'Identifier' && c.object.name === 'console' && !resolve('console', cur)) return `${m === 'error' || m === 'warn' ? 'printerr' : 'print'}(${args().join(', ')})`;
      // the page's own: its window and document
      if (CLASS && c.object.type === 'Identifier' && (c.object.name === 'window' || c.object.name === 'document') && !resolve(c.object.name, cur)) {
        if (m === 'addEventListener' || m === 'removeEventListener') return `ClarityPage.${m === 'addEventListener' ? 'listen' : 'unlisten'}(${JSON.stringify(c.object.name)}, ${expr(a[0])}, ${isFn(a[1]) ? lambda(a[1]) : expr(a[1])})`;
        if (c.object.name === 'document' && m === 'querySelector') return `ClarityPage.query(${expr(a[0])})`;
        refuse(`${c.object.name}.${m}(): the page is not here`, n);
      }
      // /pattern/.test(text): Godot's RegEx reads the same pattern (the plain ones: classes, anchors, counts)
      if (c.object.type === 'Literal' && c.object.regex && m === 'test' && a.length === 1) {
        if (/[^i]/.test(c.object.regex.flags)) refuse(`/${c.object.regex.pattern}/${c.object.regex.flags}: of a regular expression's flags only i is carried`, n);
        return `JS.regex_test(${JSON.stringify(c.object.regex.pattern)}, ${JSON.stringify(c.object.regex.flags)}, ${expr(a[0])})`;
      }
      // a string's own
      if (m === 'toLowerCase' || m === 'toUpperCase') return `JS.str_(${expr(c.object)}).${m === 'toLowerCase' ? 'to_lower' : 'to_upper'}()`;
      if ((m === 'startsWith' || m === 'endsWith') && a.length === 1) { const word = (x) => (typeOf(x) === 'string' ? expr(x, 12) : `JS.str_(${expr(x)})`); return `${word(c.object)}.${m === 'startsWith' ? 'begins_with' : 'ends_with'}(${word(a[0])})`; }
      if (m === 'padStart') return `JS.pad_start(${expr(c.object)}, ${expr(a[0])}, ${a[1] ? expr(a[1]) : '" "'})`;
      if (m === 'trim') return `JS.str_(${expr(c.object)}).strip_edges()`;
      // a thing of a carried file (makeSkateSound() of ./sound.js): its methods by their names there (set → set_)
      if (CLASS && carriedInstance(c.object)) return `${expr(c.object, 12)}.${safe(m)}(${args().join(', ')})`;
      // a thing handed in later (let controller; … controller = c): an object or a table of functions
      if (CLASS && handedLater(c.object)) return `JS.invoke(${expr(c.object, 12)}, ${JSON.stringify(godotOwn(m))}, [${args().join(', ')}])`;
      const o = CLASS && (m === 'then' || m === 'catch' || (c.object.type === 'Identifier' && c.object.name === 'Promise')) ? '' : expr(c.object, 12);
      const fn = (i = 0) => { if (a[i]?.type !== 'ArrowFunctionExpression' && a[i]?.type !== 'FunctionExpression') return expr(a[i]); return lambda(a[i]); };
      const arity = (i = 0) => (a[i]?.params?.length ?? 1);
      if (CLASS && audioSound(n, cur)) return `ClarityAudio.sound(null${a[1] ? ', ' + expr(a[1]) : ''})`;       // the samples are a file the exporter wrote
      if (CLASS && m === 'then' && later(c)) { if (!isFn(a[0])) refuse('.then() without a function written there', n); return `JS.then_(${expr(c.object, 12)}, ${lambda(a[0])})`; }
      const kind = typeOf(c.object);
      if (kind === 'map' || kind === 'set') {
        switch (m) {
          case 'has': return `${o}.has(${expr(a[0])})`;
          case 'get': return `${o}.get(${expr(a[0])})`;
          case 'set': return `JS.put(${o}, ${expr(a[0])}, ${expr(a[1])})`;
          case 'add': return `JS.put(${o}, ${expr(a[0])}, true)`;
          case 'delete': return `${o}.erase(${expr(a[0])})`;
          case 'clear': return `${o}.clear()`;
          case 'keys': return `${o}.keys()`;
          case 'values': return kind === 'set' ? `${o}.keys()` : `${o}.values()`;
        }
        refuse(`${kind === 'map' ? 'a Map' : 'a Set'}'s .${m}()`, n);
      }
      if (CLASS && m === 'then') { if (!isFn(a[0])) refuse('.then() without a function written there', n); return `${lambda(a[0])}${lifted(infos.get(a[0])) ? '' : '.call'}(${a[0].params.length ? promised(c.object) : ''})`; }
      if (CLASS && m === 'catch') return expr(c.object);
      if (CLASS && c.object.type === 'Identifier' && c.object.name === 'Promise' && !resolve('Promise', cur)) return promised(n);
      switch (m) {
        case 'some': return arity() > 1 ? `JS.some(${o}, ${fn()})` : `${o}.any(${fn()})`;
        case 'every': return arity() > 1 ? `JS.every(${o}, ${fn()})` : `${o}.all(${fn()})`;
        case 'map': return arity() > 1 ? `JS.map(${o}, ${fn()})` : `${o}.map(${fn()})`;
        case 'filter': return arity() > 1 ? refuse('filter with an index', n) : `${o}.filter(${fn()})`;
        case 'find': return arity() > 1 ? refuse('find with an index', n) : `JS.find(${o}, ${fn()})`;
        case 'reduce': if (arity() > 2) return `JS.reduce(${o}, ${fn()}, ${expr(a[1])})`; return `${o}.reduce(${fn()}, ${a[1] ? expr(a[1]) : 'null'})`;
        case 'push': return `${o}.append(${args().join(', ')})`;
        case 'splice': return `JS.splice(${o}, ${expr(a[0])}${a.length > 1 ? `, ${expr(a[1])}` : ''}${a.length > 2 ? `, [${a.slice(2).map((x) => expr(x)).join(', ')}]` : ''})`;
        case 'includes': return `${o}.has(${args().join(', ')})`;
        case 'indexOf': return `${o}.find(${args().join(', ')})`;
        case 'slice': return `${o}.slice(${a.map((x) => `int(${expr(x)})`).join(', ')})`;
        case 'concat': return wrap(`${o} + ${expr(a[0], 9)}`, 8, outer);
        case 'join': return `JS.join(${o}, ${a[0] ? expr(a[0]) : '","'})`;
        case 'at': return `${o}[int(${expr(a[0])})]`;
        case 'toFixed': return `JS.fixed(${o}, ${expr(a[0])})`;
        case 'set': return `JS.set_at(${o}, ${expr(a[0])}, ${a[1] ? expr(a[1]) : '0'})`;
      }
      if (CLASS) return `${o}.${m}(${args().join(', ')})`;
      refuse(`the method .${m}()`, n);
    }
    refuse('a call of this shape', n);
  }

  const lines = [];
  const emit = (depth, text) => lines.push('\t'.repeat(depth) + text);
  const flush = (depth) => { for (const h of hoisted.splice(0)) emit(depth, h); };
  const flushAfter = (depth) => { for (const h of after.splice(0)) emit(depth, h); };
  const keepStmt = (st, loop) => !CLASS || stmtLive(st, cur, false, loop);
  const declare = (id, init) => { setName(id.name, init ? typeOf(init) : 'unknown'); };

  const rootedAt = (x, name) => { while (x.type === 'MemberExpression') x = x.object; return x.type === 'Identifier' && x.name === name && !resolve(name, cur); };
  function assign(n, depth) {       // an assignment or an update, as a statement
    if (CLASS && n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && rootedAt(n.left, 'document')) { if (!notes.includes(DOC_NOTE)) notes.push(DOC_NOTE); return emit(depth, `pass  # ${src(n.left)} = …: ${DOC_NOTE}`); }
    if (n.type === 'UpdateExpression') { asTarget = true; const it = expr(n.argument); asTarget = false; flush(depth); emit(depth, `${it} ${n.operator === '++' ? '+=' : '-='} 1.0`); return flushAfter(depth); }
    if (n.right.type === 'AssignmentExpression' && n.operator === '=') { assign(n.right, depth); return emit(depth, `${expr(n.left)} = ${expr(n.right.left)}`); }
    if (n.left.type === 'Identifier') setName(n.left.name, n.operator === '=' ? typeOf(n.right) : 'float');
    if (n.left.type !== 'Identifier' && n.left.type !== 'MemberExpression') refuse('an assignment to a pattern', n);
    const ops = { '=': '=', '+=': '+=', '-=': '-=', '*=': '*=', '/=': '/=' };
    if (n.operator === '%=') return emit(depth, `${expr(n.left)} = fmod(${expr(n.left)}, ${expr(n.right)})`);
    if (n.operator === '||=') return emit(depth, `${expr(n.left)} = JS.or_(${expr(n.left)}, ${expr(n.right)})`);
    if (!ops[n.operator]) refuse(`the operator ${n.operator}`, n);
    if (n.operator === '+=' && typeOf(n.left) === 'string' && typeOf(n.right) !== 'string') return emit(depth, `${expr(n.left)} += JS.str_(${expr(n.right)})`);
    const right = expr(n.right);
    if (CLASS && n.operator === '=' && n.left.type === 'MemberExpression' && n.left.computed && typeOf(n.left.object) !== 'floats' && typeOf(n.left.object) !== 'dict') { const o = expr(n.left.object, 12), k = typeOf(n.left.property) === 'string' ? expr(n.left.property) : expr(n.left.property); flush(depth); emit(depth, `JS.put(${o}, ${k}, ${right})`); return flushAfter(depth); }
    if (CLASS && n.operator === '=' && n.left.type === 'MemberExpression' && !n.left.computed && n.left.property.name === 'length') { flush(depth); emit(depth, `${expr(n.left.object, 12)}.resize(int(${right}))`); return flushAfter(depth); }
    asTarget = true; const left = expr(n.left); asTarget = false; flush(depth);
    emit(depth, `${left} ${ops[n.operator]} ${right}`); flushAfter(depth);
  }

  function statement(n, depth) {
    switch (n.type) {
      case 'EmptyStatement': return;
      case 'BlockStatement': return n.body.forEach((s) => { if (keepStmt(s, loopDepth > 0)) statement(s, depth); });
      case 'VariableDeclaration':
        for (const d of n.declarations) {
          if (CLASS && !declLive(d, cur, false)) continue;
          const names = []; declNames(d.id, names);
          const kept = names.some((x) => varLive(resolve(x, cur)));
          const put = (id) => (member(id) ? '' : 'var ') + safe(id);          // what the class keeps is not declared again
          if (CLASS && !kept) { const e = expr(d.init); flush(depth); emit(depth, e); flushAfter(depth); continue; }   // only its doing is wanted
          if (d.id.type === 'ArrayPattern') { const t = `t${temp++}_`; emit(depth, `var ${t} = ${expr(d.init)}`); d.id.elements.forEach((e, i) => { if (e && (!CLASS || varLive(resolve(e.name, cur)))) { setName(e.name, 'unknown'); emit(depth, `${put(e.name)} = ${t}[${i}]`); } }); continue; }
          // const {a, b: c} = x: each name from the field of that name
          if (d.id.type === 'ObjectPattern' && d.id.properties.every((q) => q.type === 'Property' && !q.computed && q.value.type === 'Identifier')) { const t = `t${temp++}_`; { const e = expr(d.init); flush(depth); emit(depth, `var ${t} = ${e}`); }
            for (const q of d.id.properties) if (!CLASS || varLive(resolve(q.value.name, cur))) { setName(q.value.name, 'unknown'); emit(depth, `${put(q.value.name)} = JS.dot(${t}, ${JSON.stringify(q.key.name ?? String(q.key.value))})`); } continue; }
          if (d.id.type !== 'Identifier') refuse('a declaration of this shape', d);
          if (d.init && isFn(d.init)) {
            if (CLASS && lifted(infos.get(d.init)) && methodNames.has(infos.get(d.init))) continue;       // written as a method of the class
            setName(d.id.name, 'function'); emit(depth, `${put(d.id.name)} = ${lambda(d.init)}`); continue;
          }
          declare(d.id, d.init);
          if (!d.init && member(d.id.name)) continue;
          const init = d.init ? expr(d.init) : 'null'; flush(depth);
          emit(depth, `${put(d.id.name)} = ${init}`); flushAfter(depth);
        }
        return;
      case 'ExpressionStatement': {
        const e = n.expression;
        if (e.type === 'SequenceExpression') return e.expressions.forEach((x) => statement({ type: 'ExpressionStatement', expression: x, loc: n.loc }, depth));
        if (e.type === 'AwaitExpression') return statement({ type: 'ExpressionStatement', expression: e.argument, loc: n.loc }, depth);       // nothing here waits
        if (e.type === 'AssignmentExpression' || e.type === 'UpdateExpression') return assign(e, depth);
        if (e.type === 'CallExpression' && e.callee.type === 'MemberExpression' && e.callee.property.name === 'forEach' && e.arguments.length === 1) {
          const f = e.arguments[0], list = expr(e.callee.object, 12);
          if (!isFn(f)) { emit(depth, `for it_ in ${list}:`); return emit(depth + 1, `${expr(f, 12)}${f.type === 'Identifier' && CLASS && resolve(f.name, cur)?.fnNode ? '' : '.call'}(it_)`); }
          if (f.params.length !== 1 || f.params[0].type !== 'Identifier') refuse('forEach with more than the item', e);
          const was = cur; if (CLASS) cur = infos.get(f);
          setName(f.params[0].name, 'unknown'); emit(depth, `for ${safe(f.params[0].name)} in ${list}:`);
          inForEach++;
          if (f.body.type === 'BlockStatement') body(f.body, depth + 1); else statement({ type: 'ExpressionStatement', expression: f.body, loc: n.loc }, depth + 1);
          inForEach--; cur = was; return;
        }
        if (e.type === 'CallExpression' || e.type === 'ChainExpression') { const c = expr(e); flush(depth); emit(depth, c); return flushAfter(depth); }
        if (e.type === 'LogicalExpression' && e.operator === '&&') { emit(depth, `if ${test(e.left)}:`); return statement({ type: 'ExpressionStatement', expression: e.right, loc: n.loc }, depth + 1); }
        if (e.type === 'ConditionalExpression') { emit(depth, `if ${test(e.test)}:`); statement({ type: 'ExpressionStatement', expression: e.consequent, loc: n.loc }, depth + 1); emit(depth, 'else:'); return statement({ type: 'ExpressionStatement', expression: e.alternate, loc: n.loc }, depth + 1); }
        refuse('an expression that does nothing', n); break;
      }
      case 'IfStatement': {
        emit(depth, `if ${test(n.test)}:`); body(n.consequent, depth + 1);
        let other = n.alternate;
        while (other && other.type === 'IfStatement') { emit(depth, `elif ${test(other.test)}:`); body(other.consequent, depth + 1); other = other.alternate; }
        if (other) { emit(depth, 'else:'); body(other, depth + 1); }
        return;
      }
      case 'ReturnStatement': { if (inForEach) return emit(depth, 'continue'); const v = n.argument ? expr(n.argument) : ''; flush(depth); return emit(depth, v ? `return ${v}` : 'return'); }
      case 'BreakStatement': return emit(depth, 'break');
      case 'ContinueStatement': return emit(depth, 'continue');
      case 'ForOfStatement': {
        const d = n.left.declarations?.[0]; if (!d) refuse('a for-of over a name declared elsewhere', n);
        if (d.id.type === 'Identifier') { setName(d.id.name, 'unknown'); if (member(d.id.name)) { emit(depth, `for each_${safe(d.id.name)} in ${expr(n.right)}:`); emit(depth + 1, `${safe(d.id.name)} = each_${safe(d.id.name)}`); return loopBody(n.body, depth + 1, true); } emit(depth, `for ${safe(d.id.name)} in ${expr(n.right)}:`); return loopBody(n.body, depth + 1); }
        if (d.id.type === 'ArrayPattern') { const t = `each${temp++}_`; emit(depth, `for ${t} in ${expr(n.right)}:`); d.id.elements.forEach((e, i) => { if (e) { setName(e.name, 'unknown'); emit(depth + 1, `${member(e.name) ? '' : 'var '}${safe(e.name)} = ${t}[${i}]`); } }); return loopBody(n.body, depth + 1, true); }
        refuse('a for-of of this shape', n); break;
      }
      case 'ForStatement': {
        // for (let i = a; i < b; i++) with i left alone inside: a count
        const d = n.init?.type === 'VariableDeclaration' && n.init.declarations.length === 1 ? n.init.declarations[0] : null;
        const counted = d && d.id.type === 'Identifier' && n.test?.type === 'BinaryExpression' && ['<', '<='].includes(n.test.operator) && n.test.left.type === 'Identifier' && n.test.left.name === d.id.name && n.update?.type === 'UpdateExpression' && n.update.operator === '++' && n.update.argument.name === d.id.name;
        let touched = false; if (counted) walk(n.body, (x) => { if ((x.type === 'AssignmentExpression' && x.left.type === 'Identifier' && x.left.name === d.id.name) || (x.type === 'UpdateExpression' && x.argument.type === 'Identifier' && x.argument.name === d.id.name)) touched = true; });
        if (counted && !touched) {
          setName(d.id.name, 'int');
          const from_ = d.init.type === 'Literal' ? expr(d.init, 0, true) : d.init.type === 'UnaryExpression' && d.init.operator === '-' && d.init.argument.type === 'Literal' ? '-' + expr(d.init.argument, 0, true) : `int(${expr(d.init)})`, to = typeOf(n.test.right) === 'int' ? expr(n.test.right, 8) : n.test.right.type === 'Literal' ? expr(n.test.right, 0, true) : `int(ceilf(${expr(n.test.right)}))`;
          if (member(d.id.name)) { emit(depth, `for each_${safe(d.id.name)} in range(${from_}, ${to}${n.test.operator === '<=' ? ' + 1' : ''}):`); emit(depth + 1, `${safe(d.id.name)} = each_${safe(d.id.name)}`); return loopBody(n.body, depth + 1, true); }
          emit(depth, `for ${safe(d.id.name)} in range(${from_}, ${to}${n.test.operator === '<=' ? ' + 1' : ''}):`);
          return loopBody(n.body, depth + 1);
        }
        let skips = false; walk(n.body, (x) => { if (x.type === 'ContinueStatement') skips = true; });
        if (skips) refuse('a loop with `continue` that is not a plain count', n);
        if (n.init) statement(n.init.type === 'VariableDeclaration' ? n.init : { type: 'ExpressionStatement', expression: n.init, loc: n.loc }, depth);
        emit(depth, `while ${n.test ? test(n.test) : 'true'}:`); loopBody(n.body, depth + 1, true);
        if (n.update) statement({ type: 'ExpressionStatement', expression: n.update, loc: n.loc }, depth + 1);
        return;
      }
      case 'WhileStatement': emit(depth, `while ${test(n.test)}:`); return loopBody(n.body, depth + 1);
      case 'TryStatement': {       // nothing the carried code calls here throws: the body, then what always comes after
        if (!notes.includes(TRY_NOTE)) notes.push(TRY_NOTE);
        body(n.block, depth, !!n.finalizer); if (n.finalizer) body(n.finalizer, depth); return;
      }
      case 'FunctionDeclaration': if (CLASS) return; refuse('a function inside a function', n); break;
    }
    refuse(`a statement of this kind (${n.type})`, n);
  }
  const TRY_NOTE = 'try { … } is written as its body: nothing the carried code calls in Godot throws, so a catch never runs';
  const DOC_NOTE = 'what the script sets on the page\'s document (its language) is left out: the page\'s words carry it here';
  let loopDepth = 0;
  function body(n, depth, hasMore = false) { const before = lines.length; if (n.type === 'BlockStatement' || keepStmt(n, loopDepth > 0)) statement(n, depth); if (lines.length === before && !hasMore) emit(depth, 'pass'); }
  function loopBody(n, depth, hasMore = false) { loopDepth++; try { body(n, depth, hasMore); } finally { loopDepth--; } }

  const plainDefault = (n) => n.type === 'Literal' || (n.type === 'UnaryExpression' && n.argument.type === 'Literal') || (n.type === 'ArrayExpression' && !n.elements.length) || (n.type === 'ObjectExpression' && !n.properties.length);
  // a function's header: its parameters, and what has to be said first inside it
  function parameters(f) {
    const first = [];
    const params = f.params.map((p) => {
      if (p.type === 'Identifier') { setName(p.name, 'unknown'); if (member(p.name)) first.push(`self.${safe(p.name)} = ${safe(p.name)}`); return safe(p.name); }
      if (p.type === 'AssignmentPattern' && p.left.type === 'Identifier') {
        const id = safe(p.left.name); setName(p.left.name, typeOf(p.right));
        if (member(p.left.name)) first.push(`self.${id} = ${id}`);
        if (!CLASS || plainDefault(p.right)) return `${id} = ${expr(p.right)}`;
        first.unshift(`if ${id} == null:`, `\t${id} = ${expr(p.right)}`); return `${id} = null`;      // a default that is worked out from the others
      }
      refuse('a parameter of this shape', p);
    });
    return { params, first };
  }
  function fn(id, f, depth = 0, prefix = '') {
    const was = cur; if (CLASS) cur = infos.get(f) ?? cur;
    scopes.push(new Map());
    const { params, first } = parameters(f);
    emit(depth, `${prefix}func ${safe(id)}(${params.join(', ')}):`);
    first.forEach((x) => emit(depth + 1, x));
    if (f.body.type === 'BlockStatement') body(f.body, depth + 1, first.length > 0); else emit(depth + 1, `return ${expr(f.body)}`);
    scopes.pop(); emit(depth, ''); cur = was;
  }
  // a function that keeps things between calls, or has functions inside it: a class
  function klass(T) {
    const f = T.node, factory = !!T.returns;
    const within = T.all.filter((x) => fnLive(x) && lifted(x) && methodNames.has(x));
    const names = new Set();
    for (const x of [T, ...T.all]) for (const v of x.locals.values()) if (varLive(v) && isMember(v)) names.add(safe(v.name));
    const extra = [];       // what the function hands back under a name of its own:  return { root: group }
    if (factory) for (const q of T.returns.properties) { if (q.type !== 'Property') refuse('a spread in what the function hands back', q); const key = q.key.name ?? String(q.key.value); if (!propLive(T, q) || isFn(q.value)) continue; if (q.value.type === 'Identifier' && q.value.name === key) { const v = resolve(key, T); if (v?.fnNode && lifted(infos.get(v.fnNode))) continue; if (v && v.fn === T) continue; } names.add(safe(key)); extra.push([key, q.value]); }
    for (const st of f.body.body) if (st.type === 'ReturnStatement' && st !== T.returnStatement && factory) refuse('a second way out of a function that makes things', st);
    emit(0, `class ${T.className}:`); emit(1, 'extends RefCounted');
    for (const id of names) emit(1, `var ${id}`);
    emit(1, '');
    classScope = new Map(); scopes.push(classScope);
    cur = T; scopes.push(new Map());
    const { params, first } = T.captured ? { params: ['..._given: Array'], first: [] } : parameters(f);
    emit(1, `func ${factory ? '_init' : 'run_'}(${params.join(', ')}):`);
    const before = lines.length;
    if (T.captured) {
      // what it holds is what the play wrote down of it; a small function it keeps in a name is code
      const held = made.held[T.name], handed = made.returned[T.name] ?? {};
      emit(2, `var made_ = Clarity.made(${JSON.stringify(made.file + '#' + T.name)}, self)`);
      for (const v of T.locals.values()) {
        if (!varLive(v) || !isMember(v)) continue;
        if (v.fnNode) { setName(v.name, 'function'); emit(2, `${safe(v.name)} = ${lambda(v.fnNode)}`); continue; }
        if (!(v.name in held)) refuse(`${v.name}, which ${T.name}() makes where the play cannot read it (not at the function's own level): its making is not carried`, v.declarator ?? f);
        if (held[v.name]) refuse(`${v.name} of ${T.name}() is ${held[v.name]}: its making is not carried, and such a thing cannot be written down to be taken from the play`, v.declarator ?? f);
        classScope.set(v.name, v.init ? typeOf(v.init) : 'unknown');
        emit(2, `${safe(v.name)} = made_.closure.get(${JSON.stringify(v.name)})`);
        (capturedNames[T.name] ??= []).push(v.name);
      }
      for (const [key] of extra) { if (handed[key]) refuse(`${key}, which ${T.name}() hands back, is ${handed[key]}: it cannot be taken from the play`, f); emit(2, `${safe(key)} = made_.returned.get(${JSON.stringify(key)})`); }
      capturedNames[T.name] ??= [];
    } else {
      first.forEach((x) => emit(2, x));
      for (const st of f.body.body) { if (st === T.returnStatement) continue; if (keepStmt(st, false)) statement(st, 2); }
      for (const [key, value] of extra) { const e = expr(value); flush(2); emit(2, `${safe(key)} = ${e}`); }
    }
    if (lines.length === before) emit(2, 'pass');
    scopes.pop(); emit(1, '');
    for (const m of within) fn(methodNames.get(m), m.node, 1);
    scopes.pop(); classScope = null; cur = MODULE;
    const call = params.map((x) => x.split(' = ')[0]).join(', ');
    emit(0, `static func ${safe(T.name)}(${params.join(', ')}):`);
    emit(1, T.captured ? `return ${T.className}.new()` : factory ? `return ${T.className}.new(${call})` : `return ${T.className}.new().run_(${call})`);
    emit(0, '');
  }

  const members = [], functions = [];
  for (const top of ast.body) {
    const d = top.type === 'ExportNamedDeclaration' ? top.declaration : top;
    if (top.type === 'ImportDeclaration') { if (CLASS) continue; refuse(`an import (${top.source.value}): this tool carries a file that stands alone`, top); }
    if (CLASS && DCE && (top.type === 'ExportAllDeclaration' || (top.type === 'ExportNamedDeclaration' && top.source))) continue;       // what it only hands on from another file is that file's
    if (!d) refuse('an export of this shape', top);
    if (d.type === 'FunctionDeclaration') functions.push([d.id.name, d]);
    else if (d.type === 'VariableDeclaration') for (const v of d.declarations) { if (v.id.type !== 'Identifier') refuse('a declaration of this shape', v); if (v.init?.type === 'ArrowFunctionExpression' || v.init?.type === 'FunctionExpression') functions.push([v.id.name, v.init]); else members.push(v); }
    else if (d.type === 'ClassDeclaration' && DCE) continue;       // a class of the file's own builds things: left behind, and refused where the kept code names it
    else refuse(`a top-level ${d.type}`, d);
  }
  let header;
  const heard = [...imports.values()].some((im) => im.source === AUDIO) && ![...imports.values()].some((im) => im.source === GL);
  if (!CLASS) {
    header = [`extends RefCounted`, `## Carried over from ${from || 'a Clarity game'} by the Clarity → Godot exporter (js2gd), rule by rule.`, `## The names are the JavaScript's own, so the two files read side by side. Yours to change from here.`, ''];
    for (const v of members) lines.push(`var ${safe(v.id.name)} = ${v.init ? expr(v.init) : 'null'}`);
    if (members.length) lines.push('');
    for (const [id, f] of functions) fn(id, f);
  } else {
    header = [`class_name ${CLASS}`, `extends RefCounted`, `## Carried over from ${from || 'a Clarity scene'} by the Clarity → Godot exporter (js2gd), rule by rule.`,
      `## Kept: what ${Object.entries(keep ?? {}).map(([k, v]) => `${k}().${v.join(' / ')}`).join(', ') || 'the file'} needs.${heard ? ' The code that makes a clip\'s samples stayed behind: the exporter wrote the clips as files.' : ' The code that builds meshes and shader text stayed behind: the exporter carried those as data.'}`,
      `## A function that makes things is a class here; ${heard ? 'audio is the stand-in of clarity_audio.gd' : 'the drawing objects are the stand-ins of clarity.gd'}. Yours to change from here.`, ''];
    const dropped = { functions: 0, values: 0 };
    for (const v of members) { if (!varLive(MODULE.locals.get(v.id.name))) { dropped.values++; continue; } setName(v.id.name, typeOf(v.init)); lines.push(`static var ${safe(v.id.name)} = ${v.init ? expr(v.init) : 'null'}`); }
    lines.push('');
    for (const [id, f] of functions) { const T = infos.get(f); if (!fnLive(T)) { dropped.functions++; continue; } if (T.isClass) klass(T); else fn(id, f, 0, 'static '); }
    if (DCE) notes.push(`left behind as not needed each frame: ${dropped.functions} functions and ${dropped.values} values of the file's top level`);
    const taken = Object.keys(capturedNames);
    if (taken.length) {
      // clarity.gd asks for the thing a name holds that another making function made (a car inside the vehicles)
      emit(0, '## A thing the play wrote down as made by one of these, for a name elsewhere that holds it (clarity.gd asks).');
      emit(0, 'static func made_(maker: String):'); emit(1, 'match maker:');
      for (const t of taken) emit(2, `${JSON.stringify(t)}: return ${MODULE.nested.find((T) => T.name === t).className}.new()`);
      emit(1, 'return null'); emit(0, '');
      header.splice(header.length - 1, 0, `## What ${taken.map((t) => t + '()').join(', ')} hold${taken.length === 1 ? 's' : ''} (${taken.map((t) => capturedNames[t].join(', ') || 'nothing').join('; ')}) is taken as the play wrote it down (made.json): their making hangs on what the code that builds the meshes worked out, and that code is not carried.`);
      notes.push(`taken from the play, not carried as code: ${taken.map((t) => `${t}(): ${capturedNames[t].join(', ') || 'nothing'}`).join('; ')}`);
    }
    if (moduleVars.size) header.push(...[...moduleVars.values()].map((m) => `static var ${m.name} = preload(${JSON.stringify(m.path)}).new()`), '');
  }
  for (const [a, b] of renamed) if (a !== b) notes.push(`"${a}" is GDScript's own word: written as "${b}"`);
  return { code: header.concat(lines).join('\n').replace(/\n+$/, '\n'), notes, fieldTypes: Object.fromEntries(fieldType),
    uses: Object.fromEntries([...calledOf].map(([k, v]) => [k, [...v]])), captured: capturedNames };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const argv = process.argv.slice(2), flag = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv.splice(i, 2)[1]; };
  const modules = {}; for (let m; (m = flag('--module'));) { const [from, to] = m.split('='); modules[from] = to; }
  const origin = flag('--from'), usesFile = flag('--uses'), madeFile = flag('--made'), madeAs = flag('--as');
  const className = flag('--class') || '', kept = flag('--keep'), keep = kept ? Object.fromEntries(kept.split(';').map((k) => { const [f, parts = ''] = k.split(':'); return [f, parts.split(',').filter(Boolean)]; })) : null;
  const [input, output] = argv;
  try {
    // --made: of each making function of this file (--as, the name the play knows the file by), what its first thing
    // holds: each name, and why it cannot be taken if it cannot (a function, a thing of a class of the scene's own)
    let made = null;
    if (madeFile) {
      const m = JSON.parse(fs.readFileSync(madeFile, 'utf8')); made = { file: madeAs, held: {}, returned: {} };
      const why = (v) => (v && typeof v === 'object' ? (v.$cannot ?? (m.objects[v.$]?.k === 'cannot' ? m.objects[v.$].why : null)) : null);
      for (const inst of m.instances) { const [file, fnName] = inst.maker.split('#'); if (file !== madeAs || made.held[fnName]) continue;
        made.held[fnName] = Object.fromEntries(Object.entries(inst.closure).map(([k, v]) => [k, why(v)])); made.returned[fnName] = Object.fromEntries(Object.entries(inst.returned).map(([k, v]) => [k, why(v)])); }
    }
    const r = js2gd(fs.readFileSync(input, 'utf8'), { from: origin || input.split('/').slice(-3).join('/'), className, keep, modules, made });
    fs.writeFileSync(output, r.code);
    if (usesFile) fs.writeFileSync(usesFile, JSON.stringify({ ...r.uses, ...(Object.keys(r.captured).length ? { $captured: r.captured } : {}) }));
    console.log(`js2gd: ${input.split('/').pop()} (${fs.readFileSync(input, 'utf8').split('\n').length} lines) → ${output.split('/').pop()}, ${r.code.split('\n').length} lines` + (r.notes.length ? '\n  ' + r.notes.join('\n  ') : ''));
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    if (e.needs && usesFile) { fs.writeFileSync(usesFile, JSON.stringify({ $needs: e.needs })); console.log(`js2gd: ${input.split('/').pop()} needs ${e.needs} carried too: ${e.message}`); process.exit(3); }
    console.log(`js2gd: ${input.split('/').pop()} is not carried: ${e.message}`); process.exit(2);
  }
}
