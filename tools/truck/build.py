"""Models the electric pickup driven in Saran Universe. Usage: python build.py out.glb [preview.png]

Blender's Python module (pip install bpy). The truck faces -Y here, which becomes +Z in the game. Units are metres.
"""
import math
import sys

import bpy
import bmesh  # after bpy, which provides it
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
FRONT, REAR, AXLE, RADIUS = -1.72, 1.66, 0.43, 0.43


def material(name, colour, rough, metal=0.0, glow=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    s = m.node_tree.nodes["Principled BSDF"]
    s.inputs["Base Color"].default_value = (*colour, 1)
    s.inputs["Roughness"].default_value = rough
    s.inputs["Metallic"].default_value = metal
    s.inputs["Coat Weight"].default_value = coat
    s.inputs["Coat Roughness"].default_value = 0.05
    if glow:
        s.inputs["Emission Color"].default_value = (*colour, 1)
        s.inputs["Emission Strength"].default_value = glow
    return m


PAINT = material("truck_paint", (0.83, 0.46, 0.045), 0.32, 0.35, coat=1)
GLASS = material("truck_glass", (0.012, 0.016, 0.024), 0.04, 0.2)
TRIM = material("truck_trim", (0.018, 0.02, 0.024), 0.62)
STEEL = material("truck_steel", (0.55, 0.57, 0.6), 0.28, 0.9)
TYRE = material("truck_tyre", (0.012, 0.012, 0.013), 0.88)
HEAD = material("truck_head", (1, 0.95, 0.85), 0.3, glow=6)
TAIL = material("truck_tail", (1, 0.03, 0.015), 0.3, glow=3)
AMBER = material("truck_amber", (1, 0.42, 0.04), 0.3, glow=4)


def finish(obj, bevel=0.0, segments=3, angle=30):
    bpy.context.collection.objects.link(obj) if obj.name not in bpy.context.collection.objects else None
    bpy.context.view_layer.objects.active = obj
    if bevel:
        b = obj.modifiers.new("bevel", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit, b.harden_normals = bevel, segments, "ANGLE", math.radians(angle), True
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def from_bmesh(name, bm, *mats):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for m in mats:
        mesh.materials.append(m)
    return bpy.data.objects.new(name, mesh)


def box(name, size, at, mat, bevel=0.02, segments=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) + Vector(at)
    return finish(from_bmesh(name, bm, mat), bevel, segments)


def tube(name, radius, depth, at, mat, segments=48, bevel=0.0, axis="X"):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segments, radius1=radius, radius2=radius, depth=depth)
    turn = {"X": (0, 1, 0), "Y": (1, 0, 0)}.get(axis)
    if turn:
        from mathutils import Matrix
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, turn))
    bmesh.ops.translate(bm, verts=bm.verts, vec=at)
    return finish(from_bmesh(name, bm, mat), bevel, 3)


def cut(target, tool):
    m = target.modifiers.new("cut", "BOOLEAN")
    m.object, m.operation, m.solver = tool, "DIFFERENCE", "EXACT"
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.data.objects.remove(tool)


# Body: a side profile, narrower at the shoulders and the nose
profile = [(-2.62, 0.5), (-2.74, 0.62), (-2.76, 0.86), (-2.66, 1.06), (-2.45, 1.13), (-1.28, 1.2), (0.84, 1.22), (2.62, 1.22), (2.68, 1.16), (2.68, 0.62), (2.56, 0.5)]
bm = bmesh.new()
rows = []
for x in (-1.0, -0.94, 0.94, 1.0):
    row = []
    for y, z in profile:
        nose = 1 - 0.12 * max(0, (-y - 2.0) / 0.76) ** 2
        side = x if abs(x) < 1 else x * (1 - 0.045 * max(0, (z - 0.8) / 0.42))
        row.append(bm.verts.new((side * nose, y, z + (0.012 if abs(x) < 1 and z > 1.1 else 0))))
    rows.append(row)
n = len(profile)
for a, b in zip(rows, rows[1:]):
    for i in range(n):
        bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
bm.faces.new(rows[0])
bm.faces.new(rows[-1])
body = finish(from_bmesh("body", bm, PAINT, TRIM))
cut(body, box("bed", (1.62, 1.72, 0.9), (0, 1.72, 1.2), TRIM, 0))
for y in (FRONT, REAR):
    cut(body, tube("arch", 0.53, 3, (0, y, AXLE), TRIM, 40))
finish(body, 0.035, 3, 35)

# Cabin: painted frame with inset glass
bm = bmesh.new()
low = [(-0.93, -1.42), (-0.93, -0.36), (-0.93, 0.8), (0.93, 0.8), (0.93, -0.36), (0.93, -1.42)]
top = [(-0.74, -0.62), (-0.74, -0.32), (-0.74, 0.62), (0.74, 0.62), (0.74, -0.32), (0.74, -0.62)]
a = [bm.verts.new((x, y, 1.17)) for x, y in low]
b = [bm.verts.new((x, y, 1.84)) for x, y in top]
panes = [bm.faces.new((a[i], a[(i + 1) % 6], b[(i + 1) % 6], b[i])) for i in range(6)]
bm.faces.new(b)
bm.faces.new(a)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bmesh.ops.inset_individual(bm, faces=panes, thickness=0.055, depth=-0.012)
for f in panes:
    f.material_index = 1
finish(from_bmesh("cabin", bm, PAINT, GLASS), 0.03, 3, 28)
box("roof", (1.36, 1.1, 0.05), (0, 0.02, 1.855), TRIM, 0.02)

