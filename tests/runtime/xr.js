/**
 * 1.0 in @clarity-js/gl: a scene in a headset. A fake headset (xr-fake.js) stands in for WebXR
 * and a fake WebGL context for the GPU: what is asked of the browser, where each eye is drawn
 * and from where, what a controller points at and presses, and how the page's clock follows
 * the headset's beat. The same on a real WebGL2 context is in tests/e2e.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';
import { installFakeXR } from './xr-fake.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-4) => Math.abs(a - b) <= e;

const SOURCE = `
  component App() {
    state clicks = 0
    state over = ""
    render {
      <div>
        <p id="clicks">{ clicks }</p><p id="over">{ over }</p>
        <Scene xr={ immersive } camera={ { position: [0, 2, 6], lookAt: [0, 2, 0], near: 0.2, far: 80 } } onCreated={ globalThis.__created }>
          <Mesh name="door" geometry="box" args={ [1, 1, 1] } position={ [0, 1.4, 2] } on:click={ clicks = clicks + 1 } onPointerOver={ () => { over = "door" } } onPointerOut={ () => { over = "" } } />
          <XRController hand="right" ray>
            <Mesh name="wand" geometry="box" args={ [0.02, 0.02, 0.2] } />
          </XRController>
        </Scene>
      </div>
    }
  }`;

t('XR1: a scene with xr goes into a headset: what it asks of the browser, a picture for each eye from where the head is, on the headset\'s beat, and out again as it was', async () => {
  const kit = await glForTests(), GL = kit.GL;
  const fake = installFakeXR(globalThis, { width: 200, height: 100 });
  let other = 0;
  kit.G.defaultBackend(() => { other++; return null; });      // the page prefers another way to the GPU
  const m = await kit.mountWith(SOURCE, {}, 'XRController, immersive');
  kit.G.defaultBackend(null);
  try {
    const api = m.api(), xr = api.xr, gl = m.gl();
    assert(xr && api.backend === 'webgl2' && other === 0, 'the scene has a way in, and is drawn with WebGL2 whatever the page prefers: a headset takes its pictures from WebGL');
    assertEqual((await xr.supported('immersive-vr')) + ' ' + (await xr.supported('immersive-ar')), 'true false', 'what the device can do is asked of the browser');
    m.step();
    const before = { projection: Array.from(api.camera.projection), world: Array.from(api.camera.world) };
    const seen = []; let bound = null;
    gl.bindFramebuffer = (target, fb) => { bound = fb; };
    gl.viewport = (...v) => { if (bound && bound.fake) seen.push(v.join()); };
    const drawsAt = () => gl.log.draws;

    const session = await xr.enter('immersive-vr', { features: ['hand-tracking'], scale: 0.5 });
    assert(session === fake.session && xr.session === session && xr.presenting.get() === true && xr.mode === 'immersive-vr' && xr.blend === 'opaque', 'in');
    assertEqual(fake.asked.mode + ' ' + fake.asked.options.optionalFeatures.join(), 'immersive-vr local-floor,hand-tracking');
    const layer = session.renderState.baseLayer;
    assert(layer && layer.options.framebufferScaleFactor === 0.5 && layer.options.alpha === false, 'the headset is given a layer of the scene\'s own context');
    assertEqual(session.renderState.depthNear + ' ' + session.renderState.depthFar, '0.2 80', 'near and far are the camera\'s');
    assert(GL.clock.driven, 'the page\'s clock takes its frames from the headset');
    assertEqual(xr.origin.position.join() + ' ' + xr.origin.rotation[1].toFixed(3), '0,0,6 0.000', 'the player stands under the scene\'s camera, facing the way it faces');

    // a frame() callback hears the headset's beat
    const beats = []; const stop = GL.frame((dt) => beats.push(Math.round(dt * 1000)));
    GL.clock.resume();                                  // the tests hold the clock; a headset needs it running
    fake.head = { position: [0.5, 1.7, 0], yaw: 0, pitch: 0 };
    const d0 = drawsAt(), r0 = api.renders;
    fake.frame(1000); fake.frame(1011);
    assertEqual(api.renders - r0, 2, 'a picture for every frame of the headset');
    assertEqual(beats.join(), '0,11', 'and the clock moves by the headset\'s time');
    assertEqual(seen.slice(-3).join(' | '), '0,0,200,100 | 0,0,100,100 | 100,0,100,100', 'the headset\'s picture is cleared whole, then each eye is drawn in its half');
    assertEqual((drawsAt() - d0) / 2, 2, 'the door is drawn twice a frame, once for each eye (no hand is there: what a hand holds is not drawn)');
    assert(api.why.includes('in the headset'), 'why: ' + api.why.join(' | '));
    // from where: the camera is left at the head (the first eye), in the world: the origin's place and the head's
    const w = api.camera.world;
    assert(near(w[12], 0.5 - 0.032) && near(w[13], 1.7) && near(w[14], 6), 'the eye is where the head is, on the floor the origin stands on: ' + [w[12], w[13], w[14]]);
    assert(near(api.camera.projection[5], 1) && near(api.camera.projection[0], 1), 'through the headset\'s own lens (90 degrees)');
    // the player is moved by moving the floor under them
    xr.origin.position[0] = 10; fake.frame(1022);
    assert(near(api.camera.world[12], 10.5 - 0.032), 'the origin moved, the eye with it');
    // the headset loses track: nothing is drawn into it, and nothing breaks
    fake.tracking = false; const lost = seen.length; fake.frame(1033); assertEqual(seen.length, lost, 'no pose, no picture'); fake.tracking = true;

    // out: by the headset's own button
    stop();
    await session.end();
    assert(!xr.presenting.get() && xr.session === null && !GL.clock.driven, 'out, and the clock is the window\'s again');
    assertEqual(Array.from(api.camera.projection).join(), before.projection.join(), 'the camera is as it was');
    assertEqual(Array.from(api.camera.world).join(), before.world.join());
    GL.clock.pause(); m.step();
    assert(api.why.includes('back from the headset'), 'and the page gets its picture back: ' + api.why.join(' | '));

    // where you say the player stands is kept; a device with no floor is asked for 'local'
    xr.place([1, 0, 2], Math.PI / 2); fake.noFloor = true;
    await xr.enter();
    assertEqual(xr.origin.position.join() + ' ' + xr.origin.rotation[1].toFixed(3), '1,0,2 1.571');
    await xr.exit();
    assertEqual(fake.ended + ' ' + xr.presenting.get(), '2 false', 'exit() ends the session');
    // a scene taken down while in the headset ends it
    await xr.enter(); m.unmount();
    assertEqual(fake.ended, 3);
  } finally { try { m.unmount(); } catch {} fake.remove(); kit.GL._resetClock(); }
});

t('XR2: a controller is two nodes that follow it, what it points at hears pointerover, its trigger is a click, and <XRController> holds things in the hand', async () => {
  const kit = await glForTests(), GL = kit.GL;
  const fake = installFakeXR(globalThis);
  const m = await kit.mountWith(SOURCE, {}, 'XRController, immersive');
  try {
    const api = m.api(), xr = api.xr;
    m.step();
    const right = xr.controller('right'), left = xr.controller('left');
    assert(right.grip.parent === xr.origin && right.ray.parent === xr.origin && !right.grip.visible && !right.connected.get(), 'before the headset: the hands are there, unseen');
    const wand = kit.find(m.scene, 'wand');
    let up = wand; while (up && up !== right.grip) up = up.parent;
    assert(up === right.grip, 'what <XRController> holds hangs on the grip');
    assert(right.line && right.line.parent === right.ray && right.line.pickable === false, 'ray: a line along where it points');

    xr.place([0, 0, 6]);
    await xr.enter();
    GL.clock.resume();
    // the right hand at shoulder height, pointing straight ahead (-z): at the door, 4 m on
    fake.hands = [{ handedness: 'right', position: [0, 1.4, 0], yaw: 0, pitch: 0 }];
    fake.frame(1000);
    assert(right.connected.get() && right.grip.visible && right.ray.visible && !left.connected.get() && !left.grip.visible, 'the hand the headset knows of is seen; the other is not');
    assert(near(right.ray.world[12], 0) && near(right.ray.world[13], 1.4) && near(right.ray.world[14], 6), 'it is where the hand is, on the floor the origin stands on');
    assert(right.hit && right.hit.node.name === 'door' && near(right.hit.distance, 3.5), 'it points at the door: ' + (right.hit && right.hit.distance));
    await flush();
    assertEqual(m.app.querySelector('#over').textContent, 'door', 'pointerover');
    assert(near(right.line.scale[2], 3.5) && near(right.line.position[2], -1.75), 'the line ends at the door');
    fake.press('right'); await flush();
    assertEqual(m.app.querySelector('#clicks').textContent, '1', 'the trigger is a click');
    // pointing away: pointerout, a press is nobody's click, and the line is its own length again
    fake.hands = [{ handedness: 'right', position: [0, 1.4, 0], yaw: Math.PI / 2, pitch: 0 }];
    fake.frame(1011); await flush();
    assertEqual(m.app.querySelector('#over').textContent, '', 'pointerout');
    fake.press('right'); await flush();
    assertEqual(m.app.querySelector('#clicks').textContent, '1');
    assert(right.hit === null && near(right.line.scale[2], 1.5));
    // the hand is put down: it is not drawn; and the session's end tidies up
    fake.hands = []; fake.frame(1022);
    assert(!right.connected.get() && !right.grip.visible);
    await xr.exit();
    assert(!xr.presenting.get() && !right.ray.visible);
  } finally { try { m.unmount(); } catch {} fake.remove(); kit.GL._resetClock(); }
});

t('XR3: the clock can be driven by another source of frames, and goes back to the window; a frame asked of the old source is not run', async () => {
  const kit = await glForTests(), GL = kit.GL;
  GL._resetClock();
  const queue = [], seen = [];
  const stop = GL.frame((dt) => seen.push(Math.round(dt * 1000)));
  GL.clock.drive((cb) => queue.push(cb));
  assert(GL.clock.driven && queue.length === 1, 'a frame was asked of the new source');
  queue.shift()(500); queue.shift()(516);
  assertEqual(seen.join(), '0,16', 'its times are the clock\'s');
  const stale = queue.shift();
  GL.clock.drive(null);
  assert(!GL.clock.driven);
  stale(532);
  assertEqual(seen.length, 2, 'the old source\'s late frame is dropped');
  stop(); GL._resetClock();
});

// a hand, as a headset would give it: the wrist at `base`, the thumb to one side, four fingers in a row, each joint 2 cm further on
const handAt = (base, { thumb = -0.07 } = {}) => {
  const out = [[base[0], base[1], base[2]]];
  for (let k = 1; k <= 4; k++) out.push([base[0] + thumb, base[1], base[2] - 0.02 * k]);
  for (let f = 1; f <= 4; f++) for (let k = 1; k <= 5; k++) out.push([base[0] + 0.03 * f, base[1], base[2] - 0.02 * k]);
  return out;
};

const HANDS_SOURCE = `
  component App() {
    state pinches = 0
    state releases = 0
    render {
      <div>
        <p id="pinches">{ pinches }</p><p id="releases">{ releases }</p>
        <Scene xr={ immersive } camera={ { position: [0, 2, 6], lookAt: [0, 2, 0] } } onCreated={ globalThis.__created }>
          <XRHand hand="left" color="#ffcc99" onPinch={ () => { pinches = pinches + 1 } } onRelease={ () => { releases = releases + 1 } } />
          <XRHand hand="right" joint="index-finger-tip" show={ false }>
            <Mesh name="thimble" geometry="box" args={ [0.01, 0.01, 0.01] } />
          </XRHand>
        </Scene>
      </div>
    }
  }`;

t('XR4: a hand the headset sees itself: 25 joints each frame, drawn bead by bead, a node that rides on a joint, and a pinch that closes at 2 cm and opens at 4', async () => {
  const kit = await glForTests(), GL = kit.GL;
  const fake = installFakeXR(globalThis);
  const m = await kit.mountWith(HANDS_SOURCE, {}, 'XRHand, immersive');
  try {
    const api = m.api(), xr = api.xr;
    m.step();
    assertEqual(kit.G.JOINTS.length + ' ' + kit.G.JOINTS[0] + ' ' + kit.G.JOINTS[4] + ' ' + kit.G.JOINTS[9] + ' ' + kit.G.JOINTS[24], '25 wrist thumb-tip index-finger-tip pinky-finger-tip', 'the joints, in WebXR\'s order');
    assertEqual(kit.G.JOINTS.join(), fake.JOINTS.join());
    const left = xr.controller('left'), right = xr.controller('right');
    const skin = kit.find(m.scene, 'xr-hand-left'), tip = right.joint('index-finger-tip'), thimble = kit.find(m.scene, 'thimble');
    assert(skin && skin.parent === xr.origin && skin.geometry.instances === 0 && skin.pickable === false, 'the hand is in the scene, and not drawn before the headset sees one');
    assert(!kit.find(m.scene, 'xr-hand-right'), 'show={ false }: that hand is not drawn');
    let up = thimble; while (up && up !== tip) up = up.parent;
    assert(up === tip && tip.parent === xr.origin && tip.visible === false, 'what the hand carries hangs on the joint it names');
    assert(!left.tracked.get() && left.pinch === 0, 'not tracked yet');

    xr.place([0, 0, 6]);
    await xr.enter();
    assert(fake.asked.options.optionalFeatures.includes('hand-tracking'), 'the scene asks for hand tracking itself: ' + fake.asked.options.optionalFeatures);
    GL.clock.resume();
    const L = handAt([-0.2, 1.3, -0.3]), R = handAt([0.2, 1.3, -0.3]);
    R[9] = [0.23, 1.3, -0.4, 0.8];                     // the tip of the first finger, turned 0.8 rad about y
    fake.hands = [{ handedness: 'left', position: [-0.2, 1.3, -0.3], joints: L, radius: 0.009 }, { handedness: 'right', position: [0.2, 1.3, -0.3], joints: R }];
    fake.frame(1000);
    assert(left.tracked.get() && right.tracked.get() && left.connected.get(), 'tracked');
    const j = left.joints;
    assert(near(j[12], -0.2) && near(j[13], 1.3) && near(j[14], -0.3) && near(j[24 * 16 + 12], -0.2 + 0.12) && near(j[24 * 16 + 14], -0.4), 'a matrix for each joint, in the player\'s space');
    assert(near(left.radii[0], 0.009) && near(right.radii[3], 0.01), 'and how thick the hand is there');
    assertEqual(skin.geometry.instances, 97, '25 joints and three beads along each of the 24 bones');
    const M = skin.geometry.attributes.instanceMatrix.data;
    assert(near(M[0], 0.009) && near(M[5], 0.009) && near(M[10], 0.009) && near(M[12], -0.2) && near(M[14], -0.3) && M[15] === 1, 'a bead at the wrist, as thick as the wrist');
    // the second joint (the thumb's first) and the bead a quarter of the way back to the wrist
    assert(near(M[16 + 12], -0.27) && near(M[16 + 14], -0.32) && near(M[32 + 12], -0.27 + 0.07 * 0.25) && near(M[32 + 14], -0.32 + 0.02 * 0.25), 'beads along the bone to the joint it hangs on: ' + [M[44], M[46]]);
    assert(tip.visible && near(tip.position[0], 0.23) && near(tip.position[2], -0.4) && near(tip.quaternion[1], Math.sin(0.4)) && near(tip.quaternion[3], Math.cos(0.4)), 'the joint\'s node is where the joint is, turned as it is: ' + Array.from(tip.quaternion));
    assert(near(tip.world[12], 0.23) && near(tip.world[14], 5.6), 'on the floor the origin stands on');

    // a pinch: the thumb's tip comes to the first finger's
    assert(!left.pinching.get() && left.pinch === 0, 'apart');
    const pinchAt = (d) => { L[4] = [L[9][0] - d, L[9][1], L[9][2]]; fake.frame(1000 + d * 1e4); };
    pinchAt(0.03); assert(!left.pinching.get() && near(left.pinch, (0.06 - 0.03) / 0.045), '3 cm: nearly: ' + left.pinch);
    pinchAt(0.01); await flush();
    assert(left.pinching.get() && left.pinch === 1, '1 cm: a pinch');
    assertEqual(m.app.querySelector('#pinches').textContent + ' ' + m.app.querySelector('#releases').textContent, '1 0', 'onPinch');
    pinchAt(0.03); await flush();
    assert(left.pinching.get(), '3 cm again: still held (it opens at 4)');
    pinchAt(0.05); await flush();
    assertEqual(m.app.querySelector('#pinches').textContent + ' ' + m.app.querySelector('#releases').textContent + ' ' + left.pinching.get(), '1 1 false', 'onRelease');

    // a browser without fillPoses(): the joints are asked for one by one
    fake.fill = false; L[0] = [-0.25, 1.2, -0.3]; fake.frame(2000);
    assert(left.tracked.get() && near(left.joints[12], -0.25) && near(left.joints[13], 1.2) && near(left.radii[5], 0.009), 'the same, the slow way');
    // the headset loses a joint, then the hand
    L[7] = null; fake.frame(2011);
    assert(!left.tracked.get() && skin.geometry.instances === 0 && right.tracked.get(), 'a joint it cannot see: the hand is not drawn');
    fake.hands = []; fake.frame(2022);
    assert(!right.tracked.get() && tip.visible === false && !right.connected.get(), 'no hands: nothing rides on them');
    await xr.exit();
    assert(!left.tracked.get() && skin.geometry.instances === 0, 'out');
  } finally { m.unmount(); fake.remove(); }
});

const AR_SOURCE = `
  component App() {
    state found = "no"
    state placed = 0
    render {
      <div>
        <p id="found">{ found }</p><p id="placed">{ placed }</p>
        <Scene xr={ immersive } onCreated={ globalThis.__created }>
          <XRHitTest onFound={ () => { found = "yes" } } onLost={ () => { found = "no" } } onSelect={ (e) => { placed = placed + 1; globalThis.__select(e) } } />
          <XRHitTest from="right"><Mesh name="mark" geometry="box" args={ [0.1, 0.01, 0.1] } /></XRHitTest>
        </Scene>
      </div>
    }
  }`;

t('XR5: AR: a surface is looked for where the viewer, a hand or a finger points; a mark sits on it; a press there gives the place, and an anchor holds it', async () => {
  const kit = await glForTests(), GL = kit.GL;
  const fake = installFakeXR(globalThis, { modes: ['immersive-vr', 'immersive-ar'], blend: 'alpha-blend' });
  const selects = []; globalThis.__select = (e) => selects.push(e);
  const m = await kit.mountWith(AR_SOURCE, {}, 'XRHitTest, immersive');
  try {
    const api = m.api(), xr = api.xr;
    m.step();
    const ring = kit.find(m.scene, 'xr-hit-viewer'), byHand = kit.find(m.scene, 'xr-hit-right'), mark = kit.find(m.scene, 'mark');
    assert(ring && ring.parent === xr.origin && !ring.visible && byHand && !byHand.visible, 'a node for each surface looked for, unseen');
    const within = (n) => (n.geometry ? 1 : 0) + (n.children || []).reduce((sum, c) => sum + within(c), 0);
    assertEqual(within(ring) + ' ' + within(byHand), '1 1', 'with no children of its own, a ring; with children, those and no ring');
    let up = mark; while (up && up !== byHand) up = up.parent;
    assert(up === byHand, 'its children are the mark');

    xr.place([0, 0, 0]);
    await xr.enter('immersive-ar');
    const asked = fake.asked.options.optionalFeatures;
    assert(asked.includes('hit-test') && asked.includes('anchors'), 'the scene asks for hit testing and anchors itself: ' + asked);
    GL.clock.resume();
    fake.frame(1000); await flush(); await flush();
    assertEqual(fake.sources.length + ' ' + (fake.sources[0] && fake.sources[0].space.kind), '1 viewer', 'the headset is asked once, for where the viewer looks; a hand that is not there is not asked about');
    fake.frame(1011);
    assert(!ring.visible && m.app.querySelector('#found').textContent === 'no', 'nothing found: no mark');

    fake.surface = { position: [0.2, 0, -1.5], yaw: 0.5 };
    fake.frame(1022); await flush();
    assert(ring.visible && near(ring.position[0], 0.2) && near(ring.position[1], 0) && near(ring.position[2], -1.5) && near(ring.quaternion[1], Math.sin(0.25)), 'the mark sits on the surface, turned as it is');
    assertEqual(m.app.querySelector('#found').textContent, 'yes', 'onFound');
    assertEqual(fake.sources.length, 1, 'and is not asked again');

    // a hand comes: where it points is looked for too
    fake.hands = [{ handedness: 'right', position: [0, 1.4, 0] }];
    fake.frame(1033); await flush(); await flush(); fake.frame(1044);
    assert(fake.sources.length === 2 && fake.sources[1].space.hand === fake.hands[0] && byHand.visible, 'from="right": along that hand\'s ray');

    // a press: the place, and an anchor to hold it
    fake.press('right'); await flush();
    assertEqual(m.app.querySelector('#placed').textContent + ' ' + selects.length, '1 1', 'onSelect');
    const e = selects[0];
    assert(near(e.position[0], 0.2) && near(e.position[2], -1.5) && near(e.quaternion[1], Math.sin(0.25)) && near(e.matrix[12], 0.2) && e.controller === xr.controller('right'), 'where: ' + e.position);
    const held = await e.anchor();
    assert(held.anchored === true && fake.made.length === 1 && held.node.parent === xr.origin && near(held.node.position[2], -1.5), 'an anchor is made there');
    fake.made[0].anchorSpace.anchor.position = [0.25, 0.02, -1.45];      // the headset learns the room better
    fake.frame(1055);
    assert(near(held.node.position[0], 0.25) && near(held.node.position[1], 0.02) && near(held.node.position[2], -1.45), 'what is anchored moves with the room, not with the first guess');
    held.remove();
    assert(fake.made[0].deleted && held.node.parent === null, 'remove() lets it go');
    fake.anchors = false; fake.frame(1066);
    const plain = await selects[0].anchor();
    assert(plain.anchored === false && near(plain.node.position[0], 0.2) && plain.node.parent === xr.origin, 'a device with no anchors: the place as it is known now');

    // lost, and a press on nothing
    fake.surface = null; fake.frame(1077); await flush();
    assert(!ring.visible && m.app.querySelector('#found').textContent === 'no', 'onLost');
    fake.press('right'); await flush();
    assertEqual(selects.length, 1, 'a press with no surface places nothing');

    // a finger on a phone's screen
    const touch = xr.hitTest({ from: 'screen' });
    fake.frame(1088); await flush(); await flush();
    assert(fake.sources[2] && fake.sources[2].transient && fake.sources[2].profile === 'generic-touchscreen', 'asked for as a transient input');
    fake.touch = { position: [1, 0, -1] }; fake.frame(1099);
    assert(touch.found.get() && touch.node.visible && near(touch.node.position[0], 1), 'where the finger touches');
    fake.touch = null; fake.frame(1110);
    assert(touch.node.visible && near(touch.node.position[0], 1), 'the finger lifts: the mark stays where it last touched');
    touch.stop();
    assert(fake.sources[2].cancelled && touch.node.parent === null, 'stop()');

    await xr.exit();
    assert(!byHand.visible && plain.node.parent === xr.origin, 'out: the marks go, what was placed stays');
  } finally { m.unmount(); fake.remove(); delete globalThis.__select; }
});

const LENS_SOURCE = `
  component App() {
    render {
      <Scene xr={ immersive } effects={ globalThis.__lens } camera={ { position: [0, 2, 6], lookAt: [0, 2, 0] } } onCreated={ globalThis.__created }>
        <Mesh name="door" geometry="box" args={ [1, 1, 1] } position={ [0, 1.4, 2] } />
      </Scene>
    }
  }`;

t('XR6: a scene\'s lens is used in VR: it is told the size of an eye, draws each eye into its half, and time passes once; in AR the scene is drawn plain', async () => {
  const kit = await glForTests(), GL = kit.GL;
  const fake = installFakeXR(globalThis, { width: 200, height: 100, modes: ['immersive-vr', 'immersive-ar'] });
  const lens = { sizes: [], ratios: [], dts: [], screens: [], plain: [] };
  globalThis.__lens = ({ renderer, scene, camera, lights }) => ({
    render(dt) { lens.dts.push(Math.round(dt * 1000)); lens.plain.push(lights.uniforms.uScreen.value); renderer.setTarget(null); lens.screens.push(renderer.width + 'x' + renderer.height); renderer.render(scene, camera); },
    setSize(w, h) { lens.sizes.push(w + 'x' + h); }, setPixelRatio(r) { lens.ratios.push(r); },
  });
  const m = await kit.mountWith(LENS_SOURCE, {}, 'immersive');
  try {
    const api = m.api(), xr = api.xr, gl = m.gl();
    m.step(); await flush(); m.step();
    assert(api.effects && lens.dts.length > 0, 'the page draws through the lens');
    const page = lens.sizes[lens.sizes.length - 1], w0 = api.renderer.width;
    const seen = []; let bound = null;
    gl.bindFramebuffer = (target, fb) => { bound = fb; };
    gl.viewport = (...v) => { if (bound && bound.fake) seen.push(v.join()); };

    await xr.enter('immersive-vr');
    GL.clock.resume();
    const n0 = lens.dts.length, d0 = gl.log.draws;
    fake.frame(1000); fake.frame(1016);
    assertEqual(lens.dts.slice(n0).join(), '0,0,16,0', 'the lens draws twice a frame, and is told the time once');
    assertEqual(lens.sizes[lens.sizes.length - 1] + ' ' + lens.ratios[lens.ratios.length - 1] + ' ' + lens.sizes.filter((s) => s === '100x100').length, '100x100 1 1', 'it is told the size of an eye, once');
    assertEqual(lens.screens.slice(-2).join(), '100x100,100x100', 'the renderer\'s screen is an eye');
    assertEqual([...new Set(seen)].join(' | '), '0,0,100,100 | 100,0,100,100', 'and what it draws to the screen lands in that eye\'s half of the headset\'s picture');
    assertEqual(lens.plain.slice(-2).join(), '0,0', 'materials leave the tone curve to the lens');
    assertEqual((gl.log.draws - d0) / 2, 2, 'the door, once for each eye');
    await xr.exit();
    assertEqual(lens.sizes[lens.sizes.length - 1] + ' ' + api.renderer.width, page + ' ' + w0, 'out: the lens and the screen are the page\'s again');

    // AR: the room is behind the picture, so the lens stays out of it
    await xr.enter('immersive-ar');
    const n1 = lens.dts.length, d1 = gl.log.draws; let screen = -1;
    const stop = GL.frame(() => {});
    seen.length = 0;
    fake.frame(2000);
    screen = api.lights.uniforms.uScreen.value;
    assertEqual(lens.dts.length - n1, 0, 'no lens');
    assertEqual((gl.log.draws - d1) + ' ' + seen.join(' | '), '2 0,0,200,100 | 0,0,100,100 | 100,0,100,100', 'drawn plain, each eye in its half');
    stop();
    await xr.exit();
  } finally { m.unmount(); fake.remove(); delete globalThis.__lens; }
});
