// @clarity-js/gl — light from the surroundings: an environment that lit surfaces mirror and are lit by.
//
//   <Scene>
//     <Environment sky={ { top: "#3d6fd8", horizon: "#dfeaff", ground: "#3b352c", sun: [4, 6, 3] } } background />
//     <Mesh geometry="sphere" metalness={ 1 } roughness={ 0.15 } />          // it mirrors the sky
//   </Scene>
//
//   <Environment src="/studio.hdr" intensity={ 1.2 } rotation={ 0.6 } />      // a panorama: .hdr, or a .jpg / .png
//
// An environment is a picture of everything around the scene. From it two things are made, once:
// a set of copies that grow blurrier (a rough surface mirrors a blurred world; a smooth one, a
// sharp one), and nine numbers that say how much light arrives from each side (for matte
// surfaces). Every lit material of the scene then uses both, on top of the scene's own lights:
// standard, textured, the materials of loaded models. A scene with no <Environment> does not
// carry any of this.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, Texture, material } from './gl.js';
import { linear } from './lit.js';
import { GLSL } from './fx.js';
import { node3d, bind, read } from './components.js';

const PI = Math.PI;
const DECL = /* glsl */`
uniform sampler2D tEnv;          // the surroundings, as rows that grow blurrier downwards
uniform vec3 uEnvSH[9];          // how much light arrives from each side
uniform vec4 uEnv;               // strength · levels · turn about y · rows in a level
#ifdef ENV_LIVE
// surroundings made again on the GPU while the scene runs (a live reflection probe): the nine numbers never leave the
// GPU, they are kept in the picture itself, in a band of its own under the blurriest rows
#define ENV_BANDS (uEnv.y + 1.0)
vec3 envSH(int k) { return textureLod(tEnv, vec2((float(k) + 0.5) / float(textureSize(tEnv, 0).x), (uEnv.y + 0.5) / ENV_BANDS), 0.0).rgb; }
#else
#define ENV_BANDS uEnv.y
vec3 envSH(int k) { return uEnvSH[k]; }
#endif
vec3 envTurn(vec3 d) { float c = cos(uEnv.z), s = sin(uEnv.z); return vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z); }
vec3 envLevel(vec3 d, float level) {
  vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, acos(clamp(d.y, -1.0, 1.0)) * 0.31830989);
  uv.y = (level + clamp(uv.y, 0.5 / uEnv.w, 1.0 - 0.5 / uEnv.w)) / ENV_BANDS;
  return texture(tEnv, uv).rgb;
}
vec3 envMirror(vec3 d, float rough) {
  float l = clamp(rough, 0.0, 1.0) * (uEnv.y - 1.0), l0 = floor(l);
  d = envTurn(d);
  return mix(envLevel(d, l0), envLevel(d, min(l0 + 1.0, uEnv.y - 1.0)), l - l0);
}
vec3 envArriving(vec3 n) {
  n = envTurn(n);
  return max(envSH(0) + envSH(1) * n.y + envSH(2) * n.z + envSH(3) * n.x + envSH(4) * n.x * n.y + envSH(5) * n.y * n.z
           + envSH(6) * (3.0 * n.z * n.z - 1.0) + envSH(7) * n.x * n.z + envSH(8) * (n.x * n.x - n.y * n.y), 0.0);
}
vec3 envLight(vec3 matte, vec3 f0, vec3 N, vec3 V, float rough) {
  // how much of the mirrored light a surface returns at this angle and roughness (a fit, in place of a lookup picture)
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(r.x * r.x, exp2(-9.28 * max(dot(N, V), 0.0))) * r.x + r.y;
  vec2 ab = vec2(-1.04, 1.04) * a + r.zw;
  return (matte * envArriving(N) * 0.31830989 + envMirror(reflect(-V, N), rough) * (f0 * ab.x + ab.y)) * uEnv.x;
}
`;
const USE = /* glsl */`c += envLight(matte, f0, N, V, roughness);`;

