# Tool blocks

The blocks in the home page hero (`src/components/ToolBlocks.tsx`) are images made with Blender. To make them again:

1. Save the logos in `src/assets/tools` as 512 px transparent PNGs, with the same names.
2. Run `python tools/blocks/render.py <logo folder> <output folder>` (needs Python 3.11 or later and the `bpy` package).
3. Run `python tools/blocks/pack.py <output folder> src/assets/blocks` (needs Pillow). It also copies `blocks.json`, which holds where each image goes.

To add a tool, add it to `TOOLS` in `render.py` and to `src/data/tools.ts`. A test checks that the two match.
