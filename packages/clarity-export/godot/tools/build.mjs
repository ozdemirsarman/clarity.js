// Clarity → Godot, step 3: a dump (scene.json + scene.bin) as the files of a Godot project.
//   node godot/tools/build.mjs out/skate godot/afterglow-skate skate "#302c76" "Afterglow Skate"
// Writes <project>/<name>/: clarity.json + clarity.bin (meshes ready for Godot's arrays), shaders/*.gdshader, textures/,
// and the importer (addons/clarity_import/import.gd) that, run once inside Godot, makes <name>.tscn out of them.
import fs from 'node:fs'; import path from 'node:path';
import { translate, lensShaders } from './translate.mjs';
const [dumpDir, projectDir, name = 'scene', background = '#000000', title = name] = process.argv.slice(2);
const here = path.dirname(new URL(import.meta.url).pathname);
const dump = JSON.parse(fs.readFileSync(path.join(dumpDir, 'scene.json'), 'utf8'));
const bin = fs.readFileSync(path.join(dumpDir, 'scene.bin'));
const typed = (ref) => { const C = { Float32Array, Uint32Array, Uint16Array, Uint8Array, Int32Array }[ref.type]; return new C(bin.buffer, bin.byteOffset + ref.offset, ref.bytes / C.BYTES_PER_ELEMENT); };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'node';
// LENS='{"exposure":1.12,"tone":"hill",…}': the scene is drawn through a lens (createLens), found in its source by the exporter:
// its shaders go to <name>/lens/, its numbers into clarity.json, and the importer puts a Lens node (clarity_lens.gd) in the scene
const LENS = process.env.LENS ? JSON.parse(process.env.LENS) : null;

const outDir = path.join(projectDir, name);
for (const d of ['shaders', 'textures', 'meshes']) fs.mkdirSync(path.join(outDir, d), { recursive: true });
fs.mkdirSync(path.join(projectDir, 'addons/clarity_import'), { recursive: true });

// ── which node draws which geometry with which material, and a name for each ──
// (one mesh may be drawn with two materials: a rival car made of the player's meshes. Each material is translated
// for the first mesh it draws: its attributes are the ones the shader reads)
const pairs = new Map(), geometryName = new Map(), materialName = new Map(), meshOf = new Map();
(function walk(n) { if (n.geometry != null && n.material != null) { pairs.set(n.geometry, n.material); if (!meshOf.has(n.material)) meshOf.set(n.material, n.geometry); if (!geometryName.has(n.geometry)) geometryName.set(n.geometry, slug(n.name)); if (!materialName.has(n.material)) materialName.set(n.material, slug(n.name)); } n.children.forEach(walk); })(dump.root);
// two meshes (or two materials) whose first nodes have one name, or none: the later ones carry their number too, so
// that each has a file of its own
for (const names of [geometryName, materialName]) { const seen = new Set(); for (const [id, n] of names) { if (seen.has(n)) names.set(id, `${n}_${id}`); seen.add(names.get(id)); } }

