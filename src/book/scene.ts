import {
  BackSide, BoxGeometry, CanvasTexture, Color, DirectionalLight, Fog, FrontSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, SRGBColorSpace, TextureLoader, Vector3,
  WebGLRenderer, type Texture,
} from "three";
import { buildAccessScene } from "./accessScene";
import { COVER_FACE, HINGE, PAGE, buildBlock, buildCase, buildHeadbands, buildRibbon, buildSheet } from "./binding";
import { loadBuildings, type Buildings } from "./buildings";
import { buildCableScene } from "./cableScene";
import { buildGymScene } from "./gymScene";
import { buildHealthScene } from "./healthScene";
import { buildIncidentScene } from "./incidentScene";
import { buildLakeScene } from "./lakeScene";
import { buildMetricsScene } from "./metricsScene";
import { buildPortScene } from "./portScene";
import { buildStorageScene } from "./storageScene";
import { COVER, SPREADS, bandPrint, blankPage, chapterPage, contentsPage, coverPrint, edgePrint, factPage, spinePrint, titlePage } from "./print";
import { mix, range, smooth, type BookState } from "./timeline";

/** Where the camera looks from. `span` is the width in world units that must fit beside the text. */
const views = {
  cover: { x: 2.1, y: 0.3, z: 0.1, span: 8.2, lift: 50, turn: -24 },
  title: { x: 0, y: 0.35, z: 0.15, span: 10.6, lift: 47, turn: 5 },
  spread: { x: 0, y: 1, z: 0.1, span: 10.8, lift: 33, turn: 8 },
};
/** The buildings stand towards the back of the pages, which leaves room for the text in front of them. */
const BUILDINGS_BACK = -0.4;
const PAGE_GAP = 0.004;
/** Blank sheets that fall over just behind the cover. */
const LOOSE = 2;

export type BookScene = {
  /** Resolves once the buildings have been downloaded and can be drawn. */
  ready: Promise<void>;
  resize: () => void; draw: (state: BookState, pointer: { x: number; y: number }) => void;
  dispose: () => void;
};

const urls = {
  desk: new URL("../assets/book/desk.webp", import.meta.url).href,
  cloth: new URL("../assets/book/cloth.webp", import.meta.url).href,
  weave: new URL("../assets/book/cloth-normal.webp", import.meta.url).href,
};
export type BookTextures = Record<keyof typeof urls, Texture>;
export const loadTextures = async (): Promise<BookTextures> => {
  const loader = new TextureLoader();
  const load = async (url: string, colour: boolean) => {
    const texture = await loader.loadAsync(url);
    texture.wrapS = texture.wrapT = RepeatWrapping; texture.anisotropy = 8;
    if (colour) texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  const [desk, cloth, weave] = await Promise.all([load(urls.desk, true), load(urls.cloth, true), load(urls.weave, false)]);
  return { desk, cloth, weave };
};

/** A dim room with a warm lamp and a window: what the gold, the cloth and the polished desk reflect. */
const buildRoom = (renderer: WebGLRenderer) => {
  const room = new Scene(); const box = new BoxGeometry();
  const add = (colour: string, strength: number, size: [number, number, number], position: [number, number, number], side?: typeof BackSide) => {
    const mesh = new Mesh(box, new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(strength), side: side ?? FrontSide }));
    mesh.scale.set(...size); mesh.position.set(...position); room.add(mesh);
  };
  add("#6a5c52", 0.6, [20, 14, 20], [0, 4, 0], BackSide);
  add("#ffd9a0", 9, [5, 0.2, 4], [-5, 9, -4]); add("#dfe9ff", 4, [0.2, 6, 7], [9, 5, 0]); add("#ffe6c4", 5, [7, 3, 0.2], [0, 7, -9]);
  const generator = new PMREMGenerator(renderer); const target = generator.fromScene(room, 0.03);
  generator.dispose(); box.dispose();
  return target;
};

