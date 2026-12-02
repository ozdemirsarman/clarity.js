/**
 * The site's scene editor (website/pages/editor.clarity) keeps its scene as plain data
 * (website/src/editor/model.js). Here: a turn the handle leaves as a quaternion comes back as the
 * angles it was, a saved scene is read without trusting it, and what the editor exports is a
 * component the real compiler takes. That the page itself picks, moves, undoes and exports, and
 * that the exported component draws the same scene, is tried in tests/e2e ("Scene editor:").
 */

import { assert, assertEqual } from './harness.js';
import { quat } from '../../packages/clarity-gl/src/math.js';
import { anglesOf, toDegrees, toRadians, readScene, toClarity, componentName, starter, makeThing, sunPosition, SHAPES, LAMPS } from '../../website/src/editor/model.js';
import { compile } from '../../src/index.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-4) => a.every((v, i) => Math.abs(v - b[i]) < e);
const same = (a, b, msg) => assertEqual(JSON.stringify(a), JSON.stringify(b), msg);
// quaternions are kept as 32-bit floats: one turn is another when they agree to that
const oneTurn = (p, q) => Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]) > 1 - 1e-6;

t('SE1 scene editor: the angles of a turn given as a quaternion are the angles it was made from, in the order the renderer turns by', () => {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 400; i++) {
    const a = [(rnd() - 0.5) * 3.1, (rnd() - 0.5) * 6.2, (rnd() - 0.5) * 6.2];
    const q = quat.fromEulerYXZ(quat.create(), a[0], a[1], a[2]);
    const back = anglesOf(q), again = quat.fromEulerYXZ(quat.create(), back[0], back[1], back[2]);
    // the same turn (a quaternion and its negative are one turn)
    assert(oneTurn(q, again), `turn ${i}: ${a.map((v) => v.toFixed(3))} came back as another turn`);
    if (Math.abs(a[0]) < 1.5) assert(near(back, a), `turn ${i}: the same angles`);
  }
  // straight up (x = ±90°): still the same turn
  const up = quat.fromEulerYXZ(quat.create(), Math.PI / 2, 0.4, 0);
  const b = anglesOf(up), u2 = quat.fromEulerYXZ(quat.create(), b[0], b[1], b[2]);
  assert(oneTurn(up, u2), 'looking straight up');
  same(toDegrees(toRadians([90, -30, 12.5])), [90, -30, 12.5], 'degrees there and back');
});

t('SE2 scene editor: a saved scene is read without trusting it — what is not a colour, a number or a known kind is put right or left out, names cannot break the markup they are written into', () => {
  assert(readScene('{ not json') instanceof Error, 'not JSON');
  assert(readScene('{"name":"x"}') instanceof Error, 'no list of things');
  const s = readScene({
    name: 'Moda "pier" <b>{x}</b>', background: 'red', sky: { intensity: 'lots' }, sun: { elevation: 400, shadows: false }, floor: { show: false, size: -5 },
    things: [
      { id: 'a', kind: 'box', name: 'Crate', position: [1, 2, 3], rotation: [0, 45, 0], scale: [2, 0, 1], color: '#AABBCC', roughness: 7, metalness: -1, emissive: 'glow' },
      { id: 'a', kind: 'sphere', name: '' },
      { kind: 'teapot' }, null, 'box',
      { id: 'l1', kind: 'spot', name: 'Lamp', position: [0, 3, 0], intensity: 1e9, angle: 120, color: '#ffeedd' },
      { id: '../../x', kind: 'point', position: ['a', 2, null] },
    ],
  });
  assert(!(s instanceof Error), 'a scene');
  assertEqual(s.name, 'Moda pier bx/b', 'quotes, braces and angle brackets are taken out of a name');
  assertEqual(s.background, starter().background, 'not a colour: the starting one');
  assertEqual(s.sky.intensity, starter().sky.intensity);
  assertEqual(s.sun.elevation, 90, 'kept in range');
  assertEqual(s.sun.shadows, false);
  same(s.floor, { show: false, color: starter().floor.color, size: 1 });
  same(s.things.map((x) => x.kind), ['box', 'sphere', 'spot', 'point'], 'unknown kinds and things that are not things are left out');
  const [crate, ball, spot, lamp] = s.things;
  assertEqual(crate.color, '#aabbcc'); assertEqual(crate.roughness, 1); assertEqual(crate.metalness, 0); assertEqual(crate.emissive, '#000000');
  same(crate.scale, [2, 0.01, 1], 'a scale is never zero');
  assert(ball.id !== 'a' && /^[\w-]+$/.test(ball.id), 'a second thing with the same id gets its own');
  assert(ball.name.length > 0, 'a thing without a name gets one');
  same([spot.intensity, spot.angle], [1000, 89]);
  assert(lamp.id !== '../../x', 'an id that is not a plain name is replaced');
  assertEqual(lamp.position[0], 0, 'a coordinate that is not a number: the default');
  // what was read is what is written: read again, it is the same scene
  same(readScene(JSON.stringify(s)), s, 'read twice, the same');
  same(readScene(JSON.stringify(starter())), starter(), 'the starting scene reads as itself');
});

