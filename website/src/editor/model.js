// The scene editor's scene as plain data: what can be put in it, a scene to start from, turning a
// node's quaternion back into angles, reading a saved scene safely, and writing a scene out as a
// Clarity component. Nothing here touches the page, so it is tested in Node (tests/runtime/sceneeditor.js).

/** Shapes, by the name <Mesh geometry> knows, with the size a new one is made at. */
export const SHAPES = {
  box: { label: 'Box', geometry: 'box', args: [1, 1, 1], lift: 0.5 },
  sphere: { label: 'Sphere', geometry: 'sphere', args: [0.5, 4], lift: 0.5 },
  cylinder: { label: 'Cylinder', geometry: 'cylinder', args: [0.5, 1, 32], lift: 0.5 },
  cone: { label: 'Cone', geometry: 'cone', args: [0.5, 1, 32], lift: 0.5 },
  torus: { label: 'Ring', geometry: 'torus', args: [0.45, 0.16, 48, 16], lift: 0.16 },
  octahedron: { label: 'Gem', geometry: 'octahedron', args: [0.6], lift: 0.6 },
  plane: { label: 'Plane', geometry: 'ground', args: [2, 2], lift: 0.01 },
};
/** Lamps: a point light shines all round, a spot light down onto the floor below it. */
export const LAMPS = {
  point: { label: 'Point light' },
  spot: { label: 'Spot light' },
};
export const isLamp = (thing) => thing.kind in LAMPS;

const COLOURS = ['#e07a5f', '#3d85c6', '#f2cc8f', '#81b29a', '#9b72cf', '#e8e4da', '#d1495b', '#2a9d8f'];
const round = (v, d = 3) => { const k = 10 ** d; return Math.round(v * k) / k; };

/** A new thing of a kind, the n-th of the scene (its name and colour follow from n). */
export function makeThing(kind, n, at = [0, 0, 0]) {
  const id = 't' + n + '-' + Math.random().toString(36).slice(2, 7);
  if (kind in LAMPS) {
    return { id, kind, name: `${LAMPS[kind].label} ${n}`, position: [round(at[0]), 2.6, round(at[2])], rotation: [0, 0, 0], scale: [1, 1, 1],
      color: '#ffd9a0', intensity: kind === 'spot' ? 30 : 12, distance: 9, angle: 28 };
  }
  const shape = SHAPES[kind] ?? SHAPES.box;
  return { id, kind: kind in SHAPES ? kind : 'box', name: `${shape.label} ${n}`, position: [round(at[0]), shape.lift, round(at[2])], rotation: [0, 0, 0], scale: [1, 1, 1],
    color: COLOURS[n % COLOURS.length], roughness: 0.55, metalness: 0, emissive: '#000000' };
}

/** A scene to start from: a small still life on a floor, under the sun and one warm lamp. */
export function starter() {
  const t = (kind, n, patch) => ({ ...makeThing(kind, n), ...patch, id: kind + n });
  return {
    version: 1,
    name: 'Still life',
    background: '#dfe6ec',
    sky: { color: '#f4f7ff', ground: '#8f8371', intensity: 0.9 },
    sun: { color: '#fff1dc', intensity: 2.4, azimuth: 35, elevation: 52, shadows: true },
    floor: { show: true, color: '#cdd3d8', size: 14 },
    things: [
      t('box', 1, { position: [-1.2, 0.5, 0.2], rotation: [0, 24, 0], color: '#e07a5f' }),
      t('sphere', 2, { position: [0.3, 0.5, -0.6], color: '#3d85c6', roughness: 0.25, metalness: 0.3 }),
      t('torus', 3, { position: [1.3, 0.61, 0.7], rotation: [90, -30, 0], color: '#f2cc8f', roughness: 0.3, metalness: 0.8 }),
      t('cone', 4, { position: [1.4, 0.5, -1.3], color: '#81b29a' }),
      t('point', 5, { position: [-0.6, 2.2, 1.6], color: '#ffc27a', intensity: 10, distance: 8 }),
    ],
  };
}

/** The sun's place, from its direction in degrees (azimuth round the y axis, elevation above the floor). */
export function sunPosition(sun, far = 12) {
  const a = (sun.azimuth * Math.PI) / 180, e = (sun.elevation * Math.PI) / 180;
  return [round(Math.cos(e) * Math.sin(a) * far, 2), round(Math.sin(e) * far, 2), round(Math.cos(e) * Math.cos(a) * far, 2)];
}

