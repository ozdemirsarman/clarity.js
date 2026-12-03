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

const ROOM_SOURCE = `
  component App() {
    state on = true
    render {
      <div>
        <button id="off" on:click={ on = false }>{ "off" }</button>
        <Scene xr={ immersive } onCreated={ globalThis.__created }>
          <when cond={ on }><XRRoom hides light onAdd={ globalThis.__roomAdd } onChange={ globalThis.__roomChange } onRemove={ globalThis.__roomRemove } /></when>
          <Mesh name="ball" geometry="sphere" args={ [0.2, 12, 8] } position={ [0, 1, -3] } />
        </Scene>
      </div>
    }
  }`;

t('XR7: the room a headset knows: its planes and meshes become nodes under the player\'s origin that stay where the real things are, each with its shape and its name; a part that changes is made again, one that goes is taken away; with hides they are drawn as depth alone and first; the light estimated in the room is given to the scene\'s lights; and by hand, xrRoom() shows them in a material of one\'s own', async () => {
  const kit = await glForTests(), GL = kit.GL, { G } = kit;
  const fake = installFakeXR(globalThis, { modes: ['immersive-vr', 'immersive-ar'], blend: 'alpha-blend' });
  const told = []; for (const k of ['Add', 'Change', 'Remove']) globalThis['__room' + k] = (part) => told.push(k + ' ' + part.kind + ' ' + part.label);
  const m = await kit.mountWith(ROOM_SOURCE, {}, 'XRRoom, immersive');
  try {
    const api = m.api(), xr = api.xr;
    m.step();
    xr.place([0, 0, 0]);
    await xr.enter('immersive-ar');
    const asked = fake.asked.options.optionalFeatures;
    assert(asked.includes('plane-detection') && asked.includes('mesh-detection') && asked.includes('light-estimation'), 'the scene asks the headset for the room\'s planes, its meshes and its light: ' + asked);
    GL.clock.resume();
    const point = (x, z) => ({ x, y: 0, z, w: 1 });
    // a floor of four corners, told one way round and ending on its first point again; a wall, an L, told the other way; a table as a mesh
    const floor = { planeSpace: { anchor: { position: [0, 0, 0] } }, polygon: [point(-2, -2), point(2, -2), point(2, 2), point(-2, 2), point(-2, -2)], orientation: 'horizontal', lastChangedTime: 1, semanticLabel: 'floor' };
    const wall = { planeSpace: { anchor: { position: [0, 1.2, -2], yaw: 0, pitch: Math.PI / 2 } }, polygon: [point(0, 0), point(0, 2), point(1, 2), point(1, 1), point(2, 1), point(2, 0)], orientation: 'vertical', lastChangedTime: 5, semanticLabel: 'wall' };
    const table = { meshSpace: { anchor: { position: [1, 0.7, -1], yaw: 0.5 } }, vertices: new Float32Array([0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1]), indices: new Uint32Array([0, 2, 1, 0, 3, 2]), lastChangedTime: 2, semanticLabel: 'table' };
    fake.planes = [floor, wall]; fake.meshes = [table];
    fake.frame(1000); await flush();
    const room = kit.find(m.scene, 'xr-room'), parts = room.children;
    assert(room.parent === xr.origin && parts.length === 3, 'a node for each part of the room, under the player\'s origin: ' + parts.length);
    assertEqual(told.join(', '), 'Add plane floor, Add plane wall, Add mesh table', 'each is told of once, with its name');
    const [f, w, tb] = parts, tris = (n) => n.geometry.count / 3, near = (a, b) => Math.abs(a - b) < 1e-5;
    assertEqual(`${tris(f)} ${tris(w)} ${tris(tb)}`, '2 4 2', 'four corners: two triangles; an L of six corners: four; the mesh as it was given');
    // every triangle of a plane faces out of it (y), whichever way round the outline was told, and together they cover it
    for (const [n, area] of [[f, 16], [w, 3]]) {
      const p = n.geometry.attributes.position.data; let sum = 0;
      for (let i = 0; i < p.length; i += 9) { const up = (p[i + 6] - p[i]) * (p[i + 5] - p[i + 2]) - (p[i + 8] - p[i + 2]) * (p[i + 3] - p[i]); assert(up > 0, 'a triangle of a plane faces out of it'); sum += up / 2; }
      assert(near(sum, area), `the triangles cover the outline: ${sum} of ${area}`);
    }
    assert(near(w.position[1], 1.2) && near(w.position[2], -2) && near(w.quaternion[0], Math.sin(Math.PI / 4)) && near(tb.position[0], 1) && near(tb.quaternion[1], Math.sin(0.25)) && f.visible && w.visible && tb.visible, 'each stays where the real thing is, turned as it is');
    assert([f, w, tb].every((n) => n.material && n.material.colorWrite === false && n.material.depthWrite !== false && n.order < -1e8 && n.pickable === false) && f.material === w.material, 'hides: drawn as depth and nothing else, before everything else, and not to be picked');
    // the room is learned better: the table grows; the wall is no longer told of; the headset loses the floor for a frame
    table.vertices = new Float32Array([0, 0, 0, 2, 0, 0, 2, 0, 1, 0, 0, 1, 1, 0, 2]); table.indices = new Uint32Array([0, 2, 1, 0, 3, 2, 3, 4, 2]); table.lastChangedTime = 9;
    fake.planes = [floor]; floor.planeSpace = { nowhere: true };
    const before = tb.geometry;
    fake.frame(1011); await flush();
    assertEqual(told.slice(3).join(', '), 'Change mesh table, Remove plane wall', 'a part that changes is told of again, one that goes is told of going');
    assert(room.children.length === 2 && tris(tb) === 3 && tb.geometry !== before && !f.visible && tb.visible, 'the table has its new shape; the wall is gone; the floor, lost for now, is not drawn');
    // the light in the room: from where the brightest comes, and what comes from all round
    const sh = new Float32Array(27); sh[0] = 0.9; sh[1] = 0.8; sh[2] = 0.7; sh[3] = 0.2; sh[4] = 0.2; sh[5] = 0.2;
    fake.light = { primaryLightDirection: { x: 0, y: 0.8, z: 0.6 }, primaryLightIntensity: { x: 2, y: 1.5, z: 1 }, sphericalHarmonicsCoefficients: sh };
    fake.frame(1022); await flush(); await flush(); fake.frame(1033); await flush();
    const u = api.lights.uniforms, sun = Array.from(u.uSunDir.value), colour = Array.from(u.uSunLight.value);
    assert(fake.probes === 1 && near(sun[1], 0.8) && near(sun[2], 0.6) && near(colour[0], 2) && near(colour[1], 1.5) && near(colour[2], 1), `the headset is asked for its light once; the sun is where the brightest light comes from, as bright: ${sun.map((v) => +v.toFixed(3))} ${colour.map((v) => +v.toFixed(3))}`);
    const skyUp = 0.886227 * 0.9 + 1.023328 * 0.2, sky = Array.from(u.uSkyLight.value), ground = Array.from(u.uGroundLight.value);
    assert(Math.abs(sky[0] - skyUp) < 1e-4 && sky[0] > sky[2] && Math.abs(ground[0] - (0.886227 * 0.9 - 1.023328 * 0.2)) < 1e-4, `what falls from above is the sky's light, what comes from below the ground's: ${sky.map((v) => +v.toFixed(4))} (${skyUp.toFixed(4)} worked out), ${ground.map((v) => +v.toFixed(4))}`);
    // taken out of the scene: the room's nodes go
    m.app.querySelector('#off').click(); await flush();
    assert(!kit.find(m.scene, 'xr-room'), 'the room leaves with its element');
    // by hand: shown in a material of one's own, planes only, and found by name
    const mine = G.basic(api.lights, { color: '#44ccff' }), by = G.xrRoom(xr, { meshes: false, material: mine });
    floor.planeSpace = { anchor: { position: [0, 0, 0] } }; fake.planes = [floor, wall];
    fake.frame(1044); await flush();
    assert(by.parts.size === 2 && by.find('wall').length === 1 && by.find('wall')[0].orientation === 'vertical' && by.find('wall')[0].node.material === mine && by.find('wall')[0].node.order === 0 && by.find('table').length === 0, 'xrRoom(): planes alone, drawn in the material given, found by their names');
    by.stop();
    assert(!kit.find(m.scene, 'xr-room') && by.parts.size === 0, 'stop(): gone');
    await xr.exit();
  } finally { m.unmount(); fake.uninstall?.(); for (const k of ['Add', 'Change', 'Remove']) delete globalThis['__room' + k]; }
});

