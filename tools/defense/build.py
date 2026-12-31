"""Models the tools, problems and server racks of Pipeline Defense. Usage: python build.py out.glb [preview.png]

Blender's Python module (pip install bpy). One unit is one cell of the board. Parts named *_head turn towards their target.
"""
import math
import sys

import bpy
import bmesh  # after bpy, which provides it
from mathutils import Matrix, Vector

bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, colour, rough, metal=0.0, glow=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    s = m.node_tree.nodes["Principled BSDF"]
    s.inputs["Base Color"].default_value = (*colour, 1)
    s.inputs["Roughness"].default_value = rough
    s.inputs["Metallic"].default_value = metal
    s.inputs["Coat Weight"].default_value = coat
    if glow:
        s.inputs["Emission Color"].default_value = (*colour, 1)
        s.inputs["Emission Strength"].default_value = glow
    return m


SHELL = material("shell", (0.5, 0.54, 0.6), 0.32, 0.35, coat=0.6)
DARK = material("dark", (0.028, 0.033, 0.045), 0.42, 0.55)
STEEL = material("steel", (0.5, 0.53, 0.57), 0.24, 0.95)
# The game gives these two the colour of the tool or problem.
GLOW = material("glow", (1, 0.7, 0.25), 0.35, glow=2.2)
TINT = material("tint", (0.8, 0.5, 0.15), 0.35, 0.15, coat=0.5)
GLASS = material("glass", (0.2, 0.5, 0.7), 0.05, 0.1)
LED = material("led", (0.15, 0.9, 0.6), 0.4, glow=2.5)
LED2 = material("led2", (0.2, 0.45, 1), 0.4, glow=2.5)
made = []


def finish(bm, mat, bevel=0.0, segments=2, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("part")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("part", mesh)
    bpy.context.collection.objects.link(obj)
    if bevel:
        b = obj.modifiers.new("bevel", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit, b.harden_normals = bevel, segments, "ANGLE", math.radians(32), True
    for p in mesh.polygons:
        p.use_smooth = smooth
    made.append(obj)
    return obj


def box(size, at, mat, bevel=0.012, turn=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, verts=bm.verts, vec=size)
    for angle, axis in zip(turn, "XYZ"):
        if angle:
            bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(angle, 3, axis))
    bmesh.ops.translate(bm, verts=bm.verts, vec=at)
    return finish(bm, mat, bevel)


def cone(r1, r2, depth, at, mat, segments=32, bevel=0.01, axis="Z", spin=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segments, radius1=r1, radius2=r2, depth=depth)
    if spin:
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(spin, 3, "Z"))
    if axis != "Z":
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, "Y" if axis == "X" else "X"))
    bmesh.ops.translate(bm, verts=bm.verts, vec=at)
    return finish(bm, mat, bevel)


def ring(major, minor, at, mat, turn=(0, 0, 0), major_segments=48, minor_segments=10):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=major_segments, minor_segments=minor_segments, location=at, rotation=turn)
    obj = bpy.context.object
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    made.append(obj)
    return obj


def ball(radius, at, mat, detail=3, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=radius)
    bmesh.ops.translate(bm, verts=bm.verts, vec=at)
    return finish(bm, mat, smooth=smooth)


