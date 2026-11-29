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