// ── meshes: positions, up to four float channels, indices; copies drawn by instancing are written out one by one ──
const chunks = []; let offset = 0;
const put = (t) => { const b = Buffer.from(t.buffer, t.byteOffset, t.byteLength); chunks.push(b); const at = offset; offset += b.length; return { offset: at, bytes: b.length }; };
const report = [], geometries = [], channelsOf = new Map();
for (const g of dump.geometries) {
  const pos = g.attributes.position; if (!pos) throw new Error('a geometry without "position"');
  const others = Object.entries(g.attributes).filter(([k]) => k !== 'position').map(([k, a], i) => ({ name: k, size: a.size, instanced: a.instanced, channel: i }));
  if (others.length > 4) throw new Error(`geometry ${g.id} has ${others.length} attributes beside position; Godot carries four`);
  channelsOf.set(g.id, { position: { size: pos.size }, others });
  const base = typed(pos), nv = base.length / pos.size, copies = g.instances || 1, total = nv * copies;
  const vertices = new Float32Array(total * 3), customs = others.map(() => new Float32Array(total * 4));
  const data = others.map((o) => typed(g.attributes[o.name]));
  for (let c = 0; c < copies; c++) for (let i = 0; i < nv; i++) {
    const at = c * nv + i;
    for (let k = 0; k < Math.min(3, pos.size); k++) vertices[at * 3 + k] = base[i * pos.size + k];
    others.forEach((o, n) => { const from = (o.instanced ? c : i) * o.size; for (let k = 0; k < o.size; k++) customs[n][at * 4 + k] = data[n][from + k]; });
  }
  const src = g.index ? typed(g.index) : Uint32Array.from({ length: nv }, (_, i) => i), ni = src.length;
  if (g.mode && g.mode !== 'triangles') throw new Error(`geometry ${g.id} is drawn as ${g.mode}; only triangles are carried`);
  const indices = new Int32Array(ni * copies);
  for (let c = 0; c < copies; c++) for (let i = 0; i < ni; i += 3) {       // Godot's front faces wind the other way
    indices[c * ni + i] = src[i] + c * nv; indices[c * ni + i + 1] = src[i + 2] + c * nv; indices[c * ni + i + 2] = src[i + 1] + c * nv;
  }
  geometries.push({ id: g.id, name: geometryName.get(g.id) || 'geometry_' + g.id, vertices: put(vertices), customs: customs.map(put), indices: put(indices), vertex_count: total, channels: others.map((o) => o.name), layout: { copies, corners: nv, channels: others.map((o) => ({ name: o.name, size: o.size, instanced: !!o.instanced })) } });
  report.push(`mesh ${geometryName.get(g.id)}: ${total} corners, ${indices.length / 3} triangles${copies > 1 ? ` (${copies} copies written out)` : ''}; channels: ${others.map((o) => `${o.name}→CUSTOM${o.channel}`).join(', ') || 'none'}`);
}

// ── pictures: files go as they are; tables of floats go into the bin ──
const textures = dump.textures.map((t) => {
  if (t.file) { fs.copyFileSync(path.join(dumpDir, t.file), path.join(outDir, 'textures', t.file)); return { id: t.id, file: `textures/${t.file}`, mipmap: t.mipmap, filter: t.filter, wrap: t.wrap }; }
  // a picture made in code: a table of floats a shader reads (rgba32f), or bytes painted there (a number plate drawn on
  // a canvas, a road's grit): both go into the bin as they are
  if (!['rgba32f', 'rgba8', 'srgb8'].includes(t.format) || t.depth) throw new Error(`a texture of ${t.format}${t.depth ? ' in three dimensions' : ''} made in code is not carried yet`);
  return { id: t.id, width: t.width, height: t.height, format: t.format, ...(t.format === 'rgba32f' ? {} : { mipmap: !!t.mipmap }), data: put(typed(t.data)) };
});

// ── materials: each shader translated ──
const materials = dump.materials.map((m) => {
  const geometry = meshOf.get(m.id);
  if (geometry === undefined) throw new Error(`material ${m.id} draws no mesh in the dump: a material on a node without a mesh is not carried yet`);
  const samplers = {}; for (const [k, u] of Object.entries(m.uniforms)) if (u.texture != null) samplers[k] = dump.textures[u.texture];
  const t = translate(m, channelsOf.get(geometry), samplers, LENS), file = `shaders/${materialName.get(m.id)}.gdshader`;
  fs.writeFileSync(path.join(outDir, file), t.code);
  report.push(`shader ${file}: ${m.vertex.split('\n').length + m.fragment.split('\n').length} lines of GLSL carried over` + (t.notes.length ? `\n   notes: ${t.notes.join('; ')}` : ''));
  const uniforms = {};
  for (const [k, u] of Object.entries(m.uniforms)) { if (!t.uniforms[k]) continue; uniforms[k] = u.texture != null ? { texture: u.texture } : { type: t.uniforms[k], value: u.value }; }
  return { id: m.id, name: materialName.get(m.id), shader: file, blend: !!m.blend, uniforms };
});

