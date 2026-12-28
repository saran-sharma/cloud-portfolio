import {
  Color, DirectionalLight, NeutralToneMapping, DoubleSide, BackSide, FrontSide, Group, HemisphereLight, Mesh, MeshLambertMaterial, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, Shape, Vector3, WebGLRenderer, type Object3D, type Texture,
} from "three";
import { FONT, Popup, box, colours as c, cutHoles, letterShapes, paper, polygon, print } from "./paper";
import type { RealCity } from "./realCity";
import { range, smooth, type BookState } from "./timeline";

const PAGE = { width: 4.4, depth: 6, top: 0.12 };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where the camera looks from in each scene. `span` is the width in world units that must fit beside the text. */
const views = {
  cover: { x: 2.3, y: 0, z: 0.1, span: 8.4, lift: 52, turn: -20 },
  name: { x: 0, y: 0.75, z: 0, span: 10.8, lift: 31, turn: 7 },
  metrics: { x: 0, y: 0.85, z: 0, span: 10.8, lift: 27, turn: 10 },
};

export type CityStyle = "paper" | "real";

export type BookScene = {
  /** Resolves once the chosen city can be drawn. The realistic one is downloaded the first time it is asked for. */
  setCity: (style: CityStyle) => Promise<void>;
  resize: () => void; draw: (state: BookState, pointer: { x: number; y: number }) => void;
  dispose: () => void;
};

const buildCover = (book: Group) => {
  const backBoard = box(PAGE.width + 0.2, 0.1, PAGE.depth + 0.3, c.blue);
  backBoard.position.set((PAGE.width + 0.2) / 2, -0.05, 0);
  book.add(backBoard);
  const right = box(PAGE.width, PAGE.top, PAGE.depth, c.cream);
  right.position.set(PAGE.width / 2, PAGE.top / 2, 0);
  book.add(right);

  // The cover carries half of the pages. Its hinge sits at page height, so both halves end up level.
  const cover = new Group();
  cover.position.y = PAGE.top;
  const pages = box(PAGE.width, PAGE.top, PAGE.depth, c.cream);
  pages.position.set(PAGE.width / 2, PAGE.top / 2, 0);
  const board = box(PAGE.width + 0.2, 0.1, PAGE.depth + 0.3, c.blue);
  board.position.set((PAGE.width + 0.2) / 2, PAGE.top + 0.05, 0);
  const title = new Mesh(new PlaneGeometry(PAGE.width + 0.2, PAGE.depth + 0.3), new MeshLambertMaterial({
    toneMapped: false,
    map: print(920, 1260, (g) => {
      g.fillStyle = c.cream;
      g.font = `800 176px ${FONT}`;
      g.fillText("Selected", 66, 218); g.fillText("work", 66, 380);
      g.font = `500 50px ${FONT}`;
      g.fillText("Data platforms, in pop-up", 72, 1180);
    }, c.blue),
  }));
  title.rotation.x = -Math.PI / 2;
  title.position.set((PAGE.width + 0.2) / 2, PAGE.top + 0.103, 0);
  title.receiveShadow = true;
  cover.add(pages, board, title);
  // Bronze, silver and gold steps glued on as thick card.
  [c.bronze, c.silver, c.gold].forEach((colour, i) => {
    const step = box(1.05, 0.09, 0.9 + i * 0.75, colour);
    step.position.set(0.95 + i * 1.15, PAGE.top + 0.15, 2.2 - (0.9 + i * 0.75) / 2);
    cover.add(step);
  });
  const block = box(0.42, 0.42, 0.42, c.red);
  block.position.set(3.25, PAGE.top + 0.31, -0.62);
  block.rotation.y = 0.4;
  cover.add(block);
  book.add(cover);
  return { cover, block };
};

const printed = (map: Texture, side: typeof FrontSide | typeof BackSide) => new MeshLambertMaterial({ map, side, toneMapped: false });

