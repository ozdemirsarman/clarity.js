/**
 * @clarity-js/port — a React Three Fiber scene, as @clarity-js/gl markup.
 *
 * R3F writes a three.js scene as JSX: `<mesh>` with a geometry and a material inside it, lights,
 * groups, in a `<Canvas>`. @clarity-js/gl writes a scene as markup too, so most of it carries over
 * by rule: `<Canvas>` is `<Scene>`, a mesh with `<boxGeometry args={[1, 1, 1]} />` and
 * `<meshStandardMaterial color="hotpink" />` is `<Mesh geometry="box" args={ [1, 1, 1] } color="#ff69b4" />`.
 * Where the two differ the rule converts (a spot light's angle is radians there and degrees here,
 * a colour here is '#rrggbb'), and where there is no counterpart a note says so.
 *
 * Used by react.js, which hands over what it needs to write code and notes.
 *
 * Author: Özdemir Şarman
 */

/** CSS colour names → hex (@clarity-js/gl takes '#rrggbb'). */
const NAMED = Object.fromEntries(('aliceblue:f0f8ff,antiquewhite:faebd7,aqua:00ffff,aquamarine:7fffd4,azure:f0ffff,beige:f5f5dc,bisque:ffe4c4,black:000000,blanchedalmond:ffebcd,blue:0000ff,blueviolet:8a2be2,brown:a52a2a,'
  + 'burlywood:deb887,cadetblue:5f9ea0,chartreuse:7fff00,chocolate:d2691e,coral:ff7f50,cornflowerblue:6495ed,cornsilk:fff8dc,crimson:dc143c,cyan:00ffff,darkblue:00008b,darkcyan:008b8b,darkgoldenrod:b8860b,'
  + 'darkgray:a9a9a9,darkgreen:006400,darkgrey:a9a9a9,darkkhaki:bdb76b,darkmagenta:8b008b,darkolivegreen:556b2f,darkorange:ff8c00,darkorchid:9932cc,darkred:8b0000,darksalmon:e9967a,darkseagreen:8fbc8f,'
  + 'darkslateblue:483d8b,darkslategray:2f4f4f,darkslategrey:2f4f4f,darkturquoise:00ced1,darkviolet:9400d3,deeppink:ff1493,deepskyblue:00bfff,dimgray:696969,dimgrey:696969,dodgerblue:1e90ff,firebrick:b22222,'
  + 'floralwhite:fffaf0,forestgreen:228b22,fuchsia:ff00ff,gainsboro:dcdcdc,ghostwhite:f8f8ff,gold:ffd700,goldenrod:daa520,gray:808080,green:008000,greenyellow:adff2f,grey:808080,honeydew:f0fff0,hotpink:ff69b4,'
  + 'indianred:cd5c5c,indigo:4b0082,ivory:fffff0,khaki:f0e68c,lavender:e6e6fa,lavenderblush:fff0f5,lawngreen:7cfc00,lemonchiffon:fffacd,lightblue:add8e6,lightcoral:f08080,lightcyan:e0ffff,'
  + 'lightgoldenrodyellow:fafad2,lightgray:d3d3d3,lightgreen:90ee90,lightgrey:d3d3d3,lightpink:ffb6c1,lightsalmon:ffa07a,lightseagreen:20b2aa,lightskyblue:87cefa,lightslategray:778899,lightslategrey:778899,'
  + 'lightsteelblue:b0c4de,lightyellow:ffffe0,lime:00ff00,limegreen:32cd32,linen:faf0e6,magenta:ff00ff,maroon:800000,mediumaquamarine:66cdaa,mediumblue:0000cd,mediumorchid:ba55d3,mediumpurple:9370db,'
  + 'mediumseagreen:3cb371,mediumslateblue:7b68ee,mediumspringgreen:00fa9a,mediumturquoise:48d1cc,mediumvioletred:c71585,midnightblue:191970,mintcream:f5fffa,mistyrose:ffe4e1,moccasin:ffe4b5,'
  + 'navajowhite:ffdead,navy:000080,oldlace:fdf5e6,olive:808000,olivedrab:6b8e23,orange:ffa500,orangered:ff4500,orchid:da70d6,palegoldenrod:eee8aa,palegreen:98fb98,paleturquoise:afeeee,palevioletred:db7093,'
  + 'papayawhip:ffefd5,peachpuff:ffdab9,peru:cd853f,pink:ffc0cb,plum:dda0dd,powderblue:b0e0e6,purple:800080,rebeccapurple:663399,red:ff0000,rosybrown:bc8f8f,royalblue:4169e1,saddlebrown:8b4513,salmon:fa8072,'
  + 'sandybrown:f4a460,seagreen:2e8b57,seashell:fff5ee,sienna:a0522d,silver:c0c0c0,skyblue:87ceeb,slateblue:6a5acd,slategray:708090,slategrey:708090,snow:fffafa,springgreen:00ff7f,steelblue:4682b4,tan:d2b48c,'
  + 'teal:008080,thistle:d8bfd8,tomato:ff6347,turquoise:40e0d0,violet:ee82ee,wheat:f5deb3,white:ffffff,whitesmoke:f5f5f5,yellow:ffff00,yellowgreen:9acd32').split(',').map((p) => p.split(':')));