// ── the lens: its own shaders, and its numbers with what createLens takes when they are not said ──
const lensDir = path.join(outDir, 'lens');
fs.rmSync(lensDir, { recursive: true, force: true });
let lens = null;
if (LENS) {
  lens = {};
  for (const [k, usual] of Object.entries({ exposure: 1, bloom: 0.5, threshold: 1, knee: 0.5, levels: 5, spread: 1, samples: 4, vignette: 0, grain: 0, dpr: 2 })) lens[k] = Number(LENS[k] ?? usual);
  fs.mkdirSync(lensDir, { recursive: true });
  for (const [k, text] of Object.entries(lensShaders(LENS))) fs.writeFileSync(path.join(lensDir, `${k}.gdshader`), text);
}

// ── the tree, the camera ──
const node = (n) => ({ name: n.name || '', position: n.position, rotation: n.rotation, quaternion: n.quaternion, scale: n.scale, order: n.order, visible: n.visible, geometry: n.geometry, material: n.material, children: n.children.map(node) });
const scene = { format: 'clarity-for-godot', version: 1, name, source: dump.source, background, ...(lens && { lens }), camera: dump.camera, textures, geometries, materials, root: node(dump.root) };
fs.writeFileSync(path.join(outDir, 'clarity.json'), JSON.stringify(scene));
fs.writeFileSync(path.join(outDir, 'clarity.bin'), Buffer.concat(chunks));
// the page around the scene and its sounds, when they were dumped too
if (fs.existsSync(path.join(dumpDir, 'ui.json'))) { fs.mkdirSync(path.join(outDir, 'page'), { recursive: true }); fs.copyFileSync(path.join(dumpDir, 'ui.json'), path.join(outDir, 'page/page.json')); for (const f of fs.readdirSync(path.join(dumpDir, 'ui'))) fs.copyFileSync(path.join(dumpDir, 'ui', f), path.join(outDir, 'page', f)); report.push('page: ' + fs.readdirSync(path.join(dumpDir, 'ui')).length + ' pictures and fonts, page/page.json'); }
if (fs.existsSync(path.join(dumpDir, 'sound'))) { fs.mkdirSync(path.join(outDir, 'sound'), { recursive: true }); for (const f of fs.readdirSync(path.join(dumpDir, 'sound'))) fs.copyFileSync(path.join(dumpDir, 'sound', f), path.join(outDir, 'sound', f)); report.push('sound: ' + fs.readdirSync(path.join(dumpDir, 'sound')).filter(f => f.endsWith('.wav')).length + ' clips'); }
for (const f of ['import.gd', 'capture.gd', 'page_import.gd', 'play_test.gd']) fs.copyFileSync(path.join(here, '../addon/clarity_import', f), path.join(projectDir, 'addons/clarity_import', f));
if (!fs.existsSync(path.join(projectDir, 'project.godot'))) fs.writeFileSync(path.join(projectDir, 'project.godot'), `; Written by the Clarity → Godot exporter.
config_version=5

[application]

config/name="${title}"
run/main_scene="res://${name}/game/game.tscn"
config/features=PackedStringArray("4.6", "GL Compatibility")

[display]

window/size/viewport_width=1280
window/size/viewport_height=800
window/stretch/mode="canvas_items"
window/stretch/aspect="expand"

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
anti_aliasing/quality/msaa_3d=2
textures/vram_compression/import_etc2_astc=true
`);
if (LENS) report.push(`lens: ${Object.entries(lens).map(([k, v]) => `${k} ${v}`).join(', ')}, the ${LENS.tone ?? 'hill'} film curve: lens/*.gdshader, and the Lens node of the scene (game/clarity_lens.gd)`);
fs.writeFileSync(path.join(outDir, 'EXPORT-REPORT.txt'), report.join('\n') + '\n');
console.log(report.join('\n'));
