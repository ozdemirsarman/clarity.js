// Clarity → Godot, step 2: a Clarity material (GLSL ES 3.0, the renderer's own uniform names) as a Godot spatial shader.
// What it keeps: the two programs as written. What it changes: where the numbers come from and where the result goes.
//   attributes  → VERTEX and the CUSTOM0…3 channels (floats, as stored)
//   modelMatrix / viewMatrix / projectionMatrix / cameraPosition → Godot's own
//   gl_Position → POSITION,  the fragment's `out vec4` → ALBEDO (+ ALPHA when the material blends)
// Colours: a Clarity shader writes what the screen shows; Godot's unshaded ALBEDO is linear light, so it is turned back.
// Where ALBEDO is the screen's already (Compatibility), what Godot does to it on the way is undone first.

const BUILTIN = {
  modelMatrix: ['mat4', 'MODEL_MATRIX'],
  viewMatrix: ['mat4', 'VIEW_MATRIX'],
  projectionMatrix: ['mat4', 'PROJECTION_MATRIX'],
  cameraPosition: ['vec3', 'CAMERA_POSITION_WORLD'],
};

const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '');

/** Top-level pieces of a GLSL program: declarations (ending in ;) and functions (ending in their }). */
function pieces(src) {
  const out = []; let depth = 0, start = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '#' && depth === 0 && /^\s*$/.test(src.slice(start, i))) { const end = src.indexOf('\n', i); const e = end < 0 ? src.length : end; out.push({ kind: 'pre', text: src.slice(i, e).trim() }); i = e; start = e + 1; continue; }
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) {
        const text = src.slice(start, i + 1).trim(), head = text.slice(0, text.indexOf('{'));
        if (/^struct\b/.test(text) || head.includes('=')) continue;      // a struct or an initialiser: it runs on to its ;
        out.push({ kind: 'function', text }); start = i + 1;
      }
    }
    else if (c === ';' && depth === 0) { const text = src.slice(start, i).trim(); if (text) out.push({ kind: 'decl', text }); start = i + 1; }
  }
  return out;
}

/** "vec3 a,b" → [{type:'vec3', name:'a'}, …] */
function names(decl) {
  const m = decl.match(/^((?:(?:highp|mediump|lowp|flat|smooth|const)\s+)*)(\w+)\s+([\s\S]+)$/);
  if (!m) throw new Error('cannot read declaration: ' + decl);
  return m[3].split(',').map((n) => ({ type: m[2], name: n.trim(), flat: /\bflat\b/.test(m[1]) }));
}

function program(src) {
  const p = { ins: [], outs: [], uniforms: [], functions: [], others: [], main: null };
  for (const piece of pieces(stripComments(src))) {
    if (piece.kind === 'pre') { if (!/^#\s*version|^#\s*extension/.test(piece.text)) p.others.push(piece.text); continue; }
    if (piece.kind === 'function') {
      const m = piece.text.match(/^[\w\s]*?\bvoid\s+main\s*\(\s*(?:void)?\s*\)\s*\{([\s\S]*)\}$/);
      if (m) p.main = m[1]; else p.functions.push(piece.text);
      continue;
    }
    const t = piece.text;
    if (/^precision\b/.test(t)) continue;
    if (/^(?:layout\s*\([^)]*\)\s*)?in\s/.test(t)) p.ins.push(...names(t.replace(/^(?:layout\s*\([^)]*\)\s*)?in\s+/, '')));
    else if (/^(?:layout\s*\([^)]*\)\s*)?out\s/.test(t)) p.outs.push(...names(t.replace(/^(?:layout\s*\([^)]*\)\s*)?out\s+/, '')));
    else if (/^uniform\s/.test(t)) p.uniforms.push(...names(t.replace(/^uniform\s+/, '')));
    else p.others.push(t + ';');
  }
  if (p.main == null) throw new Error('no main() found');
  return p;
}

