"""Usage: Blender -b -P kanii_scene.py -- <shot> <frame_start> <frame_end> <outdir> [scale%]
Shots: table, chair, set. Renders PNG frames (opaque studio) into outdir."""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(__file__))
import kanii_lib as K  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
shot, f0, f1, outdir = argv[0], int(argv[1]), int(argv[2]), argv[3]
pct = int(argv[4]) if len(argv) > 4 else 100
FPS = 30

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1920, 1080, pct
sc.render.engine = "BLENDER_EEVEE"
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"
try:
    sc.eevee.taa_render_samples = int(os.environ.get('SAMPLES', '32'))
    sc.eevee.use_raytracing = os.environ.get('RT', '1') == '1'
    sc.eevee.use_shadows = True
except Exception as e:  # noqa: BLE001
    print("eevee settings", e)

BG = K.PEACH if shot == "photo" else K.CREAM
mats = K.make_materials()

# --- set: a floor in the same colour as the world, so the studio has no horizon
floor_m = bpy.data.materials.new("floor")
floor_m.use_nodes = True
_nt = floor_m.node_tree
for _n in list(_nt.nodes):
    _nt.nodes.remove(_n)
_out = _nt.nodes.new("ShaderNodeOutputMaterial")
_em = _nt.nodes.new("ShaderNodeEmission")
_em.inputs["Color"].default_value = K.rgba(BG)
_em.inputs["Strength"].default_value = float(os.environ.get("EM", "0.55"))
_df = _nt.nodes.new("ShaderNodeBsdfDiffuse")
_df.inputs["Color"].default_value = tuple(c * float(os.environ.get("DF", "0.22")) for c in K.rgba(BG)[:3]) + (1.0,)
_ad = _nt.nodes.new("ShaderNodeAddShader")
_nt.links.new(_em.outputs[0], _ad.inputs[0])
_nt.links.new(_df.outputs[0], _ad.inputs[1])
_nt.links.new(_ad.outputs[0], _out.inputs[0])
dome_m = bpy.data.materials.new("dome")
dome_m.use_nodes = True
_nt2 = dome_m.node_tree
for _n in list(_nt2.nodes):
    _nt2.nodes.remove(_n)
