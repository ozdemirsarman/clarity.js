/**
 * 1.15: the Clarity add-on for Blender, the browser's end. The component the add-on writes (made by its own
 * Python, packages/clarity-blender) compiles and lints clean; blenderLink moves objects, the camera and the lamps
 * as Blender says, fetches the scene again when told, and makes no connection unless the address asks. In a
 * real browser against the add-on's own server: tests/e2e ("Blender:").
 */

import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, flush, SRC, RUNTIME_URL } from './harness.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const ADDON = path.join(SRC, '../packages/clarity-blender');
const LINK_URL = pathToFileURL(path.join(SRC, '../packages/clarity-gl/src/blender.js')).href;

// Python as this computer calls it, or null: `python3`, or `python` (Windows, whose `python3` may be a stub that only
// says where to buy one).
let PYTHON;
const pythonHere = () => (PYTHON !== undefined ? PYTHON : (PYTHON = ['python3', 'python'].find((name) => { try { return /^Python 3/.test(execFileSync(name, ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })); } catch { return false; } }) ?? null));
function python(code) {
  const py = pythonHere();
  return py ? execFileSync(py, ['-c', code], { cwd: ADDON, encoding: 'utf8' }) : null;
}

t('BL1 Blender: the component the add-on writes compiles, and the linter has nothing to say about it', async () => {
  const text = python(`import json
from clarity_blender import convert
desc = {'name': 'Tea House', 'camera': {'location': (0, -8, 3), 'rotation': (0.8, 0.6, 0, 0), 'angle_y': 0.69, 'clip_start': 0.1, 'clip_end': 100, 'focus': None},
  'world': {'color': (0.02, 0.03, 0.05), 'strength': 1},
  'lights': [{'name': 'Sun', 'type': 'SUN', 'location': (0, 0, 10), 'rotation': (1, 0, 0, 0), 'color': (1, 0.9, 0.8), 'energy': 3, 'shadow': True},
             {'name': 'Desk lamp', 'type': 'SPOT', 'location': (1, 2, 3), 'rotation': (1, 0, 0, 0), 'color': (1, 1, 1), 'energy': 300, 'spot_size': 1.0, 'spot_blend': 0.2},
             {'name': 'Window', 'type': 'AREA', 'location': (3, 0, 2), 'rotation': (1, 0, 0, 0), 'color': (0.8, 0.9, 1), 'energy': 50}]}
print(convert.to_clarity(desc, '/TeaHouse.glb', 'Tea House'))`);
  if (text === null) return;            // no Python on this machine: the Python tests are skipped too
  const { compile, lintCode } = await import(pathToFileURL(path.join(SRC, 'index.js')).href);
  const { code } = compile(text, { filename: 'TeaHouse.clarity' });
  assert(code.includes('export function TeaHouse('), code.slice(0, 300));
  assert(code.includes("from '@clarity-js/gl/blender'"));
  const lint = lintCode(text, { filename: 'TeaHouse.clarity' });
  assertEqual(lint.issues.map((i) => `${i.line} ${i.rule}: ${i.message}`).join(' | '), '');
  assert(/<SpotLight name="Desk lamp" position=\{ deskLamp\.position \}/.test(text) && /<PointLight name="Window"/.test(text), text);
});

t('BL2 Blender: blenderLink moves the objects, the camera and the lamps as Blender says, fetches the scene again when told, and connects only when asked', async () => {
  const R = await import(RUNTIME_URL);
  const { blenderLink } = await import(LINK_URL);
  const made = [];
  globalThis.EventSource = class { constructor(url) { this.url = url; this.closed = false; made.push(this); } close() { this.closed = true; } };
  const say = (es, m) => es.onmessage({ data: JSON.stringify(m) });
  try {
    // not asked (no ?blender in the address): the exported scene, no connection
    const quiet = blenderLink({ src: '/a.glb' });
    assertEqual(made.length, 0); assertEqual(quiet.src.get(), '/a.glb');
    let live, dispose;
    R.createRoot((d) => { dispose = d; live = blenderLink({ src: '/TeaHouse.glb', camera: { fov: 50, position: [6, 4, 8], lookAt: [0, 0, 0] }, live: 7341 }); });
    assertEqual(made.length, 1); assertEqual(made[0].url, 'http://127.0.0.1:7341/events');
    const es = made[0];
    const sun = live.light('Sun', { position: [0, 10, 0], color: '#ffffff', intensity: 3 });
    let drawn = 0;
    live.scene({ invalidate: () => drawn++ });
    say(es, { type: 'hello', version: 0, glb: false });
    assertEqual(live.connected.get(), true); assertEqual(live.src.get(), '/TeaHouse.glb', 'nothing sent yet: the exported one');
    // a move that comes before the model: kept, and done when the model arrives
    say(es, { type: 'transform', name: 'Cube', position: [1, 2, 3], quaternion: [0, 0, 0, 1], scale: [2, 2, 2] });
    const cube = { name: 'Cube', position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] };
    live.model({ nodes: [{ name: 'Floor', position: [0, 0, 0] }, cube] });
    assertEqual(JSON.stringify([cube.position, cube.scale]), '[[1,2,3],[2,2,2]]');
    say(es, { type: 'transform', name: 'Cube', position: [4, 0, 0], quaternion: [0, 0.7071, 0, 0.7071] });
    assertEqual(JSON.stringify(cube.position), '[4,0,0]'); assertEqual(cube.quaternion[1], 0.7071);
    assert(drawn >= 2, 'each move is drawn');
    say(es, { type: 'camera', fov: 30, position: [0, 2, 9], lookAt: [0, 1, 0] });
    assertEqual(JSON.stringify(live.camera.get()), '{"fov":30,"position":[0,2,9],"lookAt":[0,1,0]}');
    say(es, { type: 'light', name: 'Sun', intensity: 7, color: '#ff8800' });
    assertEqual(sun.intensity.get(), 7); assertEqual(sun.color.get(), '#ff8800'); assertEqual(JSON.stringify(sun.position.get()), '[0,10,0]', 'what is not said stays');
    say(es, { type: 'light', name: 'Nobody', intensity: 1 });       // a lamp the page does not draw: nothing happens
    say(es, { type: 'reload', version: 3 });
    assertEqual(live.src.get(), 'http://127.0.0.1:7341/scene.glb?v=3'); assertEqual(live.version.get(), 3);
    es.onmessage({ data: 'not json' });
    dispose(); await flush();
    assertEqual(es.closed, true, 'the connection ends with the component');
  } finally { delete globalThis.EventSource; }
});

t('BL3 Blender: the add-on\'s own Python tests pass (what turns a scene into markup and messages, and the live link\'s server)', async () => {
  let out;
  const py = pythonHere();
  if (!py) return;
  try { out = execFileSync(py, ['-m', 'unittest', 'discover', '-s', path.join(ADDON, 'tests')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { throw new Error((e.stderr || e.message).slice(-1500)); }
  void out;
});