t('XR8: planeGeometry(): an outline that does not bulge everywhere is cut into triangles that stay inside it; a line or a point gives none', async () => {
  const { G } = await glForTests(), pt = (x, z) => ({ x, y: 0, z });
  // a U: eight corners, two of them turning inwards
  const U = [pt(0, 0), pt(3, 0), pt(3, 3), pt(2, 3), pt(2, 1), pt(1, 1), pt(1, 3), pt(0, 3)], g = G.planeGeometry(U), p = g.attributes.position.data;
  assertEqual(g.count / 3, 6, 'eight corners: six triangles');
  let area = 0;
  for (let i = 0; i < p.length; i += 9) {
    const a = (p[i + 6] - p[i]) * (p[i + 5] - p[i + 2]) - (p[i + 8] - p[i + 2]) * (p[i + 3] - p[i]);
    assert(a > 0, 'each faces out of the plane'); area += a / 2;
    const mx = (p[i] + p[i + 3] + p[i + 6]) / 3, mz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
    assert(!(mx > 1 && mx < 2 && mz > 1), `no triangle lies in the gap of the U: its middle is at ${mx.toFixed(2)}, ${mz.toFixed(2)}`);
  }
  assert(Math.abs(area - 7) < 1e-5, 'they cover the U and no more: ' + area);
  assertEqual(G.planeGeometry([pt(0, 0), pt(1, 0)]).count + G.planeGeometry([]).count, 0, 'two points, or none: nothing');
});