/** The CSS colour names written as strings in a piece of code, as hex. */
export const namedToHex = (text) => text.replace(/(['"])([a-zA-Z]+)\1/g, (all, q, name) => (NAMED[name.toLowerCase()] ? `${q}#${NAMED[name.toLowerCase()]}${q}` : all));

/** three.js geometries → a named shape of @clarity-js/gl and how its arguments are ordered there, or a function that makes the shape. */
const GEOMETRY = {
  boxGeometry: { shape: 'box', args: (a) => a.slice(0, 3) },
  sphereGeometry: { shape: 'sphere', args: (a) => a.slice(0, 1), dropped: 'segments' },
  planeGeometry: { shape: 'plane', args: (a) => a.slice(0, 2) },
  coneGeometry: { shape: 'cone', args: (a) => a.slice(0, 3) },
  icosahedronGeometry: { shape: 'icosahedron', args: (a) => a.slice(0, 2) },
  octahedronGeometry: { shape: 'octahedron', args: (a) => a.slice(0, 1) },
  // three: radius, tube, radialSegments (round the tube), tubularSegments (round the ring) → here: radius, tube, segments (round the ring), sides (round the tube).
  // And three's ring stands up (round the z axis) where the one here lies down (round y): it is stood up, so that the mesh's own rotation means what it meant.
  torusGeometry: { make: 'torus', args: (a) => [a[0] ?? '1', a[1] ?? '0.4', a[3] ?? '32', a[2] ?? '12'], wrap: (call) => `rotateX(${call}, Math.PI / 2)`, needs: ['rotateX'], more: 'crease={ 80 }' },
  // three: radiusTop, radiusBottom, height, radialSegments → here: radius, height, segments
  cylinderGeometry: { shape: 'cylinder', args: (a, say) => { if (a.length >= 2 && a[0] !== a[1]) say('a cylinder with two different radii: here `cylinder(radius, height, segments, { top })` from @clarity-js/gl makes one (the bottom radius was used)'); return [a[1] ?? a[0] ?? '1', a[2] ?? '1', ...(a[3] ? [a[3]] : [])]; } },
  capsuleGeometry: { make: 'capsule', args: (a) => a.slice(0, 2) },
  circleGeometry: { make: 'disc', args: (a) => a.slice(0, 2) },
  ringGeometry: { make: 'ring', args: (a) => a.slice(0, 3) },
  torusKnotGeometry: { make: 'torusKnot', args: (a) => a.slice(0, 6) },
  tetrahedronGeometry: { make: 'tetrahedron', args: (a) => a.slice(0, 1) },
  dodecahedronGeometry: { make: 'dodecahedron', args: (a) => a.slice(0, 1) },
};
/** three.js materials → `material` here (null: the default, 'standard'), and what else to say. */
const MATERIAL = {
  meshStandardMaterial: { material: null },
  meshBasicMaterial: { material: '"basic"' },
  meshLambertMaterial: { material: null, note: 'meshLambertMaterial: drawn with the standard material (roughness 1 is close to it)' },
  meshPhongMaterial: { material: null, note: 'meshPhongMaterial: drawn with the standard material; a shine is `roughness` here' },
  meshPhysicalMaterial: { material: '{ physical }', gl: 'physical', params: ['clearcoat', 'clearcoatRoughness', 'sheen', 'sheenRoughness', 'iridescence', 'iridescenceIOR', 'anisotropy', 'anisotropyRotation'] },
  meshToonMaterial: { material: '{ toon }', gl: 'toon' },
  meshNormalMaterial: { material: '{ normalMaterial }', gl: 'normalMaterial' },
};
const SURFACE = new Set(['color', 'emissive', 'emissiveIntensity', 'roughness', 'metalness', 'flatShading', 'opacity', 'side']);
const LIGHT = { ambientLight: 'AmbientLight', hemisphereLight: 'HemisphereLight', directionalLight: 'DirectionalLight', pointLight: 'PointLight', spotLight: 'SpotLight' };
const NODE_PROPS = new Set(['position', 'rotation', 'scale', 'visible', 'castShadow', 'receiveShadow', 'name', 'renderOrder', 'ref', 'intensity', 'distance', 'decay', 'penumbra', 'groundColor', 'target']);
const POINTER = { onClick: 'click', onDoubleClick: 'dblclick', onContextMenu: 'contextmenu', onPointerDown: 'pointerdown', onPointerUp: 'pointerup', onPointerMove: 'pointermove', onPointerOver: 'pointerover', onPointerOut: 'pointerout', onPointerEnter: 'pointerover', onPointerLeave: 'pointerout' };
const DREI_WITHOUT_A_RULE = /^(Environment|Html|Text|Text3D|Stars|Sky|Cloud|ContactShadows|Float|Billboard|Line|Trail|Sparkles|Center|Bounds|Stage|PresentationControls|TransformControls|PerspectiveCamera|OrthographicCamera|Instances|Instance|Detailed|Preload|Loader|Stats|GizmoHelper|Grid|useGLTF|useTexture|useAnimations)$/;

/**
 * @param {object} tools  from react.js: { ts, sf, code, raw, todo, done, handlerText, unparen, el, tree, gl (a Set: names to import from @clarity-js/gl) }
 */
export function createFiber(tools) {
  const { ts, sf, code, raw, todo, done, handlerText, unparen, el, tree, gl } = tools;
  /** A component of @clarity-js/gl, by the name it has in this file (another name when the file has one of its own called the same). */
  const T = (name) => { gl.add(name); return tools.local ? tools.local(name) : name; };
  const K = ts.SyntaxKind;
  const nameOf = (a) => a.name.getText(sf);
  const valueOf = (a) => (!a.initializer ? null : a.initializer.kind === K.StringLiteral ? a.initializer : a.initializer.expression ? unparen(a.initializer.expression) : null);
  const tagOf = (n) => (n.kind === K.JsxElement ? n.openingElement : n).tagName.getText(sf);
  const attrsOf = (n) => (n.kind === K.JsxElement ? n.openingElement : n).attributes.properties;
  const childrenOf = (n) => (n.kind === K.JsxElement ? n.children.filter((c) => c.kind === K.JsxElement || c.kind === K.JsxSelfClosingElement) : []);
  const isElement = (n) => n.kind === K.JsxElement || n.kind === K.JsxSelfClosingElement;

  /** A colour as @clarity-js/gl takes one: `"#rrggbb"`, or `{ expression }`. */
  function colour(v, at) {
    if (!v) return null;
    if (v.kind === K.StringLiteral || v.kind === K.NoSubstitutionTemplateLiteral) {
      const text = v.text.trim().toLowerCase();
      if (/^#[0-9a-f]{6}$/.test(text)) return `"${text}"`;
      if (/^#[0-9a-f]{3}$/.test(text)) return `"#${[...text.slice(1)].map((c) => c + c).join('')}"`;
      if (NAMED[text]) return `"#${NAMED[text]}"`;
      todo(at, `the colour "${v.text}": @clarity-js/gl takes '#rrggbb' or [r, g, b]`);
      return `"${v.text}"`;
    }
    if (v.kind === K.NumericLiteral) return `"#${Number(v.text).toString(16).padStart(6, '0')}"`;
    // a colour that is worked out: the names inside it are said as hex too (`on ? 'orange' : color`)
    return `{ ${namedToHex(code(v))} }`;
  }
  const isColourProp = (name) => /colou?r$/i.test(name) || name === 'emissive';
  /** `name="text"` or `name={ code }` (a bare name for `true`). */
  function prop(name, v, at) {
    if (v === null) return name;
    if (isColourProp(name)) return `${name}=${colour(v, at)}`;
    if (v.kind === K.StringLiteral) return `${name}=${raw(v)}`;
    return `${name}={ ${code(v)} }`;
  }
  const argsOf = (n) => { const a = attrsOf(n).find((x) => x.kind === K.JsxAttribute && nameOf(x) === 'args'); const v = a ? valueOf(a) : null; return { attr: a, list: v?.kind === K.ArrayLiteralExpression ? v.elements : null, value: v }; };

  /** What every node takes: where it is, whether it is seen, what the pointer does on it. Returns the attribute texts; `skip` names are left to the caller. */
  function common(n, skip = new Set()) {
    const out = [];
    for (const a of attrsOf(n)) {
      if (a.kind === K.JsxSpreadAttribute) { out.push(`{...${code(a.expression)}}`); continue; }
      const name = nameOf(a), v = valueOf(a);
      if (skip.has(name) || name === 'args' || name === 'attach') continue;
      if (name === 'key') continue;
      if (POINTER[name]) { if (v) out.push(`on:${POINTER[name]}={ ${handlerText(v)} }`); if (/Enter|Leave/.test(name)) done(a, `${name}: written as on:${POINTER[name]} (a mesh hears over and out)`); continue; }
      if (/^on[A-Z]/.test(name)) { todo(a, `${name} on a 3D object has no counterpart here (a mesh hears click, dblclick, contextmenu and the pointer events)`); continue; }
      if (name === 'rotation' && v?.kind === K.ArrayLiteralExpression && v.elements.filter((e) => !(e.kind === K.NumericLiteral && Number(e.text) === 0)).length > 1) done(a, 'rotation on more than one axis: three.js turns x, then y, then z; here it is [pitch, heading, roll] with the heading (y) first. Look at the picture');
      if (NODE_PROPS.has(name) || /^(position|rotation|scale)-[xyz]$/.test(name) || isColourProp(name)) { out.push(prop(name, v, a)); continue; }
      if (/^shadow-/.test(name)) { if (name === 'shadow-mapSize' && v?.kind === K.ArrayLiteralExpression && v.elements[0]) out.push(`shadowMapSize={ ${code(v.elements[0])} }`); else done(a, `${name}: left out (a light's shadow here has shadowMapSize and shadowCameraSize)`); continue; }
      done(a, `${name} on <${tagOf(n)}>: left out, there is no such prop here`);
    }
    return out;
  }

  /** <mesh> with its geometry and its material. */
  function mesh(n) {
    const attrs = [];
    const kids = childrenOf(n), rest = [];
    for (const k of kids) {
      const tag = tagOf(k);
      const g = GEOMETRY[tag], m = MATERIAL[tag];
      if (g) {
        const { list, value, attr } = argsOf(k);
        const say = (text) => todo(k, text);
        if (value && !list) { todo(attr, `the arguments of <${tag}> are worked out, not written: check their order against ${g.shape ?? g.make}() of @clarity-js/gl`); }
        const a = list ? g.args(list.map((e) => code(e)), say) : null;
        if (g.shape) { attrs.push(`geometry="${g.shape}"`); if (a?.length) attrs.push(`args={ [${a.join(', ')}] }`); else if (value && !list) attrs.push(`args={ ${code(value)} }`); }
        else {
          gl.add(g.make); for (const name of g.needs ?? []) gl.add(name);
          const call = `${g.make}(${a ? a.join(', ') : value ? `...${code(value)}` : g.args([]).join(', ')})`;
          attrs.push(`geometry={ ${g.wrap ? g.wrap(call) : call} }`);
          if (g.more) attrs.push(g.more);
        }
        if (g.dropped && list && list.length > g.args(list.map(() => '')).length) done(k, `<${tag}>: its ${g.dropped} are left out (a sphere here has \`detail\`)`);
        continue;
      }
      if (/Geometry$/.test(tag)) { todo(k, `<${tag}>: there is no rule for this geometry. A shape of your own is \`geometry={ positions }\` (a list of triangles), or a function of @clarity-js/gl (capsule, ring, torusKnot, …)`); continue; }
      if (m || /Material$/.test(tag)) {
        if (!m) { todo(k, `<${tag}>: there is no rule for this material (your own shader is \`material({ vertex, fragment, uniforms })\`; pictures on a surface are \`textured\`)`); continue; }
        if (m.note) done(k, m.note);
        if (m.material) attrs.push(`material=${m.material}`);
        if (m.gl) gl.add(m.gl);
        const params = [];
        for (const a of attrsOf(k)) {
          if (a.kind !== K.JsxAttribute) { todo(a, 'a material given its props by a spread: write them on the <Mesh>'); continue; }
          const name = nameOf(a), v = valueOf(a);
          if (name === 'side') { const text = v ? code(v) : ''; attrs.push(`side="${/Double/.test(text) ? 'double' : /Back/.test(text) ? 'back' : 'front'}"`); continue; }
          if (name === 'transparent' || name === 'attach' || name === 'args') continue;
          if (SURFACE.has(name)) { attrs.push(prop(name, v, a)); continue; }
          if (m.params?.includes(name)) { params.push(`${name}: ${v ? code(v) : 'true'}`); continue; }
          if (/[mM]ap$/.test(name)) { todo(a, `${name}: a picture on a surface is the \`textured\` material here (\`<Mesh material={ textured } params={ { map } } />\`, with a Texture loaded by \`loadTexture\`)`); continue; }
          if (name === 'wireframe') { if (v?.kind !== K.FalseKeyword) todo(a, 'wireframe: draw the edges with `wires(geometry)` and a line material'); continue; }
          done(a, `${name} on <${tag}>: left out, the material here has no such setting`);
        }
        if (params.length) attrs.push(`params={ { ${params.join(', ')} } }`);
        continue;
      }
      rest.push(k);
    }
    const own = common(n);
    const text = [...attrs, ...own].join(' ');
    const Mesh = T('Mesh');
    if (!rest.length) return [el(`<${Mesh}${text ? ' ' + text : ''} />`, null)];
    // what stands inside a mesh moves with it: a group holds the mesh and what was inside
    const Group = T('Group');
    const moving = own.filter((a) => /^(position|rotation|scale)\b|^ref=|^name=|^visible/.test(a)), staying = own.filter((a) => !moving.includes(a));
    return [el(`<${Group}${moving.length ? ' ' + moving.join(' ') : ''}>`, `</${Group}>`, [el(`<${Mesh} ${[...attrs, ...staying].join(' ')} />`, null), ...rest.flatMap(tree)])];
  }

  function light(n, tag) {
    const Light = T(LIGHT[tag]);
    const attrs = [];
    const { list } = argsOf(n);
    const skip = new Set();
    // <hemisphereLight args={[sky, ground, intensity]} />, <ambientLight args={[colour, intensity]} />
    if (list) {
      // (three.js: SpotLight(color, intensity, distance, angle, penumbra, decay), PointLight(color, intensity, distance, decay))
      const names = tag === 'hemisphereLight' ? ['color', 'groundColor', 'intensity'] : tag === 'spotLight' ? ['color', 'intensity', 'distance', 'angle', 'penumbra', 'decay'] : tag === 'pointLight' ? ['color', 'intensity', 'distance', 'decay'] : ['color', 'intensity'];
      list.forEach((e, i) => {
        const v = unparen(e);
        if (names[i] === 'angle') { attrs.push(v.kind === K.NumericLiteral ? `angle={ ${Math.round(Number(v.text) * 180 / Math.PI * 100) / 100} }` : `angle={ (${code(v)}) * 180 / Math.PI }`); done(n, 'a spot light\'s angle: radians in three.js, degrees here (converted)'); }
        else if (names[i]) attrs.push(prop(names[i], v, n));
      });
    }
    for (const a of attrsOf(n)) {
      if (a.kind !== K.JsxAttribute) continue;
      const name = nameOf(a), v = valueOf(a);
      if (name === 'skyColor') { attrs.push(prop('color', v, a)); skip.add(name); }
      // an angle is radians in three.js and degrees here
      if (name === 'angle' && v) { attrs.push(v.kind === K.NumericLiteral ? `angle={ ${Math.round(Number(v.text) * 180 / Math.PI * 100) / 100} }` : `angle={ (${code(v)}) * 180 / Math.PI }`); skip.add(name); done(a, 'a spot light\'s angle: radians in three.js, degrees here (converted)'); }
    }
    attrs.push(...common(n, skip));
    return [el(`<${Light}${attrs.length ? ' ' + attrs.join(' ') : ''} />`, null)];
  }

  /** <Canvas> … </Canvas> */
  function canvas(n) {
    const Scene = T('Scene');
    const attrs = [], inside = [];
    for (const a of attrsOf(n)) {
      if (a.kind === K.JsxSpreadAttribute) { attrs.push(`{...${code(a.expression)}}`); continue; }
      const name = nameOf(a), v = valueOf(a);
      if (name === 'camera' || name === 'shadows' || name === 'frameloop') { attrs.push(v === null ? name : v.kind === K.StringLiteral ? `${name}=${raw(v)}` : `${name}={ ${code(v)} }`); continue; }
      if (name === 'dpr') { attrs.push(v?.kind === K.ArrayLiteralExpression && v.elements.length ? `dpr={ ${code(v.elements[v.elements.length - 1])} }` : `dpr={ ${v ? code(v) : 2} }`); continue; }
      if (name === 'className') { attrs.push(v?.kind === K.StringLiteral ? `class=${raw(v)}` : `class={ ${code(v)} }`); continue; }
      if (name === 'onCreated') { todo(a, 'onCreated: <Scene onCreated={ (api) => … }> hands over { canvas, camera, scene, renderer, lights, invalidate, render }, not three.js\'s state'); continue; }
      if (name === 'orthographic') { todo(a, 'an orthographic camera: use `orthographic()` from @clarity-js/gl'); continue; }
      done(a, `${name} on <Canvas>: left out (<Scene> has camera, background, fog, shadows, antialias, dpr, frameloop, effects)`);
    }
    for (const k of n.kind === K.JsxElement ? n.children : []) {
      if (isElement(k)) {
        const tag = tagOf(k), attach = attrsOf(k).find((a) => a.kind === K.JsxAttribute && nameOf(a) === 'attach');
        const where = attach ? valueOf(attach)?.text : null;
        const { list } = argsOf(k);
        // <color attach="background" args={['#000']} />, <fog attach="fog" args={[colour, near, far]} />
        if (tag === 'color' && where === 'background' && list?.[0]) { attrs.push(`background=${colour(unparen(list[0]), k)}`); continue; }
        if (tag === 'fogExp2' && list?.length) { attrs.push(`fog={ { color: ${colour(unparen(list[0]), k).replace(/^\{ | \}$/g, '')}${list[1] ? `, density: ${code(list[1])}` : ''} } }`); continue; }
        if (tag === 'fog' && list?.length) { attrs.push(`fog={ { color: ${colour(unparen(list[0]), k).replace(/^\{ | \}$/g, '')}${list[1] ? `, near: ${code(list[1])}` : ''}${list[2] ? `, far: ${code(list[2])}` : ''} } }`); continue; }
      }
      inside.push(...tree(k));
    }
    // a mesh under a <Canvas> hears the pointer without being asked; here the scene is told to listen
    gl.add('pointerEvents'); attrs.push('events={ pointerEvents }');
    if (!attrs.includes('antialias')) attrs.push('antialias');                 // (React Three Fiber smooths edges unless told not to)
    done(n, '<Canvas> is <Scene>: it fills the element it is in, so that element needs a height. Light strengths are not on the same scale in the two renderers: look at the picture and adjust');
    return [el(`<${Scene}${attrs.length ? ' ' + attrs.join(' ') : ''}>`, `</${Scene}>`, inside)];
  }

  return {
    /** Is this tag one of React Three Fiber's (or drei's) that is handled here? */
    handles(tag) { return tag === 'Canvas' || tag === 'mesh' || tag === 'group' || tag === 'primitive' || tag === 'OrbitControls' || !!LIGHT[tag] || /(Geometry|Material)$/.test(tag) || DREI_WITHOUT_A_RULE.test(tag) || tag === 'color' || tag === 'fog' || tag === 'fogExp2'; },
    /** The tree of one R3F element. */
    node(n) {
      const tag = tagOf(n);
      if (tag === 'Canvas') return canvas(n);
      if (tag === 'mesh') return mesh(n);
      if (LIGHT[tag]) return light(n, tag);
      if (tag === 'group') {
        const Group = T('Group');
        const attrs = common(n);
        const inside = n.kind === K.JsxElement ? n.children.flatMap(tree) : [];
        return [inside.length ? el(`<${Group}${attrs.length ? ' ' + attrs.join(' ') : ''}>`, `</${Group}>`, inside) : el(`<${Group}${attrs.length ? ' ' + attrs.join(' ') : ''} />`, null)];
      }
      if (tag === 'OrbitControls') {
        const Orbit = T('Orbit');
        const attrs = [];
        const SAME = new Set(['target', 'minDistance', 'maxDistance', 'rotateSpeed', 'zoomSpeed', 'enabled', 'ref']);
        for (const a of attrsOf(n)) {
          if (a.kind !== K.JsxAttribute) continue;
          const name = nameOf(a), v = valueOf(a);
          if (SAME.has(name)) attrs.push(prop(name, v, a));
          else if (name === 'enablePan') attrs.push(prop('pan', v, a));
          else if (name === 'minPolarAngle' || name === 'maxPolarAngle') { attrs.push(prop(name === 'minPolarAngle' ? 'minPolar' : 'maxPolar', v, a)); done(a, `${name}: written as ${name === 'minPolarAngle' ? 'minPolar' : 'maxPolar'}; check its unit against <Orbit>`); }
          else if (name !== 'makeDefault' && name !== 'enableDamping') done(a, `${name} on <OrbitControls>: left out (<Orbit> has target, the distances, the polar limits, rotateSpeed, zoomSpeed, pan, keys, damping)`);
        }
        return [el(`<${Orbit}${attrs.length ? ' ' + attrs.join(' ') : ''} />`, null)];
      }
      if (tag === 'primitive') { todo(n, '<primitive object={ … }>: here <Primitive object={ node } /> takes a Node of @clarity-js/gl, not a three.js object. A loaded model comes from `loadGLTF` (the clarity-gl-models skill)'); return []; }
      if (GEOMETRY[tag] || /(Material|Geometry)$/.test(tag) || tag === 'color' || tag === 'fog' || tag === 'fogExp2') { todo(n, `<${tag}> outside a <mesh> (or a <Canvas>): there is no rule for it there`); return []; }
      todo(n, `<${tag}> (drei) has no counterpart that a rule can write: see the clarity-gl skills (models, vfx, polish) for what does the same`);
      return [];
    },
  };
}
