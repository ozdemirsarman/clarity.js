// The room bench: a wall and a table as a headset would tell of them (a plane and a mesh, handed
// to xrRoom() by a headset made up here), with a red ball behind the wall and a green one in
// front of the table, drawn on a real GPU into a picture cleared to nothing, as a headset's is
// in AR. tests/e2e/run.mjs reads window.__room: where the real wall is, the ball behind it must
// not be seen and the picture must stay clear, so that the room itself shows there.

import { createRenderer, createLights, readPixels, basic, sphere, normals, Node, Camera, Geometry, xrRoom } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 128, H = 128, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas, { alpha: true }) : createRenderer(canvas, { preserveDrawingBuffer: true, alpha: true });
  renderer.setSize(W, H);
  const out = { backend: renderer.backend };
  try {
    const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false);
    const camera = new Camera(); camera.perspective(50, 1, 0.1, 50); camera.place([0, 1.2, 3], [0, 1.2, 0]);
    const root = new Node(), origin = new Node(); root.add(origin);
    const ball = (color, at) => { const p = sphere(0.35, 2), n = new Node(new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p, 180) } } }), basic(lights, { color })); n.position = at; root.add(n); return n; };
    ball('#ff0000', [-0.8, 1.2, -2]);                    // behind the wall
    ball('#00ff00', [0.9, 1.0, 0.5]);                    // in front of the table
    ball('#0000ff', [0, 2.1, -2]);                       // over the wall's top: nothing real in front of it
    // a headset made up for this page: what xrRoom() asks of a scene's xr, and a frame that tells of a wall and a table
    let hear = null;
    const xr = { origin, wanted: [], want(f) { xr.wanted.push(f); return xr; }, onFrame(fn) { hear = fn; return () => { hear = null; }; } };
    const pt = (x, z) => ({ x, y: 0, z, w: 1 }), turn = (yaw, pitch) => { const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2); return { x: cy * sp, y: sy * cp, z: -sy * sp, w: cy * cp }; };
    // the wall: a plane two wide and 1.6 high standing at z = −1 (its own y, the way out of it, towards the eye), left of the middle
    const wall = { planeSpace: { at: [-0.8, 0.8, -1], q: turn(0, Math.PI / 2) }, polygon: [pt(-1, -0.8), pt(1, -0.8), pt(1, 0.8), pt(-1, 0.8), pt(-1, -0.8)], orientation: 'vertical', lastChangedTime: 1, semanticLabel: 'wall' };
    // the table: a mesh, a box top at 0.7 up, behind the green ball
    const table = { meshSpace: { at: [0.9, 0.7, -0.3], q: turn(0, 0) }, vertices: new Float32Array([-0.5, 0, -0.4, 0.5, 0, -0.4, 0.5, 0, 0.4, -0.5, 0, 0.4]), indices: new Uint32Array([0, 2, 1, 0, 3, 2]), lastChangedTime: 1, semanticLabel: 'table' };
    const frame = { session: null, detectedPlanes: new Set([wall]), detectedMeshes: new Set([table]), getPose: (space) => ({ transform: { position: { x: space.at[0], y: space.at[1], z: space.at[2] }, orientation: space.q } }) };
    const where = (q) => { const p = camera.project(q); return [Math.round((p[0] + 1) * W / 2), Math.round((1 - p[1]) * H / 2)]; };
    const look = () => {
      hear?.(frame, {}); root.updateWorld(null);
      renderer.setTarget(null); renderer.clear(0, 0, 0, 0); renderer.render(root, camera); renderer.flush();
      const px = readPixels(renderer).data, at = (q) => { const [x, y] = where(q), i = (y * W + x) * 4; return [px[i], px[i + 1], px[i + 2], px[i + 3]]; };
      return { red: at([-0.8, 1.2, -2]), green: at([0.9, 1.0, 0.5]), blue: at([0, 2.1, -2]), wall: at([-1.5, 0.4, -1]), beside: at([1.8, 2.2, -1]) };
    };
    out.open = look();                                   // nothing known of the room: every ball is seen
    const room = xrRoom(xr, { hides: true });
    out.hidden = look();                                 // the wall hides the red ball, and the picture stays clear there
    out.parts = [...room.parts.values()].map((p) => `${p.kind} ${p.label} ${p.node.geometry.count / 3}`); out.wanted = xr.wanted.slice();
    room.stop();
    const shown = xrRoom(xr, { material: basic(lights, { color: '#ffff00' }) });
    out.shown = look();                                  // shown instead: the wall is drawn, yellow, over the ball
    shown.stop();
    out.gone = look();
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__room = out;
})();