/**
 * A turn given as a quaternion [x, y, z, w] → the three angles a node's `rotation` takes, in
 * radians, in the order the renderer applies them (about y, then x, then z).
 */
export function anglesOf(q) {
  const [x, y, z, w] = q;
  const m11 = 1 - 2 * (y * y + z * z), m13 = 2 * (x * z + y * w);
  const m21 = 2 * (x * y + z * w), m22 = 1 - 2 * (x * x + z * z), m23 = 2 * (y * z - x * w);
  const m31 = 2 * (x * z - y * w), m33 = 1 - 2 * (x * x + y * y);
  const ax = Math.asin(-Math.max(-1, Math.min(1, m23)));
  if (Math.abs(m23) < 0.9999999) return [ax, Math.atan2(m13, m33), Math.atan2(m21, m22)];
  return [ax, Math.atan2(-m31, m11), 0];
}
export const toDegrees = (r) => r.map((v) => round((v * 180) / Math.PI, 2));
export const toRadians = (d) => d.map((v) => (v * Math.PI) / 180);

// ── reading a saved scene: anything that is not as it should be is put right or left out ──────
const HEX = /^#[0-9a-f]{6}$/i;
const colour = (v, d) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : d);
const number = (v, d, lo = -1e4, hi = 1e4) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const vec = (v, d) => (Array.isArray(v) && v.length === 3 ? v.map((x, i) => number(x, d[i])) : d.slice());
// a name is written into markup when the scene is exported: no quotes, braces or angle brackets
export const cleanName = (v) => String(v ?? '').replace(/[\u0000-\u001f"{}<>\\`]/g, '').trim();
const text = (v, d, n = 60) => { const s = typeof v === 'string' ? cleanName(v).slice(0, n) : ''; return s || d; };

/** A scene read from JSON (a file, or what was kept in the browser) → a scene, or an Error that says what is wrong. */
export function readScene(source) {
  let raw;
  try { raw = typeof source === 'string' ? JSON.parse(source) : source; } catch { return new Error('This is not a scene file: it is not JSON.'); }
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.things)) return new Error('This is not a scene file: it has no list of things.');
  const base = starter();
  const sky = raw.sky ?? {}, sun = raw.sun ?? {}, floor = raw.floor ?? {};
  const seen = new Set();
  const things = [];
  for (const [i, t] of raw.things.slice(0, 400).entries()) {
    if (!t || typeof t !== 'object' || !(t.kind in SHAPES || t.kind in LAMPS)) continue;
    const made = makeThing(t.kind, i + 1);
    let id = typeof t.id === 'string' && /^[\w-]{1,40}$/.test(t.id) ? t.id : made.id;
    if (seen.has(id)) id = made.id;
    seen.add(id);
    things.push({
      ...made, id, name: text(t.name, made.name),
      position: vec(t.position, made.position), rotation: vec(t.rotation, made.rotation), scale: vec(t.scale, made.scale).map((s) => number(s, 1, 0.01, 1000)),
      color: colour(t.color, made.color),
      ...(t.kind in LAMPS
        ? { intensity: number(t.intensity, made.intensity, 0, 1000), distance: number(t.distance, made.distance, 0, 1000), angle: number(t.angle, made.angle, 1, 89) }
        : { roughness: number(t.roughness, made.roughness, 0, 1), metalness: number(t.metalness, made.metalness, 0, 1), emissive: colour(t.emissive, made.emissive) }),
    });
  }
  return {
    version: 1,
    name: text(raw.name, base.name),
    background: colour(raw.background, base.background),
    sky: { color: colour(sky.color, base.sky.color), ground: colour(sky.ground, base.sky.ground), intensity: number(sky.intensity, base.sky.intensity, 0, 20) },
    sun: { color: colour(sun.color, base.sun.color), intensity: number(sun.intensity, base.sun.intensity, 0, 50), azimuth: number(sun.azimuth, base.sun.azimuth, -360, 360), elevation: number(sun.elevation, base.sun.elevation, 1, 90), shadows: sun.shadows !== false },
    floor: { show: floor.show !== false, color: colour(floor.color, base.floor.color), size: number(floor.size, base.floor.size, 1, 200) },
    things,
  };
}

