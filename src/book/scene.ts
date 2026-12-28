import {
  Color, DirectionalLight, NeutralToneMapping, DoubleSide, BackSide, FrontSide, Group, HemisphereLight, Mesh, MeshLambertMaterial, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, Shape, Vector3, WebGLRenderer, type Object3D, type Texture,
} from "three";
import { FONT, Popup, box, colours as c, letterShapes, paper, polygon, print } from "./paper";
import { buildAccessScene } from "./accessScene";
import { loadBuildings, type Buildings } from "./buildings";
import { buildMetricsScene } from "./metricsScene";
import { buildPortScene } from "./portScene";
import { mix, range, smooth, type BookState } from "./timeline";

const PAGE = { width: 4.4, depth: 6, top: 0.12 };

/** Where the camera looks from in each scene. `span` is the width in world units that must fit beside the text. */
const views = {
  cover: { x: 2.3, y: 0, z: 0.1, span: 8.4, lift: 52, turn: -20 },
  name: { x: 0, y: 0.75, z: 0, span: 10.8, lift: 31, turn: 7 },
  spread: { x: 0, y: 0.85, z: 0, span: 10.8, lift: 27, turn: 10 },
};

export type BookScene = {
  /** Resolves once the buildings have been downloaded and can be drawn. */
  ready: Promise<void>;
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

/** Shrinks the type until the text fits the page. */
const line = (g: CanvasRenderingContext2D, text: string, weight: number, size: number, x: number, y: number, room: number) => {
  g.fillStyle = c.ink; g.font = `${weight} ${size}px ${FONT}`;
  const width = g.measureText(text).width;
  if (width > room) g.font = `${weight} ${Math.floor((size * room) / width)}px ${FONT}`;
  g.fillText(text, x, y);
};
const leftPage = (title: [string, string]) => print(1100, 1500, (g) => {
  g.fillStyle = c.ink; g.font = `800 128px ${FONT}`;
  const widest = Math.max(...title.map((text) => g.measureText(text).width));
  if (widest > 880) g.font = `800 ${Math.floor((128 * 880) / widest)}px ${FONT}`;
  title.forEach((text, i) => g.fillText(text, 110, 1280 + i * 130));
});
const rightPage = ([figure, caption]: [string, string]) => print(1100, 1500, (g) => { line(g, figure, 800, 200, 420, 1240, 630); line(g, caption, 500, 74, 428, 1345, 620); });

/** The title on the left page and the fact on the right page of each case study, in the order of SCENES. */
const SPREADS: { title: [string, string]; fact: [string, string] }[] = [
  { title: ["Metrics", "Platform"], fact: ["3,499", "pairs reconciled"] },
  { title: ["Onboarding", "& Backfills"], fact: ["Billions", "of rows backfilled"] },
  { title: ["PIM & Access", "Review"], fact: ["ISO 27001", "audit evidence automated"] },
];

const PAGE_GAP = 0.004;
/** One sheet of the book: a front that is read on the right and a back that is read on the left once turned. */
const buildSheet = (book: Group, index: number, front: Texture, back: Texture) => {
  back.repeat.x = -1; back.offset.x = 1;
  const geometry = new PlaneGeometry(PAGE.width, PAGE.depth, 28, 1);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(PAGE.width / 2, 0, 0);
  const flat = geometry.attributes.position.array.slice();
  const page = new Group();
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
    // The first sheet is on top of the right-hand pile and at the bottom of the left-hand one.
    page.position.y = PAGE.top + 0.004 + PAGE_GAP * mix(SPREADS.length - index, index + 1, turn);
  };
  bend(0);
  return { page, bend };
};

const buildSheets = (book: Group) => {
  const opening = print(1100, 1500, (g) => { line(g, "Data platform", 800, 104, 70, 1240, 960); line(g, "engineer", 800, 104, 70, 1350, 960); });
  const last = new Mesh(new PlaneGeometry(PAGE.width, PAGE.depth), printed(rightPage(SPREADS[SPREADS.length - 1].fact), FrontSide));
  last.rotation.x = -Math.PI / 2; last.position.set(PAGE.width / 2, PAGE.top + 0.004, 0); last.receiveShadow = true;
  book.add(last);
  return SPREADS.map(({ title }, i) => buildSheet(book, i, i ? rightPage(SPREADS[i - 1].fact) : opening, leftPage(title)));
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

export const createBookScene = (canvas: HTMLCanvasElement): BookScene => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(new Color(0), 0);
  // Only the buildings are tone mapped; the paper materials opt out so their colours stay exact.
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
  const sheets = buildSheets(book);
  const name = buildName(sheets[0].page, book);

  let buildings: Buildings | undefined;
  let disposed = false;
  const surface = PAGE.top + 0.004 + PAGE_GAP * (SPREADS.length + 0.5);
  const ready = loadBuildings(renderer, surface, [buildMetricsScene, buildPortScene, buildAccessScene]).then((loaded) => {
    if (disposed) { loaded.dispose(); return; }
    buildings = loaded; scene.add(loaded.group);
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
    const open = smooth(range(state.cover, 0.15, 1));
    const at = (key: keyof typeof views.cover) => mix(mix(views.cover[key], views.name[key], open), views.spread[key], state.turns[0]);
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
    sheets.forEach(({ page, bend }, i) => { bend(state.turns[i]); page.visible = state.cover > 0.02; });
    name.pieces.forEach((piece) => piece.update(state.name));
    name.left.visible = state.cover > 0.9 && state.turns[0] < 0.98;
    name.right.visible = state.cover > 0.9 && state.turns[0] < 0.5;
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
      (object.material as MeshLambertMaterial).map?.dispose();
    });
    renderer.dispose();
  };
  resize();
  return { ready, resize, draw, dispose };
};