const functionName = (text) => (text.match(/^[\w\s]*?(\w+)\s*\(/) || [])[1];
const uses = (text, word) => new RegExp('\\b' + word + '\\b').test(text);

/**
 * material: { vertex, fragment, blend, depthTest, depthWrite, cull }
 * channels: { position: {size}, others: [{name, size, channel}] }   (how the mesh stores the attributes)
 * textures: name → { filter, wrap, mipmap }
 * Returns { code, uniforms: {name: glslType}, notes: [] }
 */
// A scene drawn through a lens (<Scene effects={createLens(…)}>): its shaders write light with range to spare, and the
// lens brings the picture to the screen: its exposure, then its film curve. Godot's Compatibility renderer has no such
// last step of its own that matches, so each shader does it for its own pixels (`lens`: { exposure, tone }). What the
// lens adds around what is brighter than white (its glow) is not carried, and where two see-through things lie over
// each other the curve is taken of each alone, not of their sum.
const FILM = {
  hill: ['vec3 clarity_film(vec3 c) {',
    ' c = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777)) * (c / 0.6);',
    ' c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);',
    ' return clamp(mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602)) * c, 0.0, 1.0);',
    '}'].join('\n'),
  aces: 'vec3 clarity_film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }',
  none: 'vec3 clarity_film(vec3 c) { return clamp(c, 0.0, 1.0); }',
};
// What Godot's Compatibility renderer does to the colour a shader writes (drivers/gles3/shaders/tonemap_inc.glsl, as
// of 4.6): to linear light by a cubic, and back by a power with nothing kept under it. `compatibilityShows` is that
// way round; `compatibilityMeant` is what to write so that the colour meant comes back (clarity_screen_as_meant in
// the shaders written here, the same numbers and steps).
const MEANT = { a: 0.305306011, b: 0.682171111, d: 0.012522878, steps: 3 };
export const compatibilityShows = (c) => Math.max(1.055 * Math.pow(c * (c * (c * MEANT.a + MEANT.b) + MEANT.d), 0.416666667) - 0.055, 0);
export function compatibilityMeant(c) {
  c = Math.min(1, Math.max(0, c));
  const light = Math.pow((c + 0.055) / 1.055, 2.4);
  let x = c + 0.03;
  for (let i = 0; i < MEANT.steps; i++) x -= (x * (x * (x * MEANT.a + MEANT.b) + MEANT.d) - light) / (x * (x * 3 * MEANT.a + 2 * MEANT.b) + MEANT.d);
  return x;
}
export function translate(material, channels, textures = {}, lens = null) {
  const v = program(material.vertex), f = program(material.fragment), notes = [];
  if (f.outs.length !== 1 || f.outs[0].type !== 'vec4') throw new Error('the fragment program should have one `out vec4`');
  const out = f.outs[0].name;
  const background = material.depthTest === false && !material.depthWrite && !material.blend;
  const mode = ['unshaded', material.cull === 'none' ? 'cull_disabled' : material.cull === 'front' ? 'cull_front' : 'cull_back'];
  if (material.blend === 'add') mode.push('blend_add'); else if (material.blend === 'multiply') mode.push('blend_mul'); else if (material.blend) mode.push('blend_mix');
  if (material.blend && material.blend !== 'alpha' && material.blend !== 'add' && material.blend !== 'multiply') notes.push(`blend "${material.blend}" was taken as ordinary blending`);
  mode.push(material.depthWrite && !background ? 'depth_draw_opaque' : 'depth_draw_never');
  if (material.depthTest === false && !background) mode.push('depth_test_disabled');
  if (background) notes.push('a background (no depth test, drawn first): kept behind everything by its depth instead of by its order');
  // a depth written by hand, gl_Position = vec4(xy, w * .99991, w): the far plane, a hair nearer, as WebGL counts depth
  // (-1 near, 1 far). Godot counts it another way, so the same place is said again from its own projection
  const byHand = background ? null : [...v.main.matchAll(/\bgl_Position\s*=[^;]*;/g)].map((m) => /(?<![\w.])(0?\.9999\d*)(?![\w.])/.exec(m[0])?.[1]).filter(Boolean).at(-1) ?? null;
  if (byHand) notes.push(`a depth written by hand (w × ${byHand}: the far plane, a hair nearer): said again as this renderer counts depth`);
  if (material.polygonOffset) notes.push('polygonOffset is not carried over');

  // uniforms: Godot's own for the four the renderer gives, the rest declared once
  const uniforms = {}, lines = [];
  for (const u of [...v.uniforms, ...f.uniforms]) { if (BUILTIN[u.name] || uniforms[u.name]) continue; uniforms[u.name] = u.type; }
  for (const [name, type] of Object.entries(uniforms)) {
    let hint = '';
    if (type.startsWith('sampler')) { const t = textures[name] || {}; hint = ` : ${t.filter === 'nearest' ? 'filter_nearest' : t.mipmap ? 'filter_linear_mipmap' : 'filter_linear'}, ${t.wrap === 'repeat' ? 'repeat_enable' : 'repeat_disable'}`; }
    lines.push(`uniform ${type} ${name}${hint};`);
  }
  const varyings = new Map();
  for (const o of v.outs) varyings.set(o.name, o);
  for (const i of f.ins) if (!varyings.has(i.name)) { varyings.set(i.name, i); notes.push(`the fragment program reads "${i.name}", which the vertex program does not write`); }
  for (const o of varyings.values()) lines.push(`varying ${o.flat ? 'flat ' : ''}${o.type} ${o.name};`);

  // helpers: both programs' functions live side by side in Godot; a name written twice must be the same function
  const helpers = new Map();
  for (const [stage, p] of [['vertex', v], ['fragment', f]]) {
    for (const o of p.others) if (![...helpers.values()].includes(o)) helpers.set(stage + ':' + helpers.size, o);
    for (const fn of p.functions) {
      const name = functionName(fn), key = 'fn:' + name;
      if (helpers.has(key) && helpers.get(key).replace(/\s+/g, '') !== fn.replace(/\s+/g, '')) throw new Error(`"${name}" is written differently in the two programs`);
      for (const b of Object.keys(BUILTIN)) if (uses(fn, b)) notes.push(`the function "${name}" reads ${b}: Godot gives it only inside vertex() and fragment()`);
      helpers.set(key, fn);
    }
  }

  const builtins = (p, body) => Object.entries(BUILTIN).filter(([name]) => p.uniforms.some((u) => u.name === name) && uses(body, name)).map(([name, [type, godot]]) => ` ${type} ${name} = ${godot};`);
  const attribute = (a) => {
    if (a.name === 'position') return ` ${a.type} position = VERTEX${a.type === 'vec2' ? '.xy' : a.type === 'vec4' ? ', 1.0' : ''};`.replace('= VERTEX, 1.0', '= vec4(VERTEX, 1.0)');
    const c = channels.others.find((o) => o.name === a.name);
    if (!c) throw new Error(`the mesh has no "${a.name}" for the shader`);
    const swizzle = { float: '.x', vec2: '.xy', vec3: '.xyz', vec4: '' }[a.type];
    if (swizzle == null) throw new Error(`attribute type ${a.type} is not carried`);
    return ` ${a.type} ${a.name} = CUSTOM${c.channel}${swizzle};`;
  };

  const code = [
    '// Written by the Clarity → Godot exporter from a Clarity material. The two programs are as they were;',
    '// what feeds them and where the result goes is Godot\'s. ' + (notes.length ? 'Notes: ' + notes.join('; ') + '.' : ''),
    'shader_type spatial;',
    `render_mode ${mode.join(', ')};`,
    '',
    ...lines,
    '',
    '// A Clarity shader writes the colour the screen shows. Godot wants that only where its output is already the screen\'s',
    '// (the Compatibility renderer); elsewhere it wants linear light and turns it into the screen\'s colour itself.',
    'vec3 clarity_screen_to_linear(vec3 c) { c = max(c, vec3(0.0)); return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, lessThan(c, vec3(0.04045))); }',
    '// Where the output is already the screen\'s, Godot still takes the colour to linear light and back, by two short formulas',
    '// (srgb_to_linear and linear_to_srgb in its drivers/gles3/shaders/tonemap_inc.glsl) that do not undo each other: a dark',
    '// colour comes back darker (51 of 255 as 50, 13 as 8), and anything under 7 of 255 comes back as nothing, so a light',
    '// added in many faint layers is lost whole. What is written is therefore the colour that comes back as the one meant:',
    '// the second formula undone as it stands, the first by three steps of Newton from above (its curve bends upward).',
    'vec3 clarity_screen_as_meant(vec3 c) {',
    ' c = clamp(c, 0.0, 1.0);',
    ' vec3 light = pow((c + 0.055) / 1.055, vec3(2.4));',
    ' vec3 x = c + 0.03;',
    ` for (int i = 0; i < ${MEANT.steps}; i++) { x -= (x * (x * (x * ${MEANT.a} + ${MEANT.b}) + ${MEANT.d}) - light) / (x * (x * ${(3 * MEANT.a).toFixed(9)} + ${(2 * MEANT.b).toFixed(9)}) + ${MEANT.d}); }`,
    ' return x;',
    '}',
    lens ? [
      '// The scene is drawn through a lens: this shader writes light, and the lens\'s exposure and film curve bring it to the',
      '// screen. Here each shader does that for its own pixels (the lens\'s glow is not carried).',
      FILM[lens.tone] ?? FILM.hill,
      `vec3 clarity_lens(vec3 c) { c = clarity_film(max(c, vec3(0.0)) * ${Number(lens.exposure ?? 1).toFixed(4)}); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }`,
    ].join('\n') : '',
    background || byHand ? [
      '// The depth of the far plane, a hair nearer, as this renderer counts depth (its range and direction differ between renderers).',
      'float clarity_far_depth(mat4 inverse_projection, float hair) {',
      ' float near = 1.0e9, far = 0.0, near_depth = 0.0, far_depth = 0.0;',
      ' for (int i = -1; i <= 1; i++) {',
      '  vec4 p = inverse_projection * vec4(0.0, 0.0, float(i), 1.0);',
      '  float d = -p.z / p.w;',
      '  if (d > 0.0 && d < 1.0e9) { if (d > far) { far = d; far_depth = float(i); } if (d < near) { near = d; near_depth = float(i); } }',
      ' }',
      ' return mix(far_depth, near_depth, hair);',
      '}',
    ].join('\n') : '',
    ...helpers.values(),
    '',
    'void vertex() {',
    ...v.ins.map(attribute),
    ...builtins(v, v.main),
    ' vec4 clarity_position = vec4(0.0, 0.0, 0.0, 1.0);',
    v.main.replace(/\bgl_Position\b/g, 'clarity_position').trim(),
    background ? ' clarity_position.z = clarity_far_depth(INV_PROJECTION_MATRIX, 0.00001) * clarity_position.w;   // behind everything' : '',
    byHand ? ` clarity_position.z = clarity_far_depth(INV_PROJECTION_MATRIX, ${((1 - Number(byHand)) / 2).toFixed(7)}) * clarity_position.w;   // where the shader put it, as depth is counted here` : '',
    ' POSITION = clarity_position;',
    '}',
    '',
    'void fragment() {',
    ...builtins(f, f.main),
    ` vec4 ${out} = vec4(0.0);`,
    f.main.replace(/\bgl_FragCoord\b/g, 'FRAGCOORD').replace(/\bgl_FrontFacing\b/g, 'FRONT_FACING').trim(),
    lens ? ` vec3 clarity_shown = clarity_lens(${out}.rgb);` : '',
    ` ALBEDO = OUTPUT_IS_SRGB ? clarity_screen_as_meant(${lens ? 'clarity_shown' : out + '.rgb'}) : clarity_screen_to_linear(${lens ? 'clarity_shown' : out + '.rgb'});`,
    // Clarity's 'add' adds the colour as it is, whatever its alpha (ONE, ONE: a light is often written with alpha 0);
    // Godot's blend_add adds the colour times its alpha
    material.blend === 'add' ? ' ALPHA = 1.0;' : material.blend ? ` ALPHA = ${out}.a;` : '',
    '}',
    '',
  ].filter((l) => l !== '').join('\n').replace(/\n(void (?:vertex|fragment)\(\))/g, '\n\n$1');
  if (/\breturn\s*;/.test(f.main)) notes.push('the fragment main() leaves early with `return`: the colour written before it is lost in Godot');
  return { code, uniforms, notes };
}
