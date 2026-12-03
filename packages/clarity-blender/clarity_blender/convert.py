"""Blender's scene as Clarity sees it: Z-up to Y-up, linear colours to #rrggbb, Blender's lights and camera to
@clarity-js/gl's tags, and the .clarity component that draws the exported scene. Pure Python: nothing here
imports bpy, so it is tested without Blender (tests/test_convert.py)."""

import json
import math
import re

# ── axes: Blender is Z-up and right-handed; glTF and Clarity are Y-up (what the glTF exporter does) ──

def to_y_up(v):
    """A position (x, y, z) in Blender → [x, z, -y]."""
    x, y, z = v
    return [x, z, -y]


def quat_to_y_up(q):
    """A rotation as Blender's quaternion (w, x, y, z) → Clarity's [x, y, z, w] in Y-up."""
    w, x, y, z = q
    return [x, z, -y, w]


def rotate(q, v):
    """v turned by the quaternion q = (w, x, y, z)."""
    w, x, y, z = q
    vx, vy, vz = v
    # t = 2 * cross(q.xyz, v); v' = v + w * t + cross(q.xyz, t)
    tx, ty, tz = 2 * (y * vz - z * vy), 2 * (z * vx - x * vz), 2 * (x * vy - y * vx)
    return [vx + w * tx + (y * tz - z * ty), vy + w * ty + (z * tx - x * tz), vz + w * tz + (x * ty - y * tx)]


def forward(q):
    """Where a camera or a lamp with rotation q looks: its local -Z, in Blender's axes."""
    return rotate(q, [0.0, 0.0, -1.0])


# ── numbers and colours ──

def num(v, places=4):
    """A number as markup shows it: few digits, no -0, no trailing zeros."""
    r = round(float(v), places)
    if r == 0:
        r = 0.0
    s = ('%.' + str(places) + 'f') % r
    s = s.rstrip('0').rstrip('.') if '.' in s else s
    return s or '0'


def vec(v, places=4):
    return '[' + ', '.join(num(x, places) for x in v) + ']'


def srgb(c):
    """A linear channel (0..1) → sRGB (0..1)."""
    c = max(0.0, min(1.0, float(c)))
    return c * 12.92 if c <= 0.0031308 else 1.055 * (c ** (1 / 2.4)) - 0.055


def hex_color(rgb):
    """Blender's linear colour → '#rrggbb' (sRGB), as a page writes a colour."""
    return '#' + ''.join('%02x' % int(round(srgb(c) * 255)) for c in rgb[:3])


def component_name(name):
    """'my forest.blend' → 'MyForest': a component's name (a letter first)."""
    base = re.sub(r'\.blend$', '', str(name or ''), flags=re.I)
    parts = re.findall(r'[A-Za-z0-9]+', base)
    out = ''.join(p[:1].upper() + p[1:] for p in parts)
    if not out or not out[0].isalpha():
        out = 'Scene' + out
    return out


def safe_name(name):
    """A node's name as a string in markup."""
    return json.dumps(str(name))[1:-1]


# ── lights ──
# Blender: a sun's strength is irradiance (W/m², ~1–10 by day); a point, spot or area lamp's power is in watts.
# Clarity's lamps take an intensity near 1 for a lamp that lights a room; these keep Blender's proportions.

def light_tag(lamp):
    """One of Blender's lamps (a dict from describe()) → a Clarity tag, and the tag's name."""
    kind = lamp['type']
    name = lamp['name']
    pos = to_y_up(lamp['location'])
    color = hex_color(lamp['color'])
    if kind == 'SUN':
        d = to_y_up(forward(lamp['rotation']))
        target = [0.0, 0.0, 0.0]
        position = [target[i] - d[i] * 10 for i in range(3)]
        tag = 'DirectionalLight'
        attrs = {'position': position, 'target': target, 'color': color, 'intensity': lamp['energy']}
        if lamp.get('shadow'):
            attrs['castShadow'] = True
        return tag, attrs
    intensity = lamp['energy'] / 100.0
    distance = lamp.get('distance') or 0
    if kind == 'SPOT':
        d = to_y_up(forward(lamp['rotation']))
        target = [pos[i] + d[i] * 5 for i in range(3)]
        attrs = {'position': pos, 'target': target, 'color': color, 'intensity': intensity, 'distance': distance,
                 'angle': math.degrees(lamp.get('spot_size', math.radians(45))) / 2, 'penumbra': lamp.get('spot_blend', 0.15)}
        if lamp.get('shadow'):
            attrs['castShadow'] = True
        return 'SpotLight', attrs
    # POINT, and AREA as a point of the same power (Clarity's area lamps are drawn by <AreaLight> from code)
    return 'PointLight', {'position': pos, 'color': color, 'intensity': intensity, 'distance': distance}


def camera_of(cam):
    """Blender's camera (a dict) → <Scene camera={ … }>: fov (vertical, degrees), near, far, position, lookAt."""
    if not cam:
        return {'fov': 50, 'near': 0.1, 'far': 1000, 'position': [6, 4, 8], 'lookAt': [0, 0.5, 0]}
    pos = to_y_up(cam['location'])
    d = to_y_up(forward(cam['rotation']))
    dist = cam.get('focus') or 10
    return {'fov': math.degrees(cam['angle_y']), 'near': cam['clip_start'], 'far': cam['clip_end'], 'position': pos,
            'lookAt': [pos[i] + d[i] * dist for i in range(3)]}