const toHalf = /* @__PURE__ */ (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return (v) => { f[0] = v; const x = u[0], s = (x >> 16) & 0x8000, e = ((x >> 23) & 255) - 112, m = x & 0x7fffff; return e <= 0 ? s : e >= 31 ? s | 0x7bff : s | (e << 10) | (m >> 13); }; })();
const dirOf = (x, y, W, H, out) => { const t = ((y + 0.5) / H) * PI, p = ((x + 0.5) / W - 0.5) * 2 * PI, st = Math.sin(t); out[0] = st * Math.cos(p); out[1] = Math.cos(t); out[2] = st * Math.sin(p); return out; };

/**
 * Make an environment from a function: `fn(x, y, z)` gives the light (linear red, green, blue;
 * it may be brighter than 1) coming from that direction. size: how wide the picture kept of it is
 * (its height is half); levels: how many copies, from sharp to fully blurred.
 * → { texture, sh, levels, rows, width, at(x, y, z, level), arriving(x, y, z) }
 */
export function createEnvironment(fn, { size = 128, levels = 6, samples = 40, clamp = 60 } = {}) {
  const W = size, H = size >> 1, base = new Float32Array(W * H * 3), d = [0, 0, 0];
  const sh = new Float32Array(27), basis = new Float64Array(9);
  let solid = 0;
  for (let y = 0; y < H; y++) {
    const dw = Math.sin(((y + 0.5) / H) * PI) * (PI / H) * (2 * PI / W);
    for (let x = 0; x < W; x++) {
      // a cell keeps the mean of what is in it (16 looks), so a small bright sun is neither missed nor counted too large
      const i = (y * W + x) * 3;
      for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
        dirOf(x + (sx - 1.5) / 4, y + (sy - 1.5) / 4, W, H, d);
        const c = fn(d[0], d[1], d[2]);
        base[i] += Math.min(c[0], clamp) / 16; base[i + 1] += Math.min(c[1], clamp) / 16; base[i + 2] += Math.min(c[2], clamp) / 16;
      }
      dirOf(x, y, W, H, d);
      basis[0] = 0.282095; basis[1] = 0.488603 * d[1]; basis[2] = 0.488603 * d[2]; basis[3] = 0.488603 * d[0];
      basis[4] = 1.092548 * d[0] * d[1]; basis[5] = 1.092548 * d[1] * d[2]; basis[6] = 0.315392 * (3 * d[2] * d[2] - 1); basis[7] = 1.092548 * d[0] * d[2]; basis[8] = 0.546274 * (d[0] * d[0] - d[1] * d[1]);
      for (let k = 0; k < 9; k++) for (let ch = 0; ch < 3; ch++) sh[k * 3 + ch] += base[i + ch] * basis[k] * dw;
      solid += dw;
    }
  }
  // light arriving on a surface: each band of the nine is weakened by how a matte surface gathers light, and the constants of the basis are folded in
  const gather = [PI, 2 * PI / 3, 2 * PI / 3, 2 * PI / 3, PI / 4, PI / 4, PI / 4, PI / 4, PI / 4], shape = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274];
  for (let k = 0; k < 9; k++) for (let ch = 0; ch < 3; ch++) sh[k * 3 + ch] *= gather[k] * shape[k] * (4 * PI / solid);

  const look = (src, dx, dy, dz, out) => {                 // the picture's value in a direction (nearest cell)
    const u = Math.atan2(dz, dx) / (2 * PI) + 0.5, v = Math.acos(Math.max(-1, Math.min(1, dy))) / PI;
    const i = (Math.min(H - 1, Math.floor(v * H)) * W + (((Math.floor(u * W) % W) + W) % W)) * 3;
    out[0] = src[i]; out[1] = src[i + 1]; out[2] = src[i + 2];
  };
  const rows = [base], n = [0, 0, 0], t = [0, 0, 0], b = [0, 0, 0], got = [0, 0, 0], set = new Float64Array(samples * 3);
  for (let l = 1; l < levels; l++) {
    const rough = l / (levels - 1), a = rough * rough, a2 = a * a, src = rows[l - 1];
    // a blurred copy has little detail left: it is worked out on fewer cells and spread back over the full row
    const step = l >= 4 && W >= 64 ? 4 : l >= 2 && W >= 32 ? 2 : 1, w = W / step, h = H / step, small = new Float32Array(w * h * 3);
    for (let i = 0; i < samples; i++) {                    // where a surface this rough looks, around its mirror direction: the same set for every cell
      let bits = i; bits = ((bits << 16) | (bits >>> 16)) >>> 0; bits = (((bits & 0x55555555) << 1) | ((bits & 0xaaaaaaaa) >>> 1)) >>> 0; bits = (((bits & 0x33333333) << 2) | ((bits & 0xcccccccc) >>> 2)) >>> 0; bits = (((bits & 0x0f0f0f0f) << 4) | ((bits & 0xf0f0f0f0) >>> 4)) >>> 0; bits = (((bits & 0x00ff00ff) << 8) | ((bits & 0xff00ff00) >>> 8)) >>> 0;
      const u2 = bits * 2.3283064365386963e-10, phi = 2 * PI * (i + 0.5) / samples, ct = Math.sqrt((1 - u2) / (1 + (a2 - 1) * u2)), st = Math.sqrt(1 - ct * ct);
      set[i * 3] = Math.cos(phi) * st; set[i * 3 + 1] = Math.sin(phi) * st; set[i * 3 + 2] = ct;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      dirOf(x, y, w, h, n);
      const flat = Math.abs(n[1]) < 0.999;                 // a frame around the direction
      t[0] = flat ? n[2] : 0; t[1] = flat ? 0 : -n[2]; t[2] = flat ? -n[0] : n[1];
      const tl = Math.hypot(t[0], t[1], t[2]); t[0] /= tl; t[1] /= tl; t[2] /= tl;
      b[0] = n[1] * t[2] - n[2] * t[1]; b[1] = n[2] * t[0] - n[0] * t[2]; b[2] = n[0] * t[1] - n[1] * t[0];
      let r = 0, g = 0, bl = 0, wsum = 0;
      for (let i = 0; i < samples; i++) {
        const cp = set[i * 3], sp = set[i * 3 + 1], ct = set[i * 3 + 2];
        const hx = t[0] * cp + b[0] * sp + n[0] * ct, hy = t[1] * cp + b[1] * sp + n[1] * ct, hz = t[2] * cp + b[2] * sp + n[2] * ct;
        const nh = n[0] * hx + n[1] * hy + n[2] * hz, lx = 2 * nh * hx - n[0], ly = 2 * nh * hy - n[1], lz = 2 * nh * hz - n[2], nl = n[0] * lx + n[1] * ly + n[2] * lz;
        if (nl <= 0) continue;
        look(src, lx, ly, lz, got);
        r += got[0] * nl; g += got[1] * nl; bl += got[2] * nl; wsum += nl;
      }
      const o = (y * w + x) * 3;
      small[o] = r / wsum; small[o + 1] = g / wsum; small[o + 2] = bl / wsum;
    }
    if (step === 1) { rows.push(small); continue; }
    const out = new Float32Array(W * H * 3);
    for (let y = 0; y < H; y++) {
      const fy = Math.max(0, Math.min(h - 1, (y + 0.5) / step - 0.5)), y0 = Math.floor(fy), y1 = Math.min(h - 1, y0 + 1), ky = fy - y0;
      for (let x = 0; x < W; x++) {
        const fx = (x + 0.5) / step - 0.5, xf = Math.floor(fx), kx = fx - xf, x0 = (xf + w) % w, x1 = (xf + 1) % w, o = (y * W + x) * 3;
        for (let c = 0; c < 3; c++) out[o + c] = (small[(y0 * w + x0) * 3 + c] * (1 - kx) + small[(y0 * w + x1) * 3 + c] * kx) * (1 - ky) + (small[(y1 * w + x0) * 3 + c] * (1 - kx) + small[(y1 * w + x1) * 3 + c] * kx) * ky;
      }
    }
    rows.push(out);
  }
  const data = new Uint16Array(W * H * levels * 4);
  for (let l = 0; l < levels; l++) for (let i = 0; i < W * H; i++) { const o = (l * W * H + i) * 4; data[o] = toHalf(rows[l][i * 3]); data[o + 1] = toHalf(rows[l][i * 3 + 1]); data[o + 2] = toHalf(rows[l][i * 3 + 2]); data[o + 3] = 15360; }
  return {
    texture: new Texture({ width: W, height: H * levels, data, format: 'rgba16f', filter: 'linear', wrap: 'repeat' }),
    sh, levels, rows: H, width: W,
    /** The light from a direction as the environment keeps it, at a level of blur (0: sharp). */
    at(x, y, z, level = 0) { const out = [0, 0, 0]; look(rows[Math.max(0, Math.min(levels - 1, level))], x, y, z, out); return out; },
    /** The light arriving on a matte surface that faces (x, y, z). */
    arriving(x, y, z) { const s = sh, q = [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y], out = [0, 0, 0]; for (let k = 0; k < 9; k++) for (let c = 0; c < 3; c++) out[c] += s[k * 3 + c] * q[k]; return out.map((v) => Math.max(0, v)); },
    dispose() { this.texture.dispose(); },
  };
}