// ── writing a scene out as a component ─────────────────────────────────────────────
const n = (v) => String(round(v, 3));
const list = (a) => `[${a.map(n).join(', ')}]`;
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
/** "still life" → "StillLife"; something that cannot be a name → "MyScene". */
export function componentName(name) {
  const plain = String(name ?? '').replace(/ı/g, 'i').replace(/İ/g, 'I').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const words = plain.replace(/[^\w\s]/g, ' ').split(/[\s_]+/).filter(Boolean);
  const joined = words.map((w) => w[0].toUpperCase() + w.slice(1)).join('');
  return /^[A-Z][A-Za-z0-9]*$/.test(joined) ? joined : 'MyScene';
}

/**
 * The scene as a Clarity component that draws it: markup inside a <Scene>, the camera where it
 * is now (`view`: { position, target }), and an <Orbit> to look round it.
 */
export function toClarity(scene, view = { position: [6, 4.5, 7], target: [0, 0.5, 0] }) {
  const used = new Set(['Scene', 'HemisphereLight', 'DirectionalLight', 'Orbit']);
  const lines = [];
  const sun = scene.sun;
  lines.push(`<HemisphereLight color="${scene.sky.color}" groundColor="${scene.sky.ground}" intensity={ ${n(scene.sky.intensity)} } />`);
  lines.push(`<DirectionalLight position={ ${list(sunPosition(sun))} } color="${sun.color}" intensity={ ${n(sun.intensity)} }${sun.shadows ? ' castShadow shadowCameraSize={ 9 }' : ''} />`);
  for (const raw of scene.things) {
    const t = { ...raw, name: cleanName(raw.name) || raw.kind };
    const at = `position={ ${list(t.position)} }`;
    if (t.kind === 'point') {
      used.add('PointLight');
      lines.push(`<PointLight name="${t.name}" ${at} color="${t.color}" intensity={ ${n(t.intensity)} } distance={ ${n(t.distance)} } />`);
    } else if (t.kind === 'spot') {
      used.add('SpotLight');
      lines.push(`<SpotLight name="${t.name}" ${at} target={ ${list([t.position[0], 0, t.position[2]])} } color="${t.color}" intensity={ ${n(t.intensity)} } distance={ ${n(t.distance)} } angle={ ${n(t.angle)} } />`);
    } else {
      used.add('Mesh');
      const s = SHAPES[t.kind];
      const parts = [`name="${t.name}"`, `geometry="${s.geometry}"`, `args={ ${JSON.stringify(s.args).replace(/,/g, ', ')} }`, at];
      if (!same(t.rotation, [0, 0, 0])) parts.push(`rotation={ ${list(toRadians(t.rotation))} }`);
      if (!same(t.scale, [1, 1, 1])) parts.push(`scale={ ${list(t.scale)} }`);
      parts.push(`color="${t.color}"`, `roughness={ ${n(t.roughness)} }`);
      if (t.metalness > 0) parts.push(`metalness={ ${n(t.metalness)} }`);
      if (t.emissive && t.emissive !== '#000000') parts.push(`emissive="${t.emissive}"`);
      if (sun.shadows) parts.push(t.kind === 'plane' ? 'receiveShadow' : 'castShadow receiveShadow');
      lines.push(`<Mesh ${parts.join(' ')} />`);
    }
  }
  if (scene.floor.show) {
    used.add('Mesh');
    lines.push(`<Mesh name="Floor" geometry="ground" args={ [${n(scene.floor.size)}, ${n(scene.floor.size)}] } color="${scene.floor.color}" roughness={ 0.9 }${sun.shadows ? ' receiveShadow' : ''} />`);
  }
  lines.push(`<Orbit target={ ${list(view.target)} } />`);
  const order = ['Scene', 'Mesh', 'HemisphereLight', 'DirectionalLight', 'PointLight', 'SpotLight', 'Orbit'].filter((k) => used.has(k));
  const name = componentName(scene.name);
  const indent = '        ';
  return [
    `import { ${order.join(', ')} } from '@clarity-js/gl'`,
    '',
    `// ${cleanName(scene.name) || 'A scene'}: made in the Clarity scene editor (clarity-js.com/editor)`,
    `component ${name}() {`,
    '  render {',
    '    <div class="stage">',
    `      <Scene camera={ { position: ${list(view.position)}, lookAt: ${list(view.target)} } } background="${scene.background}"${sun.shadows ? ' shadows' : ''} antialias>`,
    ...lines.map((l) => indent + l),
    '      </Scene>',
    '    </div>',
    '  }',
    '',
    '  style {',
    '    .stage { height: 480px }',
    '  }',
    '}',
    '',
  ].join('\n');
}
