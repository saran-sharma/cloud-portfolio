import {
  EquirectangularReflectionMapping, FrontSide, Group, Mesh, MeshLambertMaterial, MeshStandardMaterial, Plane, PlaneGeometry, PMREMGenerator,
  Vector3, type Object3D, type WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { FONT, box, colours, print } from "./paper";
import { range, smooth } from "./timeline";

const cityUrl = new URL("../assets/book/city.glb", import.meta.url).href;
const skyUrl = new URL("../assets/book/sky.hdr", import.meta.url).href;

/** Each part: when it starts rising, how long it takes, and how deep below the page it starts. */
export const PARTS: Record<string, [number, number, number]> = {
  groundL: [0, 0.12, 0.06], groundR: [0, 0.12, 0.06],
  t0: [0.04, 0.4, 3.8], t1: [0.08, 0.42, 4.2], t2: [0.12, 0.42, 4.2], t3: [0.16, 0.4, 4],
  b0: [0.12, 0.34, 1.9], b1: [0.16, 0.36, 2.6], b2: [0.2, 0.34, 2.1], b3: [0.22, 0.4, 3.6], b4: [0.26, 0.34, 2.1], b5: [0.28, 0.38, 3.6], b6: [0.32, 0.34, 1.9], b7: [0.34, 0.36, 2.6],
  v0: [0.44, 0.26, 1.2], v1: [0.48, 0.26, 1.2], v2: [0.52, 0.26, 1.2], v3: [0.56, 0.26, 1.2],
  g0: [0.68, 0.22, 2.1], g1: [0.72, 0.22, 2.1], g2: [0.76, 0.22, 2.1], crane: [0.7, 0.28, 2.3], yard: [0.7, 0.2, 0.3],
  propsL: [0.78, 0.22, 0.65], propsR: [0.78, 0.22, 0.65],
};
const GATES = [-2.95, -0.85, 2.15];
const LABELS = [["Bronze", colours.bronze, colours.cream], ["Silver", colours.silver, colours.ink], ["Gold", colours.gold, colours.ink]] as const;
const RAIL = 0.91;
const LINE = 0.62;
const CRANE = { x: 0.78, z: 2.03, high: 1.38 };
const SPACING = 0.47;
const REJECTED = 2;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rise = (t: number) => 1 - (1 - t) ** 3;

export type RealCity = { group: Group; update: (city: number, travel: number) => void; dispose: () => void };

const sign = (text: string, background: string, colour: string, width: number, height: number) => new Mesh(
  new PlaneGeometry(width, height),
  new MeshLambertMaterial({
    side: FrontSide, toneMapped: false,
    map: print(Math.round(width * 640), Math.round(height * 640), (g) => {
      g.fillStyle = colour; g.font = `800 ${Math.round(height * 430)}px ${FONT}`; g.textAlign = "center";
      g.fillText(text, width * 320, height * 455);
    }, background),
  }),
);

/** The city as realistic miniature buildings. `top` is the page height; anything below it is cut away, so parts rise through the paper. */
export const loadRealCity = async (renderer: WebGLRenderer, top: number): Promise<RealCity> => {
  const [model, sky] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(cityUrl),
    new HDRLoader().loadAsync(skyUrl),
  ]);
  sky.mapping = EquirectangularReflectionMapping;
  const generator = new PMREMGenerator(renderer);
  const environment = generator.fromEquirectangular(sky);
  sky.dispose(); generator.dispose();

  const page = [new Plane(new Vector3(0, 1, 0), -top)];
  const finish = (material: MeshStandardMaterial) => {
    material.clippingPlanes = page; material.clipShadows = true;
    for (const map of [material.map, material.normalMap]) if (map) map.anisotropy = 8;
    // Set on each material, not on the scene, where it would also light the paper.
    material.envMap = environment.texture; material.envMapIntensity = 0.95;
    if (material.name === "glass" || material.name === "curtain") {
      // Seen from above, upright glass would mirror the dark ground, so its reflection is turned over to show the sky.
      material.envMapRotation.x = Math.PI;
      material.envMapIntensity = material.name === "curtain" ? 2.1 : 1.1;
    }
  };
  model.scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.castShadow = true; object.receiveShadow = true;
    finish(object.material as MeshStandardMaterial);
  });

  const group = new Group();
  group.position.y = top;
  const find = (name: string): Object3D => {
    const part = model.scene.getObjectByName(name);
    if (!part) throw new Error(`city.glb has no part called ${name}`);
    return part;
  };
  const parts = Object.entries(PARTS).map(([name, timing]) => {
    const holder = new Group(); holder.add(find(name)); group.add(holder);
    return { name, holder, timing };
  });
  const holderOf = (name: string) => parts.find((part) => part.name === name)!.holder;
  LABELS.forEach(([text, background, colour], i) => {
    const label = sign(text, background, colour, 0.76, 0.22);
    label.position.set(GATES[i], 1.745, 0.988); holderOf(`g${i}`).add(label);
  });
  const quarantine = sign("Quarantine", colours.red, colours.cream, 0.7, 0.13);
  quarantine.position.set(CRANE.x, 0.095, 2.412); holderOf("yard").add(quarantine);

  // A short train. Containers are repainted as they pass each gate.
  const template = find("container");
  const base = (() => { let found: MeshStandardMaterial | undefined; template.traverse((o) => { if (o instanceof Mesh) found = o.material as MeshStandardMaterial; }); return found!; })();
  const paint = (colour: string, roughness: number, metalness: number) => { const m = base.clone(); m.color.set(colour); m.roughness = roughness; m.metalness = metalness; finish(m); return m; };
  const stages = [paint("#85796a", 0.85, 0), paint("#9a4a1f", 0.45, 0.45), paint("#c3cad4", 0.35, 0.55), paint("#f0a21a", 0.35, 0.5)];
  const rejected = paint("#c8200f", 0.45, 0.1);
  const cars = Array.from({ length: 5 }, () => {
    // The compressed parts carry their own scale and offset, so each sits inside a group that can be moved freely.
    const wagon = new Group(); wagon.add(find("wagon").clone());
    const container = new Group(); container.add(template.clone());
    group.add(wagon, container);
    return { wagon, container };
  });
  const setPaint = (object: Object3D, material: MeshStandardMaterial) => object.traverse((o) => { if (o instanceof Mesh) o.material = material; });

  const trolley = box(0.26, 0.05, 0.16, "#2a2d33"); const spreader = box(0.4, 0.022, 0.16, "#2a2d33");
  const cables = [-0.15, 0.15].map((x) => { const cable = box(0.008, 1, 0.008, "#2a2d33"); cable.position.x = x; return cable; });
  const hoist = new Group(); hoist.add(trolley, spreader, ...cables); hoist.position.x = CRANE.x;
  holderOf("crane").add(hoist);

  const update = (city: number, travel: number) => {
    for (const { holder, timing: [start, length, depth] } of parts) {
      const t = rise(range(city, start, start + length));
      holder.position.y = -depth * (1 - t); holder.visible = t > 0;
    }
    // The train stops with the rejected container under the crane, then moves on.
    const stop = CRANE.x + REJECTED * SPACING;
    const lead = travel < 0.5 ? mix(-4.6, stop, smooth(range(travel, 0, 0.5))) : mix(stop, 4.06, smooth(range(travel, 0.76, 1)));
    const lift = smooth(range(travel, 0.52, 0.59)); const across = smooth(range(travel, 0.58, 0.69)); const lower = smooth(range(travel, 0.68, 0.76));
    const deck = RAIL + 0.05;
    const heldY = mix(mix(deck, CRANE.high, lift), 0.016, lower); const heldZ = mix(LINE, CRANE.z, across);
    cars.forEach(({ wagon, container }, i) => {
      const x = lead - i * SPACING;
      const visible = city >= 0.98 && x > -4.12;
      wagon.visible = visible; container.visible = visible;
      wagon.scale.setScalar(0.94); wagon.position.set(x, RAIL, LINE);
      const bad = i === REJECTED;
      setPaint(container, bad && x > GATES[1] ? rejected : stages[GATES.filter((gate) => x > gate).length]);
      container.position.set(bad ? Math.min(x, CRANE.x) : x, bad ? heldY : deck, bad ? heldZ : LINE);
    });
    const holding = travel > 0.52 && travel < 0.76;
    const hookY = holding ? heldY + 0.2 : travel < 0.52 ? mix(1.72, deck + 0.2, smooth(range(travel, 0.44, 0.52))) : mix(0.216, 1.72, smooth(range(travel, 0.76, 0.88)));
    trolley.position.set(0, 1.9, heldZ); spreader.position.set(0, hookY, heldZ);
    cables.forEach((cable) => { const length = 1.88 - hookY; cable.scale.y = length; cable.position.set(cable.position.x, hookY + length / 2, heldZ); });
  };

  const dispose = () => {
    group.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      const material = object.material as MeshStandardMaterial;
      material.map?.dispose(); material.normalMap?.dispose();
    });
    [...stages, rejected].forEach((material) => material.dispose());
    environment.dispose();
  };
  return { group, update, dispose };
};