/**
 * A sky made here, with no file: a colour overhead, one at the horizon, one for the ground, and a sun.
 * sun: where it is (a direction, or a point it shines from); sunSize: its radius in degrees.
 * → what createEnvironment() takes: a function of a direction.
 */
export function sky({ top = '#3d6fd8', horizon = '#dfeaff', ground = '#3b352c', sun = null, sunColor = '#fff4dc', sunStrength = 20, sunSize = 3, strength = 1 } = {}) {
  const T = linear(top), Hc = linear(horizon), G = linear(ground), S = linear(sunColor);
  const sl = sun ? Math.hypot(sun[0], sun[1], sun[2]) || 1 : 1, sd = sun ? [sun[0] / sl, sun[1] / sl, sun[2] / sl] : null, cosR = Math.cos((sunSize * PI) / 180);
  return (x, y, z) => {
    const k = y >= 0 ? 1 - Math.pow(1 - y, 3) : 0, lowK = y < 0 ? Math.min(1, -y * 6) : 0, out = [0, 0, 0];
    for (let c = 0; c < 3; c++) out[c] = (y >= 0 ? Hc[c] + (T[c] - Hc[c]) * k : Hc[c] + (G[c] - Hc[c]) * lowK) * strength;
    if (sd) { const d = x * sd[0] + y * sd[1] + z * sd[2]; if (d > cosR) { const e = Math.min(1, (d - cosR) / (1 - cosR) * 4); for (let c = 0; c < 3; c++) out[c] += S[c] * sunStrength * e; } }
    return out;
  };
}

