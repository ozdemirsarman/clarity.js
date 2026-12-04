// @clarity-js/gl — one shader source for two targets: GLSL ES 3.00 in, WGSL out.
//
//   translate({ vertex, fragment, defines })  → { vertex, fragment, uniforms, samplers, attributes, … }
//
// The shaders you write for the WebGL2 renderer are the source. The WebGPU renderer hands them
// here and gets WGSL back, with what it needs to feed them: where each uniform sits in the one
// block they are gathered into, which textures are read, which attributes are asked for.
// Nothing in a shader needs to know which of the two it will run on:
//
//   · clip space, the direction of y in a picture drawn into a texture, gl_FragCoord, dFdy and
//     gl_FrontFacing all behave as they do in WebGL;
//   · a sampler becomes a texture and a sampler; loose uniforms become one block; attributes and
//     what passes from the vertex shader to the fragment shader get their locations;
//   · gl_PointSize works (WebGPU has no wide points: each point is drawn as a square);
//   · a vertex shader that keeps what it writes (transform feedback) becomes a compute shader.
//
// What is understood: GLSL ES 3.00 as shaders are really written. The preprocessor (#define with
// and without arguments, #if / #ifdef / #elif / #else), structs, arrays, overloaded functions,
// out and inout parameters, swizzles on either side of an assignment, the built-in functions.
// Not understood: switch, uniform blocks, arrays of samplers, integer textures, several pictures
// written at once by matrices. A shader that uses one of these says so when it is translated.

let doing = '';                                          // the shader being read: an error says which, and on which line of it (tools show the place)
let marks = false;                                       // translate({ lines: true }): every statement's first line of WGSL ends in //@ and the line of the GLSL it was made from
const fail = (msg, at) => { throw Object.assign(new Error(`[clarity-gl] GLSL → WGSL: ${msg}${at && at.line ? ` (line ${at.line}${at.v ? `, at '${at.v}'` : ''})` : ''}`), { stage: doing, line: (at && at.line) || 0 }); };

// ── types ────────────────────────────────────────────────────────────────────
const W = {
  void: 'void', float: 'f32', int: 'i32', uint: 'u32', bool: 'bool',
  vec2: 'vec2f', vec3: 'vec3f', vec4: 'vec4f', ivec2: 'vec2i', ivec3: 'vec3i', ivec4: 'vec4i', uvec2: 'vec2u', uvec3: 'vec3u', uvec4: 'vec4u',
  bvec2: 'vec2<bool>', bvec3: 'vec3<bool>', bvec4: 'vec4<bool>', mat2: 'mat2x2f', mat3: 'mat3x3f', mat4: 'mat4x4f',
};
const VEC = { vec2: ['float', 2], vec3: ['float', 3], vec4: ['float', 4], ivec2: ['int', 2], ivec3: ['int', 3], ivec4: ['int', 4], uvec2: ['uint', 2], uvec3: ['uint', 3], uvec4: ['uint', 4], bvec2: ['bool', 2], bvec3: ['bool', 3], bvec4: ['bool', 4] };
const MAT = { mat2: 2, mat3: 3, mat4: 4 };
const SCALAR = new Set(['float', 'int', 'uint', 'bool']);
const TEXTURE = { sampler2D: 'texture_2d<f32>', sampler3D: 'texture_3d<f32>', samplerCube: 'texture_cube<f32>', sampler2DShadow: 'texture_depth_2d', sampler2DArray: 'texture_2d_array<f32>' };
const TYPES = new Set([...Object.keys(W), ...Object.keys(TEXTURE)]);
const QUALS = new Set(['const', 'in', 'out', 'inout', 'uniform', 'flat', 'smooth', 'centroid', 'invariant', 'highp', 'mediump', 'lowp']);
const PREFIX = { float: '', int: 'i', uint: 'u', bool: 'b' };
const vecOf = (base, n) => (n === 1 ? base : PREFIX[base] + 'vec' + n);
const baseOf = (t) => (VEC[t] ? VEC[t][0] : MAT[t] ? 'float' : t);
const sizeOf = (t) => (VEC[t] ? VEC[t][1] : MAT[t] ? MAT[t] * MAT[t] : 1);
const arrayOf = (t) => /^(.*)\[(\d+)\]$/.exec(t);

// names WGSL keeps for itself, and the ones this file writes into what it makes
const RESERVED = new Set(('alias break case const const_assert continue continuing default diagnostic discard else enable false fn for if let loop override requires return struct switch true var while '
  + 'NULL Self abstract active alignas alignof as asm asm_fragment async attribute auto await become cast catch class co_await co_return co_yield coherent column_major common compile compile_fragment concept const_cast consteval constexpr constinit crate debugger decltype delete demote demote_to_helper do dynamic_cast enum explicit export extends extern external fallthrough filter final finally friend from fxgroup get goto groupshared highp impl implements import inline instanceof interface layout lowp macro macro_rules match mediump meta mod module move mut mutable namespace new nil noexcept noinline nointerpolation non_coherent noncopyable noperspective null nullptr of operator package packoffset partition pass patch pixelfragment precise precision premerge priv protected pub public readonly ref regardless register reinterpret_cast require resource restrict self set shared sizeof smooth snorm static static_assert static_cast std subroutine super target template this thread_local throw trait try type typedef typeid typename typeof union unless unorm unsafe unsized use using varying virtual volatile wgsl where with writeonly yield '
  + 'array atomic f16 f32 i32 u32 mat2x2 mat3x3 mat4x4 mat2x2f mat3x3f mat4x4f ptr sampler sampler_comparison texture_1d texture_2d texture_2d_array texture_3d texture_cube texture_depth_2d vec2f vec3f vec4f vec2i vec3i vec4i vec2u vec3u vec4u '
  + 'select bitcast atan2 inverseSqrt dpdx dpdy saturate faceForward textureSample textureSampleLevel textureSampleBias textureSampleCompareLevel textureLoad textureDimensions main').split(' '));
const safe = (n) => (RESERVED.has(n) ? n + '_' : n === '_' ? 'gl_us' : n.startsWith('__') ? 'gl' + n : n);
const wt = (t) => { const a = arrayOf(t); return a ? `array<${wt(a[1])}, ${a[2]}>` : W[t] || TEXTURE[t] || safe(t); };

// ── words ────────────────────────────────────────────────────────────────────
const WORD = /\s+|(\d+\.\d*(?:[eE][-+]?\d+)?|\.\d+(?:[eE][-+]?\d+)?|\d+[eE][-+]?\d+)[fF]?|(0[xX][0-9a-fA-F]+|\d+)([uU]?)|([A-Za-z_]\w*)|(<<=|>>=|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||\^\^|[-+*/%&|^]=|[-+*/%<>=!&|^~?:;,.(){}[\]])/y;
function words(text, line, out = []) {
  WORD.lastIndex = 0;
  while (WORD.lastIndex < text.length) {
    const at = WORD.lastIndex, m = WORD.exec(text);
    if (!m) fail(`a character that is not GLSL: '${text[at]}'`, { line });
    if (m[1] !== undefined) out.push({ k: 'f', v: m[1], line });
    else if (m[2] !== undefined) out.push({ k: 'i', v: /^0\d/.test(m[2]) ? String(parseInt(m[2], 8)) : m[2], u: !!m[3], line });
    else if (m[4] !== undefined) out.push({ k: 'id', v: m[4], line });
    else if (m[5] !== undefined) out.push({ k: 'op', v: m[5], line });
  }
  return out;
}

