"""Kanii: the table and the chair, modelled from the brand's own drawings. Units are metres, +Z is up."""
import math
import bmesh
import bpy
from mathutils import Vector

ORANGE = "#E2581F"
ORANGE_DARK = "#B8400F"
WOOD_A = "#F2D6A8"
WOOD_B = "#DDB27A"
INK = "#3A1D10"
CREAM = "#F8F0E4"
PEACH = "#F4A775"


def lin(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgba(hexv: str, a: float = 1.0):
    h = hexv.lstrip("#")
    return (lin(int(h[0:2], 16) / 255), lin(int(h[2:4], 16) / 255), lin(int(h[4:6], 16) / 255), a)


def principled(name, color, rough=0.5, coat=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgba(color)
    b.inputs["Roughness"].default_value = rough
    for k, v in (("Coat Weight", coat), ("Specular IOR Level", spec)):
        if k in b.inputs:
            b.inputs[k].default_value = v
    return m


def wood_mat(name="plywood", scale=9.0, a=WOOD_A, b=WOOD_B):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (scale * 0.1, scale * 0.1, scale)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 6.0
    noise.inputs["Detail"].default_value = 6.0
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.bands_direction = "Z"
    wave.inputs["Scale"].default_value = 1.0
    wave.inputs["Distortion"].default_value = 3.5
    wave.inputs["Detail"].default_value = 3.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = rgba(a)
    ramp.color_ramp.elements[1].color = rgba(b)
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[1].position = 0.85
    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], wave.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], wave.inputs["Phase Offset"])
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.55
    return m


def link(obj, coll=None):
    (coll or bpy.context.scene.collection).objects.link(obj)
    return obj


def mesh_obj(name, bm, material=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    link(ob)
    if material is not None:
        ob.data.materials.append(material)
    return ob


def smooth(ob, bevel=0.0025, segs=3, angle=40):
    if bevel:
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = segs
        m.limit_method = "ANGLE"
        m.angle_limit = math.radians(angle)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    ob.select_set(True)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:  # noqa: BLE001
        for p in ob.data.polygons:
            p.use_smooth = True
    return ob


def extrude_poly(name, pts, depth, mat, axis="Y", center=True):
    """pts are (u, v) points in a plane, extruded `depth` along the plane's normal.
    axis 'Y': plane XZ (u=x, v=z), thickness along Y. axis 'X': plane YZ (u=y, v=z), thickness along X."""
    bm = bmesh.new()
    verts = []
    for u, v in pts:
        verts.append(bm.verts.new((u, 0, v) if axis == "Y" else (0, u, v)))
    f = bm.faces.new(verts)
    f.normal_update()
    d = (0, depth, 0) if axis == "Y" else (depth, 0, 0)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    vs = [e for e in r["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=vs, vec=d)
    if center:
        bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, -depth / 2, 0) if axis == "Y" else (-depth / 2, 0, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return mesh_obj(name, bm, mat)


def quad(p0, c, p1, n=16):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]) for t in [i / n for i in range(1, n + 1)]]


def arc(cx, cz, r, a0, a1, n=14):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cz + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def box(name, size, loc, mat, bevel=0.002):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, verts=bm.verts[:], vec=size)
    ob = mesh_obj(name, bm, mat)
    ob.location = loc
    return smooth(ob, bevel, 2)


def cyl(name, r, h, loc, mat, seg=48, bevel=0.0015):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=h)
    ob = mesh_obj(name, bm, mat)
    ob.location = loc
    return smooth(ob, bevel, 2)


def parent_to(children, empty):
    for c in children:
        c.parent = empty
        c.matrix_parent_inverse = empty.matrix_world.inverted()