const DEPTH_SOURCE = `
  component App() {
    state on = true
    render {
      <div>
        <button id="off" on:click={ on = false }>{ "off" }</button>
        <Scene xr={ immersive } onCreated={ globalThis.__created }>
          <when cond={ on }><XRDepth ref={ globalThis.__depth } /></when>
          <Mesh name="ball" geometry="sphere" args={ [0.2, 12, 8] } position={ [0, 1.6, -2] } />
        </Scene>
      </div>
    }
  }`;

t('XR9: depth sensing: the session is asked for it, each eye\'s picture of how far the room is becomes a texture drawn as depth before everything else, by that eye\'s own numbers; floats are kept as millimetres; a picture that stays on the GPU is used as it is, a layer for each eye, and a depth buffer of the headset\'s own is read by its near and far; a headset without it changes nothing', async () => {
  const kit = await glForTests(), GL = kit.GL;
  const fake = installFakeXR(globalThis, { modes: ['immersive-vr', 'immersive-ar'], blend: 'alpha-blend' });
  let depth = null; globalThis.__depth = (d) => { depth = d; };
  // a wall a metre off on the left half of each eye's view, the room three metres off on the right; the right eye sees it 10 cm nearer
  fake.depth = { usage: 'cpu-optimized', format: 'luminance-alpha', width: 4, height: 2, raw: 0.001, metres: (eye, col) => (col < 2 ? 1 : 3) - eye * 0.1 };
  const m = await kit.mountWith(DEPTH_SOURCE, {}, 'XRDepth, immersive');
  try {
    const api = m.api(), xr = api.xr;
    m.step();
    assert(depth && depth.active.get() === false && depth.node.visible === false && depth.metres(0.1, 0.5) === null, 'nothing before the headset');
    xr.place([0, 0, 0]);
    await xr.enter('immersive-ar');
    const asked = fake.asked.options;
    assert(asked.optionalFeatures.includes('depth-sensing'), 'the scene asks for depth sensing itself: ' + asked.optionalFeatures);
    assertEqual(JSON.stringify(asked.depthSensing), JSON.stringify({ usagePreference: ['gpu-optimized', 'cpu-optimized'], dataFormatPreference: ['luminance-alpha', 'unsigned-short', 'float32'] }), 'and says how it would like it');
    assertEqual(fake.session.depthUsage + ' ' + fake.session.depthDataFormat, 'cpu-optimized luminance-alpha');
    GL.clock.resume();
    fake.frame(1000);
    assert(depth.active.get() && depth.node.visible, 'the headset hands depth over');
    assertEqual(depth.usage + ' ' + depth.format + ' ' + depth.width + 'x' + depth.height, 'cpu-optimized luminance-alpha 4x2');
    const node = depth.node, mat = node.material, u = mat.uniforms;
    assert(node.parent === xr.origin && node.order < -1e9 && node.pickable === false && node.cull === false, 'one triangle over the whole view, before everything else');
    assert(mat.depthWrite === true && mat.depthTest === true && mat.colorWrite === false && !mat.blend, 'written as depth and nothing else');
    assert(/gl_FragDepth/.test(mat.fragment) && /uniform sampler2D tDepth/.test(mat.fragment), 'the shader writes how far the real thing is');
    // each eye has its own picture: the uniforms answer for the eye that is being drawn
    const [left, right] = xr.views;
    xr._look(left);
    const tl = u.tDepth();
    assertEqual(tl.format + ' ' + tl.width + 'x' + tl.height + ' ' + tl.filter, 'rg8 4x2 nearest', 'the numbers as two bytes each');
    assertEqual(Array.from(tl.data.slice(0, 8)).join(), [1000, 1000, 3000, 3000].flatMap((v) => [v & 255, v >> 8]).join(), 'copied in as they came');
    assert(near(u.uDepthPick()[0], 0.255) && near(u.uDepthPick()[1], 65.28) && u.uDepthPick()[3] === 0, 'bytes → metres: ' + u.uDepthPick());
    assertEqual(Array.from(u.uDepthClip()).join(), [left.projectionMatrix[10], left.projectionMatrix[14]].join(), 'this eye\'s projection');
    assertEqual(u.uDepthLens()[0], 0, 'distances, not a depth buffer');
    xr._look(right);
    const tr = u.tDepth();
    assert(tr !== tl && tr.data[0] === (900 & 255) && tr.data[1] === 900 >> 8, 'the other eye, its own picture: ' + tr.data[0]);
    assert(near(depth.metres(0.1, 0.5), 1) && near(depth.metres(0.9, 0.5), 3) && near(depth.metres(0.1, 0.5, 1), 0.9), 'metres(): how far the room is at a point of an eye\'s view');
    // the next frame brings new numbers into the same texture
    fake.depth.metres = () => 2;
    const v = tl.version; fake.frame(1011);
    xr._look(xr.views[0]);
    assert(u.tDepth() === tl && tl.version > v && tl.data[0] === (2000 & 255) && tl.data[1] === 2000 >> 8, 'the same texture, touched');
    // shown as well: blended over the view, and still written as depth
    depth.show = 0.5;
    assert(depth.node.material !== mat && depth.node.material.blend === 'alpha' && depth.node.material.colorWrite === true && depth.node.material.uniforms.uDepthShow() === 0.5, 'show: drawn over the view');
    depth.show = 0;
    assert(depth.node.material.colorWrite === false, 'and not');
    await xr.exit();

    // floats, in metres: kept as millimetres
    fake.depth = { usage: 'cpu-optimized', format: 'float32', width: 2, height: 2, raw: 1, metres: (eye, col, row) => 1.5 + col + row * 0.25 };
    await xr.enter('immersive-ar'); GL.clock.resume(); fake.frame(2000);
    assertEqual(fake.session.depthDataFormat, 'float32');
    xr._look(xr.views[0]);
    const tf = depth.node.material.uniforms.tDepth();
    assertEqual(Array.from(tf.data).join(), [1500, 2500, 1750, 2750].flatMap((v) => [v & 255, v >> 8]).join(), 'floats as millimetres');
    assert(near(depth.node.material.uniforms.uDepthPick()[0], 0.255), 'millimetres → metres');
    await xr.exit();

    // on the GPU: the browser's own texture, used as it is
    const made = [];
    fake.depth = { usage: 'gpu-optimized', format: 'unsigned-short', width: 8, height: 8, raw: 0.001, array: true, own: { near: 0.1, far: Infinity }, texture: (eye, gl) => { const t = { fake: 'depth-texture', eye, gl }; made.push(t); return t; } };
    await xr.enter('immersive-ar'); GL.clock.resume(); fake.frame(3000);
    assertEqual(fake.session.depthUsage, 'gpu-optimized');
    assert(fake.glBinding && fake.glBinding.gl === xr.renderer.gl, 'asked of the WebGL binding');
    const ug = depth.node.material.uniforms;
    assert(/uniform sampler2DArray tDepth/.test(depth.node.material.fragment), 'a texture of layers: the shader is made for it');
    xr._look(xr.views[1]);
    assert(ug.tDepth().tex.fake === 'depth-texture' && ug.tDepth().tex.eye === 1 && ug.uDepthLayer() === 1, 'the right eye reads its layer');
    assertEqual(Array.from(ug.uDepthLens()).join(), '1,0.1,0', 'a depth buffer of the headset\'s own: its near, and no far');
    assert(depth.metres(0.5, 0.5) === null && depth.active.get(), 'the page cannot read it, and it hides all the same');
    await xr.exit();
    assert(!depth.active.get() && !depth.node.visible, 'out of the headset: nothing');

    // a headset that does not measure depth
    fake.depth = null;
    await xr.enter('immersive-ar'); GL.clock.resume(); fake.frame(4000);
    assert(fake.session.depthUsage === undefined && !depth.active.get() && !depth.node.visible, 'no depth: nothing hides, nothing breaks');
    const origin = xr.origin, n = depth.node;
    m.app.querySelector('#off').click(); await flush(); m.step();
    assert(!origin.children.includes(n) && depth.node === null, '<XRDepth> taken away: its triangle goes');
    fake.frame(4011);
    await xr.exit();
  } finally { m.unmount(); fake.remove(); delete globalThis.__depth; }
});

