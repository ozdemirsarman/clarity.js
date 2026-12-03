"""python3 -m unittest discover -s packages/clarity-blender/tests  (no Blender needed)"""
import json
import math
import os
import sys
import threading
import unittest
import urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from clarity_blender import convert            # noqa: E402  (bpy is absent here: the add-on's Blender half stays out)
from clarity_blender.link import LinkServer    # noqa: E402

# a camera 10 m behind the origin, 5 m up, looking at it: in Blender (Z-up) at (0, -10, 5), turned 63.43° about X
def look_quat(pitch_deg):
    a = math.radians(pitch_deg) / 2
    return (math.cos(a), math.sin(a), 0.0, 0.0)


class Convert(unittest.TestCase):
    def test_axes(self):
        self.assertEqual(convert.to_y_up((1, 2, 3)), [1, 3, -2])
        self.assertEqual(convert.quat_to_y_up((1, 0, 0, 0)), [0, 0, 0, 1])
        # Blender's camera with no rotation looks down (-Z); turned 90° about X it looks along +Y (Blender), -Z (Y-up)
        f = convert.to_y_up(convert.forward(look_quat(90)))
        self.assertAlmostEqual(f[0], 0); self.assertAlmostEqual(f[1], 0); self.assertAlmostEqual(f[2], -1)

    def test_colors_and_names(self):
        self.assertEqual(convert.hex_color((1, 1, 1)), '#ffffff')
        self.assertEqual(convert.hex_color((0.2158, 0.2158, 0.2158)), '#808080')   # linear 0.216 ≈ sRGB 0.5
        self.assertEqual(convert.component_name('my forest.blend'), 'MyForest')
        self.assertEqual(convert.component_name('3d-room'), 'Scene3dRoom')
        self.assertEqual(convert.num(-0.00001), '0'); self.assertEqual(convert.num(2.50), '2.5'); self.assertEqual(convert.num(3), '3')

    def test_lights_and_camera(self):
        sun = {'name': 'Sun', 'type': 'SUN', 'location': (0, 0, 10), 'rotation': (1, 0, 0, 0), 'color': (1, 1, 1), 'energy': 3, 'shadow': True}
        tag, a = convert.light_tag(sun)
        self.assertEqual(tag, 'DirectionalLight')
        self.assertEqual([round(x, 3) for x in a['position']], [0, 10, 0], 'a sun pointing down shines from above')
        self.assertEqual(a['intensity'], 3); self.assertTrue(a['castShadow'])
        tag, a = convert.light_tag({'name': 'Bulb', 'type': 'POINT', 'location': (1, 2, 3), 'rotation': (1, 0, 0, 0), 'color': (1, 0.5, 0), 'energy': 1000, 'distance': 12})
        self.assertEqual((tag, a['position'], a['intensity'], a['distance']), ('PointLight', [1, 3, -2], 10, 12))
        tag, a = convert.light_tag({'name': 'Spot', 'type': 'SPOT', 'location': (0, 0, 4), 'rotation': (1, 0, 0, 0), 'color': (1, 1, 1), 'energy': 500, 'spot_size': math.radians(60), 'spot_blend': 0.2})
        self.assertEqual(tag, 'SpotLight'); self.assertAlmostEqual(a['angle'], 30); self.assertEqual([round(x, 3) for x in a['target']], [0, -1, 0])
        cam = {'location': (0, -10, 0), 'rotation': look_quat(90), 'angle_y': math.radians(40), 'clip_start': 0.1, 'clip_end': 200, 'focus': None}
        c = convert.camera_of(cam)
        self.assertAlmostEqual(c['fov'], 40)
        self.assertEqual([round(x, 3) for x in c['position']], [0, 0, 10])
        self.assertEqual([round(x, 3) for x in c['lookAt']], [0, 0, 0], 'it looks at the origin, ten metres ahead')

    def test_component(self):
        desc = {'name': 'Tea House', 'camera': None, 'world': {'color': (0.02, 0.03, 0.05), 'strength': 1},
                'lights': [{'name': 'Sun', 'type': 'SUN', 'location': (0, 0, 10), 'rotation': (1, 0, 0, 0), 'color': (1, 0.9, 0.8), 'energy': 3, 'shadow': True},
                           {'name': 'Lamp.001', 'type': 'POINT', 'location': (1, 2, 3), 'rotation': (1, 0, 0, 0), 'color': (1, 1, 1), 'energy': 200}]}
        text = convert.to_clarity(desc, '/TeaHouse.glb', 'Tea House')
        self.assertIn("import { Scene, Model, HemisphereLight, Orbit, DirectionalLight, PointLight } from '@clarity-js/gl'", text)
        self.assertIn("import { blenderLink } from '@clarity-js/gl/blender'", text)
        self.assertIn('component TeaHouse() {', text)
        self.assertIn('const live = blenderLink({ src: "/TeaHouse.glb", camera: { fov: 50,', text)
        self.assertIn('const sun = live.light("Sun", { position: [0, 10, 0], target: [0, 0, 0], color: "#fff3e7", intensity: 3 })', text)
        self.assertIn('const lamp001 = live.light("Lamp.001", { position: [1, 3, -2], color: "#ffffff", intensity: 2, distance: 0 })', text)
        self.assertIn('<DirectionalLight name="Sun" position={ sun.position } target={ sun.target } color={ sun.color } intensity={ sun.intensity } castShadow />', text)
        self.assertIn('<Model src={ live.src } onLoad={ live.model } castShadow receiveShadow />', text)
        self.assertIn('<Scene camera={ live.camera } background="#27303f" onCreated={ live.scene } shadows antialias>', text)
        # it is a component the compiler takes (checked by the JavaScript tests: tests/runtime/blender.js)

    def test_messages(self):
        m = convert.transform_message({'name': 'Cube', 'location': (1, 2, 3), 'rotation': (1, 0, 0, 0), 'scale': (1, 2, 3)})
        self.assertEqual(m, {'type': 'transform', 'name': 'Cube', 'position': [1, 3, -2], 'quaternion': [0, 0, 0, 1], 'scale': [1, 3, 2]})
        self.assertEqual(convert.light_message({'name': 'L', 'type': 'POINT', 'location': (0, 0, 1), 'rotation': (1, 0, 0, 0), 'color': (1, 1, 1), 'energy': 100})['position'], [0, 1, 0])