def done(name):
    """Joins what was made since the last call into one object."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in made:
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    if len(made) > 1:
        bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.object.name = name
    made.clear()


def base(height=0.3):
    cone(0.47, 0.44, 0.1, (0, 0, 0.05), DARK, 6, 0.02)
    cone(0.36, 0.3, height, (0, 0, 0.1 + height / 2), SHELL, 6, 0.02)
    ring(0.385, 0.014, (0, 0, 0.115), GLOW, major_segments=6, minor_segments=6)


# The empty place to build on
cone(0.47, 0.45, 0.06, (0, 0, 0.03), DARK, 6, 0.012)
ring(0.36, 0.018, (0, 0, 0.065), GLOW, major_segments=6, minor_segments=6)
for i in range(3):
    t = i * math.tau / 3 + math.pi / 2
    box((0.12, 0.035, 0.012), (math.cos(t) * 0.12, math.sin(t) * 0.12, 0.066), STEEL, 0.003, (0, 0, t))
done("pad")
# Marks a tool that was upgraded
ring(0.5, 0.02, (0, 0, 0), GLOW, major_segments=6, minor_segments=8)
done("tier")

# Quality gate: a scanner with a wide lens
base()
cone(0.12, 0.12, 0.12, (0, 0, 0.46), STEEL, 24)
done("gate")
box((0.4, 0.44, 0.3), (0, 0.03, 0.17), SHELL, 0.05)
box((0.42, 0.2, 0.09), (0, 0.06, 0.32), TINT, 0.02)
cone(0.12, 0.15, 0.2, (0, -0.26, 0.17), DARK, 32, 0.015, "Y")
cone(0.105, 0.105, 0.03, (0, -0.362, 0.17), GLOW, 32, 0.005, "Y")
for s in (-1, 1):
    box((0.05, 0.4, 0.2), (s * 0.235, 0.05, 0.17), DARK, 0.015)
    cone(0.03, 0.03, 0.2, (s * 0.14, -0.24, 0.3), STEEL, 16, 0.004, "Y")
box((0.02, 0.02, 0.2), (0.13, 0.17, 0.44), STEEL, 0.004)
ball(0.025, (0.13, 0.17, 0.55), GLOW, 2)
done("gate_head")

# Delta MERGE: two emitters joined into one
base()
cone(0.2, 0.12, 0.14, (0, 0, 0.47), DARK, 24)
done("merge")
for s in (-1, 1):
    cone(0.085, 0.085, 0.5, (s * 0.16, -0.06, 0.18), SHELL, 28, 0.015, "Y")
    cone(0.06, 0.075, 0.08, (s * 0.16, -0.33, 0.18), TINT, 28, 0.006, "Y")
    cone(0.045, 0.045, 0.02, (s * 0.16, -0.375, 0.18), GLOW, 24, 0.0, "Y")
    for y in (-0.16, 0.0, 0.14):
        ring(0.089, 0.012, (s * 0.16, y, 0.18), STEEL, (math.pi / 2, 0, 0), 28, 6)
cone(0.17, 0.2, 0.08, (0, 0.06, 0.06), DARK, 24)
box((0.16, 0.24, 0.1), (0, 0.08, 0.25), DARK, 0.02)
cone(0.0, 0.1, 0.12, (0, 0.08, 0.36), GLOW, 3, 0.0)
done("merge_head")

# Spark pool: a reactor of stacked nodes around a hot core
base(0.2)
for i in range(6):
    t = i * math.tau / 6 + math.pi / 6
    box((0.045, 0.045, 0.62), (math.cos(t) * 0.29, math.sin(t) * 0.29, 0.6), STEEL, 0.01, (0, 0, t))
for z in (0.36, 0.86):
    ring(0.29, 0.045, (0, 0, z), SHELL)
cone(0.13, 0.13, 0.5, (0, 0, 0.6), GLOW, 32, 0.02)
done("spark")
for i in range(3):
    t = i * math.tau / 3
    box((0.34, 0.085, 0.05), (math.cos(t) * 0.16, math.sin(t) * 0.16, 0.44), TINT, 0.015, (0, 0, t))
    ball(0.055, (math.cos(t) * 0.33, math.sin(t) * 0.33, 0.46), GLOW, 2)
cone(0.12, 0.05, 0.12, (0, 0, 0.5), DARK, 24)
done("spark_head")

# Watermark: a glass column with a level in it
base(0.2)
cone(0.2, 0.2, 0.52, (0, 0, 0.56), GLASS, 32, 0.01)
cone(0.205, 0.205, 0.2, (0, 0, 0.41), GLOW, 32, 0.0)
for i in range(4):
    t = i * math.tau / 4 + math.pi / 4
    box((0.04, 0.04, 0.58), (math.cos(t) * 0.235, math.sin(t) * 0.235, 0.58), STEEL, 0.008, (0, 0, t))
cone(0.27, 0.24, 0.07, (0, 0, 0.86), SHELL, 32, 0.015)
done("watermark")
ring(0.36, 0.022, (0, 0, 0.2), GLOW)
ring(0.3, 0.016, (0, 0, 0.36), TINT)
box((0.03, 0.14, 0.03), (0, -0.09, 0.49), TINT, 0.005)
cone(0.05, 0.05, 0.03, (0, 0, 0.47), DARK, 20)
done("watermark_head")

# Azure Monitor: a dish on a mast
base(0.24)
cone(0.09, 0.055, 0.6, (0, 0, 0.62), STEEL, 24)
for z in (0.5, 0.66):
    ring(0.1, 0.012, (0, 0, z), GLOW, (0, 0, 0), 28, 6)
done("monitor")
bm = bmesh.new()
rows = []
for i in range(9):
    r = 0.36 * i / 8
    rows.append([bm.verts.new((math.cos(k * math.tau / 36) * r, -0.05 - r * r * 1.1, math.sin(k * math.tau / 36) * r + 0.52)) for k in range(36)] if i else [bm.verts.new((0, -0.05, 0.52))])
for k in range(36):
    bm.faces.new((rows[0][0], rows[1][k], rows[1][(k + 1) % 36]))
    for a, b in zip(rows[1:], rows[2:]):
        bm.faces.new((a[k], b[k], b[(k + 1) % 36], a[(k + 1) % 36]))
solid = finish(bm, SHELL)
s = solid.modifiers.new("s", "SOLIDIFY")
s.thickness = 0.02
ring(0.36, 0.014, (0, -0.2, 0.52), TINT, (math.pi / 2, 0, 0))
cone(0.012, 0.012, 0.26, (0, -0.18, 0.52), STEEL, 12, 0.0, "Y")
ball(0.04, (0, -0.32, 0.52), GLOW, 2)
box((0.14, 0.12, 0.2), (0, 0.04, 0.48), DARK, 0.03)
done("monitor_head")

# CI/CD: a pair of gears that never stop
base(0.24)
box((0.1, 0.34, 0.34), (0, 0, 0.5), SHELL, 0.03)
done("cicd")


def gear(radius, teeth, at):
    cone(radius, radius, 0.07, at, TINT, 40, 0.01)
    for i in range(teeth):
        t = i * math.tau / teeth
        box((0.075, 0.07, 0.07), (at[0] + math.cos(t) * (radius + 0.02), at[1] + math.sin(t) * (radius + 0.02), at[2]), TINT, 0.01, (0, 0, t))
    ring(radius * 0.62, 0.02, (at[0], at[1], at[2] + 0.036), GLOW, major_segments=40, minor_segments=6)
    cone(0.05, 0.05, 0.1, at, STEEL, 20)


gear(0.27, 12, (0, 0, 0.3))
gear(0.16, 8, (0, 0, 0.42))
done("cicd_head")

# Data on the belt. A clean row is a tidy block; every problem has its own outline.
for z in (0.09, 0.27):
    box((0.32, 0.32, 0.15), (0, 0, z), TINT, 0.025)
box((0.3, 0.3, 0.035), (0, 0, 0.18), GLOW, 0.0)
done("clean")
s = 0.17
for a in (-s, s):
    for b in (-s, s):
        box((0.06, 0.06, 0.4), (a, b, 0.2), TINT, 0.012)
        box((0.4, 0.06, 0.06), (0, a, 0.2 + b), TINT, 0.012)
        box((0.06, 0.4, 0.06), (a, 0, 0.2 + b), TINT, 0.012)
ball(0.05, (0, 0, 0.2), GLOW, 1, False)
done("null")
box((0.27, 0.27, 0.27), (-0.08, -0.08, 0.15), TINT, 0.03)
box((0.27, 0.27, 0.27), (0.09, 0.09, 0.27), TINT, 0.03)
box((0.28, 0.03, 0.1), (-0.08, -0.08, 0.15), GLOW, 0.0)
box((0.28, 0.03, 0.1), (0.09, 0.09, 0.27), GLOW, 0.0)
done("dup")
cone(0.16, 0.0, 0.42, (0.05, 0, 0.17), TINT, 24, 0.02, "X")
cone(0.1, 0.16, 0.12, (-0.2, 0, 0.17), DARK, 24, 0.01, "X")
cone(0.08, 0.08, 0.03, (-0.27, 0, 0.17), GLOW, 24, 0.0, "X")
for y in (-0.17, 0.17):
    box((0.2, 0.09, 0.03), (-0.1, y, 0.17), TINT, 0.01)
done("late")
for x in (-0.24, 0.24):
    for y in (-0.22, 0.22):
        for z in (0.2, 0.55):
            box((0.42, 0.4, 0.31), (x, y, z), TINT, 0.03)
box((0.98, 0.9, 0.05), (0, 0, 0.375), DARK, 0.01)
box((0.05, 0.9, 0.74), (0, 0, 0.375), GLOW, 0.0)
done("surge")
ball(0.2, (0, 0, 0.23), TINT, 1, False)
ring(0.24, 0.018, (0, 0, 0.23), GLOW, (0.5, 0.3, 0))
done("hidden")
for i, z in enumerate((0.05, 0.14, 0.23, 0.32)):
    cone(0.21, 0.21, 0.075, ((i % 2) * 0.03, 0, z), TINT, 32, 0.015)
    ring(0.2, 0.012, ((i % 2) * 0.03, 0, z + 0.04), GLOW, (0, 0, 0), 32, 6)
done("cost")
cone(0.62, 0.5, 0.36, (0, 0, 0.2), DARK, 8, 0.04)
cone(0.52, 0.36, 0.4, (0, 0, 0.56), TINT, 8, 0.05)
cone(0.3, 0.12, 0.26, (0, 0, 0.87), DARK, 8, 0.03)
ball(0.15, (0, 0, 1.05), GLOW, 2)
ring(0.6, 0.035, (0, 0, 0.38), GLOW, (0, 0, 0), 8, 6)
for i in range(8):
    t = i * math.tau / 8
    cone(0.07, 0.0, 0.32, (math.cos(t) * 0.62, math.sin(t) * 0.62, 0.62), STEEL, 6, 0.0)
done("boss")

# Server rack: the room around the board. The front faces -Y.
box((0.92, 1.0, 2.1), (0, 0, 1.05), DARK, 0.02)
box((0.82, 0.02, 1.94), (0, -0.505, 1.05), DARK, 0.0)
for i in range(16):
    z = 0.17 + i * 0.118
    box((0.78, 0.035, 0.098), (0, -0.515, z), SHELL if i % 5 == 3 else DARK, 0.006)
    for k in range(5):
        if (i * 7 + k * 3) % 4:
            box((0.024, 0.01, 0.016), (0.33 - k * 0.05, -0.538, z), LED if (i + k) % 5 else LED2, 0.0)
    if i % 5 != 3:
        box((0.36, 0.008, 0.03), (-0.17, -0.536, z), STEEL, 0.0)
done("rack")

bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_format="GLB", export_yup=True, export_texcoords=False)
print("triangles", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects})

if len(sys.argv) > 2:
    objects = {o.name: o for o in bpy.data.objects}
    heads = {"gate": 0.5, "merge": 0.5, "spark": 0.52, "watermark": 0.52, "monitor": 0.42, "cicd": 0.42}
    for i, name in enumerate(heads):
        objects[name].location = objects[name + "_head"].location = (i * 1.35 - 3.4, 0, 0)
        objects[name + "_head"].location.z = heads[name]
        objects[name + "_head"].rotation_euler.z = 0.5
    for i, name in enumerate(["clean", "null", "dup", "late", "hidden", "cost", "surge", "boss"]):
        objects[name].location = (i * 0.95 - 3.5 + (0.2 if i > 5 else 0) + (0.35 if i > 6 else 0), -1.6, 0)
    objects["pad"].location, objects["tier"].location = (-4.7, 0, 0), (-4.7, 0, 0.15)
    for i in range(9):
        r = objects["rack"].copy()
        r.location = (i * 1.0 - 4, 2.2, 0)
        bpy.context.collection.objects.link(r)
    objects["rack"].hide_render = True
    bpy.ops.mesh.primitive_plane_add(size=60)
    bpy.context.object.data.materials.append(material("floor", (0.05, 0.06, 0.08), 0.3))
    world = bpy.data.worlds.new("w")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.2, 0.25, 0.38, 1)
    for at, power, size in (((4, -5, 6), 700, 4), ((-6, -2, 4), 350, 5)):
        bpy.ops.object.light_add(type="AREA", location=at)
        light = bpy.context.object
        light.data.energy, light.data.size = power, size
        light.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add(location=(0, -8.5, 5))
    cam = bpy.context.object
    cam.rotation_euler = (Vector((0, -0.3, 0.3)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 40
    sc = bpy.context.scene
    sc.camera, sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = cam, "CYCLES", 20, True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath = 1200, 640, sys.argv[2]
    bpy.ops.render.render(write_still=True)