t('SE3 scene editor: what it exports is a Clarity component the compiler takes, with every shape and lamp, the floor, the camera where it was and the sun where the sliders put it', () => {
  const s = starter();
  s.name = 'Still life at Moda';
  s.things.push({ ...makeThing('spot', 6), name: 'Spot "6"' }, { ...makeThing('plane', 7), scale: [3, 1, 2] });
  const code = toClarity(s, { position: [5, 3, 6], target: [0, 1, 0] });
  const out = compile(code, { filename: 'StillLifeAtModa.clarity' });
  assert(out.code.length > 0, 'it compiles');
  assert(/component StillLifeAtModa\(\)/.test(code), 'named after the scene');
  assert(code.startsWith("import { Scene, Mesh, HemisphereLight, DirectionalLight, PointLight, SpotLight, Orbit } from '@clarity-js/gl'"), 'it imports what it uses and nothing else');
  for (const x of s.things) assert(code.includes(`name="${x.name.replace(/"/g, '')}"`), 'every thing, by name: ' + x.name);
  assertEqual((code.match(/<Mesh /g) || []).length, s.things.filter((x) => x.kind in SHAPES).length + 1, 'one mesh a shape, and the floor');
  assert(code.includes('rotation={ [1.571, -0.524, 0] }'), 'a turn, in radians');
  assert(code.includes('scale={ [3, 1, 2] }'), 'a scale that is not one');
  assert(!/<Mesh name="Cone 4"[^>]*rotation=/.test(code), 'no rotation where there is none');
  assert(code.includes(`camera={ { position: [5, 3, 6], lookAt: [0, 1, 0] } }`) && code.includes('<Orbit target={ [0, 1, 0] } />'), 'the camera where it was');
  assert(code.includes(`position={ [${sunPosition(s.sun).join(', ')}] }`), 'the sun');
  assert(code.includes('target={ [' + s.things[5].position[0] + ', 0, ' + s.things[5].position[2] + '] }'), 'a spot light shines on the floor below it');
  // an empty scene with no shadows and no floor
  const bare = toClarity({ ...s, name: '***', things: [], floor: { ...s.floor, show: false }, sun: { ...s.sun, shadows: false } });
  compile(bare, { filename: 'MyScene.clarity' });
  assert(/component MyScene\(\)/.test(bare) && !bare.includes('<Mesh') && !bare.includes('castShadow') && !bare.includes(' shadows'), 'nothing in it: still a component');
  assert(bare.startsWith("import { Scene, HemisphereLight, DirectionalLight, Orbit } from '@clarity-js/gl'"));
  same([componentName('still life'), componentName('çay bahçesi'), componentName('3d world'), componentName('')], ['StillLife', 'CayBahcesi', 'MyScene', 'MyScene']);
  same(Object.keys(LAMPS), ['point', 'spot']);
});
