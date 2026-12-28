// Applies the material tints and compresses the model: node compress.mjs raw.glb buildings.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";

// Blender's exporter drops tints on textured materials, so they are set here.
const tints = {
  brick: [1, 0.86, 0.8], darkbrick: [0.95, 0.8, 0.78], stone: [1, 0.95, 0.86], plaster: [1, 0.95, 0.84],
  asphalt: [0.75, 0.75, 0.78], ballast: [1, 0.95, 0.9],
};
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(process.argv[2]);
for (const material of doc.getRoot().listMaterials()) {
  const tint = tints[material.getName()];
  if (tint) material.setBaseColorFactor([...tint, 1]);
}
const attributes = new Set(doc.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives().flatMap((p) => p.listSemantics())));
console.log("attributes", [...attributes].join(" "));
await doc.transform(dedup(), prune({ keepAttributes: true }), weld(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(process.argv[3], doc);
