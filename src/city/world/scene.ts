import {
  ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, EquirectangularReflectionMapping, Euler,
  Fog, Group, HalfFloatType, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, Quaternion, RepeatWrapping, Scene, SphereGeometry, SpotLight, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Material, type Texture,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { buildAccessScene } from "@/book/accessScene";
import { loadBuildings } from "@/book/buildings";
import { buildCableScene } from "@/book/cableScene";
import { buildGymScene } from "@/book/gymScene";
import { buildHealthScene } from "@/book/healthScene";
import { buildIncidentScene } from "@/book/incidentScene";
import { buildLakeScene } from "@/book/lakeScene";
import { buildMetricsScene } from "@/book/metricsScene";
import { buildPortScene } from "@/book/portScene";
import { buildStorageScene } from "@/book/storageScene";
import { DISTRICTS } from "@/city/data/districts";
import type { DistrictId } from "@/city/types";
import { bake, uproot } from "./bake";
import { drive, forwardSpeed, Obstacles, park, touches, type Controls, type Truck } from "./drive";
import { bay, canvasTexture, fireworks, gantry, tree, waves } from "./extras";
import { along, BOUNDS, GATE_RADIUS, gateAt, GATES, KERB, LOOSE, onRoad, PACKETS, PLOTS, ROADS, ROUTES, routeLength, SCALE, START, STREETS, type Gate, type Plot } from "./layout";

const truckUrl = new URL("../../assets/city/world/truck.glb", import.meta.url).href;
const duskUrl = new URL("../../assets/city/world/dusk.webp", import.meta.url).href;
const lightUrl = new URL("../../assets/city/world/dusk.hdr", import.meta.url).href;

export type World = {
  resize: () => void;
  frame: (dt: number, controls: Controls) => void;
  /** Turns the camera around the truck, in pixels dragged. */
  look: (dx: number, dy: number) => void;
  reset: () => void;
  truck: () => Truck;
  packets: () => boolean[];
  dispose: () => void;
};
export type Events = { near: (id: DistrictId | null) => void; packets: (found: number) => void };
export type Options = { canvas: HTMLCanvasElement; start: DistrictId | null; found: boolean[]; rich: boolean; celebrate: boolean; events: Events; cancelled: () => boolean };

/** Lit windows: the panes of each storey are lit or dark by a repeatable value of where they are. */
const lightWindows = (material: MeshStandardMaterial, share: number) => {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCity;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCity = (modelMatrix * vec4(position, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCity;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        vec3 room = vec3(floor((vCity.x + vCity.z * 1.37) / 2.6), floor(vCity.y / 3.1), floor(vCity.x / 19.0) + floor(vCity.z / 23.0) * 7.0);
        float pick = fract(sin(dot(room, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float lamp = step(${(1 - share).toFixed(2)}, pick);
        vec2 inside = vec2(fract((vCity.x + vCity.z * 1.37) / 2.6), fract(vCity.y / 3.1));
        totalEmissiveRadiance += lamp * mix(vec3(1.0, 0.56, 0.22), vec3(0.8, 0.88, 1.0), step(0.86, fract(pick * 71.0))) * (0.25 + 0.5 * fract(pick * 17.0)) * (0.55 + 0.6 * inside.y);`);
  };
  material.needsUpdate = true;
};

/** Flat rectangles joined into one mesh, with the texture laid out in metres. */
const slabs = (areas: [x0: number, x1: number, z0: number, z1: number][], y: number, repeat: number, material: Material) => {
  const position: number[] = []; const uv: number[] = []; const normal: number[] = []; const index: number[] = [];
  for (const [x0, x1, z0, z1] of areas) {
    const at = position.length / 3;
    for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { position.push(x, y, z); uv.push(x / repeat, z / repeat); normal.push(0, 1, 0); }
    index.push(at, at + 2, at + 1, at, at + 3, at + 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3)); geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); geometry.setIndex(index);
  const mesh = new Mesh(geometry, material); mesh.receiveShadow = true;
  return mesh;
};

const instances = (geometry: BufferGeometry, material: Material, places: Matrix4[], shadow = true) => {
  const mesh = new InstancedMesh(geometry, material, places.length);
  places.forEach((place, i) => mesh.setMatrixAt(i, place)); mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.computeBoundingSphere();
  return mesh;
};
const placed = (x: number, y: number, z: number, turn = 0, scale = 1) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, turn, 0)), new Vector3(scale, scale, scale));
/** Lets the browser draw between the heavy steps of building the city. */
const breathe = () => new Promise<void>((resolve) => { setTimeout(resolve, 0); });
const random = (seed: number) => { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); };

type Body = { kind: "cone" | "crate" | "drum"; slot: number; home: Vector3; position: Vector3; velocity: Vector3; turn: Quaternion; spin: Vector3; rest: number; awake: boolean };

export const createWorld = async ({ canvas, start, found, rich, celebrate, events, cancelled }: Options): Promise<World | null> => {
  const renderer = new WebGLRenderer({ canvas, antialias: !rich, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  const scene = new Scene(); const camera = new PerspectiveCamera(58, 1, 0.3, 1400);
  const trash: { dispose: () => void }[] = [renderer];
  const clear = () => {
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose(); if (object instanceof InstancedMesh) object.dispose();
      for (const material of [object.material].flat() as MeshStandardMaterial[]) { material.map?.dispose(); material.normalMap?.dispose(); material.dispose(); }
    });
    trash.reverse().forEach((item) => item.dispose());
  };

  try {
    const [buildings, truckFile, dusk, light] = await Promise.all([
      loadBuildings(renderer, 0, [buildStorageScene, buildHealthScene, buildIncidentScene, buildLakeScene, buildAccessScene, buildGymScene, buildPortScene, buildMetricsScene, buildCableScene], lightUrl),
      new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(truckUrl), new TextureLoader().loadAsync(duskUrl), new HDRLoader().loadAsync(lightUrl),
      document.fonts?.load("600 100px Oswald").catch(() => undefined),
    ]);
    trash.push(buildings);
    if (cancelled()) { clear(); return null; }

    // Sky and light. The picture and the reflections come from the same photograph, turned so the sun sets at the end of the boulevard.
    dusk.colorSpace = SRGBColorSpace; dusk.mapping = EquirectangularReflectionMapping; light.mapping = EquirectangularReflectionMapping;
    const generator = new PMREMGenerator(renderer); const environment = generator.fromEquirectangular(light);
    generator.dispose(); light.dispose(); trash.push(environment, dusk);
    const SUN_TURN = 2.88;
    scene.background = dusk; scene.backgroundRotation.y = SUN_TURN; scene.backgroundIntensity = 0.8;
    scene.environment = environment.texture; scene.environmentRotation.y = SUN_TURN; scene.environmentIntensity = 0.75;
    scene.fog = new Fog("#6d6375", 150, 640);
    scene.add(new HemisphereLight("#a9b2dc", "#6b5a58", 0.9));
    const sun = new DirectionalLight("#ffb27a", 2.6); const SUN = new Vector3(-0.86, 0.36, 0.34).normalize();
    sun.castShadow = true; sun.shadow.mapSize.setScalar(rich ? 2048 : 1024); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 320 });
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.12; scene.add(sun, sun.target);

    const { materials, kit } = buildings; const material = (name: string) => materials.get(name)!;
    for (const item of materials.values()) { item.envMap = null; item.envMapIntensity = 1; }
    material("lit").emissiveIntensity = 0.9; material("water").color.set("#16323f"); material("water").roughness = 0.3; lightWindows(material("glass"), 0.42); lightWindows(material("curtain"), 0.34);
    await breathe();

    // Buildings
    const obstacles = new Obstacles(BOUNDS); const trees: Matrix4[] = [];
    const plant = (x: number, z: number, height: number) => { trees.push(placed(x, KERB, z, random(x + z) * 6, height)); obstacles.add(x, z); }; const city = new Group(); scene.add(city);
    const solid = (points: ArrayLike<number>) => obstacles.addTriangle(points);
    const stand = (object: Object3D, { x, z, turned }: Plot) => { object.position.set(x, KERB, z); object.rotation.y = turned ? Math.PI : 0; object.scale.setScalar(SCALE); city.add(object); };
    const keys = ["storage", "health", "incident", "lake", "access", "gym", "port", "metrics", "cable"] as const;
    for (const [i, building] of buildings.scenes.entries()) {
      building.group.visible = true; building.update({ rise: 1, act: 0 }); stand(building.group, PLOTS[keys[i]]);
      const fixed: Object3D[] = []; building.group.traverse((object) => { if (object.userData.fixed) fixed.push(object); });
      uproot(fixed).forEach(({ x, z, height }) => plant(x, z, height * (0.9 + random(x) * 0.35)));
      scene.add(bake(fixed, solid)); fixed.forEach((part) => { part.visible = false; });
      await breathe();
    }
    if (cancelled()) { clear(); return null; }
    const HOUSES = ["b0", "b3", "b1", "b5", "b2", "b7", "b4", "b6"]; const TOWERS = ["t0", "t1", "t2", "t3", "c_t0", "c_t1", "c_t2", "y_t0"];
    // The parts carry the place they had in the book, so each copy is centred first.
    const centred = (name: string) => {
      const holder = kit.copy(name); const part = holder.children[0]; part.updateMatrixWorld(true);
      const whole = bake([part]); const box = (whole.children as Mesh[]).reduce((all, mesh) => { mesh.geometry.computeBoundingBox(); return all ? all.union(mesh.geometry.boundingBox!) : mesh.geometry.boundingBox!.clone(); }, null as null | import("three").Box3)!;
      (whole.children as Mesh[]).forEach((mesh) => mesh.geometry.dispose());
      part.position.x -= (box.min.x + box.max.x) / 2; part.position.z -= (box.min.z + box.max.z) / 2;
      return holder;
    };
    STREETS.forEach((plot, p) => {
      const street = new Group(); stand(street, plot);
      HOUSES.forEach((_, i) => { const house = centred(HOUSES[(i + p * 3) % 8]); house.position.set(-3.75 + i * 1.07, 0, 0.35); street.add(house); });
      for (let i = 0; i < 4; i++) { const tower = centred(TOWERS[(i + p * 3) % 8]); tower.position.set(-3.1 + i * 2.05, 0, -1.55); street.add(tower); }
      scene.add(bake([street], solid)); street.removeFromParent();
    });
    await breathe();
    const skyline = new Group(); stand(skyline, { x: 0, z: 0, turned: false });
    for (let i = 0; i < 46; i++) {
      const north = i < 30; const tower = centred(TOWERS[Math.floor(random(i + 3) * 8)]);
      const [x, z] = north ? [-250 + i * 19, -205 - random(i) * 90] : [305 + random(i) * 80, -160 + (i - 30) * 21];
      tower.position.set(x / SCALE, 0, z / SCALE); tower.scale.setScalar(0.85 + random(i + 40) * 0.8); tower.rotation.y = (Math.PI / 2) * Math.floor(random(i + 9) * 4); skyline.add(tower);
    }
    const far = bake([skyline]); far.children.forEach((mesh) => { mesh.castShadow = false; }); scene.add(far); skyline.removeFromParent();
    await breathe();

    // Ground
    const spread = (texture: Texture | null) => { if (texture) { texture.wrapS = texture.wrapT = RepeatWrapping; texture.anisotropy = 8; } return texture; };
    spread(material("asphalt").map); spread(material("concrete").map); spread(material("asphalt").normalMap); spread(material("concrete").normalMap);
    const tar = new MeshStandardMaterial({ color: "#6f7178", map: material("asphalt").map, normalMap: material("asphalt").normalMap, roughness: 0.62 });
    const paving = new MeshStandardMaterial({ color: "#8f8a86", map: material("concrete").map, roughness: 0.9 });
    const lawn = new MeshStandardMaterial({ color: "#4c5a35", map: material("asphalt").map, roughness: 1 });
    const kerb = new MeshStandardMaterial({ color: "#a5a09a", roughness: 0.85 }); const line = new MeshStandardMaterial({ color: "#e8e6df", roughness: 0.6 });
    const steel = new MeshStandardMaterial({ color: "#5b626c", roughness: 0.45, metalness: 0.8 });
    const horizontal = ROADS.filter(({ axis }) => axis === "x"); const vertical = ROADS.filter(({ axis }) => axis === "z");
    scene.add(slabs(ROADS.map(({ axis, at, half, from, to }) => (axis === "x" ? [from, to, at - half, at + half] : [at - half, at + half, from, to]) as [number, number, number, number]), 0, 7, tar));
    const columns = [[-233, -87], [-73, 73], [87, 233]]; const rows = [[-137, -9], [9, 137]];
    const blocks = columns.flatMap(([x0, x1]) => rows.map(([z0, z1]) => [x0, x1, z0, z1] as [number, number, number, number]));
    scene.add(slabs(blocks, KERB - 0.03, 5, paving), slabs(blocks.map(([a, b, c, d]) => [a + 5, b - 5, c + 5, d - 5]), KERB - 0.015, 6, lawn));
    // The land around the ring road, up to the quay
    scene.add(slabs([[-264, -247, -170, 166], [-247, 700, 151, 166], [247, 700, -170, 151], [-264, 700, -700, -151]], KERB - 0.03, 5, paving));
    const box = new BoxGeometry(1, 1, 1); const bar = (x: number, y: number, z: number, w: number, h: number, d: number) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion(), new Vector3(w, h, d));
    scene.add(instances(box, kerb, [
      ...blocks.flatMap(([x0, x1, z0, z1]) => [bar((x0 + x1) / 2, 0.07, z0, x1 - x0, 0.2, 0.3), bar((x0 + x1) / 2, 0.07, z1, x1 - x0, 0.2, 0.3), bar(x0, 0.07, (z0 + z1) / 2, 0.3, 0.2, z1 - z0), bar(x1, 0.07, (z0 + z1) / 2, 0.3, 0.2, z1 - z0)]),
      // Sea wall and parapets at the edge of the map
      bar(4, 0.5, 166, 537, 1, 0.8), bar(-264, 0.5, -2, 0.8, 1, 337), bar(272, 0.5, -2, 0.8, 1, 337), bar(4, 0.5, -170, 537, 1, 0.8), bar(220, -2, 166.2, 970, 4.2, 0.5), bar(-264.2, -2, -260, 0.5, 4.2, 853),
    ]));
    const crossing = (at: number, others: typeof ROADS) => others.some((road) => Math.abs(road.at - at) < road.half + 7);
    const paint: [number, number, number, number][] = [];
    for (const road of ROADS) {
      const others = road.axis === "x" ? vertical : horizontal; const put = (a0: number, a1: number, c0: number, c1: number) => paint.push(road.axis === "x" ? [a0, a1, c0, c1] : [c0, c1, a0, a1]);
      for (let a = road.from + 3; a < road.to - 3; a += 7) if (!crossing(a + 1.5, others)) put(a, a + 3, road.at - 0.09, road.at + 0.09);
      for (let a = road.from; a < road.to; a += 4) if (!crossing(a + 2, others)) for (const side of [-1, 1]) { const c = road.at + side * (road.half - 0.5); put(a, a + 4, c - 0.06, c + 0.06); }
      for (const other of others) for (const side of [-1, 1]) {
        const a = other.at + side * (other.half + 3.6); if (a < road.from || a > road.to) continue;
        for (let c = -road.half + 0.8; c < road.half - 0.6; c += 1.3) put(a - 1.5, a + 1.5, road.at + c, road.at + c + 0.65);
      }
    }
    scene.add(slabs(paint, 0.018, 1, line));
    const ripples = waves(); ripples.repeat.set(90, 90); trash.push(ripples);
    const sea = new Mesh(new PlaneGeometry(2600, 2600), new MeshStandardMaterial({ color: "#0c2230", roughness: 0.16, metalness: 0.1, normalMap: ripples, normalScale: new Vector2(0.35, 0.35), envMapIntensity: 1.5 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -2.4; scene.add(sea);

    // Street lamps and trees
    const lamps: Gate[] = [];
    for (const road of ROADS) for (let a = road.from + 18; a < road.to - 10; a += 32) for (const side of [-1, 1]) {
      const c = road.at + side * (road.half + 1.1); const [x, z] = road.axis === "x" ? [a, c] : [c, a];
      if (!onRoad(x, z)) lamps.push({ x, z, heading: road.axis === "x" ? (side > 0 ? Math.PI : 0) : side > 0 ? -Math.PI / 2 : Math.PI / 2 });
      const [tx, tz] = road.axis === "x" ? [a + 16, road.at + side * (road.half + 2.6)] : [road.at + side * (road.half + 2.6), a + 16];
      const open = !onRoad(tx, tz) && ![[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].some(([dx, dz]) => obstacles.blocked(tx + dx, tz + dz));
      if (open) plant(tx, tz, 6.4 + random(a * c) * 2.6);
      if (!onRoad(x, z)) obstacles.add(x, z);
    }
    for (const kind of [0, 1, 2]) for (const { geometry, material: coat } of tree(rich ? 1000 : 400, 11 + kind * 97)) scene.add(instances(geometry, coat, trees.filter((_, i) => i % 3 === kind)));
    const pole = new CylinderGeometry(0.07, 0.11, 7.4, 8); pole.translate(0, 3.7, 0); const arm = new BoxGeometry(0.09, 0.09, 2.2); arm.translate(0, 7.35, 1);
    const head = new BoxGeometry(0.34, 0.1, 0.8); head.translate(0, 7.28, 2.1);
    const spots = lamps.map(({ x, z, heading }) => placed(x, KERB, z, heading));
    const lampLight = new MeshBasicMaterial({ color: new Color("#ffc682").multiplyScalar(3.2) });
    scene.add(instances(pole, steel, spots), instances(arm, steel, spots), instances(head, lampLight, spots, false));
    const pool = canvasTexture(128, 128, (g) => { const shade = g.createRadialGradient(64, 64, 2, 64, 64, 64); shade.addColorStop(0, "#ffc27c"); shade.addColorStop(0.35, "#6e4a26"); shade.addColorStop(1, "#000"); g.fillStyle = shade; g.fillRect(0, 0, 128, 128); });
    const puddle = new PlaneGeometry(13, 13); puddle.rotateX(-Math.PI / 2); puddle.translate(0, KERB + 0.03, 2.6);
    const glow = instances(puddle, new MeshBasicMaterial({ map: pool, transparent: true, opacity: 0.42, depthWrite: false, blending: AdditiveBlending }), lamps.map(({ x, z, heading }) => placed(x, 0, z, heading)), false);
    scene.add(glow);

    // District signs and the bays to stop in
    const bays = DISTRICTS.map(({ id, number, name, accent }) => {
      const gate = GATES[id]; const half = gate.z > 100 ? 8.4 : 10.4; const mark = bay(accent, GATE_RADIUS - 2);
      const over = gantry(number, name, accent, half, steel); over.position.set(gate.x + 9, 0, gate.z > 100 ? 144 : 0); mark.group.position.set(gate.x, 0, gate.z);
      over.children.forEach((part) => { if ((part as Mesh).geometry instanceof PlaneGeometry) part.position.z = gate.z > 100 ? 0 : gate.z; });
      for (const side of [-1, 1]) obstacles.add(over.position.x, over.position.z + side * half);
      scene.add(over, mark.group); return mark;
    });

    // Data packets
    const taken = PACKETS.map((_, i) => found[i] ?? false);
    const packets = instances(new BoxGeometry(0.95, 0.95, 0.95), new MeshStandardMaterial({ color: "#f3b63f", metalness: 0.7, roughness: 0.25, emissive: "#ff9d1c", emissiveIntensity: 0.75 }), PACKETS.map(([x, z]) => placed(x, 1.2, z)));
    packets.frustumCulled = false; scene.add(packets);

    // Loose things
    const shapes = {
      cone: { rest: 0.36, places: LOOSE.filter(({ kind }) => kind === "cone"), geometry: new ConeGeometry(0.24, 0.72, 16), coat: new MeshStandardMaterial({ color: "#ff5a14", roughness: 0.55, emissive: "#ff4a08", emissiveIntensity: 0.12 }), step: 0.72 },
      crate: { rest: 0.7, places: LOOSE.filter(({ kind }) => kind === "crate"), geometry: new BoxGeometry(1.4, 1.4, 1.4), coat: new MeshStandardMaterial({ color: "#2f7f88", roughness: 0.55, metalness: 0.2, map: canvasTexture(128, 128, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#bbb"; for (let i = 10; i < 120; i += 13) g.fillRect(i, 8, 5, 112); g.strokeStyle = "#8d8d8d"; g.lineWidth = 9; g.strokeRect(4, 4, 120, 120); }) }), step: 1.4 },
      drum: { rest: 0.44, places: LOOSE.filter(({ kind }) => kind === "drum"), geometry: new CylinderGeometry(0.31, 0.31, 0.88, 20), coat: new MeshStandardMaterial({ color: "#b3361f", roughness: 0.42, metalness: 0.4 }), step: 0.88 },
    };
    const bodies: Body[] = []; const heaps = Object.entries(shapes).map(([kind, { rest, places, geometry, coat, step }]) => {
      places.forEach(({ x, z, level }, slot) => { const home = new Vector3(x, rest + level * step, z); bodies.push({ kind: kind as Body["kind"], slot, home, position: home.clone(), velocity: new Vector3(), turn: new Quaternion(), spin: new Vector3(), rest, awake: false }); });
      const mesh = instances(geometry, coat, places.map(({ x, z, level }) => placed(x, rest + level * step, z))); mesh.frustumCulled = false; scene.add(mesh); return [kind, mesh] as const;
    });
    const heap = Object.fromEntries(heaps) as Record<Body["kind"], InstancedMesh>;

    // Traffic
    const coats = ["#c7ccd2", "#24303f", "#8f2f24", "#1f5f7c", "#d6b25a", "#4b5a52"].map((colour) => kit.paint(colour, 0.35, 0.4)); coats.forEach((coat) => { coat.envMap = null; trash.push(coat); });
    const traffic = ROUTES.flatMap((route) => Array.from({ length: route.cars }, (_, i) => {
      const vehicle = kit.copy(["s_car", "i_van", "s_car", "p_truck"][i % 4]); kit.repaint(vehicle, coats[(i * 2 + route.cars) % coats.length]); vehicle.scale.setScalar(SCALE); scene.add(vehicle);
      return { vehicle, route, travelled: (routeLength(route) / route.cars) * i + 30, speed: 9, at: along(route, 0) };
    }));

    // The truck
    const paintwork = new Group(); const rig = new Group(); const chassis = truckFile.scene.getObjectByName("truck")!; const wheel = truckFile.scene.getObjectByName("truck_wheel")!;
    truckFile.scene.traverse((object) => { if (object instanceof Mesh) { object.castShadow = true; object.receiveShadow = true; } });
    paintwork.add(chassis); rig.add(paintwork); scene.add(rig);
    const wheels = ([[0.88, 1.72], [-0.88, 1.72], [0.88, -1.66], [-0.88, -1.66]] as const).map(([x, z]) => {
      const steering = new Group(); const rolling = new Group(); const copy = new Group(); copy.add(wheel.clone()); copy.rotation.y = x > 0 ? 0 : Math.PI;
      rolling.add(copy); steering.add(rolling); steering.position.set(x, 0.43, z); rig.add(steering); return { steering, rolling, front: z > 0 };
    });
    wheel.removeFromParent();
    const beam = new SpotLight("#fff1d6", 260, 60, 0.5, 0.7, 1.7); beam.position.set(0, 1, 2.6); beam.target.position.set(0, 0, 15); rig.add(beam, beam.target);
    const party = celebrate ? fireworks(9) : null; if (party) { scene.add(party.points); trash.push(party); }

    // Picture
    let composer: EffectComposer | null = null; let bloom: UnrealBloomPass | null = null;
    if (rich) {
      const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }); composer = new EffectComposer(renderer, target);
      bloom = new UnrealBloomPass(new Vector2(1, 1), 0.24, 0.5, 1.7); composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass()); trash.push(composer, bloom);
    }
    let ratio = Math.min(window.devicePixelRatio || 1, rich ? 1.75 : 1.5);
    const resize = () => {
      const { clientWidth: width, clientHeight: height } = canvas; if (!width || !height) return;
      renderer.setPixelRatio(ratio); renderer.setSize(width, height, false); composer?.setPixelRatio(ratio); composer?.setSize(width, height);
      camera.aspect = width / height; camera.fov = camera.aspect < 0.8 ? 72 : 58; camera.updateProjectionMatrix();
    };

    const from = start ? GATES[start] : START; let truck = park(from.x, from.z, from.heading);
    const view = { heading: from.heading, turn: 0, lift: 0, idle: 9, far: 9.5 }; const focus = new Vector3(); const eye = new Vector3(from.x, 6, from.z); let first = true;
    let clock = 0; let ground = 0; let lean = 0; let dip = 0; let slowest = 0; let frames = 0; let near: DistrictId | null | undefined; const matrix = new Matrix4(); const one = new Vector3(1, 1, 1); const turning = new Quaternion(); const step = new Vector3();
    const reset = () => {
      truck = park(START.x, START.z, START.heading); first = true; view.heading = START.heading; view.turn = view.lift = 0;
      for (const body of bodies) { body.position.copy(body.home); body.velocity.set(0, 0, 0); body.spin.set(0, 0, 0); body.turn.identity(); body.awake = false; heap[body.kind].setMatrixAt(body.slot, matrix.compose(body.position, body.turn, one)); }
      Object.values(heap).forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
    };

    const push = (dt: number) => {
      const speed = Math.hypot(truck.vx, truck.vz); const sin = Math.sin(truck.heading); const cos = Math.cos(truck.heading);
      for (const body of bodies) {
        const dx = body.position.x - truck.x; const dz = body.position.z - truck.z; const across = dx * cos - dz * sin; const ahead = dx * sin + dz * cos;
        const inside = Math.abs(across) < 1.05 + body.rest && Math.abs(ahead) < 2.8 + body.rest && body.position.y < 2.3;
        if (inside && speed > 0.4) {
          const side = Math.sign(across) || 1; const kick = 0.75 + Math.random() * 0.4;
          body.velocity.set(truck.vx * kick + cos * side * speed * 0.22, Math.max(body.velocity.y, 1.2 + speed * 0.2), truck.vz * kick - sin * side * speed * 0.22);
          body.spin.set((Math.random() - 0.5) * speed * 0.9, (Math.random() - 0.5) * speed * 0.5, (Math.random() - 0.5) * speed * 0.9);
          if (!body.awake) { truck.vx *= 0.985; truck.vz *= 0.985; }
          body.awake = true;
          for (const other of bodies) if (!other.awake && other.position.y > body.position.y && other.position.distanceTo(body.position) < 2.6) { other.awake = true; other.spin.set(Math.random() - 0.5, 0, Math.random() - 0.5); }
        }
        if (!body.awake) continue;
        body.velocity.y -= 14 * dt; const x = body.position.x + body.velocity.x * dt; const z = body.position.z + body.velocity.z * dt;
        if (obstacles.blocked(x, z)) { body.velocity.x *= -0.4; body.velocity.z *= -0.4; } else { body.position.x = x; body.position.z = z; }
        body.position.y += body.velocity.y * dt;
        if (body.position.y < body.rest) {
          body.position.y = body.rest; body.velocity.y = body.velocity.y < -2 ? -body.velocity.y * 0.38 : 0; const rub = Math.exp(-3 * dt); body.velocity.x *= rub; body.velocity.z *= rub; body.spin.multiplyScalar(Math.exp(-3.4 * dt));
          if (body.velocity.lengthSq() < 0.03 && body.spin.lengthSq() < 0.05) body.awake = false;
        }
        const angle = body.spin.length() * dt; if (angle > 1e-5) body.turn.premultiply(turning.setFromAxisAngle(step.copy(body.spin).normalize(), angle));
        heap[body.kind].setMatrixAt(body.slot, matrix.compose(body.position, body.turn, one)); heap[body.kind].instanceMatrix.needsUpdate = true;
      }
    };

    const frame = (elapsed: number, controls: Controls) => {
      const dt = Math.min(elapsed, 0.05); clock += dt;
      const before = forwardSpeed(truck);
      for (let i = 0; i < 2; i++) truck = drive(truck, controls, dt / 2, obstacles.blocked).truck;
      const speed = forwardSpeed(truck);

      for (const car of traffic) {
        const sin = Math.sin(car.at.heading); const cos = Math.cos(car.at.heading);
        const waits = [truck, ...traffic.filter((other) => other !== car).map(({ at }) => at)].some(({ x, z }) => { const dx = x - car.at.x; const dz = z - car.at.z; const ahead = dx * sin + dz * cos; return ahead > 0 && ahead < 13 && Math.abs(dx * cos - dz * sin) < 2.4; });
        car.speed += ((waits ? 0 : 9.5) - car.speed) * (1 - Math.exp(-(waits ? 4 : 0.9) * dt)); car.travelled += car.speed * dt; car.at = along(car.route, car.travelled);
        car.vehicle.position.set(car.at.x, 0, car.at.z); car.vehicle.rotation.y = car.at.heading - Math.PI / 2;
        // Two round bumpers per vehicle are enough to push the truck away.
        for (const end of [-1.4, 1.4]) for (const nose of [-1.6, 1.6]) {
          const dx = truck.x + Math.sin(truck.heading) * nose - (car.at.x + sin * end); const dz = truck.z + Math.cos(truck.heading) * nose - (car.at.z + cos * end); const gap = Math.hypot(dx, dz) || 1;
          if (gap >= 2.1) continue;
          const x = truck.x + (dx / gap) * (2.1 - gap); const z = truck.z + (dz / gap) * (2.1 - gap);
          if (!touches(x, z, truck.heading, obstacles.blocked)) { truck.x = x; truck.z = z; }
          truck.vx *= 0.8; truck.vz *= 0.8; car.speed *= 0.6;
        }
      }
      push(dt);

      let changed = false;
      PACKETS.forEach(([x, z], i) => {
        if (!taken[i] && Math.hypot(x - truck.x, z - truck.z) < 3) { taken[i] = true; changed = true; }
        packets.setMatrixAt(i, taken[i] ? matrix.makeScale(0, 0, 0) : matrix.compose(step.set(x, 1.25 + Math.sin(clock * 2 + i) * 0.16, z), turning.setFromEuler(new Euler(0.6, clock * 1.4 + i, 0.6)), one));
      });
      packets.instanceMatrix.needsUpdate = true; if (changed) events.packets(taken.filter(Boolean).length);
      const at = gateAt(truck.x, truck.z); if (at !== near) { near = at; events.near(at); }

      buildings.scenes.forEach((building, i) => {
        if (Math.hypot(building.group.position.x - truck.x, building.group.position.z - truck.z) > 190) return;
        // Each scene plays its story, rests at the end and starts again.
        building.update({ rise: 1, act: Math.min(1, ((clock + i * 7) % 34) / 28) });
      });
      bays.forEach(({ pulse }) => pulse(clock)); ripples.offset.set(clock * 0.012, clock * 0.007); party?.update(clock, dt, truck);

      ground += ((onRoad(truck.x, truck.z) ? 0 : KERB) - ground) * (1 - Math.exp(-14 * dt));
      rig.position.set(truck.x, ground, truck.z); rig.rotation.y = truck.heading;
      lean += (truck.steer * Math.min(1, Math.abs(speed) / 16) * 0.075 - lean) * (1 - Math.exp(-7 * dt)); dip += (Math.max(-0.05, Math.min(0.05, (before - speed) * 0.12)) - dip) * (1 - Math.exp(-8 * dt));
      paintwork.rotation.set(dip, 0, lean); paintwork.position.y = Math.sin(clock * 31) * 0.004;
      for (const { steering, rolling, front } of wheels) { if (front) steering.rotation.y = truck.steer; rolling.rotation.x += (speed / 0.43) * dt; }

      // Chase camera: it follows the direction of travel, stays out of walls and swings back after a look around.
      view.idle += dt; if (view.idle > 2.2 && Math.abs(speed) > 1.5) { const home = Math.exp(-2.2 * dt); view.turn *= home; view.lift *= home; }
      const wanted = truck.heading; view.heading += Math.atan2(Math.sin(wanted - view.heading), Math.cos(wanted - view.heading)) * (first ? 1 : 1 - Math.exp(-3.6 * dt));
      const direction = view.heading + view.turn; const sin = Math.sin(direction); const cos = Math.cos(direction);
      let far = 9.2 + Math.min(4, Math.abs(speed) * 0.1); for (let d = 3.4; d < far; d += 0.7) if (obstacles.blocked(truck.x - sin * d, truck.z - cos * d)) { far = Math.max(3, d - 0.8); break; }
      view.far += (far - view.far) * (1 - Math.exp(-(far < view.far ? 12 : 2.5) * dt)); if (first) view.far = far;
      const lift = 0.27 + view.lift; const height = 1.5 + Math.sin(lift) * view.far;
      eye.set(truck.x - sin * view.far * Math.cos(lift), ground + Math.max(0.7, height), truck.z - cos * view.far * Math.cos(lift));
      focus.set(truck.x + sin * 3.5, ground + 2, truck.z + cos * 3.5); camera.position.copy(eye); camera.lookAt(focus); first = false;
      // The shadow map moves in whole steps, or the edges of the shadows would shimmer.
      const [sx, sz] = [Math.round((truck.x + sin * 34) / 4) * 4, Math.round((truck.z + cos * 34) / 4) * 4]; sun.target.position.set(sx, 0, sz); sun.position.set(sx, 0, sz).addScaledVector(SUN, 170);
      if (composer) composer.render(dt); else renderer.render(scene, camera);

      // Fewer pixels, then no bloom, when the device cannot keep up.
      frames++; slowest += elapsed; if (frames === 90) {
        const mean = slowest / 90; frames = slowest = 0;
        if (mean > 0.027 && ratio > 0.75) { ratio = Math.max(0.75, ratio * 0.8); resize(); } else if (mean > 0.034 && bloom) bloom.enabled = false;
      }
    };
    resize();
    await renderer.compileAsync(scene, camera);
    if (cancelled()) { clear(); return null; }
    events.packets(taken.filter(Boolean).length);
    return { resize, frame, reset, truck: () => truck, packets: () => taken, look: (dx, dy) => { view.turn -= dx * 0.006; view.lift = Math.min(0.8, Math.max(-0.2, view.lift + dy * 0.004)); view.idle = 0; }, dispose: clear };
  } catch (error) { clear(); throw error; }
};
