// The lens bench: small scenes drawn through createLens({ passes }) on a real GPU and read back.
// tests/e2e/run.mjs reads window.__lens. Colours are plain (unlit) and the film curve is off
// where a test needs to know exactly what colour to expect.

import {
  createRenderer, createLights, readPixels, basic, box, ground, normals, translate, rotateZ, Node, Camera, Geometry,
  createLens, ambientOcclusion, depthOfField, outline, fxaa, taa, grade, lensPass, cubeLUT, LENS_DEPTH, reflections, motionBlur,
} from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 128, H = 128, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false);
  const shape = (p) => new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } });
  const mesh = (p, color, at = [0, 0, 0]) => { const n = new Node(shape(p), basic(lights, { color })); n.position = at; return n; };
  // one picture through a lens; what comes back reads a pixel (x from the left, y from the top)
  const shot = (root, camera, options, background = [0, 0, 0]) => {
    const lens = createLens({ bloom: 0, tone: 'none', ...options })({ renderer, scene: root, camera, background: () => background });
    lens.setPixelRatio(1); lens.setSize(W, H); lens.render(0); renderer.flush();
    const px = readPixels(renderer).data;
    lens.dispose();
    const at = (x, y) => { const i = ((y | 0) * W + (x | 0)) * 4; return [px[i], px[i + 1], px[i + 2]]; };
    at.row = (y, from = 0, to = W) => { const out = []; for (let x = from; x < to; x++) out.push(at(x, y)[0]); return out; };
    at.count = (test) => { let n = 0; for (let i = 0; i < px.length; i += 4) if (test(px[i], px[i + 1], px[i + 2])) n++; return n; };
    return at;
  };
  // where a point of the world lands in the picture
  const where = (camera, p) => {
    const m = camera.viewProjection, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 0.5 + 0.5) * W, (0.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 0.5) * H];
  };
  const out = { backend: renderer.backend };

  // ── what a pass reads of depth: a wall five units away, seen through a pass that writes how far and where ──
  {
    const camera = new Camera(); camera.perspective(40, 1, 0.5, 50); camera.place([0, 0, 0], [0, 0, -1]);
    const root = new Node(); root.add(mesh(box(8, 8, 0.2), '#ffffff', [0, 0, -5.1]));
    const far = lensPass(`in vec2 vUv; out vec4 o; uniform sampler2D tColor; ${LENS_DEPTH} void main() { vec3 p = viewAt(vUv); o = vec4(-p.z / 10.0, p.x * 0.25 + 0.5, p.y * 0.25 + 0.5, 1.0); }`, { depth: true, stage: 'screen' });
    const at = shot(root, camera, { passes: [far] });
    // the wall's near face is at z = -5: the point (1, 0.5, -5) of the eye's space
    const [x, y] = where(camera, [1, 0.5, -5]);
    out.depth = { middle: at(64, 64), aside: at(x, y), asideAt: [x, y] };
    // the same through a camera with no perspective
    const flat = new Camera(); flat.ortho(-2, 2, -2, 2, 0.5, 50); flat.place([0, 0, 0], [0, 0, -1]);
    const [fx, fy] = where(flat, [1, 0.5, -5]);
    out.depthFlat = { middle: shot(root, flat, { passes: [far] })(64, 64), aside: shot(root, flat, { passes: [far] })(fx, fy) };
    // several samples a pixel: the depth a pass reads is still the scene's
    out.depthSmooth = shot(root, camera, { samples: 4, passes: [far] })(64, 64);
    out.depthPlain = shot(root, camera, { samples: 0, passes: [far] })(64, 64);
  }

  // ── ambient occlusion: a white box on a white floor, lit the same everywhere ──
  {
    const camera = new Camera(); camera.perspective(40, 1, 0.5, 60); camera.place([0, 7, 7], [0, 0.5, 0]);
    const root = new Node(); root.add(mesh(ground(14), '#ffffff')); root.add(mesh(box(2, 2, 2), '#ffffff', [0, 1, 0]));
    const look = (at) => ({ foot: at(...where(camera, [0, 0, 1.12])), open: at(...where(camera, [-4, 0, 3])), top: at(...where(camera, [0, 2, 0])) });
    out.ao = {
      plain: look(shot(root, camera, {}, [1, 1, 1])),
      on: look(shot(root, camera, { passes: [ambientOcclusion({ radius: 1 })] }, [1, 1, 1])),
      strong: look(shot(root, camera, { passes: [ambientOcclusion({ radius: 1, strength: 2 })] }, [1, 1, 1])),
      half: look(shot(root, camera, { passes: [ambientOcclusion({ radius: 1, scale: 0.5, samples: 8 })] }, [1, 1, 1])),
      only: look(shot(root, camera, { passes: [ambientOcclusion({ radius: 1, only: true })] }, [0.2, 0.4, 0.8])),
    };
    // a camera with no perspective sees the same crease
    const flat = new Camera(); flat.ortho(-5, 5, -5, 5, 0.5, 60); flat.place([0, 7, 7], [0, 0.5, 0]);
    const f = shot(root, flat, { passes: [ambientOcclusion({ radius: 1 })] }, [1, 1, 1]);
    out.aoFlat = { foot: f(...where(flat, [0, 0, 1.12])), open: f(...where(flat, [-4, 0, 3])) };
  }

  // ── depth of field: white bars near (the left half) and far (the right half), the same size in the picture ──
  {
    const camera = new Camera(); camera.perspective(40, 1, 0.5, 80); camera.place([0, 0, 0], [0, 0, -1]);
    const root = new Node();
    const bars = (z, side) => { const s = z / 4; for (let i = 0; i < 4; i++) root.add(mesh(box(0.12 * s, 1.6 * s, 0.02), '#ffffff', [side * (0.25 + i * 0.3) * s, 0, -z])); };
    bars(4, -1); bars(24, 1);
    // how many pixels of a row are neither dark nor bright: an edge that is sharp has few
    const soft = (at) => { const mid = (r) => r.filter((v) => v > 50 && v < 205).length; return { near: mid(at.row(64, 0, 64)), far: mid(at.row(64, 64, 128)), nearTop: Math.max(...at.row(64, 0, 64)), farTop: Math.max(...at.row(64, 64, 128)) }; };
    out.dof = {
      plain: soft(shot(root, camera, { samples: 0 })),
      near: soft(shot(root, camera, { samples: 0, passes: [depthOfField({ focus: 4, aperture: 0.06, most: 0.06, samples: 32 })] })),
      far: soft(shot(root, camera, { samples: 0, passes: [depthOfField({ focus: () => 24, aperture: 0.06, most: 0.06, samples: 32 })] })),
    };
  }

  // ── smooth edges: a white box turned a little, drawn with one sample a pixel ──
  {
    const camera = new Camera(); camera.ortho(-2, 2, -2, 2, 0.1, 50); camera.place([0, 0, 10], [0, 0, 0]);
    const root = new Node(); root.add(mesh(rotateZ(box(2, 2, 0.5), 0.3), '#ffffff'));
    const between = (at) => ({ steps: at.count((r) => r > 10 && r < 245), inside: at(64, 64), outside: at(4, 4) });
    out.fxaa = { plain: between(shot(root, camera, { samples: 0 })), on: between(shot(root, camera, { samples: 0, passes: [fxaa()] })) };
  }

  // ── edges smoothed over several frames: the same box, one sample a pixel, eight pictures each drawn a little aside and added up ──
  {
    const camera = new Camera(); camera.ortho(-2, 2, -2, 2, 0.1, 50); camera.place([0, 0, 10], [0, 0, 0]);
    const root = new Node(); root.add(mesh(rotateZ(box(2, 2, 0.5), 0.3), '#ffffff'));
    // how much of each pixel the box really covers: sixty-four looks a pixel, worked out here (the box's middle at cx, in pixels from the picture's middle)
    const covered = (cx) => { const c = Math.cos(0.3), s = Math.sin(0.3), out = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const wx = ((x + (i + 0.5) / 8) / W * 4 - 2) - cx, wy = 2 - (y + (j + 0.5) / 8) / H * 4, a = wx * c + wy * s, b = -wx * s + wy * c; if (Math.abs(a) < 1 && Math.abs(b) < 1) n++; } out[y * W + x] = n / 64; } return out; };
    const read = () => { renderer.flush(); return readPixels(renderer).data; };
    // how far a picture is from the truth, over the pixels the box's edge runs through; and what it shows deep inside and far outside.
    // (What is read back is written for a screen; half the light is not half the number: turned back into light first.)
    const light = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    const off = (px, truth) => {
      let sum = 0, n = 0, wrong = 0;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x, t = truth[i], v = light(px[i * 4] / 255);
        if (t > 0 && t < 1) { sum += Math.abs(v - t); n++; continue; }
        let deep = true; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (truth[i + j * W + k] !== t) deep = false;       // nothing but box, or nothing but background, all round
        if (deep && Math.abs(v - t) > 0.02) wrong++;
      }
      return { edge: +(sum / n).toFixed(4), pixels: n, elsewhere: wrong };
    };
    const still = covered(0), asked = [];
    const one = createLens({ bloom: 0, tone: 'none', samples: 0 })({ renderer, scene: root, camera, background: () => [0, 0, 0] });
    one.setPixelRatio(1); one.setSize(W, H); one.render(0); const plain = off(read(), still); one.dispose();
    const lens = createLens({ bloom: 0, tone: 'none', samples: 0, passes: [taa({ frames: 8 })] })({ renderer, scene: root, camera, background: () => [0, 0, 0], invalidate: (who, why) => asked.push(who + ': ' + why) });
    lens.setPixelRatio(1); lens.setSize(W, H);
    const lensWas = [camera.projection[12], camera.projection[13]];
    let pictures = 0; do { asked.length = 0; lens.render(0); pictures++; } while (asked.length && pictures < 40);       // it asks for the pictures it needs, then no more
    const settled = off(read(), still), put = [camera.projection[12], camera.projection[13]], frames = lens.passes[0].frames, said = asked.length;
    // the camera steps eight pixels aside: what was added up goes with it, and one more picture is as smooth
    camera.place([0.25, 0, 10], [0.25, 0, 0]); lens.render(0);
    const moved = off(read(), covered(-0.25));
    out.taa = { plain, settled, moved, pictures, frames, said, lensWas, put, kind: lens.passes[0].kind };
    lens.dispose();
  }

  // ── an outline: a red box, its right part behind a blue one ──
  {
    const camera = new Camera(); camera.ortho(-2, 2, -2, 2, 0.1, 50); camera.place([0, 0, 10], [0, 0, 0]);
    const root = new Node(), red = mesh(box(2, 2, 0.5), '#ff0000'), blue = mesh(box(1.2, 3, 0.5), '#0000ff', [1, 0, 2]), group = new Node();
    group.add(red); root.add(group); root.add(blue);
    const look = (options) => { const at = shot(root, camera, { samples: 0, passes: [outline(options)] }, [0, 0, 0]); return { left: at(30, 64), away: at(14, 64), inside: at(50, 64), top: at(50, 30), behind: at(98, 64), behindTop: at(86, 30), onBlue: at(105, 64), green: at.count((r, g, b) => g > 200 && r < 60 && b < 60) }; };
    out.outline = {
      none: look({ of: null, colour: '#00ff00' }),
      on: look({ of: red, colour: '#00ff00', width: 3, hidden: 1, hiddenColour: '#ffff00' }),
      group: look({ of: () => [group], colour: '#00ff00', width: 3, hidden: 0 }),
      wide: look({ of: new Set([red]), colour: '#00ff00', width: 6, hidden: 0 }),
      fill: look({ of: red, colour: '#00ff00', width: 3, hidden: 0, fill: 0.5 }),
      both: look({ of: [red, blue], colour: '#00ff00', width: 3 }),
    };
    out.layers = [red.layers, blue.layers, group.layers].join();
  }

  // ── colour: three squares, red, green and blue (and a darker red), through a table that turns each into the next ──
  {
    const camera = new Camera(); camera.ortho(-2, 2, -2, 2, 0.1, 50); camera.place([0, 0, 10], [0, 0, 0]);
    const root = new Node();
    root.add(mesh(box(1, 1, 0.2), '#ff0000', [-1.5, 1, 0])); root.add(mesh(box(1, 1, 0.2), '#00ff00', [0, 1, 0])); root.add(mesh(box(1, 1, 0.2), '#0000ff', [1.5, 1, 0]));
    root.add(mesh(box(1, 1, 0.2), '#800000', [-1.5, -1, 0])); root.add(mesh(box(1, 1, 0.2), '#ff8000', [0, -1, 0]));
    const lines = ['LUT_3D_SIZE 2'];
    for (let b = 0; b < 2; b++) for (let g = 0; g < 2; g++) for (let r = 0; r < 2; r++) lines.push(`${b} ${r} ${g}`);
    const turn = cubeLUT(lines.join('\n'));
    const look = (passes) => { const at = shot(root, camera, { samples: 0, passes }); return { red: at(16, 32), green: at(64, 32), blue: at(112, 32), dark: at(16, 96), orange: at(64, 96) }; };
    out.grade = {
      plain: look([]),
      turned: look([grade({ lut: turn })]),
      halfway: look([grade({ lut: turn, strength: 0.5 })]),
      grey: look([grade({ saturation: 0 })]),
      bright: look([grade({ brightness: 0.2 })]),
      tinted: look([grade({ tint: '#ff0000' })]),
      contrast: look([grade({ contrast: 0.5 })]),
    };
    // a pass of one's own on the finished colours, after another: the negative of the turned picture
    const negative = lensPass('in vec2 vUv; out vec4 o; uniform sampler2D tColor; uniform float uMuch; void main() { vec4 c = texture(tColor, vUv); o = vec4(mix(c.rgb, 1.0 - c.rgb, uMuch), 1.0); }', { stage: 'screen', uniforms: { uMuch: { value: 1 } } });
    out.chain = look([grade({ lut: turn }), negative]);
    // and one on light, before the film curve: twice the light
    const twice = lensPass('in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = vec4(texture(tColor, vUv).rgb * 2.0, 1.0); }');
    out.light = look([twice, twice]);
  }

  // ── reflections: a post, red below and green above, stands on a black floor; the eye looks down at the floor in front of it ──
  {
    const eye = [0, 2, 6], camera = new Camera(); camera.perspective(40, 1, 0.5, 50); camera.place(eye, [0, 0.4, 0.8]);
    const root = new Node(), floor = mesh(box(12, 0.2, 12), '#000000', [0, -0.1, 0]);
    root.add(floor); root.add(mesh(box(1, 1, 1), '#ff0000', [0, 0.5, 0])); root.add(mesh(box(1, 1, 1), '#00ff00', [0, 1.5, 0]));
    // where on the floor the eye sees, mirrored, a point of the post's front that is h up: on the line from the eye to that point's image under the floor
    const mirrored = (h, x = 0) => { const s = eye[1] / (eye[1] + h); return [eye[0] + s * (x - eye[0]), 0, eye[2] + s * (0.5 - eye[2])]; };
    const places = { red: mirrored(0.5), green: mirrored(1.5), edge: mirrored(1.08), aside: [1.2, 0, 2], post: [0, 0.5, 0.5] };
    const read = (options) => { const at = shot(root, camera, { samples: 0, passes: options ? [reflections(options)] : [] }); const seen = {}; for (const k in places) seen[k] = at(...where(camera, places[k])); return seen; };
    out.mirror = { where: Object.fromEntries(Object.entries(places).map(([k, p]) => [k, where(camera, p).map((v) => Math.round(v))])), plain: read(null), floor: read({ of: floor, fresnel: 1 }), water: read({ of: floor }), every: read({ fresnel: 1 }), nothing: read({ of: [], fresnel: 1 }), half: read({ of: () => floor, fresnel: 1, strength: 0.5 }), rough: read({ of: floor, fresnel: 1, roughness: 1 }) };
  }

  // ── the blur of a moving eye: a white bar on black, five units off; the eye steps aside between two pictures ──
  {
    const root = new Node(); root.add(mesh(box(0.5, 6, 0.1), '#ffffff', [0, 0, -5]));
    // how many pixels of the middle row are neither black nor white after the second picture
    const soft = (options, step) => {
      const camera = new Camera(); camera.perspective(40, 1, 0.5, 50); camera.place([0, 0, 0], [0, 0, -1]);
      const lens = createLens({ bloom: 0, tone: 'none', samples: 0, passes: [motionBlur(options)] })({ renderer, scene: root, camera, background: () => [0, 0, 0] });
      lens.setPixelRatio(1); lens.setSize(W, H); lens.render(0.016);
      camera.place([step, 0, 0], [step, 0, -1]); lens.render(0.016); renderer.flush();
      const px = readPixels(renderer).data; lens.dispose();
      let between = 0, white = 0; for (let x = 0; x < W; x++) { const v = px[(64 * W + x) * 4]; if (v > 20 && v < 235) between++; else if (v >= 235) white++; }
      return { between, white };
    };
    // the bar moves 0.3 / 5 of the way across what the eye sees at that distance: 10.5 pixels of the 128
    out.smear = { still: soft({ most: 0.2 }, 0), moved: soft({ most: 0.2 }, 0.3), half: soft({ most: 0.2, strength: 0.5 }, 0.3), held: soft({ most: 0.02 }, 0.3), none: soft({ most: 0.2, strength: 0 }, 0.3) };
    // a thing that moves by itself: the eye stays, the bar steps aside between two pictures; a second bar beside it stays where it is
    const thing = (options, step, eyeStep = 0) => {
      const scene = new Node(), bar = mesh(box(0.5, 6, 0.1), '#ffffff', [0, 0, -5]); scene.add(bar); scene.add(mesh(box(0.5, 6, 0.1), '#ffffff', [-1.4, 0, -5]));
      const camera = new Camera(); camera.perspective(40, 1, 0.5, 50); camera.place([0, 0, 0], [0, 0, -1]);
      const lens = createLens({ bloom: 0, tone: 'none', samples: 0, passes: [motionBlur(options)] })({ renderer, scene, camera, background: () => [0, 0, 0] });
      lens.setPixelRatio(1); lens.setSize(W, H); lens.render(0.016);
      bar.position[0] = step; camera.place([eyeStep, 0, 0], [eyeStep, 0, -1]); lens.render(0.016); renderer.flush();
      const px = readPixels(renderer).data; lens.dispose();
      // pixels of the middle row that are neither black nor white: of the bar that stays (left of pixel 40) and of the one that moved
      let stays = 0, moves = 0, reach = 0; for (let x = 0; x < W; x++) { const v = px[(64 * W + x) * 4]; if (v > 20 && v < 235) { if (x < 40) stays++; else { moves++; reach = x; } } }
      return { stays, moves, reach };
    };
    out.things = { blind: thing({ most: 0.2 }, 0.3), seen: thing({ most: 0.2, objects: true }, 0.3), half: thing({ most: 0.2, objects: true, strength: 0.5 }, 0.3), still: thing({ most: 0.2, objects: true }, 0), eye: thing({ most: 0.2, objects: true }, 0, 0.3), with: thing({ most: 0.2, objects: true }, 0.3, 0.3) };
  }

  // ── everything at once, with the glow and the film curve: it draws, and nothing is left behind ──
  {
    const camera = new Camera(); camera.perspective(40, 1, 0.5, 60); camera.place([0, 7, 7], [0, 0.5, 0]);
    const root = new Node(), b = mesh(box(2, 2, 2), '#ff8040', [0, 1, 0]); root.add(mesh(ground(14), '#ffffff')); root.add(b);
    const lens = createLens({ passes: [ambientOcclusion(), reflections({ strength: 0.5 }), depthOfField({ focus: 9 }), motionBlur(), outline({ of: b }), fxaa(), grade({ saturation: 1.2 })] })({ renderer, scene: root, camera, background: () => [0.1, 0.1, 0.2] });
    lens.setPixelRatio(1); lens.setSize(W, H); lens.render(0.016); lens.setSize(96, 96); lens.render(0.016); lens.setSize(W, H); lens.render(0.016); renderer.flush();
    const px = readPixels(renderer).data; let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 90) lit++;
    lens.dispose();
    out.all = { lit, box: [px[(64 * W + 64) * 4], px[(64 * W + 64) * 4 + 1], px[(64 * W + 64) * 4 + 2]] };
  }
  globalThis.__lens = out;
})().catch((e) => { globalThis.__lens = { error: String((e && e.stack) || e) }; });
