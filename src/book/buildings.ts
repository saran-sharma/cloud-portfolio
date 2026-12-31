import {
  EquirectangularReflectionMapping, FrontSide, Group, Mesh, MeshLambertMaterial, MeshStandardMaterial, Plane, PlaneGeometry, PMREMGenerator,
  Vector3, type Object3D, type WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { FONT, box, print } from "./paper";
import { range, type SceneState } from "./timeline";

const modelUrl = new URL("../assets/book/buildings.glb", import.meta.url).href;
const moreUrl = new URL("../assets/book/buildings-more.glb", import.meta.url).href;
const skyUrl = new URL("../assets/book/sky.hdr", import.meta.url).href;

/** When a part starts rising, how long it takes (both as shares of the rise), and how deep below the page it starts. */
export type Parts = Record<string, [start: number, length: number, depth: number]>;
export type Building = { group: Group; update: (state: SceneState) => void };

/** What a scene needs to assemble itself from the model file. */
export type Kit = {
  /** Adds the rising parts to a new group. `lift` moves them for the current rise, `of` finds one to attach things to. */
  assemble: (parts: Parts) => { group: Group; lift: (rise: number) => void; of: (name: string) => Group };
  /** A movable copy of a part that the page places itself. */
  copy: (name: string) => Group;
  /** A coat of paint for the parts modelled in the "paint" material. */
  paint: (colour: string, roughness: number, metalness: number) => MeshStandardMaterial;
  repaint: (object: Group, material: MeshStandardMaterial) => void;
};

const ease = (t: number) => 1 - (1 - t) ** 3;

export const sign = (text: string, background: string, colour: string, width: number, height: number) => new Mesh(
  new PlaneGeometry(width, height),
  new MeshLambertMaterial({
    side: FrontSide, toneMapped: false,
    map: print(Math.round(width * 640), Math.round(height * 640), (g) => {
      const fit = (size: number) => { g.font = `700 ${Math.round(size)}px ${FONT}`; return g.measureText(text).width; };
      const size = height * 430;
      const wide = fit(size);
      if (wide > width * 590) fit((size * width * 590) / wide);
      g.fillStyle = colour; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(text, width * 320, height * 335);
    }, background),
  }),
);

/** A trolley with cables and a spreader. Heights are measured from the page. */
export const createHoist = () => {
  const group = new Group();
  const trolley = box(0.26, 0.05, 0.16, "#2a2d33"); const spreader = box(0.4, 0.022, 0.16, "#2a2d33");
  const cables = [-0.15, 0.15].map((x) => { const cable = box(0.008, 1, 0.008, "#2a2d33"); cable.position.x = x; return cable; });
  group.add(trolley, spreader, ...cables);
  return {
    group,
    set: (hook: number, beam: number, z: number) => {
      trolley.position.set(0, beam, z); spreader.position.set(0, hook, z);
      for (const cable of cables) { cable.scale.y = Math.max(0.01, beam - hook); cable.position.y = (beam + hook) / 2; cable.position.z = z; }
    },
  };
};

export type Buildings = { scenes: Building[]; group: Group; kit: Kit; materials: Map<string, MeshStandardMaterial>; dispose: () => void };

/** Loads the realistic scenes. `light` is the sky they reflect. `top` is the page height; anything below it is cut away, so parts rise through the paper. */
export const loadBuildings = async (renderer: WebGLRenderer, top: number, build: ((kit: Kit) => Building)[], light = skyUrl): Promise<Buildings> => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [model, more, sky] = await Promise.all([
    loader.loadAsync(modelUrl), loader.loadAsync(moreUrl),
    new HDRLoader().loadAsync(light),
  ]);
  sky.mapping = EquirectangularReflectionMapping;
  const generator = new PMREMGenerator(renderer);
  const environment = generator.fromEquirectangular(sky);
  sky.dispose(); generator.dispose();

  const page = [new Plane(new Vector3(0, 1, 0), -top)];
  const materials = new Set<MeshStandardMaterial>();
  const finish = (material: MeshStandardMaterial) => {
    if (materials.has(material)) return material;
    materials.add(material);
    material.clippingPlanes = page; material.clipShadows = true;
    for (const map of [material.map, material.normalMap]) if (map) map.anisotropy = 8;
    // Set on each material, not on the scene, where it would also light the paper.
    material.envMap = environment.texture; material.envMapIntensity = 0.95;
    if (material.name === "glass" || material.name === "curtain") {
      // Seen from above, upright glass would mirror the dark ground, so its reflection is turned over to show the sky.
      material.envMapRotation.x = Math.PI;
      material.envMapIntensity = material.name === "curtain" ? 2.1 : 1.1;
    }
    return material;
  };
  const named = new Map<string, MeshStandardMaterial>();
  model.scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.castShadow = true; object.receiveShadow = true;
    const material = finish(object.material as MeshStandardMaterial);
    named.set(material.name, material);
  });
  const bare = named.get("paint")!;
  // The second file has shapes only: its materials carry the names of the ones above, and take their textures from them.
  more.scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.castShadow = true; object.receiveShadow = true;
    object.material = named.get((object.material as MeshStandardMaterial).name) ?? finish(object.material as MeshStandardMaterial);
  });
  const known = new Map<string, Object3D>();
  // Assembling a scene takes its parts out of the files, so parts are remembered for later copies.
  const find = (name: string) => {
    const part = known.get(name) ?? model.scene.getObjectByName(name) ?? more.scene.getObjectByName(name);
    if (!part) throw new Error(`The building models have no part called ${name}`);
    known.set(name, part);
    return part;
  };

  const kit: Kit = {
    assemble: (parts) => {
      const group = new Group();
      const holders = Object.entries(parts).map(([name, timing]) => {
        const holder = new Group(); const part = find(name); part.userData.fixed = true; holder.add(part); group.add(holder);
        return { name, holder, timing };
      });
      return {
        group,
        lift: (rise) => {
          for (const { holder, timing: [start, length, depth] } of holders) {
            const t = ease(range(rise, start, start + length));
            holder.position.y = -depth * (1 - t); holder.visible = t > 0;
          }
        },
        of: (name) => holders.find((part) => part.name === name)!.holder,
      };
    },
    // The compressed parts carry their own scale and offset, so each copy sits inside a group that can be moved freely.
    copy: (name) => { const holder = new Group(); const part = find(name).clone(); part.userData.fixed = false; part.visible = true; holder.add(part); return holder; },
    paint: (colour, roughness, metalness) => {
      const material = bare.clone();
      material.color.set(colour); material.roughness = roughness; material.metalness = metalness;
      return finish(material);
    },
    repaint: (object, material) => object.traverse((o) => { if (o instanceof Mesh && (o.material as MeshStandardMaterial).name === "paint") o.material = material; }),
  };

  const group = new Group();
  group.position.y = top;
  const scenes = build.map((make) => make(kit));
  scenes.forEach((scene) => { scene.group.visible = false; group.add(scene.group); });
  const dispose = () => {
    for (const { scene } of [model, more]) scene.traverse((object) => { if (object instanceof Mesh) object.geometry.dispose(); });
    materials.forEach((material) => { material.map?.dispose(); material.normalMap?.dispose(); material.dispose(); });
    environment.dispose();
  };
  return { scenes, group, kit, materials: named, dispose };
};