const buildTurningPage = (book: Group) => {
  const front = print(1100, 1500, (g) => {
    g.fillStyle = c.ink; g.font = `800 104px ${FONT}`;
    g.fillText("Data platform", 70, 1240); g.fillText("engineer", 70, 1350);
  });
  const back = print(1100, 1500, (g) => {
    g.fillStyle = c.ink; g.font = `800 128px ${FONT}`;
    g.fillText("Metrics", 110, 1280); g.fillText("Platform", 110, 1410);
  });
  back.repeat.x = -1; back.offset.x = 1;
  const geometry = new PlaneGeometry(PAGE.width, PAGE.depth, 28, 1);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(PAGE.width / 2, 0, 0);
  const flat = geometry.attributes.position.array.slice();
  const page = new Group();
  page.position.y = PAGE.top + 0.012;
  const sides = [new Mesh(geometry, printed(front, FrontSide)), new Mesh(geometry, printed(back, BackSide))];
  sides.forEach((side) => { side.receiveShadow = true; page.add(side); });
  sides[0].castShadow = true;
  book.add(page);

  const bend = (turn: number) => {
    const curl = Math.sin(turn * Math.PI);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const u = flat[i * 3] / PAGE.width;
      position.setX(i, flat[i * 3] * (1 - 0.1 * curl * u));
      position.setY(i, -0.95 * curl * u * u);
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    page.rotation.z = turn * Math.PI;
  };
  return { page, bend };
};

const circle = (radius: number, y: number) => { const s = new Shape(); s.absarc(0, y, radius, 0, Math.PI * 2, false); return s; };
const tree = (height: number) => polygon([[-height * 0.32, 0], [0, height], [height * 0.32, 0]]);

const buildName = (page: Group, book: Group) => {
  const height = 1.78;
  const left = new Group(); left.position.y = PAGE.top + 0.01; book.add(left);
  const right = new Group(); right.position.y = 0.01; page.add(right);
  const pieces: Popup[] = [];
  const add = (parent: Object3D, delay: number, x: number, z: number) => { const p = new Popup(parent, delay, 0.5, x, 0.004 * pieces.length, z); pieces.push(p); return p; };
  add(left, 0, -3.35, -0.9).add(circle(0.72, 1.75), c.yellow).add(polygon([[-0.04, 0], [-0.04, 1.1], [0.04, 1.1], [0.04, 0]]), c.ink);
  add(left, 0.06, -2.2, -1.2).add(tree(1.5), c.green);
  add(right, 0.1, 2.75, -1.35).add(tree(1.8), c.green);
  const word: [string, string, Group, number][] = [
    ["S", c.red, left, -3.72], ["A", c.blue, left, -1.98], ["R", c.ink, right, 0.02], ["A", c.red, right, 1.42], ["N", c.blue, right, 2.93],
  ];
  word.forEach(([letter, colour, parent, x], i) => add(parent, 0.14 + i * 0.09, x, 0.55 + (i % 2) * 0.16).add(letterShapes(letter, height), colour, 0.16));
  return { left, right, pieces };
};

const building = (width: number, height: number, roof: number, slope: boolean) => {
  const w = width / 2;
  const shape = polygon(slope ? [[-w, 0], [-w, height], [w - 0.22, height], [w, height - 0.22], [w, 0]] : [[-w, 0], [-w, height], [0, height + roof], [w, height], [w, 0]]);
  const windows: [number, number, number, number][] = [];
  for (let y = 0.95; y < height - 0.32; y += 0.36) for (const x of [-0.21, 0.07]) windows.push([x, y, 0.14, 0.19]);
  return cutHoles(shape, windows);
};

const hill = (from: number, to: number, peak: number, waves: number) => {
  const points: [number, number][] = [[from, 0]];
  for (let i = 0; i <= 36; i++) { const x = mix(from, to, i / 36); points.push([x, peak * (0.62 + 0.22 * Math.sin(x * waves) + 0.12 * Math.sin(x * waves * 2.3 + 1))]); }
  points.push([to, 0]);
  return polygon(points);
};