/** A Radiance .hdr file → { width, height, data: Float32Array of linear red, green, blue }. */
export function parseHDR(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let p = 0, line = '', width = 0, height = 0, ok = false;
  const next = () => { let s = ''; while (p < b.length && b[p] !== 10) s += String.fromCharCode(b[p++]); p++; return s; };
  line = next();
  if (!/^#\?(RADIANCE|RGBE)/.test(line)) throw new Error('[clarity-gl] not a Radiance .hdr file');
  for (;;) { line = next(); if (/^FORMAT=32-bit_rle_rgbe/.test(line)) ok = true; if (line === '' || p >= b.length) break; }
  const m = /^-Y (\d+) \+X (\d+)$/.exec(next());
  if (!ok || !m) throw new Error('[clarity-gl] this .hdr file is not laid out as -Y +X in 32-bit RGBE');
  height = +m[1]; width = +m[2];
  const data = new Float32Array(width * height * 3), row = new Uint8Array(width * 4);
  for (let y = 0; y < height; y++) {
    if (width >= 8 && width < 32768 && b[p] === 2 && b[p + 1] === 2 && ((b[p + 2] << 8) | b[p + 3]) === width) {
      p += 4;                                           // each of the four channels of the row, packed in runs
      for (let ch = 0; ch < 4; ch++) for (let x = 0; x < width;) {
        let n = b[p++];
        if (n > 128) { n -= 128; const v = b[p++]; while (n--) row[(x++) * 4 + ch] = v; } else while (n--) row[(x++) * 4 + ch] = b[p++];
      }
    } else { row.set(b.subarray(p, p + width * 4)); p += width * 4; }
    for (let x = 0; x < width; x++) { const e = row[x * 4 + 3], f = e ? Math.pow(2, e - 136) : 0, o = (y * width + x) * 3; data[o] = row[x * 4] * f; data[o + 1] = row[x * 4 + 1] * f; data[o + 2] = row[x * 4 + 2] * f; }
  }
  return { width, height, data };
}
/** A panorama (width twice its height: the whole sphere) as a function of a direction, for createEnvironment(). */
export function panorama({ width, height, data }, strength = 1) {
  return (x, y, z) => {
    const u = Math.atan2(z, x) / (2 * PI) + 0.5, v = Math.acos(Math.max(-1, Math.min(1, y))) / PI;
    const i = (Math.min(height - 1, Math.floor(v * height)) * width + (((Math.floor(u * width) % width) + width) % width)) * 3;
    return [data[i] * strength, data[i + 1] * strength, data[i + 2] * strength];
  };
}
// a picture far larger than what is kept of it: mean its cells together first, so nothing bright falls between two looks
function shrunk(pic, most) {
  const f = Math.floor(pic.width / most);
  if (f < 2) return pic;
  const w = Math.floor(pic.width / f), h = Math.floor(pic.height / f), data = new Float32Array(w * h * 3), k = 1 / (f * f);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    let sum = 0;
    for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) sum += pic.data[((y * f + j) * pic.width + x * f + i) * 3 + c];
    data[(y * w + x) * 3 + c] = sum * k;
  }
  return { width: w, height: h, data };
}
/**
 * Fetch a panorama and make an environment of it: a .hdr file, or any picture the browser reads
 * (.jpg, .png, .webp: taken as colours written for a screen). strength scales its light.
 * Which of the two it is, is read from the file itself, so the link may be a blob: or a data: one.
 */
