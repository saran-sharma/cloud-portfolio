# Realistic city

Builds `src/assets/book/city.glb`, the realistic version of the Metrics Platform city on `/book`.
The site only needs the finished file; run this again only to change the model.

1. Download the 1K colour (`<name>_col.jpg`) and OpenGL normal (`<name>_nor.jpg`) maps of these [Poly Haven](https://polyhaven.com/textures) textures into one folder and resize them to 512 px:
   `red_brick`, `red_brick_03`, `sandstone_blocks_05`, `plastered_wall`, `concrete_wall_008`, `asphalt_02`.
2. `python build_city.py <texture folder> raw.glb` with Blender's Python module (`pip install bpy`; made with 5.3.1).
3. `node compress.mjs raw.glb ../../src/assets/book/city.glb`, in a folder with `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions` and `meshoptimizer` installed.

`src/assets/book/sky.hdr` is Poly Haven's `kloofendal_48d_partly_cloudy_puresky`, scaled to 512 x 256. It lights the city and shows in the glass.
Poly Haven publishes its assets under [CC0](https://polyhaven.com/license). Everything else is modelled by the script.
