// The formats bench: an OBJ with its MTL and a picture, an STL, two PLY files and two Draco files, made here (the Draco ones by the test),
// read by the package's readers and drawn on a real GPU. tests/e2e/run.mjs reads window.__fmt.
// The light comes evenly from everywhere and as strong as π, and the picture is not made ready
// for a screen: what is read back is each surface's own colour, in light.

import { createRenderer, createLights, readPixels, Node, Camera, loadOBJ, loadSTL, loadPLY, loadDRC } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 256, H = 256, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const out = { backend: renderer.backend };
  const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false); lights.sky('#000000', '#000000', 0); lights.sun([0, 1, 0], '#ffffff', 0); lights.ambient('#ffffff', Math.PI);
  const camera = new Camera(); camera.perspective(20, 1, 0.5, 60); camera.place([0, 0, 10], [0, 0, 0]);
  const where = (q) => { const p = camera.project(q); return [(p[0] + 1) * W / 2, (1 - p[1]) * H / 2]; };
  const look = (model) => {
    const root = new Node(); root.add(model.scene);
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
    const px = readPixels(renderer).data, at = (x, y) => { const i = ((y | 0) * W + (x | 0)) * 4; return [px[i], px[i + 1], px[i + 2]].map((c) => +(c / 255).toFixed(4)); };
    return { at: (q) => at(...where(q)), px: at, where };
  };

  try {
    // a picture of four squares: red and green above, blue and white below
    const paint = document.createElement('canvas'); paint.width = paint.height = 2;
    const g = paint.getContext('2d'); [['#ff0000', 0, 0], ['#00ff00', 1, 0], ['#0000ff', 0, 1], ['#ffffff', 1, 1]].forEach(([c, x, y]) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); });
    const png = await new Promise((done) => paint.toBlob(done, 'image/png'));
    const files = {
      'mem:/plate.mtl': 'newmtl painted\nKd 1 1 1\nmap_Kd four.png\nnewmtl plain\nKd 1 1 1\n',
      'mem:/four.png': png,
    };
    const asked = [], fetch = async (url) => { asked.push(url); return files[url] !== undefined ? new Response(files[url]) : new Response('', { status: 404 }); };

    // ── OBJ: a square with the picture on it (uv as OBJ counts it: v up from the bottom), and a grey triangle whose corners carry their colour ──
    {
      const text = 'mtllib plate.mtl\no plate\nv -1 -1 0\nv 1 -1 0\nv 1 1 0\nv -1 1 0\nvt 0 0\nvt 1 0\nvt 1 1\nvt 0 1\nusemtl painted\nf 1/1 2/2 3/3 4/4\n'
        + 'o chip\nv 1.2 -1 0 0.5 0.5 0.5\nv 1.7 -1 0 0.5 0.5 0.5\nv 1.2 -0.5 0 0.5 0.5 0.5\nusemtl plain\nf 5 6 7\n';
      const model = await loadOBJ(text, { lights, baseUrl: 'mem:/', fetch }), l = look(model);
      out.obj = { asked: asked.slice(), missing: model.missing, meshes: model.meshes.map((m) => m.name), upLeft: l.at([-0.5, 0.5, 0]), upRight: l.at([0.5, 0.5, 0]), downLeft: l.at([-0.5, -0.5, 0]), downRight: l.at([0.5, -0.5, 0]), chip: l.at([1.33, -0.87, 0]), beside: l.at([1.6, 0.5, 0]) };
      model.dispose();
    }

    // ── STL: a square of two triangles, of the written kind ──
    {
      const tri = (p) => ` facet normal 0 0 0\n  outer loop\n   vertex ${p.slice(0, 3).join(' ')}\n   vertex ${p.slice(3, 6).join(' ')}\n   vertex ${p.slice(6, 9).join(' ')}\n  endloop\n endfacet\n`;
      const text = 'solid part\n' + [[-1, -1, 0, 1, -1, 0, 1, 1, 0], [-1, -1, 0, 1, 1, 0, -1, 1, 0]].map(tri).join('') + 'endsolid part\n';
      const model = await loadSTL(text, { lights, color: [1, 0.25, 0] }), l = look(model);
      out.stl = { name: model.scene.name, middle: l.at([0, 0, 0]), corner: l.at([0.9, -0.9, 0]), beside: l.at([1.4, 0, 0]) };
      // seen from behind it is not drawn: its triangles face the way the right hand says
      const turned = await loadSTL(text.replace(/vertex 1 -1 0\n   vertex 1 1 0/, 'vertex 1 1 0\n   vertex 1 -1 0'), { lights, color: [1, 0.25, 0] });
      const l2 = look(turned); out.stl.turned = [l2.at([0.5, -0.5, 0]), l2.at([-0.5, 0.5, 0])];
      model.dispose(); turned.dispose();
    }

    // ── PLY, binary: a square whose corners are red, green, blue and grey ──
    {
      const head = 'ply\nformat binary_little_endian 1.0\nelement vertex 4\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face 1\nproperty list uchar int vertex_indices\nend_header\n';
      const rows = [[-1, -1, 0, 255, 0, 0], [1, -1, 0, 0, 255, 0], [1, 1, 0, 0, 0, 255], [-1, 1, 0, 128, 128, 128]], body = new Uint8Array(4 * 15 + 17), view = new DataView(body.buffer); let o = 0;
      for (const r of rows) { for (let k = 0; k < 3; k++) { view.setFloat32(o, r[k], true); o += 4; } for (let k = 3; k < 6; k++) view.setUint8(o++, r[k]); }
      view.setUint8(o++, 4); for (const i of [0, 1, 2, 3]) { view.setInt32(o, i, true); o += 4; }
      const bytes = new Uint8Array(head.length + body.length); bytes.set(new TextEncoder().encode(head)); bytes.set(body, head.length);
      const model = await loadPLY(bytes, { lights }), l = look(model);
      // the middles of its two triangles: each a third of its three corners' colours
      out.ply = { first: l.at([1 / 3, -1 / 3, 0]), second: l.at([-1 / 3, 1 / 3, 0]), nearRed: l.at([-0.9, -0.94, 0]), indexed: !!model.meshes[0].geometry.index };
      model.dispose();
    }

    // ── PLY, written out, with no faces: a cloud of three points ──
    {
      const points = [[-1, 0, 0, 255, 0, 0], [0, 0.5, 0, 0, 255, 0], [1, -0.5, 0, 0, 0, 255]];
      const text = 'ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n' + points.map((p) => p.join(' ')).join('\n') + '\n';
      const count = (l, q, k) => { const [x, y] = l.where(q); let n = 0; for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const c = l.px(x + dx, y + dy); if (c[k] > 0.9 && c[(k + 1) % 3] < 0.1) n++; } return n; };
      const six = await loadPLY(text, { lights, pointSize: 6 }); let l = look(six);
      out.cloud = { mode: six.meshes[0].geometry.mode, six: points.map((p, k) => count(l, p, k)), between: l.at([0, -0.5, 0]) };
      const two = await loadPLY(text, { lights }); l = look(two);
      out.cloud.two = points.map((p, k) => count(l, p, k));
      six.dispose(); two.dispose();
      // ── Draco files on their own (tests/e2e/run.mjs writes them beside this page): the square of the PLY above, told as a walk
      // over its triangles; and the cloud of three points, told in order ──
      const model = await loadDRC('./square.drc', { lights }); l = look(model);
      out.drc = { first: l.at([1 / 3, -1 / 3, 0]), second: l.at([-1 / 3, 1 / 3, 0]), nearRed: l.at([-0.9, -0.94, 0]), indexed: !!model.meshes[0].geometry.index, triangles: model.meshes[0].geometry.count / 3 };
      const dots = await loadDRC('./cloud.drc', { lights, pointSize: 6 }); l = look(dots);
      out.drcCloud = { mode: dots.meshes[0].geometry.mode, six: points.map((p, k) => count(l, p, k)), between: l.at([0, -0.5, 0]) };
      model.dispose(); dots.dispose();
    }
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__fmt = out;
})();