export async function loadEnvironment(url, { strength = 1, ...options } = {}) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`[clarity-gl] ${url}: ${res.status}`);
  const buf = await res.arrayBuffer(), head = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
  // told apart by what the file says of itself ("#?"), not by its name: a link need not end in .hdr
  if (head[0] === 35 && head[1] === 63) return createEnvironment(panorama(shrunk(parseHDR(buf), (options.size ?? 128) * 4), strength), options);
  const img = await createImageBitmap(new Blob([buf]));
  const w = Math.min(img.width, 1024), h = w >> 1, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h); img.close?.();
  const px = g.getImageData(0, 0, w, h).data, data = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) { const v = px[i * 4 + k] / 255; data[i * 3 + k] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  return createEnvironment(panorama({ width: w, height: h, data }, strength), options);
}

/**
 * Light a set of lights' materials by an environment (null: take it away again). <Environment> does this.
 * intensity: how strong; rotation: turn it about y, in radians. Materials made before and after are covered.
 */
export function useEnvironment(lights, env, { intensity = 1, rotation = 0 } = {}) {
  const u = lights.uniforms;
  u.tEnv ??= { value: null }; u.uEnvSH ??= { value: new Float32Array(27) }; u.uEnv ??= { value: [0, 1, 0, 1] };
  if (!env) { u.uEnv.value = [0, u.uEnv.value[1], 0, u.uEnv.value[3]]; return lights; }
  u.tEnv.value = env.texture; if (env.sh) u.uEnvSH.value = env.sh; u.uEnv.value = [Number(intensity), env.levels, Number(rotation), env.rows];
  // surroundings that are made on the GPU keep their nine numbers in the picture: the shaders are told to look there
  const live = !!env.live;
  if (!!lights._envLive !== live) {
    lights._envLive = live;
    for (const ref of lights._lit) { const m = ref.deref(); if (m && m._env) { m._envLive = live; const d = { ...(m.defines || {}) }; if (live) d.ENV_LIVE = 1; else delete d.ENV_LIVE; m.defines = d; m._key = null; } }
  }
  if (!lights._envOn) {
    // every lit material: the ones there are, and the ones still to be made
    const add = (m) => {
      if (m._env || !m.fragment.includes('/*env-use*/')) return;
      m._env = true; m.fragment = m.fragment.replace('/*env-decl*/', DECL).replace('/*env-use*/', USE); m._key = null;
      m.defines = { ...(m.defines || {}), ENV: 1 };       // a shader that adds to this one (a coat, surfaces.js) can ask whether the surroundings are there
      if (lights._envLive) { m._envLive = true; m.defines.ENV_LIVE = 1; }
      m.uniforms.tEnv = u.tEnv; m.uniforms.uEnvSH = u.uEnvSH; m.uniforms.uEnv = u.uEnv;
    };
    // what a new material is told may already be something (an area light's lines, arealight.js): this is told as well
    const before = lights._env;
    lights._envOn = true; lights._env = before ? (m) => { before(m); add(m); } : add;
    for (const ref of lights._lit) { const m = ref.deref(); if (m) add(m); }
  }
  return lights;
}

