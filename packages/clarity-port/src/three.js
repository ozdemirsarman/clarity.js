/**
 * @clarity-js/port — a three.js script, as a Clarity component.
 *
 * A three.js scene is usually built by a script: `new THREE.Mesh(geometry, material)`, a position
 * set, `scene.add(mesh)`, and a function that runs every frame. @clarity-js/gl writes the same
 * scene as markup. This reads the script, follows what it builds at its top level (objects made
 * with `new`, their place, what is added to what), and writes that scene. What the script does
 * every frame becomes `frame()`, with the same statements.
 *
 * What a rule cannot follow is not guessed at: an object made in a loop or by a function of the
 * script, a texture, a raycaster. Those statements are kept in the component as a comment, each
 * with the line it came from, and listed in the notes.
 *
 * It works in two steps: the script is first said as a React Three Fiber component (which is the
 * same scene as JSX), and that goes through the React porter (fiber.js), so both ways into
 * @clarity-js/gl share one set of rules.
 *
 * Author: Özdemir Şarman
 */

import { portReact } from './react.js';

const LIGHTS = new Set(['AmbientLight', 'HemisphereLight', 'DirectionalLight', 'PointLight', 'SpotLight']);
const lower = (name) => name[0].toLowerCase() + name.slice(1);
/** What a three.js object can be told every frame, and a node of @clarity-js/gl too. */
const MOVES = new Set(['position', 'rotation', 'scale', 'visible']);
/** The components of @clarity-js/gl this may write: a component made from a script does not take one of their names. */
const GL_TAGS = new Set(['Scene', 'Mesh', 'Group', 'Orbit', 'Model', ...LIGHTS]);
const ORBIT = { minDistance: 'minDistance', maxDistance: 'maxDistance', rotateSpeed: 'rotateSpeed', zoomSpeed: 'zoomSpeed', enablePan: 'enablePan', minPolarAngle: 'minPolarAngle', maxPolarAngle: 'maxPolarAngle' };

/** Does this text look like a script that builds a three.js scene? (It imports three and makes a Scene.) */
export function isThreeScript(source) {
  return /\bfrom\s+['"]three['"]/.test(source) && /\bnew\s+(?:\w+\.)?Scene\s*\(/.test(source) && !/\bfrom\s+['"]@react-three\//.test(source);
}

/**
 * Ports a three.js script.
 *
 * @param {string} source
 * @param {object} options
 * @param {object} options.typescript      the `typescript` module (the parser)
 * @param {string} [options.filename]      'scene.js'
 * @param {string} [options.name]          the component's name (default: from the file's name, or 'World')
 * @returns {import('./react.js').PortResult & { fiber: string }}   `fiber`: the scene as a React Three Fiber component (the step in between)
 */
