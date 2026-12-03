"""Clarity for Blender: export the scene as a .glb and a .clarity component, and a live link that moves what is
drawn in the browser while you work in Blender.

  File › Export › Clarity scene (.clarity + .glb)
  3D Viewport › Sidebar › Clarity › Start live link     (then open your page with ?blender)

The component draws the scene with @clarity-js/gl: the camera and the lamps as tags you can edit, the meshes from
the .glb. The live link (http://127.0.0.1:7340, pages of this machine only) sends what moves as it moves, and the
whole scene again a moment after anything else changes."""

bl_info = {
    'name': 'Clarity',
    'author': 'Özdemir Şarman',
    'version': (1, 0, 0),
    'blender': (3, 6, 0),
    'location': 'File › Export › Clarity scene; 3D Viewport › Sidebar › Clarity',
    'description': 'Export the scene as a .glb and a Clarity component, and a live link to the browser',
    'doc_url': 'https://clarity-js.com/docs/graphics#blender',
    'category': 'Import-Export',
}

import os
import tempfile

try:
    import bpy
    from bpy.props import BoolProperty, IntProperty, StringProperty
    from bpy_extras.io_utils import ExportHelper
except ImportError:          # imported outside Blender (the tests): only convert and link are of use there
    bpy = None

from . import convert
from .link import LinkServer


# ── what the scene holds, as plain values (convert.py turns them into markup and messages) ──

def describe_object(ob):
    loc, rot, scale = ob.matrix_local.decompose()
    return {'name': ob.name, 'location': tuple(loc), 'rotation': (rot.w, rot.x, rot.y, rot.z), 'scale': tuple(scale)}


def describe_light(ob):
    loc, rot, _ = ob.matrix_world.decompose()
    d = ob.data
    out = {'name': ob.name, 'type': d.type, 'location': tuple(loc), 'rotation': (rot.w, rot.x, rot.y, rot.z),
           'color': tuple(d.color), 'energy': float(d.energy), 'shadow': bool(getattr(d, 'use_shadow', False))}
    if getattr(d, 'use_custom_distance', False):
        out['distance'] = float(d.cutoff_distance)
    if d.type == 'SPOT':
        out['spot_size'], out['spot_blend'] = float(d.spot_size), float(d.spot_blend)
    return out


def vertical_angle(cam, render):
    """The camera's vertical field of view as the render frames it (Blender's angle_y is the sensor's, not the picture's)."""
    import math
    w = render.resolution_x * render.pixel_aspect_x
    h = render.resolution_y * render.pixel_aspect_y
    if cam.sensor_fit == 'VERTICAL':
        return float(cam.angle_y)
    if cam.sensor_fit == 'HORIZONTAL' or w >= h:
        return 2 * math.atan(math.tan(cam.angle_x / 2) * h / w)
    return float(cam.angle_x)             # AUTO with a tall picture: the sensor's width spans its height


def describe_camera(ob, render=None):
    if not ob or ob.type != 'CAMERA':
        return None
    loc, rot, _ = ob.matrix_world.decompose()
    d = ob.data
    angle = vertical_angle(d, render) if render is not None else float(d.angle_y)
    return {'location': tuple(loc), 'rotation': (rot.w, rot.x, rot.y, rot.z), 'angle_y': angle,
            'clip_start': float(d.clip_start), 'clip_end': float(d.clip_end),
            'focus': float(d.dof.focus_distance) if d.dof.use_dof else None}


def describe_world(world):
    if not world:
        return {}
    color, strength = tuple(world.color), 1.0
    if world.use_nodes and world.node_tree:
        bg = next((n for n in world.node_tree.nodes if n.type == 'BACKGROUND'), None)
        if bg:
            color = tuple(bg.inputs['Color'].default_value)[:3]
            strength = float(bg.inputs['Strength'].default_value)
    return {'color': color[:3], 'strength': strength}


def describe(scene, selected_only=False):
    obs = [o for o in scene.objects if (o.select_get() if selected_only else o.visible_get())]
    return {
        'name': os.path.splitext(os.path.basename(bpy.data.filepath))[0] if bpy.data.filepath else scene.name,
        'camera': describe_camera(scene.camera, scene.render),
        'lights': [describe_light(o) for o in obs if o.type == 'LIGHT'],
        'world': describe_world(scene.world),
    }


def export_glb(path, selected_only=False):
    """Meshes, materials and animations, Y-up (the camera and the lamps go in the component)."""
    kw = dict(filepath=path, export_format='GLB', use_selection=selected_only, export_yup=True, export_apply=True,
              export_cameras=False, export_lights=False)
    try:
        bpy.ops.export_scene.gltf(**kw)
    except TypeError:        # an exporter that does not know one of the options
        kw.pop('export_lights', None)
        bpy.ops.export_scene.gltf(**kw)


def write_clarity(scene, folder, name, selected_only=False, glb_url=None):
    """The .glb and the .clarity component, side by side. → (glb path, clarity path)."""
    os.makedirs(folder, exist_ok=True)
    comp = convert.component_name(name)
    glb = os.path.join(folder, comp + '.glb')
    export_glb(glb, selected_only)
    desc = describe(scene, selected_only)
    desc['name'] = name or desc['name']
    text = convert.to_clarity(desc, glb_url or ('/' + comp + '.glb'), comp)
    path = os.path.join(folder, comp + '.clarity')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)
    return glb, path


# ── the live link ──