const TOUCH_SOURCE = `
  component App() {
    state pokes = 0
    state clicks = 0
    state ends = 0
    render {
      <div>
        <p id="pokes">{ pokes }</p><p id="clicks">{ clicks }</p><p id="ends">{ ends }</p>
        <Scene xr={ immersive } onCreated={ globalThis.__created }>
          <XRHand hand="right" show={ false } joint="index-finger-tip"><Mesh name="thimble" geometry="box" args={ [0.05, 0.05, 0.05] } /></XRHand>
          <XRTouch />
          <Group name="panel" onPoke={ (e) => { globalThis.__told.push('panel ' + e.target.name) } }>
            <Mesh name="button" geometry="box" args={ [0.2, 0.2, 0.1] } position={ [0, 1.2, -0.5] }
              onPoke={ (e) => { pokes = pokes + 1; globalThis.__poke = e } } on:click={ clicks = clicks + 1 }
              onPokeMove={ (e) => { globalThis.__move = e } } onPokeEnd={ (e) => { ends = ends + 1 } } />
          </Group>
          <XRGrab name="cup" position={ [0.5, 1, -0.4] } onGrab={ (e) => globalThis.__told.push('grab ' + e.hand) } onDrop={ (e) => { globalThis.__told.push('drop ' + e.hand); globalThis.__drop = e } }>
            <Mesh name="cup-body" geometry="box" args={ [0.08, 0.1, 0.08] } />
          </XRGrab>
        </Scene>
      </div>
    }
  }`;