/** Darkens the desk away from the lamp and under the book. */
const buildShade = () => {
  const element = document.createElement("canvas"); element.width = element.height = 512;
  const g = element.getContext("2d");
  if (g) {
    const shade = g.createRadialGradient(125, 125, 14, 128, 128, 50);
    shade.addColorStop(0, "rgba(14,7,4,0)"); shade.addColorStop(0.5, "rgba(14,7,4,.5)"); shade.addColorStop(1, "rgba(14,7,4,.95)");
    g.scale(2, 2); g.fillStyle = shade; g.fillRect(0, 0, 256, 256);
  }
  const map = new CanvasTexture(element); map.colorSpace = SRGBColorSpace;
  const mesh = new Mesh(new PlaneGeometry(90, 90), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.002;
  return mesh;
};

export const createBookScene = (canvas: HTMLCanvasElement, textures: BookTextures): BookScene => {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.localClippingEnabled = true;
  const scene = new Scene();
  scene.background = new Color("#120a06");
  scene.fog = new Fog("#120a06", 30, 62);
  const room = buildRoom(renderer);
  scene.environment = room.texture;
  const camera = new PerspectiveCamera(26, 1, 1, 120);

  scene.add(new HemisphereLight("#fffaf2", "#6d5f56", 0.8));
  const sun = new DirectionalLight("#fff4e6", 2.45);
  sun.position.set(-6.5, 9, 6.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 30 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
  scene.add(sun);

  textures.desk.repeat.set(8, 8);
  const desk = new Mesh(new PlaneGeometry(90, 90), new MeshStandardMaterial({ color: "#b9a79c", map: textures.desk, roughness: 0.46, envMapIntensity: 0.45 }));
  desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true;
  const shade = buildShade();
  scene.add(desk, shade);

  const gold = (alpha: Texture) => new MeshStandardMaterial({ color: "#ecbf6c", metalness: 1, emissive: "#7a4d12", emissiveIntensity: 0.55, roughness: 0.36, map: alpha, transparent: true, alphaTest: 0.02, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 1.9 });
  const edge = edgePrint();
  const binding = buildCase({ map: textures.cloth, normalMap: textures.weave }, spinePrint(), gold);
  const spreads = SPREADS.map((_, i) => ({ left: chapterPage(i), right: factPage(i) }));
  const right = buildBlock(spreads[spreads.length - 1].right, edge);
  const left = buildBlock(blankPage("left"), edge);
  // The upper half of the pages and the gold print turn with the cover, around the hinge.
  const cover = new Group(); cover.position.y = HINGE;
  const print = new Mesh(new PlaneGeometry(COVER.width, COVER.depth), gold(coverPrint()));
  print.rotation.x = -Math.PI / 2; print.position.set(PAGE.width + 0.15 - COVER.width / 2, COVER_FACE, 0); print.receiveShadow = true;
  cover.add(left.group, print);
  const bands = buildHeadbands(new MeshStandardMaterial({ map: bandPrint(), roughness: 0.7 }));
  const sheets = [
    ...Array.from({ length: LOOSE }, (_, i) => buildSheet(blankPage("right"), i === LOOSE - 1 ? contentsPage() : blankPage("left"))),
    ...spreads.map(({ left }, i) => buildSheet(i ? spreads[i - 1].right : titlePage(), left)),
  ];
  scene.add(binding.group, right.group, cover, bands, buildRibbon(), ...sheets.map(({ group }) => group));

  let buildings: Buildings | undefined;
  let disposed = false;
  const ready = loadBuildings(renderer, HINGE + PAGE_GAP * (sheets.length + 0.5), [
    buildMetricsScene, buildPortScene, buildAccessScene, buildHealthScene, buildIncidentScene, buildStorageScene, buildLakeScene, buildCableScene, buildGymScene,
  ]).then((loaded) => {
    if (disposed) { loaded.dispose(); return; }
    buildings = loaded; loaded.group.position.z = BUILDINGS_BACK; scene.add(loaded.group);
  });

  let wide = true;
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    wide = width / height > 1.05;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, wide ? 2 : 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
  };

  const target = new Vector3();
  const place = (state: BookState, pointer: { x: number; y: number }) => {
    const open = smooth(range(state.cover, 0.1, 1));
    const at = (key: keyof typeof views.cover) => mix(mix(views.cover[key], views.title[key], open), views.spread[key], state.turns[0]);
    // Share of the screen width the book may use, and how far its centre sits from the middle of the screen.
    const share = wide ? mix(0.56, 0.68, open) : mix(0.96, 1.02, open);
    const shiftX = wide ? mix(0.2, 0.15, open) : 0;
    const shiftY = wide ? mix(-0.01, 0.02, open) : mix(0.03, 0.17, open);
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const byWidth = at("span") / (2 * half * camera.aspect * share);
    const byHeight = (wide ? 7.4 : 12.5) / (2 * half * 0.86);
    const distance = Math.max(byWidth, byHeight);
    const lift = ((at("lift") + pointer.y * 2.5) * Math.PI) / 180;
    const turn = ((at("turn") + pointer.x * 5) * Math.PI) / 180;
    target.set(at("x"), at("y"), at("z"));
    camera.position.set(target.x + Math.sin(turn) * Math.cos(lift) * distance, target.y + Math.sin(lift) * distance, target.z + Math.cos(turn) * Math.cos(lift) * distance);
    camera.lookAt(target);
    shade.position.x = target.x;
    // The fog starts behind the book however far away the camera has to stand.
    if (scene.fog instanceof Fog) { scene.fog.near = distance + 6; scene.fog.far = distance + 34; }
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w && h) camera.setViewOffset(w, h, -shiftX * w, shiftY * h, w, h);
  };

  let shaped = -1;
  const turned: number[] = [];
  const draw = (state: BookState, pointer: { x: number; y: number }) => {
    const { cover: open } = state;
    const moved = open !== shaped; shaped = open;
    if (moved) {
      cover.rotation.z = open * Math.PI;
      binding.shape(open); right.shape(open, 1, HINGE); left.shape(open, -1, 0);
      print.visible = open < 0.6; bands.visible = open < 0.25;
    }
    const turns = [...Array.from({ length: LOOSE }, (_, i) => range(open, 0.12 + 0.1 * i, 1)), ...state.turns];
    sheets.forEach(({ group, shape }, i) => {
      group.visible = open > 0.03;
      if (!moved && turned[i] === turns[i]) return;
      turned[i] = turns[i];
      // The first sheet is on top of the right-hand pile and at the bottom of the left-hand one.
      shape(turns[i], open, PAGE_GAP * mix(sheets.length - i, i + 1, turns[i]));
    });
    buildings?.scenes.forEach((building, i) => {
      building.group.visible = state.scenes[i].rise > 0;
      if (building.group.visible) building.update(state.scenes[i]);
    });
    place(state, pointer);
    renderer.render(scene, camera);
  };

  const dispose = () => {
    disposed = true;
    buildings?.dispose();
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      const material = object.material as MeshStandardMaterial;
      material.map?.dispose(); material.normalMap?.dispose(); material.dispose();
    });
    room.dispose();
    renderer.dispose();
  };
  resize();
  return { ready, resize, draw, dispose };
};