export function portThree(source, options = {}) {
  const ts = options.typescript;
  if (typeof ts?.createSourceFile !== 'function') throw new Error('portThree needs the `typescript` module with its JavaScript API (TypeScript 5 or 6; TypeScript 7.0 has none): portThree(source, { typescript })');
  const filename = options.filename ?? 'scene.js';
  const K = ts.SyntaxKind;
  const sf = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, /\.ts$/.test(filename) ? ts.ScriptKind.TS : ts.ScriptKind.JS);
  const raw = (n) => source.slice(n.getStart(sf), n.end);
  /** A statement's text, with the lines after its first moved left by as much as the statement stood in. */
  const dedent = (text, n) => { const col = sf.getLineAndCharacterOfPosition(n.getStart(sf)).character; return text.split('\n').map((l, i) => (i && col ? l.replace(new RegExp(`^[ \\t]{0,${col}}`), '') : l).replace(/\s+$/, '').replace(/\t/g, '  ')).join('\n'); };
  const indent = (text, pad) => text.split('\n').map((l) => (l ? pad + l : l)).join('\n');
  const lineOf = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const base = filename.replace(/^.*[\\/]/, '').replace(/\.m?[jt]s$/, '');
  let name = options.name ?? (/^[A-Za-z]/.test(base) && !/^(main|index|scene|app|script)$/i.test(base) ? base.split(/[^A-Za-z0-9]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('') : 'World');
  if (GL_TAGS.has(name)) name += 'World';
  const notes = [];
  const todo = (n, text) => notes.push({ line: lineOf(n), level: 'todo', text });
  const done = (n, text) => notes.push({ line: lineOf(n), level: 'done', text });
  const isFunction = (n) => !!n && (n.kind === K.ArrowFunction || n.kind === K.FunctionExpression || n.kind === K.FunctionDeclaration);

  // ── names from three ──
  const fromThree = new Set();            // names imported from 'three' one by one
  const addons = new Set();               // … and from three/addons/… (OrbitControls, GLTFLoader)
  let star = 'THREE';
  const otherImports = [];
  for (const s of sf.statements) {
    if (s.kind !== K.ImportDeclaration) continue;
    const spec = s.moduleSpecifier.text, c = s.importClause;
    if (spec === 'three') { for (const e of c?.namedBindings?.elements ?? []) fromThree.add(e.name.text); if (c?.namedBindings?.name) star = c.namedBindings.name.text; continue; }
    if (/^three\//.test(spec)) { for (const e of c?.namedBindings?.elements ?? []) addons.add(e.name.text); if (c?.name) addons.add(c.name.text); continue; }
    otherImports.push(s);
  }
  /** `new THREE.Mesh(…)` → 'Mesh' (also `new Mesh(…)` imported by name, and `new OrbitControls(…)`). */
  const made = (e) => {
    if (!e || e.kind !== K.NewExpression) return null;
    const c = e.expression;
    if (c.kind === K.PropertyAccessExpression && c.expression.kind === K.Identifier && c.expression.text === star) return c.name.text;
    if (c.kind === K.Identifier && (fromThree.has(c.text) || addons.has(c.text))) return c.text;
    return null;
  };
  /** A top-level function by its name: `function f() {}` or `const f = () => {}`. */
  const functionNamed = (id) => {
    for (const s of sf.statements) {
      if (s.kind === K.FunctionDeclaration && s.name?.text === id && s.body) return { fn: s, statement: s };
      if (s.kind === K.VariableStatement) for (const d of s.declarationList.declarations) if (d.name.kind === K.Identifier && d.name.text === id && (d.initializer?.kind === K.ArrowFunction || d.initializer?.kind === K.FunctionExpression)) return { fn: d.initializer, statement: s };
    }
    return null;
  };
  /** The names a piece of code reads or writes (not the names of properties). */
  const namesIn = (node, out = new Set()) => {
    (function walk(n) {
      if (n.kind === K.Identifier) {
        const p = n.parent;
        if (!(p.kind === K.PropertyAccessExpression && p.name === n) && !(p.kind === K.PropertyAssignment && p.name === n) && !(p.kind === K.MethodDeclaration && p.name === n)) out.add(n.text);
        return;
      }
      ts.forEachChild(n, walk);
    })(node);
    return out;
  };

  // ── the function that runs every frame ──
  // `renderer.setAnimationLoop(f)`, or a function that asks for the next frame with itself.
  let loop = null;                        // { fn, name, statement }
  const handedToRenderer = /\.setAnimationLoop\(\s*([A-Za-z_$][\w$]*)\s*\)/.exec(source)?.[1] ?? null;
  { const found = handedToRenderer ? functionNamed(handedToRenderer) : null; if (found) loop = { fn: found.fn, name: handedToRenderer, statement: found.statement }; }
  if (!loop) for (const s of sf.statements) {
    const ids = s.kind === K.FunctionDeclaration && s.name ? [s.name.text] : s.kind === K.VariableStatement ? s.declarationList.declarations.map((d) => (d.name.kind === K.Identifier ? d.name.text : null)) : [];
    for (const id of ids) {
      const found = id ? functionNamed(id) : null;
      if (found && found.statement === s && new RegExp(`requestAnimationFrame\\(\\s*${id}\\s*\\)`).test(raw(found.fn.body))) loop = { fn: found.fn, name: id, statement: s };
    }
  }

  // ── the script as one list of statements ──
  // Many scripts declare their names at the top (`let camera, scene, renderer;`) and build the scene
  // in a function they call once (`init()`). Its statements are read where it is called.
  const built = new Set();                // the statements of the functions read this way
  const flat = (function flatten(statements, depth) {
    const out = [];
    for (const s of statements) {
      const e = s.kind === K.ExpressionStatement ? (s.expression.kind === K.AwaitExpression ? s.expression.expression : s.expression) : null;
      const call = e?.kind === K.CallExpression && e.expression.kind === K.Identifier && !e.arguments.length ? e.expression.text : null;
      const found = call && call !== loop?.name && depth < 3 ? functionNamed(call) : null;
      if (found && found.fn.body?.kind === K.Block && !found.fn.parameters.length && !built.has(found.statement)) { built.add(found.statement); out.push(...flatten([...found.fn.body.statements], depth + 1)); continue; }
      out.push(s);
    }
    return out;
  })([...sf.statements], 0);
  // a loop written where it is handed over: renderer.setAnimationLoop(() => { … })
  if (!loop) for (const s of flat) {
    const e = s.kind === K.ExpressionStatement && s.expression.kind === K.CallExpression ? s.expression : null;
    if (e?.expression.kind === K.PropertyAccessExpression && e.expression.name.text === 'setAnimationLoop' && isFunction(e.arguments[0])) loop = { fn: e.arguments[0], name: null, statement: s };
  }
  const idle = new Set(loop?.name ? [loop.name] : []);     // functions a call of which is housekeeping: the loop itself (a call of it draws again), and those that only do housekeeping
  const orphaned = new Set();             // names given a value in statements that were left out (inside a loader's callback)
  // the functions of the script that the loop calls with nothing (`update(); render();`) are read as part of it
  const inLoop = new Map();               // a function's name → its statement
  const loopStatements = [];
  if (loop && loop.fn.body.kind === K.Block) {
    (function gather(statements, depth) {
      for (const s of statements) {
        const call = s.kind === K.ExpressionStatement && s.expression.kind === K.CallExpression && s.expression.expression.kind === K.Identifier && !s.expression.arguments.length ? s.expression.expression.text : null;
        const found = call && call !== loop.name && depth < 3 ? functionNamed(call) : null;
        if (found && found.fn.body.kind === K.Block && !found.fn.parameters.length && !built.has(found.statement)) { inLoop.set(call, found.statement); gather(found.fn.body.statements, depth + 1); continue; }
        loopStatements.push(s);
      }
    })(loop.fn.body.statements, 0);
  }
  const partOfLoop = new Set([loop?.statement, ...inLoop.values()].filter(Boolean));
  for (const name of inLoop.keys()) idle.add(name);

  // ── what the script builds ──
  const things = new Map();               // a name → { tag, attrs: [text], inner: [text], kids: [thing], line }
  const geometries = new Map(), materials = new Map(), loaders = new Map();
  let sceneName = null, cameraName = null, rendererName = null, clockName = null, controlsName = null, meterName = null;
  const pending = new Set();              // names declared with nothing (`let camera, scene;`): what they are is said later
  const canvas = { attrs: [], camera: {}, background: null, fog: null };
  const controls = { attrs: [], dropped: [] };
  const top = [];                         // the scene's children, in order
  const leftover = [];                    // statements with no rule
  let boilerplate = 0, shadowSettings = 0, anonymous = 0;
  const usesModel = () => [...things.values(), ...top].some((t) => t.tag === 'Model') || modelMade;
  let modelMade = false;

  const geometryTag = (type, e) => `<${lower(type)}${e.arguments?.length ? ` args={[${e.arguments.map(raw).join(', ')}]}` : ''} />`;
  function materialTag(type, e) {
    const o = e.arguments?.[0];
    const attrs = [];
    if (o?.kind === K.ObjectLiteralExpression) for (const p of o.properties) {
      if (p.kind === K.PropertyAssignment) attrs.push(`${p.name.getText(sf)}={${raw(p.initializer)}}`);
      else if (p.kind === K.ShorthandPropertyAssignment) attrs.push(`${p.name.text}={${p.name.text}}`);
    } else if (o) todo(e, `the settings of this ${type} are not written out here (${raw(o)}): write them on the <Mesh>`);
    return `<${lower(type)}${attrs.length ? ' ' + attrs.join(' ') : ''} />`;
  }
  /** A thing from `new THREE.X(…)`: a mesh, a group, a light. Null when X is not something that stands in a scene by a rule. */
  function thing(type, e, at) {
    if (type === 'Mesh') {
      const [g, m] = e.arguments ?? [];
      const inner = [];
      for (const [arg, table, tag, what] of [[g, geometries, geometryTag, 'geometry'], [m, materials, materialTag, 'material']]) {
        if (!arg) continue;
        const t = made(arg);
        if (t) inner.push(tag(t, arg));
        else if (arg.kind === K.Identifier && table.has(arg.text)) inner.push(table.get(arg.text));
        else todo(arg, `this mesh's ${what} (${raw(arg)}) is not made where the script can be followed: write it on the <Mesh>`);
      }
      return { tag: 'mesh', attrs: [], inner, kids: [], line: lineOf(at) };
    }
    if (type === 'Group' || type === 'Object3D') return { tag: 'group', attrs: [], inner: [], kids: [], line: lineOf(at) };
    if (LIGHTS.has(type)) return { tag: lower(type), attrs: e.arguments?.length ? [`args={[${e.arguments.map(raw).join(', ')}]}`] : [], inner: [], kids: [], line: lineOf(at), light: true };
    return null;
  }
  /** Housekeeping a <Scene> does by itself: the renderer's size and render calls, the camera's aspect, asking for the next frame. */
  const isBoilerplate = (text) => /^[\w.]+\.appendChild\(\s*\w+\.domElement\s*\)/.test(text) || /^requestAnimationFrame\(/.test(text)
    || (!!clockName && new RegExp(`^${clockName}\\.(?:update|connect|start|reset)\\(`).test(text))
    || (/^([A-Za-z_$][\w$]*)\(\)$/.test(text) && idle.has(text.slice(0, -2)))
    || (!!meterName && (new RegExp(`^${meterName}\\.`).test(text) || new RegExp(`\\.appendChild\\(\\s*${meterName}\\.dom(Element)?\\s*\\)$`).test(text)))
    || (!!rendererName && new RegExp(`^${rendererName}\\.(?:(?:setSize|setPixelRatio|setAnimationLoop|render)\\(|(?:outputColorSpace|outputEncoding|toneMapping|toneMappingExposure|shadowMap\\.type)\\s*=)`).test(text))
    || (!!cameraName && new RegExp(`^${cameraName}\\.(?:updateProjectionMatrix\\(|aspect\\s*=)`).test(text))
    || (!!controlsName && new RegExp(`^${controlsName}\\.update\\(`).test(text));
  const axis = (p) => 'xyz'.indexOf(p);
  /** The object a chain starts at: `a.b.c(…)` → 'a'. */
  const rootOf = (n) => { let o = n; while (o.kind === K.PropertyAccessExpression || o.kind === K.CallExpression) o = o.expression; return o.kind === K.Identifier ? o.text : null; };

  /** Where a thing is and how it is shown: `x.position.set(a, b, c)`, `x.rotation.y = v`, `x.castShadow = true`. True when a rule took it. */
  function place(e, who, put, isThing) {
    const text = raw(e);
    let m;
    if (e.kind === K.CallExpression) {
      if ((m = new RegExp(`^${who}\\.(position|rotation|scale)\\.set\\(`).exec(text)) && e.arguments.length === 3) { put(m[1], `[${e.arguments.map(raw).join(', ')}]`); return true; }
      if (new RegExp(`^${who}\\.scale\\.setScalar\\(`).test(text) && e.arguments[0]) { put('scale', raw(e.arguments[0])); return true; }
      return false;
    }
    if (e.kind !== K.BinaryExpression || e.operatorToken.kind !== K.EqualsToken) return false;
    const left = raw(e.left), value = raw(e.right);
    if ((m = new RegExp(`^${who}\\.(position|rotation|scale)\\.([xyz])$`).exec(left))) { put(`${m[1]}-${m[2]}`, value); return true; }
    if (isThing && (m = new RegExp(`^${who}\\.(castShadow|receiveShadow|visible|name|renderOrder|intensity|distance|decay|angle|penumbra)$`).exec(left))) { put(m[1], value); return true; }
    return false;
  }
  const putOn = (t) => (prop, value) => t.attrs.push(value === 'true' ? prop : `${prop}={${value}}`);

  /** `loader.load('fox.glb', (gltf) => { scene.add(gltf.scene) })` → a <Model>. True when a rule took it. */
  function model(e, s) {
    if (e.kind !== K.CallExpression || e.expression.kind !== K.PropertyAccessExpression || e.expression.name.text !== 'load') return false;
    const on = e.expression.expression;
    const type = on.kind === K.Identifier ? loaders.get(on.text) : made(on);
    if (type !== 'GLTFLoader') return false;
    const [url, cb] = e.arguments;
    const p = isFunction(cb) && cb.parameters[0]?.name.kind === K.Identifier ? cb.parameters[0].name.text : null;
    if (!url || !p || cb.body.kind !== K.Block) return false;
    const t = { tag: 'Model', attrs: [`src={${raw(url)}}`], inner: [], kids: [], line: lineOf(s), name: `__${anonymous++}` };
    let alias = null, parent = null, rest = 0;
    for (const st of cb.body.statements) {
      // const model = gltf.scene
      if (st.kind === K.VariableStatement && st.declarationList.declarations.length === 1 && st.declarationList.declarations[0].name.kind === K.Identifier && raw(st.declarationList.declarations[0].initializer ?? st) === `${p}.scene`) { alias = st.declarationList.declarations[0].name.text; continue; }
      if (st.kind !== K.ExpressionStatement) { rest++; continue; }
      const x = st.expression, text = raw(x);
      const who = alias && new RegExp(`^${alias}\\b`).test(text) ? alias : `${p}.scene`;
      const add = /^(\w+)\.add\(\s*([\w.]+)\s*\)$/.exec(text);
      if (add && (add[2] === `${p}.scene` || add[2] === alias)) { parent = add[1] === sceneName ? top : things.get(add[1])?.kids ?? null; if (!parent) rest++; continue; }
      if (text.startsWith(who + '.') && place(x, who.replace(/\./g, '\\.'), putOn(t), true)) continue;
      rest++;
    }
    (function find(n) { if (n.kind === K.BinaryExpression && n.operatorToken.kind === K.EqualsToken && n.left.kind === K.Identifier) orphaned.add(n.left.text); ts.forEachChild(n, find); })(cb.body);
    if (!parent) return false;
    parent.push(t); t.placed = true; modelMade = true;
    done(s, 'a model loaded with GLTFLoader is <Model src>: it is fetched, added and drawn by the scene');
    if (rest) todo(cb, `what else the script does with the loaded model (${rest} statement${rest === 1 ? '' : 's'}) is left out: <Model onLoad={ (model, animator) => … }> hands the model over`);
    return true;
  }

  /** `id = new THREE.X(…)`, in a declaration or an assignment: what `id` is from here on. False when no rule knows X. */
  function makes(id, type, e, s) {
    if (type === 'Scene') sceneName = id;
    else if (type === 'PerspectiveCamera') { cameraName = id; const [fov, , near, far] = e.arguments ?? []; if (fov) canvas.camera.fov = raw(fov); if (near) canvas.camera.near = raw(near); if (far) canvas.camera.far = raw(far); }
    else if (type === 'OrthographicCamera') { cameraName = id; todo(s, 'an orthographic camera: use `orthographic()` from @clarity-js/gl'); }
    else if (type === 'WebGLRenderer' || type === 'WebGPURenderer') rendererName = id;
    else if (type === 'Clock' || type === 'Timer') clockName = id;
    else if (type === 'OrbitControls') controlsName = id;
    else if (type === 'GLTFLoader') loaders.set(id, type);
    else if (type === 'Stats') meterName = id;                  // the frame-rate meter of three.js's examples: left out
    else if (/Geometry$/.test(type)) geometries.set(id, geometryTag(type, e));
    else if (/Material$/.test(type)) materials.set(id, materialTag(type, e));
    else { const t = thing(type, e, s); if (!t) return false; t.name = id; things.set(id, t); }
    return true;
  }
  /** One statement of the script (its top level, and the function that builds the scene). True when it was understood. */
  function follow(s) {
    if (s.kind === K.ImportDeclaration || partOfLoop.has(s) || built.has(s)) return true;
    if (s.kind === K.VariableStatement) {
      // a declaration is taken name by name: `let camera, scene;` says what they are later, `mesh = new …` is followed, the rest is left
      const ds = s.declarationList.declarations, rest = [];
      for (const d of ds) {
        const id = d.name.kind === K.Identifier ? d.name.text : null;
        if (id && !d.initializer) { pending.add(id); continue; }
        const type = made(d.initializer);
        if (!type || !id || !makes(id, type, d.initializer, s)) rest.push(d);
      }
      if (ds.length === 1) return !rest.length;
      leftover.push(...rest);                // (each name on its own: a VariableDeclaration)
      return true;
    }
    if (s.kind !== K.ExpressionStatement) return false;
    const e = s.expression, text = raw(e);
    // camera = new THREE.PerspectiveCamera(…): a name declared before, made here
    if (e.kind === K.BinaryExpression && e.operatorToken.kind === K.EqualsToken && e.left.kind === K.Identifier && made(e.right) && makes(e.left.text, made(e.right), e.right, s)) return true;
    if (model(e, s)) return true;
    // the first call of the loop, and of a function that is read as part of it
    if (e.kind === K.CallExpression && e.expression.kind === K.Identifier && !e.arguments.length && (e.expression.text === loop?.name || inLoop.has(e.expression.text))) { boilerplate++; return true; }
    if (rendererName && text === `${rendererName}.shadowMap.enabled = true`) { canvas.attrs.push('shadows'); return true; }
    // the controls: what <Orbit> has too is carried over, the rest is said
    if (controlsName && rootOf(e.kind === K.BinaryExpression ? e.left : e) === controlsName) {
      let m;
      if (e.kind === K.CallExpression && new RegExp(`^${controlsName}\\.target\\.set\\(`).test(text)) controls.attrs.push(`target={[${e.arguments.map(raw).join(', ')}]}`);
      else if (e.kind === K.BinaryExpression && (m = new RegExp(`^${controlsName}\\.(\\w+)$`).exec(raw(e.left))) && ORBIT[m[1]]) controls.attrs.push(`${ORBIT[m[1]]}={${raw(e.right)}}`);
      else if (e.kind === K.BinaryExpression && (m = new RegExp(`^${controlsName}\\.(\\w+)$`).exec(raw(e.left))) && !/^(enableDamping|dampingFactor)$/.test(m[1])) controls.dropped.push(m[1]);
      else boilerplate++;
      return true;
    }
    if (isBoilerplate(text) || /^window\.addEventListener\(\s*['"]resize['"]/.test(text)) { boilerplate++; return true; }
    // renderer.setClearColor(c): the picture's background
    if (rendererName && e.kind === K.CallExpression && text.startsWith(`${rendererName}.setClearColor(`) && e.arguments[0]) { canvas.background ??= made(e.arguments[0]) === 'Color' && e.arguments[0].arguments?.[0] ? raw(e.arguments[0].arguments[0]) : raw(e.arguments[0]); return true; }

    // a.add(b, new THREE.X(…))
    if (e.kind === K.CallExpression && e.expression.kind === K.PropertyAccessExpression && e.expression.name.text === 'add' && e.expression.expression.kind === K.Identifier) {
      const into = e.expression.expression.text;
      const parent = into === sceneName ? top : things.get(into)?.kids;
      if (!parent) return false;
      for (const a of e.arguments) {
        let t = a.kind === K.Identifier ? things.get(a.text) : null;
        if (!t) { const type = made(a); t = type ? thing(type, a, s) : null; if (t) t.name = `__${anonymous++}`; }
        if (!t) { todo(a, `${raw(a)} is added to the scene, and the script does not make it where a rule can follow (an object made by a function or in a loop is a <list> over data here, or a component of its own)`); continue; }
        if (t.placed) { todo(a, `${raw(a)} is added a second time: an object stands in one place`); continue; }
        parent.push(t); t.placed = true;
      }
      return true;
    }
    // scene.background = new THREE.Color(c) | c ;  scene.fog = new THREE.Fog(c, near, far)
    if (e.kind === K.BinaryExpression && e.operatorToken.kind === K.EqualsToken && sceneName) {
      const left = raw(e.left), right = e.right;
      if (left === `${sceneName}.background`) {
        if (made(right) === 'Color' && right.arguments?.[0]) { canvas.background = raw(right.arguments[0]); return true; }
        if (right.kind === K.NumericLiteral || right.kind === K.StringLiteral) { canvas.background = raw(right); return true; }
        return false;
      }
      if (left === `${sceneName}.fog` && made(right) === 'Fog' && right.arguments?.length) {
        const [c, ...rest] = right.arguments;
        const colour = c.kind === K.NumericLiteral || c.kind === K.StringLiteral ? raw(c) : made(c) === 'Color' && c.arguments?.[0] ? raw(c.arguments[0]) : raw(c) === `${sceneName}.background` && canvas.background ? canvas.background : null;
        if (!colour) return false;
        canvas.fog = [colour, ...rest.map(raw)]; return true;
      }
      if (left === `${sceneName}.fog` && made(right) === 'FogExp2' && right.arguments?.length && (right.arguments[0].kind === K.NumericLiteral || right.arguments[0].kind === K.StringLiteral)) { canvas.fogExp = right.arguments.map(raw); return true; }
    }
    // where a thing is: x.position.set(a, b, c), x.rotation.y = v, x.scale.setScalar(s), x.castShadow = true, camera.lookAt(…)
    const who = rootOf(e.kind === K.BinaryExpression ? e.left : e);
    const isCamera = !!who && who === cameraName, t = who ? things.get(who) : null;
    if (!isCamera && !t) return false;
    if (t) {
      if (place(e, who, putOn(t), true)) return true;
      if (e.kind === K.CallExpression && new RegExp(`^${who}\\.shadow\\.mapSize\\.set\\(`).test(text) && e.arguments[0]) { t.attrs.push(`shadow-mapSize={[${e.arguments.map(raw).join(', ')}]}`); return true; }
      if (t.light && new RegExp(`^${who}\\.shadow\\.`).test(text)) { shadowSettings++; return true; }
      return false;
    }
    if (place(e, who, (prop, value) => { const m = /^(\w+)-([xyz])$/.exec(prop); if (m) { const p = (canvas.cameraParts ??= {}); (p[m[1]] ??= ['0', '0', '0'])[axis(m[2])] = value; } else canvas.camera[prop] = value; }, false)) return true;
    if (e.kind === K.CallExpression && new RegExp(`^${who}\\.lookAt\\(`).test(text)) {
      if (e.arguments.length === 3) { canvas.camera.lookAt = `[${e.arguments.map(raw).join(', ')}]`; return true; }
      if (e.arguments.length === 1 && raw(e.arguments[0]) === `${sceneName}.position`) { canvas.camera.lookAt = '[0, 0, 0]'; return true; }
    }
    return false;
  }
  for (const s of flat) if (!follow(s)) leftover.push(s);

  if (!sceneName && !top.length) return { clarity: null, shared: null, components: [], notes: [{ line: 1, level: 'todo', text: 'no three.js scene is built at the top of this script (no `new THREE.Scene()`): there is nothing a rule can follow' }], fiber: '' };

  // ── what runs after the scene is built ──
  // The loop, the functions it calls, a listener: they name the script's objects. A thing that is
  // in the ported scene is reached through a ref. What is not there (a raycaster, an object made
  // in a loop) is not: a statement that uses it is kept as a comment, and said.
  const placed = (id) => things.get(id)?.placed === true;
  const lost = new Set([star, ...fromThree, ...addons, sceneName, cameraName, rendererName, clockName, controlsName, meterName, ...things.keys(), ...geometries.keys(), ...materials.keys(), ...loaders.keys(), ...[...orphaned].filter((n) => pending.has(n))].filter((n) => n && !placed(n)));
  /** A statement of the script, or one name of a declaration of several (`let a = 1, b = 2;`). */
  const isName = (s) => s.kind === K.VariableDeclaration;
  const wordOf = (d) => (d.parent.flags & ts.NodeFlags.Const ? 'const' : d.parent.flags & ts.NodeFlags.Let ? 'let' : 'var');
  const textOf = (s, text = dedent(raw(s), s)) => (isName(s) ? `${wordOf(s)} ${text};` : text);
  const declared = (s) => (s.kind === K.VariableStatement ? s.declarationList.declarations.flatMap((d) => [...namesIn(d.name)])
    : isName(s) ? [...namesIn(s.name)]
    : s.kind === K.ExpressionStatement && s.expression.kind === K.BinaryExpression && s.expression.operatorToken.kind === K.EqualsToken && s.expression.left.kind === K.Identifier && pending.has(s.expression.left.text) ? [s.expression.left.text]
    : s.name?.text ? [s.name.text] : []);
  /** What a statement that does not run takes with it: the names it declares, and the names declared bare that it gives a value. */
  const goneWith = (s) => { const out = new Set(declared(s)); (function find(n) { if (n.kind === K.BinaryExpression && n.operatorToken.kind === K.EqualsToken && n.left.kind === K.Identifier && pending.has(n.left.text)) out.add(n.left.text); ts.forEachChild(n, find); })(s); return out; };
  const moved = new Set();                // the things that are touched after the scene is built: they get a ref
  const short = (s) => { const t = textOf(s, raw(s)), line = t.split('\n')[0]; return `\`${line.slice(0, 56)}${line.length > 56 || t.includes('\n') ? '…' : ''}\``; };

  /**
   * A piece of the script with its names said as a React Three Fiber component says them: a thing
   * → its ref; in the loop, the clock → the frame's own.
   * `told`: what it tells a thing that a node here is not told (`hub.material`); `strangers`: what it uses that is not in the ported scene.
   */
  function reworded(node, { frame = false, gone = lost, delta = 'delta', elapsedAlias = null } = {}) {
    const edits = [], told = new Set(), strangers = new Set(), refs = new Set(), ofStar = [];
    (function walk(n) {
      if (frame && clockName && n.kind === K.CallExpression && n.expression.kind === K.PropertyAccessExpression && n.expression.expression.kind === K.Identifier && n.expression.expression.text === clockName) {
        const m = n.expression.name.text;
        if (m === 'getDelta') { edits.push([n, delta]); return; }
        if (m === 'getElapsedTime' || m === 'getElapsed') { edits.push([n, 'state.clock.elapsedTime']); return; }
      }
      if (frame && clockName && n.kind === K.PropertyAccessExpression && n.expression.kind === K.Identifier && n.expression.text === clockName && n.name.text === 'elapsedTime') { edits.push([n, 'state.clock.elapsedTime']); return; }
      if (n.kind === K.PropertyAccessExpression && n.expression.kind === K.Identifier && placed(n.expression.text) && !MOVES.has(n.name.text)) told.add(`${n.expression.text}.${n.name.text}`);
      // a place is an array of three numbers here: `.x`, `.set(a, b, c)` and `.setScalar(s)` are said again; a vector's other methods are not
      if (n.kind === K.PropertyAccessExpression && n.expression.kind === K.Identifier && placed(n.expression.text) && /^(position|rotation|scale)$/.test(n.name.text)) {
        const p = n.parent, call = p.kind === K.PropertyAccessExpression && p.expression === n && p.parent.kind === K.CallExpression && p.parent.expression === p;
        const ok = p.kind === K.PropertyAccessExpression && p.expression === n && (/^[xyz]$/.test(p.name.text) || (call && (p.name.text === 'set' ? p.parent.arguments.length === 3 : p.name.text === 'setScalar')));
        if (!ok) told.add(`${n.expression.text}.${n.name.text}${p.kind === K.PropertyAccessExpression && p.expression === n ? '.' + p.name.text : ''}`);
      }
      if (n.kind === K.Identifier) {
        const p = n.parent;
        if ((p.kind === K.PropertyAccessExpression && p.name === n) || (p.kind === K.PropertyAssignment && p.name === n)) return;
        if (placed(n.text)) { refs.add(n.text); edits.push([n, p.kind === K.ShorthandPropertyAssignment ? `${n.text}: ${n.text}.current` : `${n.text}.current`]); }
        else if (elapsedAlias && n.text === elapsedAlias) edits.push([n, 'state.clock.elapsedTime']);
        else if (gone.has(n.text)) { strangers.add(n.text); if (n.text === star && p.kind === K.PropertyAccessExpression) ofStar.push(`${star}.${p.name.text}`); }
        return;
      }
      ts.forEachChild(n, walk);
    })(node);
    let text = '', at = node.getStart(sf);
    for (const [n, to] of edits.sort((a, b) => a[0].getStart(sf) - b[0].getStart(sf))) { text += source.slice(at, n.getStart(sf)) + to; at = n.end; }
    return { text: dedent(text + source.slice(at, node.end), node), told, strangers, refs, ofStar };
  }
  /** Why a statement could not be carried over. */
  function why(r) {
    if (r.told.size && [...r.told].every((n) => /\.(position|rotation|scale)\b/.test(n))) return `it uses ${[...r.told].map((n) => `\`${n}\``).join(', ')}: a node's position, rotation and scale are arrays of three numbers here (\`.x\`, \`.set(a, b, c)\` and \`.setScalar(s)\` are carried over; a vector's other methods are not)`;
    if (r.told.size) return `it uses ${[...r.told].map((n) => `\`${n}\``).join(', ')}: a node here is told its position, rotation, scale and whether it is seen. A colour or a material's setting is a prop of the <Mesh>, bound to a state`;
    const names = [...r.strangers];
    const classes = names.filter((n) => n === star || fromThree.has(n) || addons.has(n));
    if (classes.length) return `it uses three.js's ${classes.map((n) => `\`${n === star ? r.ofStar?.[0] ?? star : n}\``).join(', ')}, for which there is no rule (the math and the helpers of @clarity-js/gl are in the clarity-gl skill)`;
    if (cameraName && names.includes(cameraName)) return `it moves or reads the camera (\`${cameraName}\`): here the camera is the <Scene>'s \`camera\` prop (a state), or an <Orbit>`;
    return `it uses ${names.map((n) => `\`${n}\``).join(', ')}, which ${names.length === 1 ? 'is' : 'are'} not in the ported scene (made by a statement that is kept as a comment, or not an object a rule could place)`;
  }
  /** Statements that run later (the loop's, a function's): each as it is said here, or as a comment when it uses what is not here. */
  function later(list, options = {}) {
    const gone = new Set(options.gone ?? lost), lines = [], said = [], refs = new Set();
    let live = 0;
    for (const s of list) {
      if (isBoilerplate(raw(s).replace(/;\s*$/, ''))) continue;
      const r = reworded(s, { ...options, gone });
      if (r.strangers.size || r.told.size) {
        for (const n of goneWith(s)) gone.add(n);
        lines.push(...dedent(raw(s), s).split('\n').map((l) => `// TODO(port): ${l}`));
        said.push([s, `${short(s)}: ${why(r)}. The statement is kept as a comment`]);
        continue;
      }
      for (const id of r.refs) refs.add(id);
      lines.push(r.text); live++;
    }
    return { lines, live, said, refs };
  }

  const REASONS = [
    [(s, t) => !!sceneName && new RegExp(`^${sceneName}\\.(background|fog)\\s*=`).test(t), 'the scene\'s background or fog is worked out here in a way no rule reads (a colour a rule reads is written out: `0x101820`, `\'skyblue\'`): write it on the <Scene>'],
    [(s, t) => /\bRaycaster\b/.test(t), 'picking with a Raycaster: here a <Mesh> hears `on:click` and the pointer events (the <Scene> already has `events={ pointerEvents }`)'],
    [(s, t) => /\bTextureLoader\b|Loader\b[^\n]*\.load\(|\.load\(/.test(t), 'a picture or a file is loaded: a texture is `loadTexture(url)` with the `textured` material, a model is <Model src>'],
    [(s, t) => /\bEffectComposer\b|\b\w+Pass\b/.test(t), 'post-processing: here it is the `effects` prop of <Scene> (the clarity-gl-polish skill)'],
    [(s, t) => (s.kind === K.ForStatement || s.kind === K.ForOfStatement || s.kind === K.ForInStatement || s.kind === K.WhileStatement || /\.forEach\(|Array\.from\(/.test(t)) && /\bnew\s/.test(t), 'objects made in a loop: here that is a <list> over data (an array of places), with one <Mesh> per row'],
  ];
  // Housekeeping first: a function that only keeps the renderer and the camera in step with the
  // window (the resize listener's, a `render()` that only draws) is not needed, and neither is a call of it.
  const housekeeping = new Set();
  const functionOf = (s) => (s.kind === K.FunctionDeclaration ? s : s.kind === K.VariableStatement && s.declarationList.declarations.length === 1 && isFunction(s.declarationList.declarations[0].initializer) ? s.declarationList.declarations[0].initializer : isName(s) && isFunction(s.initializer) ? s.initializer : null);
  { const plainCheck = isBoilerplate; for (const s of leftover) { const fn = functionOf(s); if (fn?.body?.kind === K.Block && fn.body.statements.length && fn.body.statements.every((x) => plainCheck(raw(x).replace(/;\s*$/, '')))) { housekeeping.add(s); boilerplate += fn.body.statements.length; for (const n of declared(s)) { lost.add(n); idle.add(n); } } } }

  /**
   * Every statement no rule took, said as what it is here: `kept` (a declaration that runs as it
   * did), `atMount` (a statement that runs once the scene is there), or `commented`. What a
   * commented statement declared is lost to the others, so this is done again until nothing more is lost.
   */
  function classify() {
    const out = { kept: [], atMount: [], commented: [], todos: [], refs: new Set(), grew: false };
    const lose = (s) => { for (const n of goneWith(s)) if (!lost.has(n)) { lost.add(n); out.grew = true; } };
    const comment = (s, because, said) => { lose(s); out.commented.push({ s, why: because }); out.todos.push([s, said ?? `${short(s)}: ${because}. The statement is kept in the component as a comment`]); };
    const take = (r) => { for (const id of r.refs) out.refs.add(id); for (const x of r.said ?? []) out.todos.push(x); };
    for (const s of leftover) {
      if (housekeeping.has(s)) continue;
      const text = raw(s);
      if (s.kind === K.ExpressionStatement && isBoilerplate(text.replace(/;\s*$/, ''))) continue;
      const isDeclaration = s.kind === K.VariableStatement || isName(s) || s.kind === K.ClassDeclaration || s.kind === K.FunctionDeclaration;
      // it names nothing of three.js: it runs as it is (a constant the loop reads, a key listener)
      if (![...namesIn(s)].some((n) => lost.has(n) || placed(n))) { (isDeclaration ? out.kept : out.atMount).push({ s, text: textOf(s) }); continue; }
      const fn = functionOf(s);
      const reason = REASONS.find(([test]) => test(s, text))?.[1];
      // a function of the script: its statements are taken one by one
      if (!reason && fn?.body?.kind === K.Block) {
        const r = later(fn.body.statements);
        if (!r.lines.length) { lose(s); for (const n of declared(s)) idle.add(n); continue; }       // only housekeeping in it
        if (r.live) {
          take(r);
          out.kept.push({ s, text: `${isName(s) ? wordOf(s) + ' ' : ''}${source.slice(s.getStart(sf), fn.body.getStart(sf) + 1)}\n${indent(r.lines.join('\n'), '  ')}\n}${s.kind === K.FunctionDeclaration ? '' : ';'}` });
          continue;
        }
        comment(s, 'a function of the script that makes or changes what is not in the ported scene: here it is a component of its own, or an action', `${short(s)}: nothing in this function could be carried over (${r.said[0]?.[1].replace(/^.*?: /, '').replace(/\. The statement is kept as a comment$/, '') ?? 'it uses three.js'}). It is kept in the component as a comment`);
        continue;
      }
      if (!reason && !fn) {
        const r = reworded(s);
        if (!r.strangers.size && !r.told.size && !isDeclaration) { take(r); out.atMount.push({ s, text: r.text }); continue; }
        comment(s, r.strangers.size || r.told.size ? why(r) : `it reads ${[...r.refs].map((n) => `\`${n}\``).join(', ')} while the script runs from top to bottom: here the scene exists once the component is mounted (read it in onMount)`);
        continue;
      }
      comment(s, reason ?? 'no rule knows what this is in @clarity-js/gl');
    }
    return out;
  }
  let sorted = classify();
  for (let i = 0; i < 8 && sorted.grew; i++) sorted = classify();
  const { kept, atMount, commented } = sorted;
  for (const id of sorted.refs) moved.add(id);
  for (const [s, text] of sorted.todos) todo(s, text);

  // a name declared with nothing at the top that is not one of three.js's objects is still declared (`let paused;`)
  { const plain = [...pending].filter((n) => !lost.has(n) && !things.has(n) && ![sceneName, cameraName, rendererName, clockName, controlsName].includes(n) && !geometries.has(n) && !materials.has(n) && !loaders.has(n)); if (plain.length) kept.unshift({ s: sf.statements[0], text: `let ${plain.join(', ')};` }); }

  // ── every frame ──
  let frameBody = '', deltaName = 'delta';
  if (loop) {
    const f = loop.fn, param = f.parameters?.[0]?.name.kind === K.Identifier ? f.parameters[0].name.text : null;
    const locals = namesIn(f);
    const list = [];
    let elapsedAlias = null, deltaTaken = false;
    for (const s of loopStatements) {
      const text = raw(s).replace(/;\s*$/, '');
      if (isBoilerplate(text)) continue;
      // `const dt = clock.getDelta()`: the frame hands that over, under the same name
      const d = s.kind === K.VariableStatement && s.declarationList.declarations.length === 1 ? s.declarationList.declarations[0] : null;
      const init = d?.initializer ? raw(d.initializer) : '';
      if (clockName && d?.name.kind === K.Identifier && init === `${clockName}.getDelta()` && !deltaTaken) { deltaName = d.name.text; deltaTaken = true; continue; }
      if (clockName && d?.name.kind === K.Identifier && d.name.text === 'elapsed' && (init === `${clockName}.getElapsedTime()` || init === `${clockName}.elapsedTime`)) { elapsedAlias = 'elapsed'; continue; }
      list.push(s);
    }
    if (!deltaTaken && locals.has('delta')) deltaName = locals.has('dt') ? 'frameDelta' : 'dt';
    const gone = new Set(lost);
    if (param) gone.delete(param);
    const r = later(list, { frame: true, gone, delta: deltaName, elapsedAlias });
    for (const id of r.refs) moved.add(id);
    for (const [st, text] of r.said) todo(st, text);
    const lines = [...r.lines];
    // the time the browser hands a frame (milliseconds), under the name the script gave it
    const usesParam = param && list.some((s) => namesIn(s).has(param));
    if (usesParam) lines.unshift(`let ${param} = state.clock.elapsedTime * 1000;`);
    frameBody = indent(lines.join('\n'), '    ').trimStart();
    if (!lines.length) done(f, 'the function that ran every frame only drew the picture (and kept the controls going): it is not needed, a scene draws itself when something in it changes');
    else done(f, `the function that ran every frame is \`frame()\`${inLoop.size ? ` (with ${[...inLoop.keys()].map((n) => `${n}()`).join(', ')} read into it)` : ''}; a scene draws itself while a frame() runs${usesParam ? `. \`${param}\` is the time since the scene started, in milliseconds as before` : ''}`);
  }
  if (meterName) notes.push({ line: 1, level: 'done', text: 'the frame-rate meter (Stats) is left out' });
  if (controls.dropped.length) notes.push({ line: 1, level: 'done', text: `the controls' ${controls.dropped.join(', ')}: left out (<Orbit> has target, the distances, the polar limits, rotateSpeed, zoomSpeed, pan, keys, damping)` });
  if (shadowSettings) notes.push({ line: 1, level: 'done', text: `${shadowSettings} setting${shadowSettings === 1 ? '' : 's'} of a light's shadow camera ${shadowSettings === 1 ? 'is' : 'are'} left out: a light here has shadowMapSize and shadowCameraSize` });

  // ── the same scene as React Three Fiber ──
  const lineMap = [];                     // a line of the text made here → the line of the script it came from
  const out = [];
  const emit = (text, line) => { for (const l of text.split('\n')) { out.push(l); lineMap[out.length] = line ?? 1; } };
  const first = sf.statements[0] ? lineOf(sf.statements[0]) : 1;
  emit(`import { useRef, useEffect } from 'react';`, first);
  emit(`import { Canvas, useFrame } from '@react-three/fiber';`, first);
  emit(`import { OrbitControls } from '@react-three/drei';`, first);
  for (const i of otherImports) emit(raw(i), lineOf(i));
  emit(`export default function ${name}() {`, first);
  for (const id of moved) emit(`  const ${id} = useRef();`, things.get(id).line);
  for (const k of kept) emit(indent(k.text, '  '), lineOf(k.s));
  if (loop && frameBody) { emit(`  useFrame((state, ${deltaName}) => {`, lineOf(loop.fn)); emit(`    ${frameBody}`, lineOf(loop.fn)); emit(`  });`, lineOf(loop.fn)); }
  if (atMount.length) {
    emit(`  useEffect(() => {`, lineOf(atMount[0].s));
    for (const k of atMount) emit(indent(k.text, '    '), lineOf(k.s));
    emit(`  }, []);`, lineOf(atMount[0].s));
    notes.push({ line: lineOf(atMount[0].s), level: 'done', text: `${atMount.length} statement${atMount.length === 1 ? '' : 's'} of the script that ${atMount.length === 1 ? 'is' : 'are'} not about the scene (a listener, a line for the page) run${atMount.length === 1 ? 's' : ''} in onMount` });
  }
  emit(`  return (`, first);
  const cam = { ...canvas.camera };
  for (const [part, value] of Object.entries(canvas.cameraParts ?? {})) cam[part] ??= `[${value.join(', ')}]`;
  const camText = Object.keys(cam).length ? ` camera={{ ${Object.entries(cam).map(([k, v]) => `${k}: ${v}`).join(', ')} }}` : '';
  emit(`    <div style={{ height: '100vh' }}>`, first);
  emit(`    <Canvas${canvas.attrs.length ? ' ' + [...new Set(canvas.attrs)].join(' ') : ''}${camText}>`, first);
  if (canvas.background) emit(`      <color attach="background" args={[${canvas.background}]} />`, first);
  if (canvas.fog) emit(`      <fog attach="fog" args={[${canvas.fog.join(', ')}]} />`, first);
  if (canvas.fogExp) emit(`      <fogExp2 attach="fog" args={[${canvas.fogExp.join(', ')}]} />`, first);
  (function write(list, pad) {
    for (const t of list) {
      const attrs = [...(moved.has(t.name) ? [`ref={${t.name}}`] : []), ...t.attrs].join(' ');
      const open = `<${t.tag}${attrs ? ' ' + attrs : ''}`;
      if (!t.inner.length && !t.kids.length) { emit(`${pad}${open} />`, t.line); continue; }
      emit(`${pad}${open}>`, t.line);
      for (const i of t.inner) emit(`${pad}  ${i}`, t.line);
      write(t.kids, pad + '  ');
      emit(`${pad}</${t.tag}>`, t.line);
    }
  })(top, '      ');
  if (controlsName) emit(`      <OrbitControls${controls.attrs.length ? ' ' + controls.attrs.join(' ') : ''} />`, first);
  emit(`    </Canvas>`, first);
  emit(`    </div>`, first);
  emit(`  );`, first);
  emit(`}`, first);
  for (const [id, t] of things) if (!t.placed) notes.push({ line: t.line, level: 'todo', text: `\`${id}\` is made and never added to the scene where a rule can follow: it is left out` });
  const fiber = out.join('\n') + '\n';

  // ── and that, through the React porter ──
  const r = portReact(fiber, { typescript: ts, filename: `${name}.jsx`, gl: usesModel() ? ['Model'] : [] });
  let clarity = r.clarity;
  // the statements no rule took, as a comment at the top of the component
  if (clarity && commented.length) {
    // (the reason is folded at 100 columns; the statement's own lines stand further in)
    const fold = (text) => { const out = []; let line = '  //'; for (const word of text.split(' ')) { if (line.length + word.length + 1 > 100 && line.length > 4) { out.push(line); line = '  //'; } line += ' ' + word; } out.push(line); return out; };
    const block = commented.flatMap(({ s, why }) => [...fold(`TODO(port): ${filename.replace(/^.*[\\/]/, '')} line ${lineOf(s)}: ${why}.`), ...textOf(s).split('\n').map((l) => `  //   ${l}`.trimEnd())]);
    clarity = clarity.replace(new RegExp(`^(component ${name}\\([^\\n]*\\{)$`, 'm'), (all) => `${all}\n${block.join('\n')}\n`);
  }
  if (clarity) {
    const code = clarity.replace(/^\s*\/\/.*$/gm, '').replace(/^import .*$/gm, '');
    const still = [...lost].filter((n) => n !== star && !fromThree.has(n) && !addons.has(n) && new RegExp(`(?<![.\\w$'"\`<-])${n.replace(/\$/g, '\\$')}(?![\\w$'"\`]|\\s*[=:](?!=))`).test(code));
    if (still.length) notes.push({ line: 1, level: 'todo', text: `${still.map((n) => `\`${n}\``).join(', ')} ${still.length === 1 ? 'is' : 'are'} still named in the ported scene, and what the script made ${still.length === 1 ? 'it' : 'them'} from is not in it (a texture, a value worked out with three.js): write ${still.length === 1 ? 'it' : 'them'} with @clarity-js/gl` });
  }
  if (clarity && new RegExp(`(?<![.\\w$])${star}\\.`).test(clarity.replace(/^\s*\/\/.*$/gm, ''))) notes.push({ line: 1, level: 'todo', text: `\`${star}.…\` is still used in the ported code: three.js is not imported here. Say it with @clarity-js/gl (its math is in the clarity-gl skill), or keep three for that one thing` });
  // what the React Three Fiber rules said, in the script's own words (it wrote `new THREE.SphereGeometry`, not <sphereGeometry>)
  const fromFiber = r.notes
    .filter((n) => !/^useFrame: /.test(n.text))
    .map((n) => ({ ...n, line: lineMap[n.line] ?? 1, text: /^<Canvas> is <Scene>/.test(n.text)
      ? 'the scene is in a <div> as tall as the window, as the script\'s canvas was: give it the size you want. Light strengths are not on the same scale in the two renderers: look at the picture and adjust'
      : n.text.replace(/<([a-z]\w*)>/g, (all, tag) => tag[0].toUpperCase() + tag.slice(1)) }));
  const seen = new Set();
  const all = [...notes, ...fromFiber].sort((a, b) => a.line - b.line).filter((n) => { const k = `${n.line}\0${n.level}\0${n.text}`; if (seen.has(k)) return false; seen.add(k); return true; });
  if (boilerplate) all.unshift({ line: first, level: 'done', text: `${boilerplate} line${boilerplate === 1 ? '' : 's'} of renderer and loop housekeeping (the size, the resize listener, appending the canvas, render calls) ${boilerplate === 1 ? 'is' : 'are'} not needed: <Scene> does that` });
  return { clarity, shared: null, components: r.components, notes: all, fiber };
}