// ── the preprocessor ─────────────────────────────────────────────────────────
function expand(toks, macros, depth = 0) {
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i], m = t.k === 'id' && depth < 24 ? macros.get(t.v) : null;
    if (!m) { out.push(t); continue; }
    if (!m.params) { out.push(...expand(m.body.map((b) => ({ ...b, line: t.line })), macros, depth + 1)); continue; }
    if (!toks[i + 1] || toks[i + 1].v !== '(') { out.push(t); continue; }
    const args = []; let cur = [], level = 0, j = i + 2;
    for (; j < toks.length; j++) {
      const v = toks[j].k === 'op' ? toks[j].v : '';
      if (v === ')' && level === 0) break;
      if (v === '(') level++; else if (v === ')') level--;
      if (v === ',' && level === 0) { args.push(cur); cur = []; } else cur.push(toks[j]);
    }
    if (cur.length || args.length) args.push(cur);
    i = j;
    const body = m.body.flatMap((b) => { const k = b.k === 'id' ? m.params.indexOf(b.v) : -1; return k >= 0 ? expand(args[k] || [], macros, depth + 1) : [{ ...b, line: t.line }]; });
    out.push(...expand(body, macros, depth + 1));
  }
  return out;
}
function condition(text, macros, line) {
  const raw = words(text, line), toks = [];
  for (let i = 0; i < raw.length; i++) {
    if (raw[i].v !== 'defined') { toks.push(raw[i]); continue; }
    const paren = raw[i + 1] && raw[i + 1].v === '(', name = raw[i + (paren ? 2 : 1)];
    toks.push({ k: 'i', v: name && macros.has(name.v) ? '1' : '0', line });
    i += paren ? 3 : 1;
  }
  const t = expand(toks, macros);
  let i = 0;
  const level = (next, ops) => () => { let a = next(); while (t[i] && t[i].k === 'op' && ops[t[i].v]) { const f = ops[t[i++].v]; a = f(a, next()); } return a; };
  const prim = () => {
    const x = t[i++];
    if (!x) return 0;
    if (x.v === '(') { const v = or(); i++; return v; }
    if (x.v === '!') return prim() ? 0 : 1;
    if (x.v === '-') return -prim();
    if (x.v === '+') return prim();
    return x.k === 'i' || x.k === 'f' ? Number(x.v) : 0;
  };
  const mul = level(prim, { '*': (a, b) => a * b, '/': (a, b) => (b ? Math.trunc(a / b) : 0), '%': (a, b) => (b ? a % b : 0) });
  const add = level(mul, { '+': (a, b) => a + b, '-': (a, b) => a - b });
  const rel = level(add, { '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b) });
  const eq = level(rel, { '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b) });
  const and = level(eq, { '&&': (a, b) => +(!!a && !!b) });
  const or = level(and, { '||': (a, b) => +(!!a || !!b) });
  return !!or();
}
function preprocess(src, defines) {
  const macros = new Map();
  for (const [k, v] of Object.entries(defines || {})) macros.set(k, { body: words(String(v), 0) });
  const lines = src.replace(/\\\r?\n/g, '').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/\/\/[^\n]*/g, '').split('\n');
  const out = [], stack = [];
  let pending = [];
  const active = () => stack.every((s) => s.on);
  const flush = () => { if (pending.length) { out.push(...expand(pending, macros)); pending = []; } };
  for (let n = 0; n < lines.length; n++) {
    const d = /^\s*#\s*(\w*)\s*(.*?)\s*$/.exec(lines[n]);
    if (!d) { if (active()) words(lines[n], n + 1, pending); continue; }
    flush();
    const name = d[1], rest = d[2], top = stack[stack.length - 1];
    if (name === 'if' || name === 'ifdef' || name === 'ifndef') {
      const live = active(), on = live && (name === 'if' ? condition(rest, macros, n + 1) : macros.has(rest) === (name === 'ifdef'));
      stack.push({ live, on, done: on });
    } else if (name === 'elif') { if (!top) fail('#elif without #if', { line: n + 1 }); top.on = top.live && !top.done && condition(rest, macros, n + 1); top.done = top.done || top.on; }
    else if (name === 'else') { if (!top) fail('#else without #if', { line: n + 1 }); top.on = top.live && !top.done; top.done = true; }
    else if (name === 'endif') { if (!top) fail('#endif without #if', { line: n + 1 }); stack.pop(); }
    else if (!active()) continue;
    else if (name === 'define') {
      const m = /^(\w+)(?:\(([^)]*)\))?\s*(.*)$/.exec(rest);
      if (!m) fail('#define needs a name', { line: n + 1 });
      macros.set(m[1], { params: m[2] === undefined ? null : m[2].split(',').map((s) => s.trim()).filter(Boolean), body: words(m[3], n + 1) });
    } else if (name === 'undef') macros.delete(rest);
    else if (name === 'error') fail('#error ' + rest, { line: n + 1 });
  }
  flush();
  return out;
}

// ── the parser ───────────────────────────────────────────────────────────────
const LEVELS = [['||'], ['^^'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);
function parse(toks) {
  let p = 0;
  const structs = new Map(), decls = [];
  const tk = () => toks[p];
  const at = (v) => p < toks.length && (toks[p].k === 'op' || toks[p].k === 'id') && toks[p].v === v;
  const eat = (v) => { if (!at(v)) fail(`'${v}' was expected`, toks[p] || toks[p - 1]); return toks[p++]; };
  const opt = (v) => (at(v) ? (p++, true) : false);
  const ident = () => { const t = toks[p]; if (!t || t.k !== 'id') fail('a name was expected', t || toks[p - 1]); p++; return t.v; };
  const isType = (t) => !!t && t.k === 'id' && (TYPES.has(t.v) || structs.has(t.v));

  function binary(level) {
    if (level === LEVELS.length) return unary();
    let a = binary(level + 1);
    while (p < toks.length && toks[p].k === 'op' && LEVELS[level].includes(toks[p].v)) { const op = toks[p++]; a = { k: 'bin', op: op.v, a, b: binary(level + 1), line: op.line }; }
    return a;
  }
  function unary() {
    const t = tk();
    if (t && t.k === 'op' && (t.v === '+' || t.v === '-' || t.v === '!' || t.v === '~' || t.v === '++' || t.v === '--')) { p++; const a = unary(); return t.v.length === 2 ? { k: 'inc', op: t.v, a, line: t.line } : { k: 'un', op: t.v, a, line: t.line }; }
    return postfix();
  }
  function postfix() {
    let a = primary();
    for (;;) {
      const t = tk();
      if (!t || t.k !== 'op') break;
      if (t.v === '[') { p++; const i = expression(); eat(']'); a = { k: 'index', a, i, line: t.line }; }
      else if (t.v === '.') { p++; const name = ident(); if (at('(')) { p++; eat(')'); a = { k: 'method', a, name, line: t.line }; } else a = { k: 'field', a, name, line: t.line }; }
      else if (t.v === '++' || t.v === '--') { p++; a = { k: 'inc', op: t.v, a, line: t.line }; }
      else break;
    }
    return a;
  }
  function primary() {
    const t = tk();
    if (!t) fail('the shader ends in the middle of something', toks[p - 1]);
    p++;
    if (t.k === 'f') return { k: 'num', v: t.v, t: 'float', line: t.line };
    if (t.k === 'i') return { k: 'num', v: t.v, t: t.u ? 'uint' : 'int', line: t.line };
    if (t.k === 'op' && t.v === '(') { const e = expression(); eat(')'); return e; }
    if (t.k !== 'id') fail('this does not belong here', t);
    if (t.v === 'true' || t.v === 'false') return { k: 'bool', v: t.v };
    let ctor = null;
    if (isType(t)) { ctor = { base: t.v }; if (at('[')) { p++; ctor.dim = at(']') ? null : expression(); eat(']'); } }
    if (at('(')) {
      p++;
      const args = [];
      if (at('void') && toks[p + 1] && toks[p + 1].v === ')') p++;
      if (!at(')')) do args.push(assignment()); while (opt(','));
      eat(')');
      return ctor ? { k: 'call', ctor, args, line: t.line } : { k: 'call', name: t.v, args, line: t.line };
    }
    if (ctor) fail('a type where a value was expected', t);
    return { k: 'id', name: t.v, line: t.line };
  }
  function conditional() { const c = binary(0); if (!opt('?')) return c; const a = expression(); eat(':'); return { k: 'cond', c, a, b: assignment(), line: c.line }; }
  function assignment() { const a = conditional(), t = tk(); if (t && t.k === 'op' && ASSIGN.has(t.v)) { p++; return { k: 'assign', op: t.v, a, b: assignment(), line: t.line }; } return a; }
  function expression() { const a = assignment(); if (!at(',')) return a; const list = [a]; while (opt(',')) list.push(assignment()); return { k: 'seq', list }; }

  function qualifiers() {
    const q = {};
    for (;;) {
      const t = tk();
      if (!t || t.k !== 'id') break;
      if (t.v === 'layout') { p++; eat('('); while (!at(')')) { const n = ident(); if (opt('=')) { const v = toks[p++]; if (n === 'location') q.location = Number(v.v); } opt(','); } eat(')'); continue; }
      if (!QUALS.has(t.v)) break;
      p++;
      if (t.v === 'in' || t.v === 'out' || t.v === 'inout') q.dir = t.v; else q[t.v] = true;
    }
    return q;
  }
  function typeSpec() {
    const t = tk();
    if (!isType(t)) fail('a type was expected', t || toks[p - 1]);
    p++;
    const ty = { base: t.v };
    if (at('[')) { p++; ty.dim = at(']') ? null : expression(); eat(']'); }
    return ty;
  }
  function declarators(q, ty, first, line) {
    const list = [];
    let name = first === undefined ? ident() : first;
    for (;;) {
      const d = { k: 'var', q, type: { base: ty.base, dim: ty.dim }, name, line };
      if (at('[')) { p++; d.type.dim = at(']') ? null : expression(); eat(']'); }
      if (opt('=')) d.init = assignment();
      list.push(d);
      if (!opt(',')) break;
      name = ident();
    }
    eat(';');
    return list;
  }
  function declAhead() {                              // a type at p: is a name declared, or is a value built?
    let i = p + 1;
    if (toks[i] && toks[i].v === '[') { let depth = 0; for (; i < toks.length; i++) { if (toks[i].v === '[') depth++; else if (toks[i].v === ']' && --depth === 0) { i++; break; } } }
    return !!toks[i] && toks[i].k === 'id';
  }
  function simple() {
    const t = tk();
    if (t && t.k === 'id' && (QUALS.has(t.v) || (isType(t) && declAhead()))) { const q = qualifiers(), ty = typeSpec(); return { k: 'decl', vars: declarators(q, ty, undefined, t.line), line: t.line }; }
    const e = expression(); eat(';');
    return { k: 'expr', e, line: t ? t.line : 0 };
  }
  function block() { eat('{'); const body = []; while (!at('}')) { if (p >= toks.length) fail("'}' is missing", toks[p - 1]); body.push(statement()); } p++; return { k: 'block', body }; }
  function statement() {
    const t = tk();
    if (!t) fail('the shader ends in the middle of something', toks[p - 1]);
    if (t.k === 'op' && t.v === '{') return block();
    if (t.k === 'op' && t.v === ';') { p++; return { k: 'empty' }; }
    if (t.k === 'id') {
      if (t.v === 'if') { p++; eat('('); const c = expression(); eat(')'); const a = statement(); return { k: 'if', c, a, b: opt('else') ? statement() : null, line: t.line }; }
      if (t.v === 'for') { p++; eat('('); const init = opt(';') ? null : simple(); const cond = at(';') ? null : expression(); eat(';'); const update = at(')') ? null : expression(); eat(')'); return { k: 'for', init, cond, update, body: statement(), line: t.line }; }
      if (t.v === 'while') { p++; eat('('); const c = expression(); eat(')'); return { k: 'while', c, body: statement(), line: t.line }; }
      if (t.v === 'do') { p++; const body = statement(); eat('while'); eat('('); const c = expression(); eat(')'); eat(';'); return { k: 'do', c, body, line: t.line }; }
      if (t.v === 'return') { p++; const e = at(';') ? null : expression(); eat(';'); return { k: 'return', e, line: t.line }; }
      if (t.v === 'break' || t.v === 'continue' || t.v === 'discard') { p++; eat(';'); return { k: t.v }; }
      if (t.v === 'switch') fail('switch is not understood: write it as if / else', t);
    }
    return simple();
  }

  while (p < toks.length) {
    const t = tk();
    if (t.k === 'op' && t.v === ';') { p++; continue; }
    if (t.v === 'precision') { while (!opt(';')) p++; continue; }
    if (t.v === 'struct') {
      p++;
      const name = ident(), fields = [];
      eat('{');
      while (!at('}')) { qualifiers(); const ty = typeSpec(); for (const d of declarators({}, ty, undefined, t.line)) fields.push({ name: d.name, type: d.type }); }
      p++; eat(';');
      structs.set(name, fields); decls.push({ k: 'struct', name, fields });
      continue;
    }
    const q = qualifiers(), ty = typeSpec();
    if (opt(';')) continue;
    const name = ident();
    if (!at('(')) { decls.push(...declarators(q, ty, name, t.line)); continue; }
    p++;
    const params = [];
    if (at('void') && toks[p + 1] && toks[p + 1].v === ')') p++;
    while (!at(')')) {
      const pq = qualifiers(), pt = typeSpec(), pn = tk() && tk().k === 'id' ? ident() : `gl_unnamed${params.length}`;
      if (at('[')) { p++; pt.dim = at(']') ? null : expression(); eat(']'); }
      params.push({ name: pn, type: pt, dir: pq.dir || 'in' });
      if (!opt(',')) break;
    }
    eat(')');
    decls.push({ k: 'fn', ret: ty, name, params, body: opt(';') ? null : block(), line: t.line });
  }
  return decls;
}

// ── one stage: GLSL in, the body of a WGSL module out ────────────────────────
const SAME = new Set('radians degrees sin cos tan asin acos sinh cosh tanh asinh acosh atanh exp log exp2 log2 sqrt abs sign floor trunc round ceil fract normalize transpose fwidth'.split(' '));
const COMPARE = { lessThan: '<', lessThanEqual: '<=', greaterThan: '>', greaterThanEqual: '>=', equal: '==', notEqual: '!=' };
const SWIZZLE = { x: 'x', y: 'y', z: 'z', w: 'w', r: 'x', g: 'y', b: 'z', a: 'w', s: 'x', t: 'y', p: 'z', q: 'w' };
const BUILTIN = {
  vertex: { gl_Position: 'vec4', gl_PointSize: 'float', gl_VertexID: 'int', gl_InstanceID: 'int' },
  fragment: { gl_FragCoord: 'vec4', gl_FrontFacing: 'bool', gl_PointCoord: 'vec2', gl_FragDepth: 'float' },
};
const INVERSE = {
  mat2: 'fn gl_inverse_mat2(m: mat2x2f) -> mat2x2f { let d = 1.0 / determinant(m); return mat2x2f(m[1][1] * d, -m[0][1] * d, -m[1][0] * d, m[0][0] * d); }',
  mat3: 'fn gl_inverse_mat3(m: mat3x3f) -> mat3x3f { let a = cross(m[1], m[2]); let b = cross(m[2], m[0]); let c = cross(m[0], m[1]); let d = 1.0 / dot(c, m[2]); return transpose(mat3x3f(a * d, b * d, c * d)); }',
  mat4: `fn gl_inverse_mat4(m: mat4x4f) -> mat4x4f {
  let a00 = m[0][0]; let a01 = m[0][1]; let a02 = m[0][2]; let a03 = m[0][3]; let a10 = m[1][0]; let a11 = m[1][1]; let a12 = m[1][2]; let a13 = m[1][3];
  let a20 = m[2][0]; let a21 = m[2][1]; let a22 = m[2][2]; let a23 = m[2][3]; let a30 = m[3][0]; let a31 = m[3][1]; let a32 = m[3][2]; let a33 = m[3][3];
  let b00 = a00 * a11 - a01 * a10; let b01 = a00 * a12 - a02 * a10; let b02 = a00 * a13 - a03 * a10; let b03 = a01 * a12 - a02 * a11; let b04 = a01 * a13 - a03 * a11; let b05 = a02 * a13 - a03 * a12;
  let b06 = a20 * a31 - a21 * a30; let b07 = a20 * a32 - a22 * a30; let b08 = a20 * a33 - a23 * a30; let b09 = a21 * a32 - a22 * a31; let b10 = a21 * a33 - a23 * a31; let b11 = a22 * a33 - a23 * a32;
  let d = 1.0 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  return mat4x4f((a11 * b11 - a12 * b10 + a13 * b09) * d, (a02 * b10 - a01 * b11 - a03 * b09) * d, (a31 * b05 - a32 * b04 + a33 * b03) * d, (a22 * b04 - a21 * b05 - a23 * b03) * d,
    (a12 * b08 - a10 * b11 - a13 * b07) * d, (a00 * b11 - a02 * b08 + a03 * b07) * d, (a32 * b02 - a30 * b05 - a33 * b01) * d, (a20 * b05 - a22 * b02 + a23 * b01) * d,
    (a10 * b10 - a11 * b08 + a13 * b06) * d, (a01 * b08 - a00 * b10 - a03 * b06) * d, (a30 * b04 - a31 * b02 + a33 * b00) * d, (a21 * b02 - a20 * b04 - a23 * b00) * d,
    (a11 * b07 - a10 * b09 - a12 * b06) * d, (a00 * b09 - a01 * b07 + a02 * b06) * d, (a31 * b01 - a30 * b03 - a32 * b00) * d, (a20 * b03 - a21 * b01 + a22 * b00) * d);
}`,
};

function stage(kind, source, defines, numbered) {
  doing = kind;
  const decls = parse(preprocess(source, defines));
  const globals = new Map(), fns = new Map(), structs = new Map(), consts = new Map(), helpers = new Map();
  const uniforms = [], samplers = [], ins = [], outs = [], lines = [], late = [], uses = {};
  let scopes = [], hoist = null, temps = 0;
  const temp = () => `gl_t${temps++}`;
  const indent = (l) => '  ' + l;
  const isSampler = (t) => !!TEXTURE[t];

  function constInt(n) {
    if (n.k === 'num') return parseInt(n.v, n.v.startsWith('0x') || n.v.startsWith('0X') ? 16 : 10);
    if (n.k === 'id' && consts.has(n.name)) return consts.get(n.name);
    if (n.k === 'un' && n.op === '-') return -constInt(n.a);
    if (n.k === 'call' && n.ctor && (n.ctor.base === 'int' || n.ctor.base === 'uint') && n.args.length === 1) return constInt(n.args[0]);
    if (n.k === 'bin') { const a = constInt(n.a), b = constInt(n.b); if (n.op === '+') return a + b; if (n.op === '-') return a - b; if (n.op === '*') return a * b; if (n.op === '/') return Math.trunc(a / b); if (n.op === '%') return a % b; }
    return fail('the size of an array must be a whole number known when the shader is read', n);
  }
  const tstr = (ty, count) => (ty.dim === undefined ? ty.base : `${ty.base}[${ty.dim === null ? count ?? fail('an array needs a size') : constInt(ty.dim)}]`);
  function lookup(name, at) {
    for (let i = scopes.length - 1; i >= 0; i--) { const e = scopes[i].get(name); if (e) return e; }
    const g = globals.get(name);
    if (g) return g;
    const b = BUILTIN[kind][name];
    if (b) { uses[name] = true; return { t: b, k: 'global', w: name }; }
    return fail(`'${name}' is not declared`, at);
  }
  const declare = (name, e) => { scopes[scopes.length - 1].set(name, e); return e.w; };
  const helper = (name, code) => { if (!helpers.has(name)) helpers.set(name, code); return name; };
  const fit = (x, t) => (x.t === t || !SCALAR.has(x.t) || !VEC[t] ? x.c : `${W[t]}(${x.c})`);          // a number where a vector of them is wanted
  const asU32 = (x) => (x.t === 'uint' || VEC[x.t]?.[0] === 'uint' ? x.c : x.lit ? `${x.c}u` : `${VEC[x.t] ? 'vec' + VEC[x.t][1] + 'u' : 'u32'}(${x.c})`);
  const heavy = (n) => !!n && typeof n === 'object' && (Array.isArray(n) ? n.some(heavy) : (n.k === 'call' && !n.ctor && (fns.has(n.name) || n.name.startsWith('tex'))) || Object.values(n).some(heavy));
  const root = (n) => { while (n && (n.k === 'field' || n.k === 'index')) n = n.a; return n && n.k === 'id' ? n.name : null; };

  // ── values ──
  function binType(a, b) {
    if (a === b) return a;
    const sa = SCALAR.has(a), sb = SCALAR.has(b);
    if (sa !== sb) return sa ? b : a;
    if (MAT[a] && VEC[b]) return b;
    return a;
  }
  function construct(n, A) {
    const { base, dim } = n.ctor;
    if (dim !== undefined) { const t = `${base}[${dim === null ? A.length : constInt(dim)}]`; return { c: `${wt(t)}(${A.map((a) => a.c).join(', ')})`, t }; }
    if (structs.has(base)) return { c: `${safe(base)}(${A.map((a) => a.c).join(', ')})`, t: base };
    if (SCALAR.has(base)) { const a = A[0]; return { c: `${W[base]}(${VEC[a.t] ? a.c + '.x' : MAT[a.t] ? a.c + '[0][0]' : a.c})`, t: base }; }
    if (VEC[base]) {
      const [b, n2] = VEC[base], as = (x) => (baseOf(x.t) === b || (x.lit && b !== 'bool') ? x.c : `${VEC[x.t] ? W[vecOf(b, VEC[x.t][1])] : W[b]}(${x.c})`);
      if (A.length === 1) { const a = A[0]; if (VEC[a.t] && VEC[a.t][1] > n2) return { c: as({ c: `${a.c}.${'xyzw'.slice(0, n2)}`, t: vecOf(VEC[a.t][0], n2) }), t: base }; if (MAT[a.t]) fail('a vector cannot be made from a matrix here', n); return { c: SCALAR.has(a.t) ? `${W[base]}(${as(a)})` : as(a) === a.c ? a.c : as(a), t: base }; }
      const parts = []; let have = 0;
      for (const a of A) { const s = sizeOf(a.t); if (have + s > n2) { parts.push(as({ c: `${a.c}.${'xyzw'.slice(0, n2 - have)}`, t: vecOf(baseOf(a.t), n2 - have) })); have = n2; break; } parts.push(as(a)); have += s; }
      return { c: `${W[base]}(${parts.join(', ')})`, t: base };
    }
    if (MAT[base]) {
      const m = MAT[base];
      if (A.length === 1) {
        const a = A[0];
        if (SCALAR.has(a.t)) { const cells = []; for (let c = 0; c < m; c++) for (let r = 0; r < m; r++) cells.push(c === r ? '1.0' : '0.0'); return { c: `(${W[base]}(${cells.join(', ')}) * ${a.c})`, t: base }; }
        if (a.t === base) return a;
        if (MAT[a.t]) {
          const from = MAT[a.t], name = `gl_${base}_from_${a.t}`, cols = [];
          for (let c = 0; c < m; c++) cols.push(c < from ? (from >= m ? `m[${c}].${'xyzw'.slice(0, m)}` : `vec${m}f(m[${c}], ${Array.from({ length: m - from }, (_, r) => (r + from === c ? '1.0' : '0.0')).join(', ')})`) : `vec${m}f(${Array.from({ length: m }, (_, r) => (r === c ? '1.0' : '0.0')).join(', ')})`);
          helper(name, `fn ${name}(m: ${W[a.t]}) -> ${W[base]} { return ${W[base]}(${cols.join(', ')}); }`);
          return { c: `${name}(${a.c})`, t: base };
        }
      }
      if (A.every((a) => SCALAR.has(a.t)) || A.every((a) => VEC[a.t] && VEC[a.t][1] === m)) return { c: `${W[base]}(${A.map((a) => a.c).join(', ')})`, t: base };
      return fail('a matrix is built from numbers, from its columns, or from another matrix', n);
    }
    return fail(`'${base}' cannot be built like this`, n);
  }
  function sample(name, n, A) {
    const s = A[0];
    if (!isSampler(s.t)) fail(`${name}() needs a sampler first`, n);
    if (name === 'texelFetch') return { c: `textureLoad(${s.c}, ${A[1].c}, ${A[2] ? A[2].c : '0'})`, t: s.t === 'sampler2DShadow' ? 'float' : 'vec4' };
    if (name === 'textureSize') { const three = s.t === 'sampler3D'; return { c: `vec${three ? 3 : 2}i(textureDimensions(${s.c}, ${A[1] ? A[1].c : '0'}))`, t: three ? 'ivec3' : 'ivec2' }; }
    if (s.t === 'sampler2DShadow') { helper('gl_shadow', 'fn gl_shadow(t: texture_depth_2d, s: sampler_comparison, c: vec3f) -> f32 { return textureSampleCompareLevel(t, s, c.xy, c.z); }'); return { c: `gl_shadow(${s.c}, ${s.smp}, ${A[1].c})`, t: 'float' }; }
    if (name === 'textureLod') return { c: `textureSampleLevel(${s.c}, ${s.smp}, ${A[1].c}, ${A[2].c})`, t: 'vec4' };
    if (name === 'textureGrad') return { c: `textureSampleGrad(${s.c}, ${s.smp}, ${A[1].c}, ${A[2].c}, ${A[3].c})`, t: 'vec4' };
    if (kind !== 'fragment') return { c: `textureSampleLevel(${s.c}, ${s.smp}, ${A[1].c}, 0.0)`, t: 'vec4' };
    return { c: A[2] ? `textureSampleBias(${s.c}, ${s.smp}, ${A[1].c}, ${A[2].c})` : `textureSample(${s.c}, ${s.smp}, ${A[1].c})`, t: 'vec4' };
  }
  function builtin(name, n, A) {
    const a = A[0], list = A.map((x) => x.c).join(', ');
    if (SAME.has(name)) return { c: `${name}(${list})`, t: a.t };
    if (COMPARE[name]) return { c: `(${a.c} ${COMPARE[name]} ${A[1].c})`, t: vecOf('bool', VEC[a.t][1]) };
    switch (name) {
      case 'texture': case 'textureLod': case 'texelFetch': case 'textureSize': case 'textureGrad': return sample(name, n, A);
      case 'atan': return { c: A.length === 2 ? `atan2(${a.c}, ${fit(A[1], a.t)})` : `atan(${a.c})`, t: a.t };
      case 'pow': return { c: `pow(${a.c}, ${fit(A[1], a.t)})`, t: a.t };
      case 'inversesqrt': return { c: `inverseSqrt(${a.c})`, t: a.t };
      case 'roundEven': return { c: `round(${a.c})`, t: a.t };
      case 'faceforward': return { c: `faceForward(${list})`, t: a.t };
      case 'reflect': case 'refract': return { c: `${name}(${list})`, t: a.t };
      case 'min': case 'max': return { c: `${name}(${a.c}, ${fit(A[1], a.t)})`, t: a.t };
      case 'clamp': return { c: `clamp(${a.c}, ${fit(A[1], a.t)}, ${fit(A[2], a.t)})`, t: a.t };
      case 'mix': return baseOf(A[2].t) === 'bool' ? { c: `select(${a.c}, ${A[1].c}, ${A[2].c})`, t: a.t } : { c: `mix(${list})`, t: a.t };
      case 'step': return { c: `step(${fit(a, A[1].t)}, ${A[1].c})`, t: A[1].t };
      case 'mod': { const h = `gl_mod_${W[a.t]}_${W[A[1].t]}`; helper(h, `fn ${h}(a: ${W[a.t]}, b: ${W[A[1].t]}) -> ${W[a.t]} { return a - b * floor(a / b); }`); return { c: `${h}(${list})`, t: a.t }; }
      case 'smoothstep': {              // written out: WGSL leaves it open what happens when the first edge is the higher one, and shaders do write it that way round
        const t = A[2].t, h = `gl_smoothstep_${W[t]}`;
        helper(h, `fn ${h}(a: ${W[t]}, b: ${W[t]}, x: ${W[t]}) -> ${W[t]} { let t = saturate((x - a) / (b - a)); return t * t * (3.0 - 2.0 * t); }`);
        return { c: `${h}(${fit(a, t)}, ${fit(A[1], t)}, ${A[2].c})`, t };
      }
      case 'length': case 'distance': case 'dot': case 'determinant': return { c: `${name}(${list})`, t: baseOf(a.t) === 'float' ? 'float' : baseOf(a.t) };
      case 'cross': return { c: `cross(${list})`, t: 'vec3' };
      case 'inverse': return { c: `${helper(`gl_inverse_${a.t}`, INVERSE[a.t])}(${a.c})`, t: a.t };
      case 'any': case 'all': return { c: `${name}(${a.c})`, t: 'bool' };
      case 'not': return { c: `(!${a.c})`, t: a.t };
      case 'dFdx': return { c: `dpdx(${a.c})`, t: a.t };
      case 'dFdy': return { c: `(dpdy(${a.c}) * -sign(gl_u.gl_v.x))`, t: a.t };
      case 'isnan': return { c: `(${a.c} != ${a.c})`, t: VEC[a.t] ? vecOf('bool', VEC[a.t][1]) : 'bool' };
      case 'floatBitsToInt': case 'floatBitsToUint': { const b = name.endsWith('Uint') ? 'uint' : 'int', t = vecOf(b, sizeOf(a.t)); return { c: `bitcast<${W[t]}>(${a.c})`, t }; }
      case 'intBitsToFloat': case 'uintBitsToFloat': { const t = vecOf('float', sizeOf(a.t)); return { c: `bitcast<${W[t]}>(${a.c})`, t }; }
      default: return fail(`'${name}' is not a function this shader declares, nor one that is understood`, n);
    }
  }
  function call(n) {
    const A = n.args.map(ex);
    if (n.ctor) return construct(n, A);
    if (numbered && Object.hasOwn(numbered, n.name)) { const i = ins.findIndex((x) => x.name === numbered[n.name]); if (i < 0) fail(`'${n.name}' looks up '${numbered[n.name]}', which the shader does not read`, n); return { c: `gl_at${i}(u32(${A[0].c}))`, t: ins[i].t }; }
    const over = fns.get(n.name);
    if (!over || scopes.some((s) => s.has(n.name))) return builtin(n.name, n, A);
    const sized = over.filter((f) => f.params.length === A.length);
    const f = sized.find((g) => g.params.every((prm, i) => prm.t === A[i].t)) || (sized.length === 1 ? sized[0] : null) || fail(`no '${n.name}' takes these arguments (${A.map((a) => a.t).join(', ')})`, n);
    const parts = [];
    f.params.forEach((prm, i) => {
      const a = A[i], arg = n.args[i];
      if (isSampler(prm.t)) { parts.push(a.c, a.smp); return; }
      if (prm.dir === 'in') { parts.push(a.c); return; }
      if (arg.k === 'id') { const e = lookup(arg.name, arg); if (e.k === 'local') { parts.push(`&${e.w}`); return; } if (e.k === 'ptr') { parts.push(e.p); return; } }
      if (!hoist) fail('here, what a function writes to must be a variable of the function it is called from', n);
      const t = temp();                              // written to something that is not a plain local: through a temporary
      hoist.pre.push(`var ${t}: ${wt(prm.t)}${prm.dir === 'inout' ? ` = ${a.c}` : ''};`);
      hoist.post.push(...assign(arg, '=', { c: t, t: prm.t }));
      parts.push(`&${t}`);
    });
    return { c: `${f.w}(${parts.join(', ')})`, t: f.ret };
  }
  function ex(n) {
    switch (n.k) {
      case 'num': return { c: n.t === 'uint' ? n.v + 'u' : n.v, t: n.t, lit: n.t !== 'uint' };
      case 'bool': return { c: n.v, t: 'bool' };
      case 'id': { const e = lookup(n.name, n); return { c: e.w, t: e.t, smp: e.smp, wrap: e.wrap }; }
      case 'un': { const a = ex(n.a); return n.op === '+' ? a : { c: `(${n.op}${a.c})`, t: a.t }; }
      case 'bin': {
        const a = ex(n.a), b = ex(n.b), op = n.op;
        if (op === '==' || op === '!=') return { c: VEC[a.t] ? `${op === '==' ? 'all' : 'any'}(${a.c} ${op} ${b.c})` : `(${a.c} ${op} ${b.c})`, t: 'bool' };
        if (op === '^^') return { c: `(${a.c} != ${b.c})`, t: 'bool' };
        if (op === '&&' || op === '||' || op === '<' || op === '>' || op === '<=' || op === '>=') return { c: `(${a.c} ${op} ${b.c})`, t: 'bool' };
        if (op === '<<' || op === '>>') return { c: `(${a.c} ${op} ${asU32(b)})`, t: a.t };
        return { c: `(${a.c} ${op} ${b.c})`, t: binType(a.t, b.t) };
      }
      case 'cond': {
        const c = ex(n.c);
        if (!hoist || !(heavy(n.a) || heavy(n.b))) {
          const a = ex(n.a), b = ex(n.b), type = a.lit && !b.lit ? b.t : a.t;
          if (!MAT[type] || !hoist) return { c: `select(${b.c}, ${a.c}, ${c.c})`, t: type };
          // WGSL's select() takes numbers and vectors, not matrices: one of two matrices is chosen with an if
          const t = temp();
          hoist.pre.push(`var ${t}: ${wt(type)};`, `if (${c.c}) { ${t} = ${a.c}; } else { ${t} = ${b.c}; }`);
          return { c: t, t: type };
        }
        // one side calls a function or reads a texture: only the side that is chosen is worked out, as GLSL promises
        const outer = hoist;
        hoist = { pre: [], post: [] }; const a = ex(n.a), ha = hoist;
        hoist = { pre: [], post: [] }; const b = ex(n.b), hb = hoist;
        hoist = outer;
        const t = temp(), type = a.lit && !b.lit ? b.t : a.t;
        outer.pre.push(`var ${t}: ${wt(type)};`, `if (${c.c}) {`, ...[...ha.pre, `${t} = ${a.c};`, ...ha.post].map(indent), '} else {', ...[...hb.pre, `${t} = ${b.c};`, ...hb.post].map(indent), '}');
        return { c: t, t: type };
      }
      case 'field': {
        const a = ex(n.a);
        if (VEC[a.t]) { let s = ''; for (const ch of n.name) s += SWIZZLE[ch] || fail(`'.${n.name}' is not a part of a vector`, n); return { c: `${a.c}.${s}`, t: vecOf(VEC[a.t][0], s.length) }; }
        const f = (structs.get(a.t) || fail(`'.${n.name}' is asked of something that has no parts`, n)).find((x) => x.name === n.name) || fail(`'${a.t}' has no '${n.name}'`, n);
        return { c: `${a.c}.${safe(n.name)}`, t: f.t };
      }
      case 'index': {
        const a = ex(n.a), i = ex(n.i), arr = arrayOf(a.t);
        return { c: `${a.c}[${i.c}]${arr && a.wrap ? a.wrap : ''}`, t: arr ? arr[1] : MAT[a.t] ? 'vec' + MAT[a.t] : VEC[a.t] ? VEC[a.t][0] : fail('this cannot be indexed', n) };
      }
      case 'method': { const a = ex(n.a), arr = arrayOf(a.t); if (n.name !== 'length' || !arr) fail(`'.${n.name}()' is not understood`, n); return { c: arr[2], t: 'int', lit: true }; }
      case 'call': return call(n);
      case 'assign': case 'inc': return fail('a value is changed in the middle of an expression: give it a line of its own', n);
      case 'seq': return fail('a comma between expressions is only understood in the last part of a for loop', n.list[0]);
      default: return fail('an expression that is not understood', n);
    }
  }

  // ── statements ──
  function assign(lhs, op, r) {
    if (lhs.k === 'field') {
      const base = ex(lhs.a);
      if (VEC[base.t] && lhs.name.length > 1) {             // several parts of a vector at once: WGSL sets them one by one
        let s = ''; for (const ch of lhs.name) s += SWIZZLE[ch];
        const t = temp(), out = [`let ${t} = ${op === '=' ? r.c : `(${base.c}.${s} ${op.slice(0, -1)} ${r.c})`};`];
        for (let i = 0; i < s.length; i++) out.push(`${base.c}.${s[i]} = ${t}.${'xyzw'[i]};`);
        return out;
      }
    }
    const a = ex(lhs);
    return [`${a.c} ${op} ${op === '<<=' || op === '>>=' ? asU32(r) : r.c};`];
  }
  function effect(e) {                                   // an expression used for what it does
    if (e.k === 'assign') { if (e.b.k === 'assign') return [...effect(e.b), ...assign(e.a, e.op, ex(e.b.a))]; return assign(e.a, e.op, ex(e.b)); }
    if (e.k === 'inc') { const a = ex(e.a); return [baseOf(a.t) === 'float' ? `${a.c} ${e.op[0]}= 1.0;` : `${a.c}${e.op};`]; }
    if (e.k === 'seq') return e.list.flatMap(effect);
    const v = ex(e);
    return [v.t === 'void' || (e.k === 'call' && !e.ctor && fns.has(e.name)) ? `${v.c};` : `_ = ${v.c};`];
  }
  function hoisted(build) {
    const outer = hoist; hoist = { pre: [], post: [] };
    const body = build(), h = hoist; hoist = outer;
    return [...h.pre, ...body, ...h.post];
  }
  const plain = (build) => { const outer = hoist; hoist = null; try { return build(); } finally { hoist = outer; } };
  function local(v, out) {
    const init = v.init ? ex(v.init) : null, t = tstr(v.type, init && arrayOf(init.t) ? arrayOf(init.t)[2] : undefined);
    if (v.q.const && init && t === 'int') { try { consts.set(v.name, constInt(v.init)); } catch { /* not a number known now */ } }
    const w = declare(v.name, { t, k: 'local', w: safe(v.name) });
    out.push(`${v.q.const ? 'let' : 'var'} ${w}: ${wt(t)}${init ? ` = ${init.c}` : ''};`);
  }
  // a statement where its lines stand as they are (in a block, in a function): marked with the line it was written on, when that is asked for
  const M = (s) => { const out = S(s); if (marks && s.line && out.length) out[0] += ' //@' + s.line; return out; };
  function inner(s) { scopes.push(new Map()); const out = s.k === 'block' ? s.body.flatMap(M) : M(s); scopes.pop(); return out; }
  function test(c, out) {                                // a condition, with anything it needed before and after
    const outer = hoist; hoist = { pre: [], post: [] };
    let code = ex(c).c; const h = hoist; hoist = outer;
    out.push(...h.pre);
    if (h.post.length) { const t = temp(); out.push(`let ${t} = ${code};`, ...h.post); code = t; }
    return code;
  }
  function S(s) {
    switch (s.k) {
      case 'empty': return [];
      case 'block': return ['{', ...inner(s).map(indent), '}'];
      case 'decl': return s.vars.flatMap((v) => hoisted(() => { const out = []; local(v, out); return out; }));     // one at a time: what a value needs before it comes after the names before it
      case 'expr': return hoisted(() => effect(s.e));
      case 'if': {
        const out = [], c = test(s.c, out), a = inner(s.a);
        out.push(`if (${c}) {`, ...a.map(indent));
        if (!s.b) out.push('}');
        else { const b = s.b.k === 'if' ? S(s.b) : null; if (b && b[0].startsWith('if (')) out.push(`} else ${b[0]}`, ...b.slice(1)); else out.push('} else {', ...(b || inner(s.b)).map(indent), '}'); }
        return out;
      }
      case 'for': {
        scopes.push(new Map());
        const before = [];
        let init = '';
        if (s.init) { const l = S(s.init); if (l.length === 1 && s.init.k === 'decl') init = l[0].slice(0, -1); else before.push(...l); }
        const cond = s.cond ? plain(() => ex(s.cond).c) : 'true', update = s.update ? plain(() => effect(s.update)) : [], body = inner(s.body);
        scopes.pop();
        const loop = update.length <= 1
          ? [`for (${init}; ${cond}; ${update.length ? update[0].slice(0, -1) : ''}) {`, ...body.map(indent), '}']
          : [...(init ? [init + ';'] : []), 'loop {', indent(`if (!(${cond})) { break; }`), ...body.map(indent), indent('continuing {'), ...update.map((l) => indent(indent(l))), indent('}'), '}'];
        return before.length || update.length > 1 ? ['{', ...before.map(indent), ...loop.map(indent), '}'] : loop;
      }
      case 'while': return [`while (${plain(() => ex(s.c).c)}) {`, ...inner(s.body).map(indent), '}'];
      case 'do': return ['loop {', ...inner(s.body).map(indent), indent(`continuing { break if !(${plain(() => ex(s.c).c)}); }`), '}'];
      case 'return': {
        if (!s.e) return ['return;'];
        const outer = hoist; hoist = { pre: [], post: [] };
        const v = ex(s.e), h = hoist; hoist = outer;
        if (!h.post.length) return [...h.pre, `return ${v.c};`];
        const t = temp();
        return [...h.pre, `let ${t} = ${v.c};`, ...h.post, `return ${t};`];
      }
      case 'break': return ['break;'];
      case 'continue': return ['continue;'];
      case 'discard': return ['discard;'];
      default: return fail('a statement that is not understood', s);
    }
  }
  function written(node, names) {                        // the names a function changes (its parameters among them become variables)
    if (!node || typeof node !== 'object') return names;
    if (Array.isArray(node)) { for (const x of node) written(x, names); return names; }
    if (node.k === 'assign' || node.k === 'inc') { const r = root(node.a); if (r) names.add(r); }
    if (node.k === 'call' && node.name && fns.has(node.name)) for (const f of fns.get(node.name)) f.params.forEach((prm, i) => { if (prm.dir !== 'in' && node.args[i]) { const r = root(node.args[i]); if (r) names.add(r); } });
    for (const key in node) if (key !== 'q' && key !== 'type' && key !== 'ctor') written(node[key], names);
    return names;
  }

  // ── what is declared outside functions ──
  for (const d of decls) {
    if (d.k === 'struct') { structs.set(d.name, d.fields.map((f) => ({ name: f.name, t: tstr(f.type) }))); lines.push(`struct ${safe(d.name)} { ${structs.get(d.name).map((f) => `${safe(f.name)}: ${wt(f.t)}`).join(', ')} }`); }
    else if (d.k === 'fn') {
      const params = d.params.map((prm) => ({ name: prm.name, t: tstr(prm.type), dir: prm.dir })), list = fns.get(d.name) || [];
      let f = list.find((g) => g.params.length === params.length && g.params.every((prm, i) => prm.t === params[i].t));
      if (!f) { f = { params, ret: tstr(d.ret), name: d.name }; list.push(f); fns.set(d.name, list); }
      if (d.body) { f.decl = d; f.params = params; }
    }
  }
  for (const [name, list] of fns) list.forEach((f, i) => { f.w = name === 'main' ? 'gl_main' : list.length > 1 && i > 0 ? `${safe(name)}_gl${i}` : safe(name); });
  for (const d of decls) {
    if (d.k !== 'var') continue;
    const init = d.init ? plain(() => ex(d.init)) : null, t = tstr(d.type, init && arrayOf(init.t) ? arrayOf(init.t)[2] : undefined), w = safe(d.name);
    if (d.q.uniform) {
      if (isSampler(t)) { samplers.push({ name: d.name, type: t }); globals.set(d.name, { t, k: 'sampler', w, smp: `gl_s_${d.name}` }); continue; }
      if (TEXTURE[d.type.base]) fail(`'${d.name}': an array of samplers is not understood`, d);
      const arr = arrayOf(t), base = arr ? arr[1] : t;
      if (!W[base] || base === 'void' || VEC[base]?.[0] === 'bool') fail(`'${d.name}': a uniform of type ${t} is not understood`, d);
      uniforms.push({ name: d.name, type: base, length: arr ? Number(arr[2]) : 0 });
      globals.set(d.name, { t, k: 'uniform', w: !arr && base === 'bool' ? `(gl_u.${w} != 0u)` : `gl_u.${w}`, wrap: arr ? (SCALAR.has(base) ? '.x' : base === 'vec2' || base === 'ivec2' ? '.xy' : '') : '' });
    } else if (d.q.dir === 'in' || d.q.dir === 'out') {
      (d.q.dir === 'in' ? ins : outs).push({ name: d.name, t, flat: !!d.q.flat || (baseOf(t) !== 'float'), location: d.q.location });
      globals.set(d.name, { t, k: 'global', w });
      lines.push(`var<private> ${w}: ${wt(t)};`);
    } else if (d.q.const) {
      if (t === 'int') { try { consts.set(d.name, constInt(d.init)); } catch { /* not a number known now */ } }
      globals.set(d.name, { t, k: 'global', w });
      const dynamic = (function calls(x) { return !!x && typeof x === 'object' && (Array.isArray(x) ? x.some(calls) : (x.k === 'call' && x.name && fns.has(x.name)) || Object.values(x).some(calls)); })(d.init);
      if (dynamic) { lines.push(`var<private> ${w}: ${wt(t)};`); late.push(`${w} = ${init.c};`); }       // worked out by a function of the shader: when the shader starts
      else lines.push(`const ${w}: ${wt(t)} = ${init.c};`);
    } else {
      globals.set(d.name, { t, k: 'global', w });
      lines.push(`var<private> ${w}: ${wt(t)}${init ? ` = ${init.c}` : ''};`);
    }
  }
  for (const list of fns.values()) for (const f of list) {
    const d = f.decl;
    if (!d) continue;
    scopes = [new Map()]; temps = 0;
    const changed = written(d.body, new Set()), params = [], first = [];
    for (const prm of f.params) {
      const w = safe(prm.name);
      if (isSampler(prm.t)) { params.push(`${w}: ${TEXTURE[prm.t]}`, `gl_s_${prm.name}: ${prm.t === 'sampler2DShadow' ? 'sampler_comparison' : 'sampler'}`); declare(prm.name, { t: prm.t, k: 'sampler', w, smp: `gl_s_${prm.name}` }); }
      else if (prm.dir !== 'in') { params.push(`${w}: ptr<function, ${wt(prm.t)}>`); declare(prm.name, { t: prm.t, k: 'ptr', w: `(*${w})`, p: w }); }
      else if (changed.has(prm.name)) { params.push(`gl_p_${prm.name}: ${wt(prm.t)}`); first.push(`var ${w} = gl_p_${prm.name};`); declare(prm.name, { t: prm.t, k: 'local', w }); }
      else { params.push(`${w}: ${wt(prm.t)}`); declare(prm.name, { t: prm.t, k: 'param', w }); }
    }
    const body = d.body.body.flatMap(M), last = d.body.body[d.body.body.length - 1];
    if (f.ret !== 'void' && (!last || last.k !== 'return')) body.push(`return ${wt(f.ret)}();`);
    lines.push(`fn ${f.w}(${params.join(', ')})${f.ret === 'void' ? '' : ` -> ${wt(f.ret)}`} {`, ...first.map(indent), ...body.map(indent), '}');
    scopes = [];
  }
  if (!fns.has('main')) fail(`the ${kind} shader has no main()`);
  return { kind, uniforms, samplers, ins, outs, uses, late, body: [...helpers.values(), ...lines].join('\n') };
}

// ── a program: both stages, and what joins them ──────────────────────────────
const LAYOUT = { float: [4, 4], int: [4, 4], uint: [4, 4], bool: [4, 4], vec2: [8, 8], vec3: [16, 12], vec4: [16, 16], ivec2: [8, 8], ivec3: [16, 12], ivec4: [16, 16], uvec2: [8, 8], uvec3: [16, 12], uvec4: [16, 16], mat2: [8, 16], mat3: [16, 48], mat4: [16, 64] };
const CORNERS = 'const gl_corners = array<vec2f, 6>(vec2f(-0.5, -0.5), vec2f(0.5, -0.5), vec2f(0.5, 0.5), vec2f(-0.5, -0.5), vec2f(0.5, 0.5), vec2f(-0.5, 0.5));';

/**
 * GLSL ES 3.00 → WGSL. Give a vertex shader and a fragment shader as a material has them
 * (no #version line needed), and `defines` as { NAME: value }.
 *   points: true    the geometry is points and the shader sets gl_PointSize: each is drawn as a square
 *   feedback: { out: 'attribute' }   no fragment shader: the vertex shader becomes a compute shader
 *                                    that reads its attributes from buffers and writes its outputs to buffers
 *   sizes: { attribute: numbers per vertex }   with feedback: how the buffers are laid out
 *   lookup: { functionName: 'attribute' }      with feedback: a function the shader calls with a number to read that attribute of any element
 *   lines: true     for tools: the first line of WGSL made from a statement ends in `//@` and the line of the GLSL it was written on
 * → { vertex, fragment, compute, uniforms: [{ name, type, length, offset }], uniformBytes,
 *     samplers: [{ name, type, binding }], attributes: [{ name, type, location, columns }], pointSize, inputs, outputs }
 * The uniform block is group 0, binding 0; its first member, gl_v, belongs to the renderer:
 * (1 on the screen / −1 into a texture, twice that into a target whose depth is reversed and already 0 … 1;
 * the height of what is drawn into, 2 / width, 2 / height).
 * A sampler named in `samplers` is a texture at `binding` and a sampler at `binding + 1`.
 */
export function translate({ vertex, fragment = null, defines = {}, feedback = null, points = false, sizes = {}, lookup = null, lines = false }) {
  marks = lines;
  const vs = stage('vertex', vertex, defines, feedback ? lookup : null), fs = fragment && !feedback ? stage('fragment', fragment, defines) : null;
  const stages = fs ? [vs, fs] : [vs];
  doing = '';                                            // from here on the two are joined: what goes wrong belongs to neither alone
  const uniforms = [], samplers = [], known = new Map();
  for (const st of stages) {
    for (const u of st.uniforms) {
      const o = known.get(u.name);
      if (o) { if (o.type !== u.type || o.length !== u.length) fail(`'${u.name}' is one type in the vertex shader and another in the fragment shader`); continue; }
      known.set(u.name, u); uniforms.push({ ...u });
    }
    for (const s of st.samplers) { let o = samplers.find((x) => x.name === s.name); if (!o) samplers.push(o = { name: s.name, type: s.type, binding: 1 + samplers.length * 2 }); o[st.kind] = true; }
  }
  let offset = 16;
  const fields = ['  gl_v: vec4f,'];
  for (const u of uniforms) {
    const [align, size] = LAYOUT[u.type], b = baseOf(u.type);
    if (u.length) {
      const stride = Math.max(16, Math.ceil(size / 16) * 16), type = SCALAR.has(u.type) || VEC[u.type]?.[1] === 2 ? (b === 'int' ? 'vec4i' : b === 'uint' ? 'vec4u' : 'vec4f') : W[u.type];
      offset = Math.ceil(offset / 16) * 16; u.offset = offset; u.stride = stride; offset += stride * u.length;
      fields.push(`  ${safe(u.name)}: array<${type}, ${u.length}>,`);
    } else {
      offset = Math.ceil(offset / align) * align; u.offset = offset; offset += size;
      fields.push(`  ${safe(u.name)}: ${u.type === 'bool' ? 'u32' : W[u.type]},`);
    }
  }
  const uniformBytes = Math.ceil(offset / 16) * 16;
  const head = (st, group = 0) => [
    `struct gl_U {\n${fields.join('\n')}\n}`,
    `@group(${group}) @binding(0) var<uniform> gl_u: gl_U;`,
    ...samplers.filter((s) => s[st.kind]).flatMap((s) => [`@group(${group}) @binding(${s.binding}) var ${safe(s.name)}: ${TEXTURE[s.type]};`, `@group(${group}) @binding(${s.binding + 1}) var gl_s_${s.name}: ${s.type === 'sampler2DShadow' ? 'sampler_comparison' : 'sampler'};`]),
  ].join('\n');
  const result = { vertex: null, fragment: null, compute: null, uniforms, uniformBytes, samplers, attributes: [], pointSize: !!vs.uses.gl_PointSize };
  const vsGlobals = 'var<private> gl_Position: vec4f;\nvar<private> gl_PointSize: f32 = 1.0;\nvar<private> gl_VertexID: i32;\nvar<private> gl_InstanceID: i32;';

  if (feedback) {                                        // a vertex shader that keeps what it writes: a compute shader, one invocation a vertex
    const names = Object.keys(feedback), decl = [], read = [], write = [];
    result.inputs = vs.ins.map((a, i) => {
      const n = sizeOf(a.t), s = sizes[a.name] || n, v = [];
      if (MAT[a.t]) fail(`'${a.name}': a matrix cannot be read from a buffer by a shader that keeps what it writes`);
      for (let c = 0; c < n; c++) v.push(c < s ? `gl_in${i}[gl_i * ${s}u + ${c}u]` : c === 3 ? '1.0' : '0.0');
      decl.push(`@group(1) @binding(${i}) var<storage, read> gl_in${i}: array<f32>;`);
      if (lookup && Object.values(lookup).includes(a.name)) decl.push(`fn gl_at${i}(gl_i: u32) -> ${W[a.t]} { return ${n === 1 ? v[0] : `${W[a.t]}(${v.join(', ')})`}; }`);      // any element, by its number
      read.push(`${safe(a.name)} = ${n === 1 ? v[0] : `${W[a.t]}(${v.join(', ')})`};`);
      return { name: a.name, size: s, binding: i };
    });
    result.outputs = names.map((name, j) => {
      const o = vs.outs.find((x) => x.name === name) || fail(`'${name}' is to be kept, but the vertex shader does not write it`), n = sizeOf(o.t), b = vs.ins.length + j;
      decl.push(`@group(1) @binding(${b}) var<storage, read_write> gl_out${j}: array<f32>;`);
      for (let c = 0; c < n; c++) write.push(`gl_out${j}[gl_i * ${n}u + ${c}u] = ${safe(name)}${n === 1 ? '' : '.' + 'xyzw'[c]};`);
      return { name, attribute: feedback[name], size: n, binding: b };
    });
    result.compute = [head(vs), ...decl, vsGlobals, vs.body,
      '@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) gl_id: vec3u) {',
      '  let gl_i = gl_id.x;', '  if (gl_i >= u32(gl_u.gl_v.x)) { return; }',
      ...read.map((l) => '  ' + l), '  gl_VertexID = i32(gl_i);', ...vs.late.map((l) => '  ' + l), '  gl_main();', ...write.map((l) => '  ' + l), '}'].join('\n');
    return result;
  }

  // the vertex shader: attributes in, the position and what is passed on out
  const args = [], copy = [];
  let loc = 0;
  for (const a of vs.ins) {
    const cols = MAT[a.t] || 1;
    result.attributes.push({ name: a.name, type: a.t, location: loc, columns: cols, size: cols > 1 ? cols * cols : sizeOf(a.t) });
    if (cols > 1) { const names = []; for (let c = 0; c < cols; c++) { args.push(`@location(${loc + c}) gl_a${loc + c}: vec${cols}f`); names.push(`gl_a${loc + c}`); } copy.push(`${safe(a.name)} = ${W[a.t]}(${names.join(', ')});`); }
    else { if (baseOf(a.t) !== 'float') fail(`'${a.name}': attributes are numbers with a fraction (float, vec2, vec3, vec4, mat4)`); args.push(`@location(${loc}) gl_a${loc}: ${W[a.t]}`); copy.push(`${safe(a.name)} = gl_a${loc};`); }
    loc += cols;
  }
  const varyings = vs.outs.map((o, i) => { if (MAT[o.t] || arrayOf(o.t)) fail(`'${o.name}': a matrix or an array cannot pass from the vertex shader to the fragment shader`); return { ...o, loc: i }; });
  const passed = (v) => `@location(${v.loc})${v.flat ? ' @interpolate(flat)' : ''} ${safe(v.name)}: ${W[v.t]}`;
  const spot = varyings.length;                          // where a point's own coordinate travels
  result.vertex = [head(vs), vsGlobals, points ? CORNERS : '', vs.body,
    `struct gl_V {\n  @builtin(position) gl_pos: vec4f,\n${varyings.map((v) => `  ${passed(v)},\n`).join('')}${points ? `  @location(${spot}) gl_pc: vec2f,\n` : ''}}`,
    `@vertex fn main(${[...args, '@builtin(vertex_index) gl_vi: u32', '@builtin(instance_index) gl_ii: u32'].join(', ')}) -> gl_V {`,
    ...copy.map((l) => '  ' + l),
    points ? '  gl_VertexID = i32(gl_ii);' : '  gl_VertexID = i32(gl_vi);\n  gl_InstanceID = i32(gl_ii);',
    ...vs.late.map((l) => '  ' + l),
    '  gl_main();',
    '  var gl_o: gl_V;',
    points ? '  let gl_c = gl_corners[gl_vi];\n  gl_Position = vec4f(gl_Position.xy + gl_c * gl_PointSize * gl_u.gl_v.zw * gl_Position.w, gl_Position.zw);\n  gl_o.gl_pc = vec2f(gl_c.x + 0.5, 0.5 - gl_c.y);' : '',
    '  gl_o.gl_pos = vec4f(gl_Position.x, gl_Position.y * sign(gl_u.gl_v.x), select((gl_Position.z + gl_Position.w) * 0.5, gl_Position.z, abs(gl_u.gl_v.x) > 1.5), gl_Position.w);',
    ...varyings.map((v) => `  gl_o.${safe(v.name)} = ${safe(v.name)};`),
    '  return gl_o;', '}'].filter(Boolean).join('\n');
  if (!fs) return result;

  // the fragment shader: what was passed on in, a colour out
  const taken = fs.ins.map((i) => varyings.find((v) => v.name === i.name) || fail(`the fragment shader reads '${i.name}', which the vertex shader does not write`));
  const colours = fs.outs.map((o, i) => ({ ...o, loc: o.location ?? i }));
  const depth = !!fs.uses.gl_FragDepth, returns = colours.length || depth;
  result.fragment = ['diagnostic(off, derivative_uniformity);', head(fs),
    'var<private> gl_FragCoord: vec4f;\nvar<private> gl_FrontFacing: bool;\nvar<private> gl_PointCoord: vec2f;\nvar<private> gl_FragDepth: f32;', fs.body,
    `struct gl_F {\n  @builtin(position) gl_fc: vec4f,\n  @builtin(front_facing) gl_ff: bool,\n${taken.map((v) => `  ${passed(v)},\n`).join('')}${points ? `  @location(${spot}) gl_pc: vec2f,\n` : ''}}`,
    returns ? `struct gl_O {\n${colours.map((o) => `  @location(${o.loc}) ${safe(o.name)}: ${W[o.t]},\n`).join('')}${depth ? '  @builtin(frag_depth) gl_fd: f32,\n' : ''}}` : '',
    `@fragment fn main(gl_i: gl_F)${returns ? ' -> gl_O' : ''} {`,
    '  gl_FragCoord = vec4f(gl_i.gl_fc.x, select(gl_i.gl_fc.y, gl_u.gl_v.y - gl_i.gl_fc.y, gl_u.gl_v.x > 0.0), gl_i.gl_fc.z, gl_i.gl_fc.w);',
    '  gl_FrontFacing = gl_i.gl_ff;',
    `  gl_PointCoord = ${points ? 'gl_i.gl_pc' : 'vec2f(0.5)'};`,
    depth ? '  gl_FragDepth = gl_i.gl_fc.z;' : '',
    ...taken.map((v) => `  ${safe(v.name)} = gl_i.${safe(v.name)};`),
    ...fs.late.map((l) => '  ' + l),
    '  gl_main();',
    returns ? `  return gl_O(${[...colours.map((o) => safe(o.name)), ...(depth ? ['gl_FragDepth'] : [])].join(', ')});` : '',
    '}'].filter(Boolean).join('\n');
  result.outputs = colours.map((o) => ({ name: o.name, type: o.t, location: o.loc }));
  return result;
}
