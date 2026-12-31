# The truck in Saran Universe

`build.py` models the pickup and its wheel with Blender's Python module (`pip install bpy`; made with 5.3.1).

1. `python build.py raw.glb preview.png` writes the model and, if a second name is given, a rendered preview.
2. `node ../buildings/compress.mjs raw.glb ../../src/assets/city/world/truck.glb`, in a folder set up as described in `tools/buildings/README.md`.

The sky is Poly Haven's [`belfast_sunset_puresky`](https://polyhaven.com/a/belfast_sunset_puresky) ([CC0](https://polyhaven.com/license)):
`dusk.webp` is the picture at 4096 x 2048, `dusk.hdr` is the light at 512 x 256. The buildings are the ones from the book.
