"""Render the hero's tool blocks: one transparent image per block, plus their shadow.

Usage: python render.py <folder of 512px logo PNGs> <output folder>   (needs the `bpy` package)
Every block is lit with all the others in place, so the images fit together again on the page.
Also writes blocks.json: where each image and each block's top face sits, in percent of the whole picture.
"""
import json, sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

ICONS, OUT = (Path(p).resolve() for p in sys.argv[-2:])
WIDTH, HEIGHT, SAMPLES = 1400, 1290, 96

# (x, y, height, logo), nearest the viewer first
TOOLS = [(0, 0, .35, "azure"), (1, 0, .7, "databricks"), (0, 1, .55, "docker"), (2, 0, .95, "spark"), (1, 1, 1.05, "python"),
         (0, 2, 1.0, "claude"), (3, 1, 1.45, "kubernetes"), (2, 1, 1.35, "power-bi"), (1, 2, 1.5, "terraform"),
         (3, 2, 1.9, "data-factory"), (2, 2, 1.8, "openai"), (1, 3, 1.95, "github-actions"), (3, 3, 2.4, "powershell")]
PLAIN = [(3, 0, .3, "navy"), (0, 3, .4, "pale"), (-1, 1, .2, "navy"), (1, -1, .2, "pale"), (2, 3, 2.1, "navy"), (-1, 2, .14, "white"), (4, 1, .2, "white")]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, colour, rough, coat):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*colour, 1); p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat; p.inputs["Coat Roughness"].default_value = .08
    return m


MATERIALS = {"white": material("white", (.86, .86, .84), .32, .5), "navy": material("navy", (.016, .045, .2), .3, .6), "pale": material("pale", (.62, .7, .86), .35, .4)}


def block(x, y, h, colour, logo=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, h / 2)); body = bpy.context.object
    body.scale = (.94, .94, h); bpy.ops.object.transform_apply(scale=True, location=False)
    bevel = body.modifiers.new("bevel", "BEVEL"); bevel.width = min(.13, h * .45); bevel.segments = 8
    body.data.materials.append(MATERIALS[colour])
    for face in body.data.polygons: face.use_smooth = True
    parts = [body]
    if logo:
        bpy.ops.mesh.primitive_plane_add(size=.6, location=(x, y, h + .002)); face = bpy.context.object
        m = bpy.data.materials.new(logo); m.use_nodes = True; tree = m.node_tree; p = tree.nodes["Principled BSDF"]
        image = tree.nodes.new("ShaderNodeTexImage"); image.image = bpy.data.images.load(str(ICONS / f"{logo}.png"))
        tree.links.new(image.outputs[0], p.inputs["Base Color"]); tree.links.new(image.outputs[1], p.inputs["Alpha"]); p.inputs["Roughness"].default_value = .4
        face.data.materials.append(m); parts.append(face)
    return {"name": logo or f"plain-{x + 1}{y + 1}", "logo": bool(logo), "at": (x, y, h), "parts": parts}


blocks = [block(x, y, h, "white", logo) for x, y, h, logo in TOOLS] + [block(*p) for p in PLAIN]
bpy.ops.mesh.primitive_plane_add(size=80); floor = bpy.context.object
floor.data.materials.append(material("floor", (.955, .95, .915), .7, 0))

sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 1.75; sun.angle = .22; sun.color = (1, .965, .91)
light = bpy.data.objects.new("sun", sun); light.rotation_euler = Vector((6.5, -1.5, -7)).to_track_quat("-Z", "Y").to_euler(); scene.collection.objects.link(light)
world = bpy.data.worlds.new("world"); scene.world = world; world.use_nodes = True
background = world.node_tree.nodes["Background"]; background.inputs[0].default_value = (.95, .95, .93, 1); background.inputs[1].default_value = .62

camera_data = bpy.data.cameras.new("camera"); camera_data.type = "ORTHO"; camera_data.ortho_scale = 6.05
camera = bpy.data.objects.new("camera", camera_data); scene.collection.objects.link(camera); scene.camera = camera
toward = Vector((-1, -1, 1.05)).normalized()
camera.location = Vector((1.55, 1.3, 1.12)) + toward * 20; camera.rotation_euler = (-toward).to_track_quat("-Z", "Y").to_euler()

r = scene.render
r.engine = "CYCLES"; r.resolution_x, r.resolution_y = WIDTH, HEIGHT; r.film_transparent = True; r.use_persistent_data = True
r.image_settings.color_mode = "RGBA"; r.use_border = r.use_crop_to_border = True
scene.cycles.samples = SAMPLES; scene.cycles.use_denoising = True; scene.cycles.max_bounces = 5; scene.view_settings.view_transform = "Standard"
bpy.context.view_layer.update()


def on_screen(x, y, z):
    v = world_to_camera_view(scene, camera, Vector((x, y, z))); return v.x, 1 - v.y


def render(name, left, top, right, bottom):
    # Whole pixels, so that the stated position is exactly where the image belongs.
    x0, x1 = max(0, int(left * WIDTH) - 3), min(WIDTH, int(right * WIDTH) + 4); y0, y1 = max(0, int(top * HEIGHT) - 3), min(HEIGHT, int(bottom * HEIGHT) + 4)
    e = .01
    r.border_min_x, r.border_max_x = (x0 + e) / WIDTH, (x1 + e) / WIDTH; r.border_min_y, r.border_max_y = 1 - (y1 - e) / HEIGHT, 1 - (y0 - e) / HEIGHT
    r.filepath = str(OUT / f"{name}.png"); bpy.ops.render.render(write_still=True)
    return [round(v, 3) for v in (x0 / WIDTH * 100, y0 / HEIGHT * 100, (x1 - x0) / WIDTH * 100, (y1 - y0) / HEIGHT * 100)]


def show(visible):
    for b in blocks:
        for part in b["parts"]: part.visible_camera = b is visible


OUT.mkdir(parents=True, exist_ok=True); result = []
floor.visible_camera = False
for b in blocks:
    x, y, h = b["at"]; show(b); d = .47
    corners = [on_screen(x + i * d, y + j * d, z) for i in (-1, 1) for j in (-1, 1) for z in (0, h)]; xs, ys = zip(*corners)
    entry = {"name": b["name"], "box": render(b["name"], min(xs), min(ys), max(xs), max(ys)), "depth": x + y}
    if b["logo"]:
        top = [on_screen(x + i * d, y + j * d, h) for i in (-1, 1) for j in (-1, 1)]; tx, ty = zip(*top)
        entry["top"] = [round(v * 100, 3) for v in (min(tx), min(ty), max(tx) - min(tx), max(ty) - min(ty))]
    result.append(entry)
show(None); floor.visible_camera = True; floor.is_shadow_catcher = True
r.resolution_percentage = 50; scene.cycles.samples = 64  # soft anyway
render("shadow", 0, 0, 1, 1)
(OUT / "blocks.json").write_text(json.dumps(result))
