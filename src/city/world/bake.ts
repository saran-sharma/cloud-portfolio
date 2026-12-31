import { BufferAttribute, BufferGeometry, Group, Matrix3, Mesh, Vector3, type BufferAttribute as Attribute, type Material, type Object3D } from "three";

type Batch = { position: number[]; normal: number[]; uv: number[]; colour: number[]; index: number[] };

/** Joins everything that never moves into one mesh per material, so a block of the city takes a few dozen draw calls. */
export const bake = (parts: Object3D[], onTriangle?: (points: ArrayLike<number>) => void) => {
  const batches = new Map<Material, Batch>();
  const p = new Vector3(); const n = new Vector3(); const turn = new Matrix3(); const corner = new Float32Array(9);
  for (const part of parts) {
    part.updateWorldMatrix(true, true);
    part.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const geometry = object.geometry as BufferGeometry; const material = object.material as Material;
      let batch = batches.get(material);
      if (!batch) { batch = { position: [], normal: [], uv: [], colour: [], index: [] }; batches.set(material, batch); }
      const { position, normal, uv, color } = geometry.attributes as Record<string, Attribute>;
      const start = batch.position.length / 3;
      turn.getNormalMatrix(object.matrixWorld);
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld); n.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize();
        batch.position.push(p.x, p.y, p.z); batch.normal.push(n.x, n.y, n.z); batch.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
        // The shading of corners and ledges, baked into the models. Without it the materials would turn black.
        batch.colour.push(color ? color.getX(i) : 1, color ? color.getY(i) : 1, color ? color.getZ(i) : 1);
      }
      const { index } = geometry; const count = index ? index.count : position.count;
      for (let i = 0; i < count; i += 3) {
        for (let k = 0; k < 3; k++) {
          const at = start + (index ? index.getX(i + k) : i + k); batch.index.push(at);
          corner.set([batch.position[at * 3], batch.position[at * 3 + 1], batch.position[at * 3 + 2]], k * 3);
        }
        onTriangle?.(corner);
      }
    });
  }
  const group = new Group();
  for (const [material, { position, normal, uv, colour, index }] of batches) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(colour), 3));
    geometry.setIndex(new BufferAttribute(new Uint32Array(index), 1));
    const mesh = new Mesh(geometry, material); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  }
  return group;
};

const isTree = (object: Object3D) => object instanceof Mesh && ["bark", "leaf", "leaf2"].includes((object.material as Material).name);
/** The places of the trees in the models. Their own simple crowns are left out, and leafier trees are planted there instead. */
export const uproot = (parts: Object3D[]) => {
  const spots: { x: number; z: number; height: number }[] = []; const p = new Vector3();
  for (const part of parts) {
    part.updateWorldMatrix(true, true);
    const trees: Mesh[] = []; part.traverse((object) => { if (isTree(object)) trees.push(object as Mesh); });
    const bark = trees.filter(({ material }) => (material as Material).name === "bark"); if (!bark.length) continue;
    const here: typeof spots = [];
    for (const { geometry, matrixWorld } of bark) for (let i = 0; i < geometry.attributes.position.count; i++) {
      p.fromBufferAttribute(geometry.attributes.position as Attribute, i).applyMatrix4(matrixWorld);
      if (!here.some((spot) => Math.hypot(spot.x - p.x, spot.z - p.z) < 2)) here.push({ x: p.x, z: p.z, height: 6 });
    }
    spots.push(...here); trees.forEach((tree) => tree.removeFromParent());
  }
  return spots;
};