def new_empty(name, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.empty_display_type = "PLAIN_AXES"
    e.location = loc
    link(e)
    return e


def apply_boolean(target, cutter, op="DIFFERENCE"):
    m = target.modifiers.new("cut", "BOOLEAN")
    m.operation = op
    m.object = cutter
    m.solver = "EXACT"
    bpy.context.view_layer.objects.active = target
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    target.select_set(True)
    bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


# ------------------------------------------------------------------ the table
TABLE_H = 0.46
TOP_T = 0.024
TOP_W = 0.64


def build_table(mats, name="table"):
    root = new_empty(name)
    # top: a rounded square with four slots and a small hole in the middle
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, verts=bm.verts[:], vec=(TOP_W, TOP_W, TOP_T))
    vert_edges = [e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) < 1e-6 and abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-6]
    bmesh.ops.bevel(bm, geom=vert_edges, offset=0.07, segments=10, profile=0.5)
    top = mesh_obj(name + "_top", bm, mats["orange"])
    smooth(top, 0.0025, 3)
    for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        L, W = 0.2, 0.014
        c = box("slot", (L if sx else W, W if sx else L, TOP_T * 3), (sx * (0.045 + L / 2), sy * (0.045 + L / 2), 0), mats["orange"], 0)
        apply_boolean(top, c)
    hole = cyl("hole", 0.008, TOP_T * 3, (0, 0, 0), mats["orange"], 24, 0)
    apply_boolean(top, hole)
    top.location = (0, 0, TABLE_H - TOP_T / 2)
    # wooden strips resting in the slots
    strips = []
    for i, (sx, sy) in enumerate(((1, 0), (-1, 0), (0, 1), (0, -1))):
        L, W = 0.19, 0.0105
        s = box("strip%d" % i, (L if sx else W, W if sx else L, 0.008), (sx * (0.045 + 0.2 / 2), sy * (0.045 + 0.2 / 2), TABLE_H - 0.008), mats["wood"], 0.0008)
        strips.append(s)
    # base: two plywood boards that cross-lap, each with arches along the bottom edge
    H = TABLE_H - TOP_T
    half = 0.2
    t = 0.018

    def board(name_, slot_from_top):
        bottom = [(-half, 0.0)]
        for cx in (-0.115, 0.115):
            bottom.append((cx - 0.055, 0.0))
            bottom += [(cx - 0.055 * math.cos(math.pi * k / 14), 0.075 * math.sin(math.pi * k / 14)) for k in range(1, 14)]
            bottom.append((cx + 0.055, 0.0))
        if not slot_from_top:
            j = [i for i, p in enumerate(bottom) if p[0] > 0][0]
            bottom = bottom[:j] + [(-0.0095, 0.0), (-0.0095, H * 0.5), (0.0095, H * 0.5), (0.0095, 0.0)] + bottom[j:]
        bottom.append((half, 0.0))
        pts = bottom + [(half, H)]
        if slot_from_top:
            pts += [(0.0095, H), (0.0095, H * 0.5), (-0.0095, H * 0.5), (-0.0095, H)]
        pts += [(-half, H)]
        ob = extrude_poly(name_, pts, t, mats["wood"], axis="Y")
        return smooth(ob, 0.002, 2)

    a = board(name + "_boardA", True)
    b = board(name + "_boardB", False)
    b.rotation_euler = (0, 0, math.pi / 2)
    # the brand's name, burnt into one board
    bpy.ops.object.text_add(location=(-0.105, -t / 2 - 0.0004, H * 0.3), rotation=(math.pi / 2, 0, 0))
    txt = bpy.context.active_object
    txt.data.body = "Kanii"
    txt.data.size = 0.062
    txt.data.extrude = 0.0006
    txt.data.align_x = "CENTER"
    txt.data.materials.append(mats["ink"])
    txt.name = name + "_engraving"
    # two pencil cups with their pencils
    cups = []
    cols = ["#E94B3C", "#F2C230", "#2F9E6B", "#3B6FD8", "#E8E2D5"]
    for k, (cx, cy) in enumerate(((-0.1, 0.12), (0.05, 0.13))):
        body = cyl("cup%d" % k, 0.033, 0.07, (cx, cy, TABLE_H + 0.035), mats["orange"], 48, 0.002)
        band = cyl("cupband%d" % k, 0.0335, 0.02, (cx, cy, TABLE_H + 0.08), mats["ink"], 48, 0.001)
        cups += [body, band]
        for i in range(4):
            ang = i * 1.6 + k
            p = cyl("pencil%d_%d" % (k, i), 0.0035, 0.19, (cx + 0.012 * math.cos(ang), cy + 0.012 * math.sin(ang), TABLE_H + 0.1), principled("pen", cols[(i + k) % 5], 0.4), 8, 0)
            p.rotation_euler = (0.12 * math.sin(ang), 0.12 * math.cos(ang), 0)
            cups.append(p)
    return {"root": root, "top": [top] + strips, "boardA": [a, txt], "boardB": [b], "cups": cups}


