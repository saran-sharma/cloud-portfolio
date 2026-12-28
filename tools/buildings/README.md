# Realistic buildings

Builds the nine scenes of the book at `/book`. `parts.py` holds the walls, roofs, towers and trees they share.

- `build.py` makes `src/assets/book/buildings.glb`, the three lead case studies: a railway city (metrics platform), a
  container port (dataset onboarding, parts named `p_`) and a guarded campus (access review, parts named `s_`).
- `build_more.py` makes `src/assets/book/buildings-more.glb`, the other six: a power station with measuring tanks
  (health and cost, `h_`), a city searched by a drone (incident intelligence, `i_`), a warehouse with a conveyor (storage
  modernization, `m_`), a lake with a mill (Azure data platform, `l_`), a cable car (Copilot Studio + MCP, `c_`) and a gym
  (GymFlow AI, `y_`). This file has shapes only; the page gives them the textures of the first file.

The site only needs the finished files; run this again only to change the models.

1. Download the 1K colour (`<name>_col.jpg`) and OpenGL normal (`<name>_nor.jpg`) maps of these [Poly Haven](https://polyhaven.com/textures) textures into one folder and resize them to 512 px:
   `red_brick`, `red_brick_03`, `sandstone_blocks_05`, `plastered_wall`, `concrete_wall_008`, `asphalt_02`.
2. `python build.py <texture folder> raw.glb` with Blender's Python module (`pip install bpy`; made with 5.3.1).
3. `node compress.mjs raw.glb ../../src/assets/book/buildings.glb`, in a folder with `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions` and `meshoptimizer` installed.
4. For the other six scenes: `python build_more.py <texture folder> raw-more.glb`, then `node compress-more.mjs raw-more.glb ../../src/assets/book/buildings-more.glb`.

`src/assets/book/sky.hdr` is Poly Haven's `kloofendal_48d_partly_cloudy_puresky`, scaled to 512 x 256. It lights the buildings and shows in the glass.
Poly Haven publishes its assets under [CC0](https://polyhaven.com/license). Everything else is modelled by the scripts.

The book's own materials are Poly Haven textures too: `desk.webp` is `black_walnut_veneer_01` recoloured, and `cloth.webp` and `cloth-normal.webp` are `rough_linen`. All of them are CC0.