const arch = (width: number, height: number, opening: number, spring: number) => {
  const w = width / 2; const o = opening / 2;
  const shape = new Shape();
  shape.moveTo(-w, 0); shape.lineTo(-w, height); shape.lineTo(w, height); shape.lineTo(w, 0); shape.lineTo(o, 0); shape.lineTo(o, spring);
  shape.absarc(0, spring, o, 0, Math.PI, false);
  shape.lineTo(-o, 0); shape.closePath();
  return shape;
};

const DECK = { height: 0.92, z: 0.62 };
const GATES = [{ x: -2.95, label: "Bronze", colour: c.bronze }, { x: -0.85, label: "Silver", colour: c.silver }, { x: 2.15, label: "Gold", colour: c.gold }];
const TRAY = { x: 0.78, z: 2.05 };

const buildMetrics = (book: Group) => {
  const left = new Group(); left.position.y = PAGE.top + 0.02;
  const right = new Group(); right.position.y = PAGE.top + 0.005;
  book.add(left, right);
  const surface = new Mesh(new PlaneGeometry(PAGE.width, PAGE.depth), printed(print(1100, 1500, (g) => {
    g.fillStyle = c.ink; g.font = `800 200px ${FONT}`; g.fillText("3,499", 420, 1240);
    g.font = `500 74px ${FONT}`; g.fillText("pairs reconciled", 428, 1345);
  }), FrontSide));
  surface.rotation.x = -Math.PI / 2; surface.position.x = PAGE.width / 2; surface.receiveShadow = true;
  right.add(surface);

  const pieces: Popup[] = [];
  const add = (x: number, z: number, delay: number, length = 0.34) => { const p = new Popup(x < 0 ? left : right, delay, length, x, 0.004 + 0.003 * pieces.length, z); pieces.push(p); return p; };
  add(-0.01, -1.55, 0).add(hill(-4.1, 0, 2.5, 1.5), c.sky);
  add(0.01, -1.55, 0).add(hill(0, 4.1, 2.5, 1.5), c.sky);
  add(-0.02, -1.1, 0.05).add(hill(-3.9, 0, 1.55, 2.1), c.green);
  add(0.02, -1.1, 0.05).add(hill(0, 3.9, 1.55, 2.1), c.green);
  add(2.75, -1.75, 0.1).add(circle(0.55, 3.15), c.yellow).add(polygon([[-0.025, 0], [-0.025, 2.7], [0.025, 2.7], [0.025, 0]]), c.ink);
  const city: [number, number, number, string, boolean, number][] = [
    [-3.45, 0.78, 1.55, c.cream, true, -0.5], [-2.6, 0.78, 2.3, c.blue, true, -0.62], [-1.72, 0.76, 1.85, c.yellow, false, -0.46], [-0.68, 0.92, 3.0, c.red, false, -0.58],
    [0.55, 0.84, 2.1, c.cream, true, -0.48], [1.45, 0.82, 2.75, c.blue, true, -0.6], [2.4, 0.86, 1.7, c.yellow, false, -0.46], [3.35, 0.82, 2.15, c.red, false, -0.58],
  ];
  city.forEach(([x, width, height, colour, slope, z], i) => add(x, z, 0.14 + i * 0.035).add(building(width, height, 0.26, slope), colour));
  // Viaduct: arches fold with their own stretch of deck.
  [-3.23, -1.08, 1.08, 3.23].forEach((x, i) => {
    const p = add(x, DECK.z, 0.4 + i * 0.04, 0.3).add(arch(2.14, DECK.height - 0.06, 1.5, 0.05), c.cream, 0.06, 0.2).add(arch(2.14, DECK.height - 0.06, 1.5, 0.05), c.cream, 0.06, -0.26);
    const deck = box(2.15, 0.06, 0.66, c.ink); deck.position.y = DECK.height - 0.03; p.pivot.add(deck);
  });
  GATES.forEach(({ x, label, colour }, i) => {
    const p = add(x, DECK.z - 0.05, 0.6 + i * 0.05, 0.3).add(arch(1.0, 1.98, 0.62, 1.32), colour, 0.07);
    const sign = new Mesh(new PlaneGeometry(0.94, 0.27), printed(print(376, 108, (g) => {
      g.fillStyle = colour === c.bronze ? c.cream : c.ink; g.font = `800 82px ${FONT}`; g.textAlign = "center"; g.fillText(label, 188, 82);
    }, colour), FrontSide));
    sign.position.set(0, 1.82, 0.075); p.pivot.add(sign);
  });
  ([[-4.0, 1.3, 0.8], [-0.55, 1.75, 0.6], [4.0, 1.3, 0.75]] as const).forEach(([x, z, h], i) => add(x, z, 0.66 + i * 0.05, 0.28).add(tree(h), c.green));

  // Rejected blocks end up in a tray at the front.
  const tray = new Group(); tray.position.set(TRAY.x, 0, TRAY.z);
  const walls: [number, number, number, number, number][] = [[0.9, 0.05, 0, -0.36, 0], [0.9, 0.05, 0, 0.36, 0], [0.05, 0.72, -0.43, 0, 0], [0.05, 0.72, 0.43, 0, 0]];
  walls.forEach(([w, d, x, z]) => { const wall = box(w, 0.3, d, c.red); wall.position.set(x, 0.15, z); tray.add(wall); });
  const label = new Mesh(new PlaneGeometry(0.86, 0.22), printed(print(430, 110, (g) => { g.fillStyle = c.cream; g.font = `800 70px ${FONT}`; g.textAlign = "center"; g.fillText("Quarantine", 215, 78); }, c.red), FrontSide));
  label.position.set(0, 0.15, 0.387); tray.add(label);
  right.add(tray);

  const stages = [paper("#d9cdb6"), paper(c.bronze), paper("#dfe5ee"), paper(c.gold)];
  const blocks = Array.from({ length: 6 }, (_, i) => { const mesh = box(0.32, 0.32, 0.32, c.cream); book.add(mesh); return { mesh, rejected: i === 2, tilt: ((i * 37) % 11) / 11 - 0.5 }; });

  const update = (city01: number, travel: number) => {
    pieces.forEach((piece) => piece.update(city01));
    const trayScale = smooth(range(city01, 0.75, 1));
    tray.scale.y = Math.max(0.001, trayScale); tray.visible = trayScale > 0;
    const base = PAGE.top + DECK.height + 0.18;
    blocks.forEach(({ mesh, rejected, tilt }, i) => {
      const free = -4.05 - i * 0.95 + travel * 13.2;
      const x = Math.min(free, 4.0 - (i > 2 ? i - 1 : i) * 0.4);
      const passed = GATES.filter((gate) => x > gate.x).length;
      mesh.visible = city01 >= 0.98 && free > -4.2;
      mesh.scale.setScalar(range(free, -4.2, -3.8) || 0.001);
      mesh.material = rejected ? paper(c.red) : stages[passed];
      const untidy = passed < 2 ? 1 : 0;
      mesh.rotation.set(0, tilt * 1.4 * untidy, 0);
      mesh.position.set(x, base, DECK.z + tilt * 0.22 * untidy);
      if (rejected && free > -0.6) {
        const hop = range(free, -0.6, 1.5);
        mesh.position.set(mix(-0.6, TRAY.x, hop), mix(base, PAGE.top + 0.2, hop * hop) + Math.sin(hop * Math.PI) * 0.55, mix(DECK.z, TRAY.z, hop));
        mesh.rotation.set(hop * Math.PI, 0, hop * 0.3);
      }
    });
  };
  const hide = () => { pieces.forEach((piece) => { piece.pivot.visible = false; }); tray.visible = false; blocks.forEach(({ mesh }) => { mesh.visible = false; }); };
  return { left, right, update, hide };
};