# Cladding, bumpers and seams
for s in (-1, 1):
    box("sill", (0.1, 2.36, 0.17), (s * 0.965, -0.03, 0.5), TRIM, 0.03)
    for y in (FRONT, REAR):
        bm = bmesh.new()
        ring = 22
        verts = []
        for i in range(ring + 1):
            t = math.pi * (-0.04 + 1.08 * i / ring)
            c, z = math.cos(t), math.sin(t)
            verts.append([bm.verts.new((s * x, y + c * r, AXLE + z * r)) for x, r in ((0.86, 0.515), (1.035, 0.515), (1.035, 0.59), (0.95, 0.6))])
        for p, q in zip(verts, verts[1:]):
            for i in range(4):
                bm.faces.new((p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]))
        bm.faces.new(verts[0])
        bm.faces.new(verts[-1])
        finish(from_bmesh("flare", bm, TRIM), 0.015, 2)
    for y in (-1.2, -0.3, 0.72):
        box("seam", (0.012, 0.012, 0.56), (s * 0.978, y, 0.89), TRIM, 0)
    for y in (-0.5, 0.5):
        box("handle", (0.03, 0.2, 0.035), (s * 0.99, y, 1.06), TRIM, 0.01)
    box("mirror", (0.2, 0.14, 0.15), (s * 1.06, -1.1, 1.3), TRIM, 0.04, 3)
    box("rail", (0.07, 1.8, 0.05), (s * 0.87, 1.74, 1.245), TRIM, 0.015)
    box("headlamp", (0.3, 0.05, 0.13), (s * 0.66, -2.735, 0.9), HEAD, 0.02)
    box("taillamp", (0.13, 0.04, 0.34), (s * 0.84, 2.685, 0.96), TAIL, 0.015)
    box("marker", (0.012, 0.12, 0.03), (s * 0.985, -2.3, 0.8), AMBER, 0)
box("lightbar", (1.2, 0.03, 0.028), (0, -2.755, 0.99), HEAD, 0.008)
box("tailbar", (1.5, 0.03, 0.03), (0, 2.69, 1.1), TAIL, 0.008)
box("grille", (1.26, 0.05, 0.2), (0, -2.745, 0.72), TRIM, 0.02)
box("bumper", (1.72, 0.2, 0.18), (0, -2.7, 0.5), TRIM, 0.05, 3)
box("plate", (0.62, 0.06, 0.12), (0, -2.8, 0.47), STEEL, 0.02)
box("hitch", (1.76, 0.18, 0.16), (0, 2.7, 0.52), TRIM, 0.04, 3)
box("tailgate", (1.3, 0.012, 0.014), (0, 2.69, 0.72), TRIM, 0)
box("under", (1.5, 5.0, 0.22), (0, 0, 0.42), TRIM, 0.02)
box("beacon", (0.9, 0.12, 0.05), (0, -0.4, 1.9), AMBER, 0.02)

# One wheel, exported on its own so the game can steer and roll four copies of it
others = [o for o in bpy.data.objects]
tube("tyre", RADIUS, 0.29, (0, 0, 0), TYRE, 56, 0.05)
for i in range(36):
    t = 2 * math.pi * i / 36
    for s in (-1, 1):
        block = box("tread", (0.13, 0.035, 0.03), (0, 0, 0), TYRE, 0)
        block.location = (s * 0.07, math.cos(t + s * 0.04) * (RADIUS + 0.003), math.sin(t + s * 0.04) * (RADIUS + 0.003))
        block.rotation_euler = (t - math.pi / 2, 0, 0)
tube("dish", 0.285, 0.24, (0, 0, 0), TRIM, 40, 0.01)
bpy.ops.mesh.primitive_torus_add(major_radius=0.285, minor_radius=0.018, major_segments=48, minor_segments=8, location=(0.135, 0, 0), rotation=(0, math.pi / 2, 0))
bpy.context.object.data.materials.append(STEEL)
for i in range(5):
    t = 2 * math.pi * i / 5
    for d in (-0.13, 0.13):
        spoke = box("spoke", (0.035, 0.05, 0.25), (0, 0, 0), STEEL, 0.01)
        spoke.location = (0.137, math.cos(t + d) * 0.155, math.sin(t + d) * 0.155)
        spoke.rotation_euler = (t + d - math.pi / 2, 0, 0)
tube("hub", 0.065, 0.05, (0.13, 0, 0), STEEL, 24, 0.01)
wheel_parts = [o for o in bpy.data.objects if o not in others]


def join(parts, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.object.name = name
    return bpy.context.object


join(others, "truck")
wheel = join(wheel_parts, "truck_wheel")
bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_format="GLB", export_yup=True, export_texcoords=False)
print("triangles", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects})

if len(sys.argv) > 2:
    for x, y, flip in ((0.88, FRONT, 0), (0.88, REAR, 0), (-0.88, FRONT, 1), (-0.88, REAR, 1)):
        w = wheel.copy()
        w.location, w.rotation_euler = (x, y, AXLE), (0, 0, math.pi * flip)
        bpy.context.collection.objects.link(w)
    wheel.hide_render = True
    bpy.ops.mesh.primitive_plane_add(size=60)
    bpy.context.object.data.materials.append(material("floor", (0.1, 0.1, 0.12), 0.4))
    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.42, 0.6, 1)
    for at, power, size in (((4, -5, 6), 900, 4), ((-6, 2, 4), 500, 5)):
        bpy.ops.object.light_add(type="AREA", location=at)
        light = bpy.context.object
        light.data.energy, light.data.size = power, size
        light.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add(location=(6.2, -6.6, 2.6))
    cam = bpy.context.object
    cam.rotation_euler = (Vector((0, 0, 0.8)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 50
    sc = bpy.context.scene
    sc.camera, sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = cam, "CYCLES", 24, True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath = 1000, 600, sys.argv[2]
    bpy.ops.render.render(write_still=True)