class Link(unittest.TestCase):
    def setUp(self):
        self.link = LinkServer(port=0)
        self.port = self.link.start()

    def tearDown(self):
        self.link.stop()

    def get(self, path, origin=None):
        req = urllib.request.Request('http://127.0.0.1:%d%s' % (self.port, path), headers={'Origin': origin} if origin else {})
        return urllib.request.urlopen(req, timeout=5)

    def test_events_and_glb(self):
        self.link.broadcast({'type': 'camera', 'fov': 40})
        res = self.get('/events', 'http://localhost:5173')
        self.assertEqual(res.headers['Access-Control-Allow-Origin'], 'http://localhost:5173')
        got = []

        def read():
            for _ in range(3):
                line = res.readline().decode()
                while not line.startswith('data: '):
                    line = res.readline().decode()
                got.append(json.loads(line[6:]))
        t = threading.Thread(target=read); t.start()
        import time
        for _ in range(50):
            if self.link.pages: break
            time.sleep(0.02)
        self.link.set_glb(b'glTF-bytes')
        t.join(5)
        self.assertEqual([g['type'] for g in got], ['hello', 'camera', 'reload'], 'hello, what was said before it came, and what is said now')
        self.assertEqual(got[2]['version'], 1)
        self.assertEqual(self.get('/scene.glb', 'http://127.0.0.1:5173').read(), b'glTF-bytes')

    def test_refuses_elsewhere(self):
        with self.assertRaises(urllib.error.HTTPError) as e:
            self.get('/scene.glb', 'https://evil.example')
        self.assertEqual(e.exception.code, 403)


if __name__ == '__main__':
    unittest.main()