def attr_text(k, v):
    if v is True:
        return k
    if isinstance(v, str):
        return '%s="%s"' % (k, v)
    if isinstance(v, (list, tuple)):
        return '%s={ %s }' % (k, vec(v))
    return '%s={ %s }' % (k, num(v))


def js_value(v):
    if isinstance(v, str):
        return json.dumps(v)
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, (list, tuple)):
        return vec(v)
    return num(v)


def js_obj(d):
    return '{ ' + ', '.join('%s: %s' % (k, js_value(v)) for k, v in d.items()) + ' }'


def var_name(name, taken):
    base = re.sub(r'[^A-Za-z0-9]+', ' ', str(name)).strip().split()
    v = (base[0].lower() + ''.join(p[:1].upper() + p[1:] for p in base[1:])) if base else 'lamp'
    if not v[0].isalpha():
        v = 'lamp' + v
    if v in ('live', 'scene', 'model', 'render', 'state', 'component', 'style'):
        v += 'Lamp'
    out, i = v, 2
    while out in taken:
        out, i = '%s%d' % (v, i), i + 1
    taken.add(out)
    return out


LIVE_KEYS = {'DirectionalLight': ('position', 'target', 'color', 'intensity'), 'PointLight': ('position', 'color', 'intensity', 'distance'),
             'SpotLight': ('position', 'target', 'color', 'intensity', 'distance', 'angle', 'penumbra')}


def to_clarity(desc, glb_url, name=None):
    """The .clarity component that draws an exported scene: its camera and lamps as tags (to edit by hand), the
    meshes from the .glb, and a live link to Blender (blenderLink, from @clarity-js/gl/blender) that moves them
    while Blender's link is on and the page's address has ?blender."""
    comp = component_name(name or desc.get('name') or 'Scene')
    camera = camera_of(desc.get('camera'))
    world = desc.get('world') or {}
    background = hex_color(world.get('color', [0.05, 0.05, 0.05]))
    lamps = [light_tag(l) + (l['name'],) for l in desc.get('lights', [])]
    shadows = any(a.get('castShadow') for _, a, _n in lamps)
    used = ['Scene', 'Model', 'HemisphereLight', 'Orbit'] + sorted({t for t, _, _n in lamps})
    taken = set()
    body = ['  const live = blenderLink({ src: %s, camera: %s })' % (json.dumps(glb_url), js_obj(camera))]
    tags = []
    sky = hex_color([min(1.0, c * 1.4 + 0.1) for c in world.get('color', [0.05, 0.05, 0.05])])
    tags.append('<HemisphereLight color="%s" groundColor="#2b2620" intensity={ %s } />' % (sky, num(world.get('strength', 1) * 0.6)))
    for tag, attrs, lname in lamps:
        v = var_name(lname, taken)
        keys = LIVE_KEYS[tag]
        start = {k: attrs[k] for k in keys if k in attrs}
        body.append('  const %s = live.light("%s", %s)' % (v, safe_name(lname), js_obj(start)))
        parts = ['name="%s"' % safe_name(lname)] + ['%s={ %s.%s }' % (k, v, k) for k in keys if k in attrs]
        if attrs.get('castShadow'):
            parts.append('castShadow')
        tags.append('<%s %s />' % (tag, ' '.join(parts)))
    tags.append('<Model src={ live.src } onLoad={ live.model }%s />' % (' castShadow receiveShadow' if shadows else ''))
    tags.append('<Orbit target={ %s } />' % vec(camera['lookAt']))
    out = [
        "import { %s } from '@clarity-js/gl'" % ', '.join(used),
        "import { blenderLink } from '@clarity-js/gl/blender'",
        '',
        '// %s: exported from Blender with the Clarity add-on. The camera and the lamps are here to edit;' % (desc.get('name') or comp),
        '// the meshes, their materials and animations are in the .glb. With Blender\'s live link on, open',
        '// the page with ?blender: what moves in Blender moves here.',
        'component %s() {' % comp,
    ] + body + [
        '',
        '  render {',
        '    <div class="stage">',
        '      <Scene camera={ live.camera } background="%s" onCreated={ live.scene }%s antialias>' % (background, ' shadows' if shadows else ''),
    ] + ['        ' + t for t in tags] + [
        '      </Scene>',
        '    </div>',
        '  }',
        '',
        '  style {',
        '    .stage { height: 100vh }',
        '  }',
        '}',
        '',
    ]
    return '\n'.join(out)


# ── what the live link says ──

def transform_message(obj):
    """An object's place (from describe_object()) as the live link sends it: Y-up, quaternion [x, y, z, w]."""
    return {'type': 'transform', 'name': obj['name'], 'position': [round(x, 5) for x in to_y_up(obj['location'])],
            'quaternion': [round(x, 6) for x in quat_to_y_up(obj['rotation'])], 'scale': [round(x, 5) for x in [obj['scale'][0], obj['scale'][2], obj['scale'][1]]]}


def light_message(lamp):
    tag, attrs = light_tag(lamp)
    keys = LIVE_KEYS[tag]
    return {'type': 'light', 'name': lamp['name'], **{k: (round(attrs[k], 5) if isinstance(attrs[k], float) else [round(x, 5) for x in attrs[k]] if isinstance(attrs[k], list) else attrs[k]) for k in keys if k in attrs}}


def camera_message(cam):
    c = camera_of(cam)
    return {'type': 'camera', 'fov': round(c['fov'], 4), 'near': c['near'], 'far': c['far'], 'position': [round(x, 5) for x in c['position']], 'lookAt': [round(x, 5) for x in c['lookAt']]}