export const createBookScene = (canvas: HTMLCanvasElement): BookScene => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(new Color(0), 0);
  // Only the realistic city is tone mapped; the paper materials opt out so their colours stay exact.
  renderer.toneMapping = NeutralToneMapping;
  renderer.localClippingEnabled = true;
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 1, 120);

  scene.add(new HemisphereLight("#fff7ea", "#c98f74", 1.75));
  const sun = new DirectionalLight("#fff1dc", 2.35);
  sun.position.set(-5.5, 8.5, 8.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 30 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
  scene.add(sun);
  const desk = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ color: "#3a1c10", opacity: 0.3, side: DoubleSide, toneMapped: false }));
  desk.rotation.x = -Math.PI / 2; desk.position.y = -0.1; desk.receiveShadow = true;
  scene.add(desk);

  const book = new Group();
  scene.add(book);
  const { cover, block } = buildCover(book);
  const { page, bend } = buildTurningPage(book);
  const name = buildName(page, book);
  const metrics = buildMetrics(book);

  let city: CityStyle = "paper";
  let real: RealCity | undefined;
  let loading: Promise<void> | undefined;
  let disposed = false;
  const setCity = async (style: CityStyle) => {
    city = style;
    if (style === "paper" || real) return;
    loading ??= import("./realCity")
      .then(({ loadRealCity }) => loadRealCity(renderer, PAGE.top + 0.008))
      .then((loaded) => { if (disposed) loaded.dispose(); else { real = loaded; scene.add(loaded.group); } })
      .catch((error) => { loading = undefined; city = "paper"; throw error; });
    await loading;
  };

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
    const open = smooth(range(state.cover, 0.15, 1));
    const at = (key: keyof typeof views.cover) => mix(mix(views.cover[key], views.name[key], open), views.metrics[key], state.turn);
    // Share of the screen width the book may use, and how far its centre sits from the middle of the screen.
    const share = wide ? mix(0.62, 0.68, open) : mix(0.98, 1.02, open);
    const shiftX = wide ? 0.15 : 0;
    const shiftY = wide ? mix(-0.1, 0.02, open) : mix(-0.02, 0.17, open);
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const byWidth = at("span") / (2 * half * camera.aspect * share);
    const byHeight = (wide ? 7.2 : 12.5) / (2 * half * 0.86);
    const distance = Math.max(byWidth, byHeight);
    const lift = ((at("lift") + pointer.y * 2.5) * Math.PI) / 180;
    const turn = ((at("turn") + pointer.x * 5) * Math.PI) / 180;
    target.set(at("x"), at("y"), at("z"));
    camera.position.set(target.x + Math.sin(turn) * Math.cos(lift) * distance, target.y + Math.sin(lift) * distance, target.z + Math.cos(turn) * Math.cos(lift) * distance);
    camera.lookAt(target);
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w && h) camera.setViewOffset(w, h, -shiftX * w, shiftY * h, w, h);
  };

  const draw = (state: BookState, pointer: { x: number; y: number }) => {
    cover.rotation.z = state.cover * Math.PI;
    block.visible = state.cover < 0.5;
    bend(state.turn);
    page.visible = state.cover > 0.02;
    name.pieces.forEach((piece) => piece.update(state.name));
    name.left.visible = state.cover > 0.9 && state.turn < 0.98;
    name.right.visible = state.cover > 0.9 && state.turn < 0.5;
    metrics.right.visible = state.turn > 0.01;
    metrics.left.visible = state.turn > 0.8;
    metrics.left.rotation.z = (state.turn - 1) * Math.PI;
    if (city === "real" && real) {
      metrics.hide();
      real.group.visible = state.turn >= 0.99;
      real.update(state.city, state.travel);
    } else {
      if (real) real.group.visible = false;
      metrics.update(state.city, state.travel);
    }
    place(state, pointer);
    renderer.render(scene, camera);
  };

  const dispose = () => {
    disposed = true;
    real?.dispose();
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      (object.material as MeshLambertMaterial).map?.dispose();
    });
    renderer.dispose();
  };
  resize();
  return { setCity, resize, draw, dispose };
};