_o2 = _nt2.nodes.new("ShaderNodeOutputMaterial")
_e2 = _nt2.nodes.new("ShaderNodeEmission")
_e2.inputs["Color"].default_value = K.rgba(BG)
_e2.inputs["Strength"].default_value = 1.1
_nt2.links.new(_e2.outputs[0], _o2.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
floor = bpy.context.active_object
floor.data.materials.append(floor_m)
rug_m = K.principled("rug", "#F1D9BD", 0.95, spec=0.1)
bpy.ops.mesh.primitive_cylinder_add(radius=0.62, depth=0.004, location=(0, 0, 0.002), vertices=96)
rug = bpy.context.active_object
rug.data.materials.append(rug_m)
# a dome of the same colour all around: no horizon, a soft studio gradient
bpy.ops.mesh.primitive_uv_sphere_add(radius=22, location=(0, 0, 0), segments=48, ring_count=24)
dome = bpy.context.active_object
dome.data.materials.append(dome_m)
for pol in dome.data.polygons:
    pass
import bmesh as _bm
_b = _bm.new()
_b.from_mesh(dome.data)
_bm.ops.reverse_faces(_b, faces=_b.faces[:])
_b.to_mesh(dome.data)
_b.free()
w = bpy.data.worlds.new("w")
w.use_nodes = True
w.node_tree.nodes["Background"].inputs["Color"].default_value = K.rgba(BG)
w.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.05
sc.world = w

# --- lights
def light(kind, name, loc, energy, size, rot=None):
    d = bpy.data.lights.new(name, kind)
    d.energy = energy
    if kind == "AREA":
        d.size = size
    if kind == "SUN":
        d.angle = math.radians(size)
    ob = bpy.data.objects.new(name, d)
    ob.location = loc
    if rot:
        ob.rotation_euler = rot
    bpy.context.scene.collection.objects.link(ob)
    return ob


light("SUN", "key", (3, -3, 6), 1.5, 6, (math.radians(42), 0, math.radians(35)))
light("AREA", "fill", (-3, -2, 2.2), 90, 3.5, (math.radians(70), 0, math.radians(-55)))
light("AREA", "top", (0, 0, 3.2), 110, 3.0, (0, 0, 0))

# --- the products
tb = K.build_table(mats)
ch = K.build_chair(mats)
ch2 = K.build_chair(mats, "chair2")


def parent_group(group_key, data, empty_name):
    e = K.new_empty(empty_name)
    K.parent_to(data[group_key], e)
    return e


def kf(ob, frame, loc=None, rot=None, scale=None, ease="BACK"):
    if loc is not None:
        ob.location = loc
        ob.keyframe_insert("location", frame=frame)
    if rot is not None:
        ob.rotation_euler = rot
        ob.keyframe_insert("rotation_euler", frame=frame)
    if scale is not None:
        ob.scale = scale
        ob.keyframe_insert("scale", frame=frame)
    ad = ob.animation_data
    if ad and ad.action:
        # Blender 5: channelbag f-curves
        try:
            for slot in ad.action.slots:
                pass
        except Exception:  # noqa: BLE001
            pass


def set_interp(ob, kind="BEZIER", easing="EASE_IN_OUT"):
    ad = ob.animation_data
    if not ad or not ad.action:
        return
    fcs = []
    try:
        for layer in ad.action.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    fcs += list(cb.fcurves)
    except Exception:  # noqa: BLE001
        fcs = list(getattr(ad.action, "fcurves", []))
    for fc in fcs:
        for kp in fc.keyframe_points:
            kp.interpolation = kind
            kp.easing = easing


def ease(t):
    return t * t * (3 - 2 * t)


# --- camera rig
cam_d = bpy.data.cameras.new("cam")
cam_d.lens = 50
cam_d.dof.use_dof = True
cam_d.dof.aperture_fstop = 3.2
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
focus = K.new_empty("focus", (0, 0, 0.25))
cam_d.dof.focus_object = focus
tr = cam.constraints.new("TRACK_TO")
tr.target = focus
tr.track_axis = "TRACK_NEGATIVE_Z"
tr.up_axis = "UP_Y"
sc.camera = cam


LEN = {"table": 390, "chair": 270, "set": 360}.get(shot, 300)
BASE = {"table": 300, "chair": 300, "set": 210}.get(shot, 300)


def cam_at(frame, az, el, dist, target):
    frame = int(round(frame * LEN / BASE)) if frame > 0 else 0
    az, el = math.radians(az), math.radians(el)
    cam.location = (target[0] + dist * math.cos(el) * math.sin(az), target[1] - dist * math.cos(el) * math.cos(az), target[2] + dist * math.sin(el))
    cam.keyframe_insert("location", frame=frame)
    focus.location = target
    focus.keyframe_insert("location", frame=frame)


def hide(objs, v=True):
    for o in objs:
        o.hide_render = v
        o.hide_viewport = v


def group(objs, empty, loc):
    K.parent_to(objs, empty)
    empty.location = loc


def anim_pose(empty, frames):
    """frames: list of (frame, loc, rot_z_radians, scale)"""
    for fr, loc, rz, s in frames:
        kf(empty, fr, loc=loc, rot=(0, 0, rz), scale=(s, s, s))
    set_interp(empty, "BEZIER", "EASE_IN_OUT")


fps = FPS
if shot == "table":
    hide([*ch["left"], *ch["right"], *ch["seat"], *ch["wedgeL"], *ch["wedgeR"], *ch2["left"], *ch2["right"], *ch2["seat"], *ch2["wedgeL"], *ch2["wedgeR"]], True)
    hide([rug], False)
    top_g, a_g, b_g, cups_g = (K.new_empty(n) for n in ("g_top", "g_a", "g_b", "g_cups"))
    group(tb["top"], top_g, (0, 0, 0))
    group(tb["boardA"], a_g, (0, 0, 0))
    group(tb["boardB"], b_g, (0, 0, 0))
    group(tb["cups"], cups_g, (0, 0, 0))
    # exploded, then together
    anim_pose(a_g, [(0, (0, 0, 0), 0, 1), (300, (0, 0, 0), 0, 1)])
    anim_pose(b_g, [(0, (0, 0, 0.9), 0.5, 0.0001), (14, (0, 0, 0.55), 0.35, 1), (60, (0, 0, 0.5), 0.2, 1), (84, (0, 0, 0), 0, 1)])
    anim_pose(top_g, [(0, (0, 0, 1.2), -0.4, 0.0001), (30, (0, 0, 1.0), -0.3, 1), (84, (0, 0, 0.8), -0.1, 1), (118, (0, 0, 0), 0, 1)])
    anim_pose(cups_g, [(0, (0, 0, 1.1), 0.2, 0.0001), (122, (0, 0, 1.0), 0.1, 1), (150, (0, 0, 0), 0, 1)])
    for f, az, el, d, tgt in [(0, -48, 20, 2.2, (0, 0, 0.3)), (84, -30, 22, 2.0, (0, 0, 0.3)), (130, -18, 26, 1.8, (0, 0, 0.32)), (190, 12, 14, 0.85, (0.0, 0.0, 0.26)), (250, 38, 36, 1.0, (0.0, 0.05, 0.46)), (300, 62, 28, 1.7, (0, 0, 0.3))]:
        cam_at(f, az, el, d, tgt)
    set_interp(cam, "BEZIER", "EASE_IN_OUT")
    set_interp(focus, "BEZIER", "EASE_IN_OUT")
elif shot == "chair":
    hide([rug, *tb["top"], *tb["boardA"], *tb["boardB"], *tb["cups"]], True)
    L, R, S_, WL, WR = (K.new_empty(n) for n in ("g_L", "g_R", "g_S", "g_WL", "g_WR"))
    group(ch["left"], L, (0, 0, 0))
    group(ch["right"], R, (0, 0, 0))
    group(ch["seat"], S_, (0, 0, 0))
    group(ch["wedgeL"], WL, (0, 0, 0))
    group(ch["wedgeR"], WR, (0, 0, 0))
    hide([*ch2["left"], *ch2["right"], *ch2["seat"], *ch2["wedgeL"], *ch2["wedgeR"]], True)
    anim_pose(L, [(0, (-0.7, 0, 0.35), -0.4, 0.0001), (14, (-0.6, 0, 0.3), -0.3, 1), (50, (-0.45, 0, 0.15), -0.1, 1), (76, (0, 0, 0), 0, 1)])
    anim_pose(R, [(0, (0.7, 0, 0.35), 0.4, 0.0001), (20, (0.6, 0, 0.3), 0.3, 1), (56, (0.45, 0, 0.15), 0.1, 1), (84, (0, 0, 0), 0, 1)])
    anim_pose(S_, [(0, (0, 0, 0.9), 0.0, 0.0001), (30, (0, 0, 0.7), 0.0, 1), (90, (0, 0, 0.5), 0.0, 1), (116, (0, 0, 0), 0, 1)])
    anim_pose(WL, [(0, (-0.7, 0, 0.5), 0, 0.0001), (60, (-0.5, 0, 0.3), 0, 1), (124, (-0.25, 0, 0.0), 0, 1), (140, (0, 0, 0), 0, 1)])
    anim_pose(WR, [(0, (0.7, 0, 0.5), 0, 0.0001), (66, (0.5, 0, 0.3), 0, 1), (130, (0.25, 0, 0.0), 0, 1), (146, (0, 0, 0), 0, 1)])
    for f, az, el, d, tgt in [(0, -50, 18, 2.6, (0, 0, 0.3)), (90, -40, 20, 2.2, (0, 0, 0.3)), (150, -88, 8, 1.7, (0, 0, 0.3)), (210, -95, 10, 0.8, (-0.02, -0.17, 0.34)), (260, -140, 22, 1.6, (0, 0, 0.3)), (300, -200, 25, 2.0, (0, 0, 0.3))]:
        cam_at(f, az, el, d, tgt)
    set_interp(cam, "BEZIER", "EASE_IN_OUT")
    set_interp(focus, "BEZIER", "EASE_IN_OUT")
else:  # set
    hide([rug], False)
    for o in (ch["root"], ch2["root"]):
        o.rotation_mode = "XYZ"
    kf(ch["root"], 0, loc=(-2.0, 0, 0), rot=(0, 0, -math.pi / 2 - 0.9), scale=(1, 1, 1))
    kf(ch["root"], 30, loc=(-2.0, 0, 0), rot=(0, 0, -math.pi / 2 - 0.9), scale=(1, 1, 1))
    kf(ch["root"], 75, loc=(-0.52, 0, 0), rot=(0, 0, -math.pi / 2), scale=(1, 1, 1))
    kf(ch2["root"], 0, loc=(2.0, 0, 0), rot=(0, 0, math.pi / 2 + 0.9), scale=(1, 1, 1))
    kf(ch2["root"], 45, loc=(2.0, 0, 0), rot=(0, 0, math.pi / 2 + 0.9), scale=(1, 1, 1))
    kf(ch2["root"], 90, loc=(0.52, 0, 0), rot=(0, 0, math.pi / 2), scale=(1, 1, 1))
    set_interp(ch["root"], "BEZIER", "EASE_IN_OUT")
    set_interp(ch2["root"], "BEZIER", "EASE_IN_OUT")
    # chairs hold their own parts parented under root: move all chair parts under each root
    for key, root in (("left", "root"),):
        pass
    for data in (ch, ch2):
        parts = data["left"] + data["right"] + data["seat"] + data["wedgeL"] + data["wedgeR"]
        K.parent_to(parts, data["root"])
    for f, az, el, d, tgt in [(0, -60, 16, 3.2, (0, 0, 0.3)), (120, -20, 18, 2.8, (0, 0, 0.3)), (210, 20, 22, 2.6, (0, 0, 0.3))]:
        cam_at(f, az, el, d, tgt)
    set_interp(cam, "BEZIER", "EASE_IN_OUT")

sc.frame_start, sc.frame_end = f0, min(f1, LEN - 1)
sc.frame_step = int(os.environ.get('STEP', '1'))
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = os.path.join(outdir, "f_")
os.makedirs(outdir, exist_ok=True)
bpy.ops.render.render(animation=True)