const SKY_V = /* glsl */`
in vec3 position;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vDir;
void main() {
  vec4 far = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
  vDir = transpose(mat3(viewMatrix)) * (far.xyz / far.w);
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;
const SKY_F = /* @__PURE__ */ (() => /* glsl */`
in vec3 vDir; out vec4 o;
uniform float uScreen; uniform float uBlur;
${DECL}
${GLSL.acesHill}
${GLSL.srgb}
void main() {
  vec3 c = envMirror(normalize(vDir), uBlur) * uEnv.x;
  o = vec4(uScreen > 0.5 ? toSRGB(acesHill(c)) : c, 1.0);
}`)();

/**
 * <Environment sky={ { top, horizon, ground, sun } } background />        a sky made here
 * <Environment src="/studio.hdr" intensity={ 1.2 } rotation={ 0.6 } />    a panorama from a file
 * <Environment map={ env } />                                             one you made with createEnvironment()
 *
 * intensity and rotation may be state. background: also show it behind everything, blurred by `blur` (0 … 1).
 * size, levels: how much of it is kept (128, 6). onLoad={ (env) => … } when a file has arrived.
 */
export function Environment(props = {}) {
  return _component(() => {
    const holder = new Node();
    const el = node3d('environment', holder, { name: props.name, visible: props.visible, ref: props.ref });      // rotation here turns the surroundings, not a node
    let ctx = null, env = read(props.map) || null, mine = false, back = null, gone = false;
    const options = () => ({ size: read(props.size) ?? 128, levels: read(props.levels) ?? 6 });
    const apply = () => { if (ctx) { useEnvironment(ctx.lights, env, { intensity: read(props.intensity) ?? 1, rotation: read(props.rotation) ?? 0 }); if (back) back.visible = !!env; ctx.invalidate('the surroundings'); } };
    const take = (next, own) => { if (mine) env?.dispose(); env = next; mine = own; apply(); if (next) (typeof props.onLoad === 'function' ? props.onLoad : null)?.(next); };
    if (!env && props.sky !== undefined) bind(el, props.sky, (s) => take(createEnvironment(sky(s === true ? {} : s || {}), options()), true));
    else if (!env && props.src !== undefined) bind(el, props.src, (url) => { if (url) loadEnvironment(url, options()).then((e) => { if (gone) e.dispose(); else take(e, true); }, (e) => console.error(e?.message ?? e)); });
    else if (props.map !== undefined) bind(el, props.map, (m) => take(m || null, false));
    bind(el, props.intensity, apply); bind(el, props.rotation, apply);
    el.__glonAttach = (c) => {
      ctx = c;
      if (read(props.background) && !back) {
        const u = { ...c.lights.uniforms, uBlur: { value: 0 } };
        u.tEnv ??= (c.lights.uniforms.tEnv ??= { value: null }); u.uEnvSH ??= (c.lights.uniforms.uEnvSH ??= { value: new Float32Array(27) }); u.uEnv ??= (c.lights.uniforms.uEnv ??= { value: [0, 1, 0, 1] });
        back = new Node(new Geometry({ attributes: { position: { data: new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]) } } }), material({ vertex: SKY_V, fragment: SKY_F, uniforms: u, depthWrite: false, cull: 'none' }));
        back.order = 1e6; back.pickable = false; back.name = 'sky';            // after everything solid: only where nothing was drawn
        bind(el, props.blur, (v) => { u.uBlur.value = Number(v ?? 0); });
        holder.add(back);
      }
      apply();
    };
    onDispose(() => { gone = true; if (ctx) useEnvironment(ctx.lights, null); if (mine) env?.dispose(); back?.geometry.dispose(); });
    return el;
  }, 'Environment');
}