_link = None
_pending = {'reload': False, 'at': 0.0}
_tmp = os.path.join(tempfile.gettempdir(), 'clarity-blender-live.glb')


def _send_glb():
    if not _link or not _link.running:
        return None
    try:
        export_glb(_tmp)
        with open(_tmp, 'rb') as f:
            _link.set_glb(f.read())
    except Exception as e:      # a scene the exporter cannot take: say so, keep the link
        print('[Clarity] the scene could not be exported:', e)
    _pending['reload'] = False
    return None


def _on_change(scene, depsgraph):
    if not _link or not _link.running:
        return
    reload = False
    for u in depsgraph.updates:
        ob = u.id.original if isinstance(u.id, bpy.types.Object) else None
        if ob is None:
            if isinstance(u.id, (bpy.types.Mesh, bpy.types.Material, bpy.types.Image, bpy.types.Action)) or u.is_updated_geometry:
                reload = True
            continue
        if ob.type == 'LIGHT':
            _link.broadcast(convert.light_message(describe_light(ob)))
        elif ob.type == 'CAMERA' and ob == scene.camera:
            _link.broadcast(convert.camera_message(describe_camera(ob, scene.render)))
        if u.is_updated_transform and ob.type not in ('LIGHT', 'CAMERA'):
            _link.broadcast(convert.transform_message(describe_object(ob)))
        if u.is_updated_geometry or u.is_updated_shading:
            reload = True
    if reload and not _pending['reload']:
        _pending['reload'] = True
        bpy.app.timers.register(_send_glb, first_interval=0.4)      # a moment after the last change


def start_link(port=7340):
    global _link
    if _link and _link.running:
        return _link.port
    _link = LinkServer(port)
    p = _link.start()
    if _on_change not in bpy.app.handlers.depsgraph_update_post:
        bpy.app.handlers.depsgraph_update_post.append(_on_change)
    bpy.app.timers.register(_send_glb, first_interval=0.05)
    scene = bpy.context.scene
    if scene.camera:
        _link.broadcast(convert.camera_message(describe_camera(scene.camera, scene.render)))
    for o in scene.objects:
        if o.type == 'LIGHT':
            _link.broadcast(convert.light_message(describe_light(o)))
    return p


def stop_link():
    global _link
    if _on_change in bpy.app.handlers.depsgraph_update_post:
        bpy.app.handlers.depsgraph_update_post.remove(_on_change)
    if _link:
        _link.stop()
        _link = None


if bpy:
    class CLARITY_OT_export(bpy.types.Operator, ExportHelper):
        """Export the scene as a .glb and a Clarity component that draws it"""
        bl_idname = 'export_scene.clarity'
        bl_label = 'Export Clarity scene'
        filename_ext = '.clarity'
        filter_glob: StringProperty(default='*.clarity', options={'HIDDEN'})
        selected_only: BoolProperty(name='Selected only', default=False)
        glb_url: StringProperty(name='Model URL', description='Where the page finds the .glb (empty: /<Name>.glb, a file in public/)', default='')

        def execute(self, context):
            folder, file = os.path.split(self.filepath)
            name = os.path.splitext(file)[0]
            glb, path = write_clarity(context.scene, folder, name, self.selected_only, self.glb_url or None)
            self.report({'INFO'}, 'Clarity: %s and %s' % (os.path.basename(path), os.path.basename(glb)))
            return {'FINISHED'}

    class CLARITY_OT_link(bpy.types.Operator):
        """Start or stop the live link to the browser (http://127.0.0.1:7340)"""
        bl_idname = 'clarity.live_link'
        bl_label = 'Clarity live link'
        port: IntProperty(name='Port', default=7340, min=1024, max=65535)

        def execute(self, context):
            if _link and _link.running:
                stop_link()
                self.report({'INFO'}, 'Clarity: the live link is off')
            else:
                try:
                    p = start_link(self.port)
                except OSError as e:
                    self.report({'ERROR'}, 'Clarity: port %d is taken (%s)' % (self.port, e))
                    return {'CANCELLED'}
                self.report({'INFO'}, 'Clarity: live link on port %d — open your page with ?blender' % p)
            return {'FINISHED'}

    class CLARITY_PT_panel(bpy.types.Panel):
        bl_label = 'Clarity'
        bl_space_type = 'VIEW_3D'
        bl_region_type = 'UI'
        bl_category = 'Clarity'

        def draw(self, context):
            col = self.layout.column()
            on = bool(_link and _link.running)
            col.operator('clarity.live_link', text='Stop live link' if on else 'Start live link', icon='LINKED' if on else 'UNLINKED')
            if on:
                col.label(text='Port %d · %d page(s)' % (_link.port, _link.pages))
                col.label(text='Open your page with ?blender')
            col.separator()
            col.operator('export_scene.clarity', text='Export .clarity + .glb', icon='EXPORT')

    def _menu(self, context):
        self.layout.operator('export_scene.clarity', text='Clarity scene (.clarity + .glb)')

    _classes = (CLARITY_OT_export, CLARITY_OT_link, CLARITY_PT_panel)

    def register():
        for c in _classes:
            bpy.utils.register_class(c)
        bpy.types.TOPBAR_MT_file_export.append(_menu)

    def unregister():
        stop_link()
        bpy.types.TOPBAR_MT_file_export.remove(_menu)
        for c in reversed(_classes):
            bpy.utils.unregister_class(c)
