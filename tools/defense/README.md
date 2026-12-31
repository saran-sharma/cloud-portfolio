# The models in Pipeline Defense

`build.py` models the tools, problems, places to build and server racks with Blender's Python module (`pip install bpy`; made with 5.3.1).

1. `python build.py raw.glb preview.png` writes the models and, if a second name is given, a rendered preview.
2. `node ../buildings/compress.mjs raw.glb ../../src/assets/city/defense/models.glb`, in a folder set up as described in `tools/buildings/README.md`.

The materials named `glow` and `tint` get the colour of each tool or problem in the game.
