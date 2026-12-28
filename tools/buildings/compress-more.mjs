// Compresses the second model: node compress-more.mjs raw-more.glb buildings-more.glb
// Its materials keep only their names. The page gives them the textures and tints of buildings.glb, which has loaded anyway.
import { Logger, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(process.argv[2]);
doc.setLogger(new Logger(Logger.Verbosity.ERROR));
console.log(doc.getRoot().listMaterials().map((material) => material.getName()).join(" "));
for (const material of doc.getRoot().listMaterials()) material.setBaseColorTexture(null).setNormalTexture(null);
for (const texture of doc.getRoot().listTextures()) texture.dispose();
const textured = new Set(["brick", "darkbrick", "stone", "plaster", "concrete", "asphalt", "ballast"]);
for (const mesh of doc.getRoot().listMeshes()) for (const part of mesh.listPrimitives()) if (!textured.has(part.getMaterial()?.getName())) part.setAttribute("TEXCOORD_0", null);
await doc.transform(dedup({ propertyTypes: ["Accessor", "Mesh"] }), prune({ keepAttributes: true }), weld(), meshopt({ encoder: MeshoptEncoder, level: "high" }));
await io.write(process.argv[3], doc);