t('XR10: closest(): the point of a mesh nearest a point, its face and how far, through turns, scales and copies; a fingertip that meets a mesh is a poke where it touched and how deep, a click as well, a move while it stays and an end when it leaves; what the hand carries is not what it touches', async () => {
  const kit = await glForTests(), GL = kit.GL, { G } = kit;
  const solid = (tris) => new G.Node(new G.Geometry({ attributes: { position: { data: new Float32Array(tris) } } }), { cull: 'back' });
  const root = new G.Node(), box = solid(G.box(1, 1, 1)), ball = solid(G.sphere(0.5, 3));
  box.name = 'box'; ball.name = 'ball'; ball.position = [3, 0, 0];
  root.add(box, ball);
  let c = G.closest(root, [0.2, 0.1, 2]);
  assert(c.node === box && near(c.distance, 1.5) && near(c.point[0], 0.2) && near(c.point[1], 0.1) && near(c.point[2], 0.5) && near(c.normal[2], 1), 'the face in front: ' + JSON.stringify(c.point));
  c = G.closest(root, [1.5, 1.5, 0]);
  assert(c.node === box && near(c.distance, Math.SQRT2) && near(c.point[0], 0.5) && near(c.point[1], 0.5), 'an edge of the box: ' + c.distance);
  c = G.closest(root, [3, 2, 0]);
  assert(c.node === ball && near(c.distance, 1.5, 0.02) && c.normal[1] > 0.9, 'the ball, where it is: ' + c.distance);
  assertEqual(G.closest(root, [0, 0, 2], { reach: 1 }), null, 'reach: nothing that near');
  assert(near(G.closest(root, [0, 0.2, 0]).distance, 0.3) && near(G.closest(root, [0, 0.2, 0]).normal[1], -1), 'inside a shape: to its skin, the face turned towards the point');
  box.rotation = [0, Math.PI / 4, 0]; box.scale = [2, 1, 1];
  c = G.closest(root, [0, 0, 3]);
  assert(near(c.distance, Math.hypot(0.5 * Math.SQRT1_2, 3 - 1.5 * Math.SQRT1_2), 1e-4), 'turned and stretched: the edge that is its corner seen from above: ' + c.distance);
  box.pickable = false;
  assert(G.closest(root, [0, 0, 3]).node === ball, 'pickable = false: not found');
  assert(G.closest(root, [0, 0, 3], { skip: (n) => n === ball }) === null, 'skip: left out');
  const many = new G.Node(new G.Geometry({ attributes: { position: { data: new Float32Array(G.box(1, 1, 1)) }, instanceMatrix: { data: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 10, 0, 0, 1]), size: 16, instanced: true } }, instances: 2 }), { cull: 'back' });
  c = G.closest(many, [10, 2, 0]);
  assert(c.instance === 1 && near(c.distance, 1.5), 'a copy: which one');

  const fake = installFakeXR(globalThis);
  globalThis.__told = []; globalThis.__poke = globalThis.__move = null;
  const m = await kit.mountWith(TOUCH_SOURCE, {}, 'XRHand, XRTouch, XRGrab, immersive');
  try {
    const api = m.api(), xr = api.xr, text = (id) => m.app.querySelector('#' + id).textContent;
    m.step();
    xr.place([0, 0, 0]);
    await xr.enter();
    GL.clock.resume();
    // the right hand, its first finger's tip (1 cm thick) 3 cm in front of the button's face (which is at z = −0.45)
    const R = handAt([0.0, 1.2, -0.3]);
    const tipTo = (z, t) => { R[9] = [0, 1.2, z]; fake.hands = [{ handedness: 'right', position: [0, 1.2, -0.3], joints: R, radius: 0.01 }]; fake.frame(t); };
    tipTo(-0.42, 1000); await flush();
    assertEqual(text('pokes') + ' ' + text('clicks'), '0 0', '3 cm away: nothing');
    tipTo(-0.445, 1011); await flush();
    assertEqual(text('pokes') + ' ' + text('clicks') + ' ' + text('ends'), '1 1 0', 'the tip\'s ball meets the face: a poke, and a click');
    const e = globalThis.__poke;
    assert(e.type === 'poke' && e.object.name === 'button' && e.target.name === 'button' && e.hand === 'right' && e.controller === xr.controller('right'), 'who and what');
    assert(near(e.point[2], -0.45) && near(e.point[0], 0) && near(e.normal[2], 1) && near(e.distance, 0.005) && near(e.depth, 0.5), 'where, which way, how deep: ' + e.depth);
    assertEqual(globalThis.__told.join(), 'panel button', 'it rises to what the mesh is in');
    tipTo(-0.449, 1022); await flush();
    assert(globalThis.__move && globalThis.__move.type === 'pokemove' && near(globalThis.__move.depth, 0.9) && text('pokes') === '1', 'further in: a move, not another poke');
    assertEqual(api.xr && kit.find(m.scene, 'thimble') ? 'thimble there' : '', 'thimble there');
    assert(text('clicks') === '1', 'the thimble on the finger, which is inside the button now, is not what the finger touches');
    tipTo(-0.437, 1033); await flush();
    assertEqual(text('ends'), '0', '1.3 cm out: still on it (it lets go at one and a half times its thickness)');
    tipTo(-0.43, 1044); await flush();
    assertEqual(text('pokes') + ' ' + text('ends'), '1 1', '2 cm out: gone');
    tipTo(-0.445, 1055); await flush();
    fake.hands = []; fake.frame(1066); await flush();
    assertEqual(text('pokes') + ' ' + text('clicks') + ' ' + text('ends'), '2 2 2', 'again, and the headset loses the hand: an end');
    await xr.exit();
  } finally { m.unmount(); fake.remove(); delete globalThis.__told; delete globalThis.__poke; delete globalThis.__move; }
});