# ------------------------------------------------------------------ the chair
S = 0.0935  # drawing units to metres


def build_chair(mats, name="chair"):
    root = new_empty(name)
    px = 1.55 * S

    def side(sign):
        pts = [(-2.6, 0)]
        pts += [(-2.15, 0)]
        pts += quad((-2.15, 0), (-1.85, 1.25), (-1.0, 1.95))
        pts += quad((-1.0, 1.95), (0.0, 2.5), (1.0, 1.95))
        pts += quad((1.0, 1.95), (1.55, 1.05), (1.95, 0))
        pts += [(2.45, 0)]
        pts += quad((2.45, 0), (2.05, 1.4), (1.8, 2.45))
        pts += [(1.8, 2.75), (-1.7, 2.75), (-2.45, 5.9), (-2.85, 5.9), (-2.4, 3.0)]
        pts += quad((-2.4, 3.0), (-2.7, 1.5), (-2.6, 0))
        pts = [(z * S, y * S) for z, y in pts[:-1]]
        ob = extrude_poly(name + ("_L" if sign < 0 else "_R"), pts, 0.02, mats["orange"], axis="X")
        ob.location.x = sign * px
        return smooth(ob, 0.0025, 3, 50)

    L, R = side(-1), side(1)
    # the kerf-bent plywood: a seat that bends up into the back
    path = [(2.05, 2.92), (1.0, 2.92), (-0.6, 2.92), (-1.2, 2.96), (-1.5, 3.2), (-1.65, 3.75), (-1.82, 4.6), (-2.0, 5.5), (-2.12, 6.25)]
    # resample along a catmull-rom-ish polyline
    pts = []
    for i in range(len(path) - 1):
        p0, p1 = Vector(path[i]), Vector(path[i + 1])
        n = max(2, int((p1 - p0).length / 0.17))
        for k in range(n):
            pts.append(p0.lerp(p1, k / n))
    pts.append(Vector(path[-1]))
    slats = []
    total = sum((pts[i + 1] - pts[i]).length for i in range(len(pts) - 1))
    acc = 0.0
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        seg = (b - a)
        ln = seg.length
        mid = (a + b) / 2
        u = acc / total
        acc += ln
        kerf = u > 0.3
        ang = math.atan2(seg.y, seg.x)  # in (z, y) plane
        # slat box: length ln, thickness 0.017/S, width 2.88
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, verts=bm.verts[:], vec=(2.88 * S, ln * S * (0.8 if kerf else 1.03), 0.016))
        ob = mesh_obj("%s_slat%02d" % (name, i), bm, mats["slat_a"] if i % 2 else mats["slat_b"])
        ob.location = (0, mid.x * S, mid.y * S)
        ob.rotation_euler = (ang, 0, 0)
        smooth(ob, 0.0012, 2)
        slats.append(ob)
    # wedges that hold the seat to the frame
    wedges = []
    for sign in (-1, 1):
        pts_w = [(-0.6, -0.12), (0.6, -0.17), (0.6, 0.17), (-0.6, 0.12)]
        w = extrude_poly("%s_wedge%d" % (name, sign), [(u * S, v * S) for u, v in pts_w], 0.026, mats["orange_dark"], axis="Y")
        w.rotation_euler = (0, 0, math.pi / 2)
        w.location = (sign * (px + 0.012), 1.25 * S, 2.95 * S)
        smooth(w, 0.002, 2)
        wedges.append(w)
    return {"root": root, "left": [L], "right": [R], "seat": slats, "wedgeL": [wedges[0]], "wedgeR": [wedges[1]]}


def make_materials():
    return {
        "orange": principled("orange", ORANGE, 0.38, coat=0.25),
        "orange_dark": principled("orange_dark", ORANGE_DARK, 0.4, coat=0.2),
        "wood": wood_mat(),
        "slat_a": principled("slat_a", "#F0D2A0", 0.6),
        "slat_b": principled("slat_b", "#E8C48C", 0.6),
        "ink": principled("ink", INK, 0.6),
        "cream": principled("cream", CREAM, 0.9, spec=0.1),
    }
