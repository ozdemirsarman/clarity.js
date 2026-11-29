// The surface bench: flat squares facing the eye, each wearing a material, drawn on a real GPU
// and read back. tests/e2e/run.mjs asks for one square at a time through window.__surface.

import { createRenderer, createLights, readPixels, textured, standard, basic, physical, toon, matcap, normalMaterial, wires, sphere, box, Texture, Node, Camera, Geometry } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 128, H = 128, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const camera = new Camera();
  camera.ortho(-1, 1, -1, 1, 0.1, 20); camera.place([0, 0, 5], [0, 0, 0]);
  // a square of two triangles facing +z, with picture coordinates from 0 to 1 (the left half of a picture is its first column)
  const square = () => new Geometry({ attributes: { position: { data: new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]) }, normal: { data: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]) }, uv: { data: new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), size: 2 } } });
  // a picture of two columns: the left one `a`, the right one `b` (red, green, blue, alpha as bytes)
  const halves = (a, b, format = 'rgba8') => new Texture({ width: 2, height: 1, data: new Uint8Array([...a, ...b]), format, filter: 'nearest' });
  const lightsOf = ({ sky = 0, sun = 0 } = {}) => { const l = createLights(); l.noShadows(renderer); l.sky('#ffffff', '#ffffff', sky); l.sun([0, 0, 5], '#ffffff', sun); return l; };
  // how bright the left and the right half are drawn (0 … 255, the middle of each)
  const look = (mat) => {
    const root = new Node(); root.add(new Node(square(), mat));
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
    const px = readPixels(renderer).data, at = (x, y) => { const i = (y * W + x) * 4; return [px[i], px[i + 1], px[i + 2]]; };
    return { left: at(32, 64), right: at(96, 64) };
  };
  // a ball that fills most of the picture (its middle faces the eye), and what a row across its middle looks like
  const ball = () => { const t = new Float32Array(sphere(0.9, 4)); return new Geometry({ attributes: { position: { data: t }, normal: { data: t.map((v) => v / 0.9) } } }); };
  const across = (mat, geometry = ball()) => {
    const root = new Node(); root.add(new Node(geometry, mat));
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
    const px = readPixels(renderer).data, row = [];
    for (let x = 0; x < W; x++) { const i = (64 * W + x) * 4; row.push([px[i], px[i + 1], px[i + 2]]); }
    let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 60) lit++;
    return { row, lit, top: [px[(16 * W + 64) * 4], px[(16 * W + 64) * 4 + 1], px[(16 * W + 64) * 4 + 2]] };
  };
  const out = { backend: renderer.backend };
  // how open a point is to the light from all round: the left half of the map says "a crease" (0), the right half "open" (255)
  {
    const map = halves([0, 0, 0, 255], [255, 0, 0, 255]), sky = lightsOf({ sky: 1 }), sun = lightsOf({ sun: 2 });
    out.occlusion = {
      sky: look(textured(sky, { color: '#ffffff', occlusionMap: map })),
      half: look(textured(sky, { color: '#ffffff', occlusionMap: map, occlusionStrength: 0.5 })),
      none: look(textured(sky, { color: '#ffffff', occlusionMap: map, occlusionStrength: 0 })),
      sun: look(textured(sun, { color: '#ffffff', occlusionMap: map })),
      plain: look(standard(sky, { color: '#ffffff' })),
    };
  }
  // a cartoon: the light on a ball falls in a few flat bands; the same ball lit plainly has every shade
  {
    const l = lightsOf({ sun: 3 }), shades = (r) => new Set(r.row.filter((c) => c[0] > 8).map((c) => c[0])).size;
    const drawn = across(toon(l, { color: '#ffffff', steps: 3 })), plain = across(standard(l, { color: '#ffffff' }));
    const two = across(toon(l, { color: '#ffffff', steps: 2 })), rim = across(toon(lightsOf({ sun: 3 }), { color: '#ffffff', steps: 3, rim: 1, rimWidth: 0.3 }));
    out.toon = { shades: shades(drawn), plain: shades(plain), two: shades(two), middle: drawn.row[64], edge: drawn.row[10], rimEdge: rim.row[10] };
  }
  // lit by a picture of a ball: its left half red, its right half blue; and a surface that shows which way it faces
  {
    const l = lightsOf(), picture = halves([255, 0, 0, 255], [0, 0, 255, 255], 'srgb8');
    const m = across(matcap(l, { matcap: picture })), n = across(normalMaterial(l));
    out.matcap = { left: m.row[30], right: m.row[98] };
    out.normal = { left: n.row[14], middle: n.row[64], right: n.row[114], top: n.top };
  }
  // a coat over a matte surface: lit from where the eye is it glints; lit from the side it does not; and the sheen of cloth at a ball's edge
  {
    const head = lightsOf({ sun: 2 }), side = createLights(); side.noShadows(renderer); side.sun([5, 0, 5], '#ffffff', 2);
    const of = (l, extra) => look(physical(l, { color: '#808080', roughness: 1, ...extra })).left;
    out.coat = { bare: of(head, {}), coated: of(head, { clearcoat: 1, clearcoatRoughness: 0.1 }), half: of(head, { clearcoat: 0.5, clearcoatRoughness: 0.1 }), sideBare: of(side, {}), sideCoated: of(side, { clearcoat: 1, clearcoatRoughness: 0.1 }) };
    const cloth = (extra) => across(physical(head, { color: '#202020', roughness: 1, ...extra })).row[8];
    out.sheen = { bare: cloth({}), soft: cloth({ sheen: '#ffffff', sheenRoughness: 0.5 }), middleBare: across(physical(head, { color: '#202020', roughness: 1 })).row[64], middleSoft: across(physical(head, { color: '#202020', roughness: 1, sheen: '#ffffff' })).row[64] };
  }
  // a shape as its wires: a box seen from a corner has lines and nothing between them
  {
    camera.place([3, 2.5, 4], [0, 0, 0]);
    const l = lightsOf(), all = wires(box(1, 1, 1)), outline = wires(box(1, 1, 1), 1);
    out.wires = { all: all.count, outline: outline.count, mode: all.mode, lit: across(basic(l, { color: '#ffffff' }), outline).lit, solid: across(basic(l, { color: '#ffffff' }), new Geometry({ attributes: { position: { data: new Float32Array(box(1, 1, 1)) } } })).lit };
    camera.place([0, 0, 5], [0, 0, 0]);
  }
  globalThis.__surface = out;
})().catch((e) => { globalThis.__surface = { error: String((e && e.stack) || e) }; });