t('XR11: a hand takes hold: a pinch or a fist within reach of a thing and it moves and turns with the hand; opening the hand drops it and says how fast it was going; a controller holds with its squeeze; a hand that closes too far away holds nothing', async () => {
  const kit = await glForTests(), GL = kit.GL;
  const fake = installFakeXR(globalThis);
  globalThis.__told = []; globalThis.__drop = null;
  const m = await kit.mountWith(TOUCH_SOURCE, {}, 'XRHand, XRTouch, XRGrab, immersive');
  try {
    const api = m.api(), xr = api.xr, cup = kit.find(m.scene, 'cup'), right = xr.controller('right'), left = xr.controller('left');
    m.step();
    xr.place([0, 0, 0]);
    await xr.enter();
    GL.clock.resume();
    assert(fake.asked.options.optionalFeatures.includes('hand-tracking'), 'hand tracking is asked for');
    // an open hand by the cup: the wrist 6 cm to its left
    let base = [0.44, 1, -0.36], yaw = 0, t = 1000;
    const show = (fist, pinch = false) => {
      const R = handAt(base); R[0][3] = yaw;
      if (fist) for (const f of [10, 15]) { R[f + 1] = [R[f][0], R[f][1] - 0.02, R[f][2] - 0.02]; R[f + 2] = [R[f][0], R[f][1] - 0.04, R[f][2] - 0.02]; R[f + 3] = [R[f][0], R[f][1] - 0.04, R[f][2]]; R[f + 4] = [R[f][0], R[f][1] - 0.02, R[f][2] + 0.005]; }
      if (pinch) R[4] = [R[9][0], R[9][1], R[9][2] + 0.01];
      fake.hands = [{ handedness: 'right', position: base, joints: R, radius: 0.01 }];
      fake.frame(t += 100);
    };
    show(false);
    assert(right.tracked.get() && right.fist === 0 && !right.holding.get(), 'an open hand holds nothing: ' + right.fist);
    show(true);
    assert(right.fist > 0.8 && right.holding.get(), 'a fist: ' + right.fist);
    assertEqual(globalThis.__told.join(), 'grab right', 'closed within reach of the cup: taken');
    const p0 = [...cup.position];
    assert(near(p0[0], 0.5) && near(p0[1], 1) && near(p0[2], -0.4), 'it has not jumped: ' + p0);
    // the hand moves 20 cm up and 10 cm right in 0.1 s
    base = [0.54, 1.2, -0.36]; show(true);
    assert(near(cup.position[0], 0.6) && near(cup.position[1], 1.2) && near(cup.position[2], -0.4), 'it goes where the hand goes: ' + cup.position);
    // the wrist turns a quarter: the cup swings round the hand and turns with it
    const before = [...cup.position];
    yaw = Math.PI / 2; show(true);
    assert(near(cup.quaternion[1], Math.SQRT1_2, 1e-3) && near(cup.quaternion[3], Math.SQRT1_2, 1e-3), 'turned as the hand turned: ' + Array.from(cup.quaternion));
    assert(Math.hypot(cup.position[0] - before[0], cup.position[2] - before[2]) > 0.01 && near(cup.position[1], before[1]), 'and swung round it');
    // carried on, then let go
    yaw = 0; base = [0.54, 1.2, -0.36]; show(true);
    base = [0.64, 1.2, -0.36]; show(true);
    show(false); await flush();
    assertEqual(globalThis.__told.join(), 'grab right,drop right', 'the hand opens: dropped');
    const v = globalThis.__drop.velocity;
    assert(near(v[0], 1, 0.02) && near(v[1], 0, 0.02) && near(v[2], 0, 0.02), 'going a metre a second to the right: ' + v);
    const rest = [...cup.position];
    base = [0.9, 1.2, -0.36]; show(false);
    assertEqual(cup.position.join(), rest.join(), 'it stays where it was dropped');
    // too far away: a fist takes nothing
    base = [0, 1.6, -0.36]; show(false); show(true);
    assertEqual(globalThis.__told.length, 2, 'out of reach');
    show(false);
    // a pinch takes it too: between the thumb and the first finger
    base = [cup.position[0] - 0.03, cup.position[1], cup.position[2] + 0.1]; show(false); show(false, true);
    assert(right.pinching.get() && right.holding.get() && globalThis.__told[2] === 'grab right', 'a pinch at the cup: ' + globalThis.__told);
    show(false); await flush();
    assertEqual(globalThis.__told[3], 'drop right');
    // a controller: its squeeze
    fake.hands = [{ handedness: 'left', position: [cup.position[0], cup.position[1], cup.position[2]] }];
    fake.frame(t += 100);
    assert(!left.holding.get(), 'held, not squeezed');
    fake.squeeze('left', true); fake.frame(t += 100);
    assert(left.squeezing.get() && left.holding.get() && globalThis.__told[4] === 'grab left', 'squeezed at the cup: ' + globalThis.__told);
    fake.hands[0].position = [0, 1.5, -0.3]; fake.frame(t += 100);
    assert(near(cup.position[0], 0) && near(cup.position[1], 1.5) && near(cup.position[2], -0.3), 'carried by the controller: ' + cup.position);
    fake.squeeze('left', false); fake.frame(t += 100); await flush();
    assertEqual(globalThis.__told[5], 'drop left');
    await xr.exit();
    assert(!left.holding.get() && !right.holding.get(), 'out of the headset: no hand holds');
  } finally { m.unmount(); fake.remove(); delete globalThis.__told; delete globalThis.__drop; }
});
