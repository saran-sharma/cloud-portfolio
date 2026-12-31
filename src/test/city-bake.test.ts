import { BufferAttribute, BoxGeometry, Group, Mesh, MeshStandardMaterial } from "three";
import { describe, expect, it } from "vitest";
import { bake, uproot } from "@/city/world/bake";

const block = (name: string, x: number) => {
  const geometry = new BoxGeometry(1, 1, 1); const count = geometry.attributes.position.count;
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(count * 3).fill(0.5), 3));
  const mesh = new Mesh(geometry, Object.assign(new MeshStandardMaterial(), { name })); mesh.position.x = x;
  return mesh;
};

describe("joining the buildings", () => {
  it("joins meshes that share a material and keeps their place and baked shading", () => {
    const first = block("brick", 0); const second = block("brick", 10); second.material = first.material;
    let triangles = 0; const joined = bake([first, second], () => { triangles++; }).children as Mesh[];
    expect(joined).toHaveLength(1);
    expect(triangles).toBe(24);
    joined[0].geometry.computeBoundingBox();
    expect(joined[0].geometry.boundingBox?.max.x).toBe(10.5);
    expect(joined[0].geometry.attributes.color.getX(3)).toBe(0.5);
  });

  it("replaces the simple trees of the models and leaves the rest", () => {
    const row = new Group(); row.add(block("bark", 0), block("leaf", 0), block("brick", 5));
    expect(uproot([row]).length).toBeGreaterThan(0);
    expect(row.children).toHaveLength(1);
  });
});
