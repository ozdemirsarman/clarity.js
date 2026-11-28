// serpentine/world.js — the nest: a shallow bowl of dark soil, dry leaves, twigs and a few
// pebbles. They share the snakes' light (./light.js): a warm key light with soft shadows, a
// cool rim light, and the studio whose soft boxes every glossy scale mirrors.

import { Geometry, Node, Texture, material, cylinder, sphere, rotateZ, normals, mat4, quat, linear } from '@clarity-js/gl';
import { SKIN } from './light.js';
import { floorY, rng } from './sim.js';

/** A picture drawn on a canvas → a texture of colours as written. */
function canvasTex(size, draw, { repeat = false } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, size);
  const px = g.getImageData(0, 0, size, size).data;
  return new Texture({ width: size, height: size, data: new Uint8Array(px.buffer, px.byteOffset, px.byteLength), format: 'srgb8', wrap: repeat ? 'repeat' : 'clamp', mipmap: true });
}

function soilTexture(rand) {
  return canvasTex(512, (g, n) => {
    g.fillStyle = '#16110d'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 7000; i++) {
      const x = rand() * n, y = rand() * n, r = 0.8 + rand() * 3.2;
      const l = 8 + rand() * 16;
      g.fillStyle = `hsl(${18 + rand() * 16}, ${18 + rand() * 20}%, ${l}%)`;
      g.globalAlpha = 0.3 + rand() * 0.5;
      g.beginPath(); g.ellipse(x, y, r, r * (0.4 + rand() * 0.6), rand() * 3.14, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  }, { repeat: true });
}

function leafTexture() {
  const speck = rng(11);
  return canvasTex(256, (g, n) => {
    g.clearRect(0, 0, n, n);
    const grd = g.createLinearGradient(0, 0, n, 0);
    grd.addColorStop(0, '#d7c4a0'); grd.addColorStop(1, '#f2e6cc');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(8, n / 2);
    g.bezierCurveTo(n * 0.3, n * 0.02, n * 0.75, n * 0.08, n - 6, n / 2);
    g.bezierCurveTo(n * 0.75, n * 0.92, n * 0.3, n * 0.98, 8, n / 2);
    g.fill();
    g.strokeStyle = 'rgba(80,55,35,0.55)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(8, n / 2); g.lineTo(n - 10, n / 2); g.stroke();
    g.lineWidth = 1.4;
    for (let i = 1; i < 9; i++) {
      const x = (i / 9) * n * 0.9;
      g.beginPath(); g.moveTo(x, n / 2); g.quadraticCurveTo(x + 18, n / 2 - 30, x + 34, n * 0.2 + i * 2); g.stroke();
      g.beginPath(); g.moveTo(x, n / 2); g.quadraticCurveTo(x + 18, n / 2 + 30, x + 34, n * 0.8 - i * 2); g.stroke();
    }
    // speckles
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(60,40,25,${speck() * 0.25})`;
      g.fillRect(speck() * n, speck() * n, 2, 2);
    }
  });
}

// one shader for everything that lies in the nest: soil (its picture laid out over the ground),
// leaves (their picture cut out along its edge) and plain things with a colour
const VERT = /* glsl */`
in vec3 position; in vec3 normal;
in mat4 instanceMatrix; in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vO; out vec3 vTint; out float vDepth;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);
  vW = w.xyz; vO = position; vTint = instanceColor; vDepth = -e.z;
  vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal;
  gl_Position = projectionMatrix * e;
}
`;
const FRAG = /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vO; in vec3 vTint; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform float uRough; uniform sampler2D tMap;
${SKIN}
void main() {
  vec3 albedo = uColor * vTint;
#ifdef SOIL
  albedo *= texture(tMap, vW.xz * 0.5).rgb;
#endif
#ifdef LEAF
  vec4 leaf = texture(tMap, vec2(vO.x + 0.5, 0.5 - vO.z * 2.0));
  if (leaf.a < 0.5) discard;
  albedo *= leaf.rgb;
#endif
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 turn = max(abs(dFdx(N)), abs(dFdy(N)));
  Surface s = plain(albedo, uRough + max(max(turn.x, turn.y), turn.z), N);
  o = vec4(intoFog(shade(s, normalize(cameraPosition - vW), keyShadow(vW, N)), vDepth), 1.0);
}
`;

const hsl = (h, s, l) => {      // straight to light: the pebbles' greys were chosen that way
  const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
};

export function createWorld(light, { quality, seed = 3 }) {
  const rand = rng(seed);
  const hi = quality === 'high';
  const root = new Node();
  const lit = (params, defines = {}, extra = {}) => material({
    vertex: VERT, fragment: FRAG, defines,
    uniforms: { ...light.uniforms, uColor: { value: linear(params.color ?? '#ffffff') }, uRough: { value: params.roughness ?? 1 }, tMap: { value: params.map ?? null } },
    ...extra,
  });

  // ground bowl
  const seg = hi ? 160 : 96, side = seg + 1, step = 12 / seg;
  const gp = new Float32Array(side * side * 3), gn = new Float32Array(side * side * 3);
  const height = (x, z) => floorY(x, z) + Math.sin(x * 7.1 + z * 3.3) * 0.006 + Math.sin(x * 17.3 - z * 13.1) * 0.003 - 0.004;
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const k = (j * side + i) * 3, x = (i / seg - 0.5) * 12, z = (j / seg - 0.5) * 12;
    gp[k] = x; gp[k + 1] = height(x, z); gp[k + 2] = z;
    const nx = (height(x - step, z) - height(x + step, z)) / (2 * step), nz = (height(x, z - step) - height(x, z + step)) / (2 * step), l = Math.hypot(nx, 1, nz);
    gn[k] = nx / l; gn[k + 1] = 1 / l; gn[k + 2] = nz / l;
  }
  const gi = new Uint32Array(seg * seg * 6);
  for (let j = 0, o = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
    const a = j * side + i, b = a + 1, c = a + side, d = c + 1;
    gi[o++] = a; gi[o++] = c; gi[o++] = b; gi[o++] = b; gi[o++] = c; gi[o++] = d;
  }
  const soil = soilTexture(rand);
  root.add(new Node(new Geometry({ attributes: { position: { data: gp }, normal: { data: gn } }, index: gi }), lit({ map: soil, roughness: 0.96, color: '#b8a898' }, { SOIL: 1 })));

  // many copies of one shape: where each goes, and (for some) its own tint
  const m = mat4.create(), q = quat.create(), qa = quat.create(), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  const turned = (x, y, z) => { quat.fromAxisAngle(q, X, x); quat.multiply(q, q, quat.fromAxisAngle(qa, Y, y)); return quat.multiply(q, q, quat.fromAxisAngle(qa, Z, z)); };
  function scatter(tris, crease, mat, count, place, tinted) {
    const matrices = new Float32Array(count * 16), tints = tinted ? new Float32Array(count * 3) : null;
    for (let i = 0; i < count; i++) {
      const it = place(i);
      matrices.set(mat4.compose(m, it.at, turned(it.turn[0], it.turn[1], it.turn[2]), it.size), i * 16);
      if (tints) tints.set(it.tint, i * 3);
    }
    const attributes = { position: { data: new Float32Array(tris) }, normal: { data: normals(tris, crease) }, instanceMatrix: { data: matrices, size: 16, instanced: true } };
    if (tints) attributes.instanceColor = { data: tints, size: 3, instanced: true };
    root.add(new Node(new Geometry({ attributes, instances: count }), mat));
  }

  // dry leaves: cupped and curled, lying on the bowl (they throw no shadow: litter on the
  // rim would put leaf shadows on the snakes)
  const leaf = [], lx = 8, lz = 2, at = (i, j) => { const x = i / lx - 0.5, z = (j / lz - 0.5) * 0.5; return [x, -Math.abs(z) * 0.35 + x * x * 0.18, z]; };
  for (let j = 0; j < lz; j++) for (let i = 0; i < lx; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    leaf.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  const tints = ['#6a4426', '#55351e', '#7d5530', '#3f2a1a', '#5f3220', '#6f6442', '#4a3a24'];
  scatter(leaf, 180, lit({ map: leafTexture(), roughness: 0.85 }, { LEAF: 1 }, { cull: 'none' }), hi ? 340 : 180, () => {
    const r = 0.3 + Math.pow(rand(), 0.8) * 3.8, a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const sc = 0.14 + rand() * 0.22;
    const pos = [x, floorY(x, z) + 0.008 + rand() * 0.02, z];
    const turn = [(rand() - 0.5) * 0.5, rand() * Math.PI * 2, (rand() - 0.5) * 0.4];
    const size = [sc, sc, sc * (0.8 + rand() * 0.4)];
    const tint = linear(tints[Math.floor(rand() * tints.length)]), k = 0.6 + rand() * 0.5;
    return { at: pos, turn, size, tint: [tint[0] * k, tint[1] * k, tint[2] * k] };
  }, true);

  // twigs
  scatter(rotateZ(cylinder(0.018, 1, 6, { top: 0.012 }), Math.PI / 2), 70, lit({ color: '#3b2a1e', roughness: 0.9 }), hi ? 60 : 30, () => {
    const r = 0.8 + rand() * 3.4, a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const len = 0.25 + rand() * 0.7;
    const turn = [0, rand() * Math.PI * 2, (rand() - 0.5) * 0.1];
    return { at: [x, floorY(x, z) + 0.012, z], turn, size: [len, 0.7 + rand() * 0.8, 0.7 + rand() * 0.8] };
  }, false);

  // pebbles
  scatter(sphere(1, 2), 180, lit({ color: '#6d655c', roughness: 0.7 }), 36, () => {
    const r = 1.6 + rand() * 2.8, a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const sc = 0.03 + rand() * 0.07;
    const turn = [rand() * 3, rand() * 3, rand() * 3];
    const size = [sc * (1 + rand() * 0.6), sc * 0.6, sc];
    return { at: [x, floorY(x, z) + sc * 0.3, z], turn, size, tint: hsl(0.08, 0.08 + rand() * 0.1, 0.28 + rand() * 0.25) };
  }, true);

  return {
    root,
    /** The air: clear between the lens and its subject, the dark closing in behind. */
    fog: { get density() { return light.uniforms.uFog.value[3]; }, set density(v) { light.uniforms.uFog.value[3] = v; } },
  };
}
