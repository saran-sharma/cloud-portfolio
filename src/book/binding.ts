import { BackSide, BufferAttribute, BufferGeometry, DoubleSide, FrontSide, Group, Mesh, MeshStandardMaterial, type Material, type Side, type Texture } from "three";
import { mix, range, smooth } from "./timeline";

/** The hardcover itself: a cloth case with a flexing spine, two blocks of pages, and sheets that bend as they turn. */
export const PAGE = { width: 4.4, depth: 6.6 };
const BLOCK = 0.4;
const BOARD = 0.09;
const HALF = PAGE.depth / 2;
const CASE = { width: PAGE.width + 0.15, half: HALF + 0.13 };
/** Height of the hinge above the desk, which is also the height of the open pages. */
export const HINGE = BOARD + BLOCK;

type Place = (i: number, j: number) => [number, number, number];
/** A grid of points that can be reshaped on every frame. */
const surface = (cols: number, rows: number, material: Material, uv: (i: number, j: number) => [number, number]) => {
  const geometry = new BufferGeometry();
  const count = (cols + 1) * (rows + 1);
  const position = new BufferAttribute(new Float32Array(count * 3), 3);
  const uvs = new Float32Array(count * 2); const index: number[] = [];
  const at = (i: number, j: number) => i * (rows + 1) + j;
  for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
    uvs.set(uv(i, j), at(i, j) * 2);
    if (i < cols && j < rows) index.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1));
  }
  geometry.setAttribute("position", position); geometry.setAttribute("uv", new BufferAttribute(uvs, 2)); geometry.setIndex(index);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = true;
  const shape = (place: Place) => {
    for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) position.setXYZ(at(i, j), ...place(i, j));
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  return { mesh, shape };
};

/* Pages */

const COLUMNS = 40;
/** Distance from the spine of each column of points, closer together where the paper curves. */
const across = Array.from({ length: COLUMNS + 1 }, (_, i) => PAGE.width * (i / COLUMNS) ** 1.7);
/** How far the top page dips towards the spine. `gutter` is 0 for a closed book and 1 for an open one. */
export const dip = (x: number, gutter: number) => gutter * BLOCK * 0.82 * Math.exp(-x / 0.19);

export const paperMaterial = (map: Texture, side: Side = DoubleSide) => new MeshStandardMaterial({ map, side, color: "#e4e6ea", roughness: 0.94, envMapIntensity: 0.35 });

const EDGE_ROWS = 6;
/** Half of the pages. Points are measured from the hinge: `down` runs from the open page to the cover board. */
export const buildBlock = (top: Texture, edge: Texture) => {
  const group = new Group();
  const edges = new MeshStandardMaterial({ map: edge, side: DoubleSide, roughness: 1, envMapIntensity: 0.3 });
  const page = surface(COLUMNS, 1, paperMaterial(top), (i, j) => [across[i] / PAGE.width, 1 - j]);
  const ends = [1, -1].map((side) => ({ side, ...surface(COLUMNS, EDGE_ROWS, edges, (i, j) => [across[i] / 3, j / EDGE_ROWS]) }));
  const fore = surface(EDGE_ROWS, 1, edges, (i, j) => [j * 2.2, i / EDGE_ROWS]);
  group.add(page.mesh, fore.mesh, ...ends.map(({ mesh }) => mesh));
  /** `up` is 1 for the block on the desk and -1 for the one glued to the cover. */
  const shape = (open: number, up: 1 | -1, base: number) => {
    const gutter = smooth(range(open, 0.25, 1));
    const point = (i: number, level: number): [number, number] => {
      const x = across[i]; const u = x / PAGE.width;
      const down = BLOCK - level * (BLOCK - dip(x, gutter));
      // Closed, the spine is rounded and the front edge hollow. Open, the lower pages reach further out.
      const spine = -0.17 * Math.sin((level * Math.PI) / 2) * (1 - gutter) * (1 - u) ** 6;
      const front = mix(-0.05 * Math.sin((level * Math.PI) / 2), 0.1 * (1 - level), gutter) * u ** 6;
      return [x + spine + front, base - up * down];
    };
    page.shape((i, j) => [...point(i, 1), j ? HALF : -HALF]);
    ends.forEach((end) => end.shape((i, j) => [...point(i, j / EDGE_ROWS), end.side * HALF]));
    fore.shape((i, j) => [...point(COLUMNS, i / EDGE_ROWS), j ? HALF : -HALF]);
  };
  return { group, shape };
};

/** Direction of the paper at each column while a sheet turns: the outer edge is lifted first and settles last. */
export const leafAngle = (rest: number, turn: number, u: number) => {
  const t = Math.min(1, Math.max(0, turn + 0.28 * u * Math.sin(turn * Math.PI) * Math.cos(turn * Math.PI)));
  return mix(rest, Math.PI - rest, t);
};

/** One sheet: a front that is read on the right, and a back that is read on the left once it has been turned. */
export const buildSheet = (front: Texture, back: Texture) => {
  back.repeat.x = -1; back.offset.x = 1;
  const group = new Group();
  const uv = (i: number, j: number): [number, number] => [across[i] / PAGE.width, 1 - j];
  const sides = [surface(COLUMNS, 1, paperMaterial(front, FrontSide), uv), surface(COLUMNS, 1, paperMaterial(back, BackSide), uv)];
  sides[1].mesh.castShadow = false;
  group.add(...sides.map(({ mesh }) => mesh));
  /** `lift` is how high the sheet lies in its pile. */
  const shape = (turn: number, open: number, lift: number) => {
    const gutter = smooth(range(open, 0.25, 1));
    const points: [number, number][] = [[0, HINGE + lift - dip(0, gutter)]];
    for (let i = 1; i <= COLUMNS; i++) {
      const dx = across[i] - across[i - 1]; const dy = dip(across[i - 1], gutter) - dip(across[i], gutter);
      const length = Math.hypot(dx, dy); const angle = leafAngle(Math.atan2(dy, dx), turn, across[i] / PAGE.width);
      points.push([points[i - 1][0] + Math.cos(angle) * length, points[i - 1][1] + Math.sin(angle) * length]);
    }
    sides.forEach((side) => side.shape((i, j) => [...points[i], j ? HALF : -HALF]));
  };
  return { group, shape };
};

/* Case */

type Profile = { x: number; y: number; thick: number }[];
const BOARD_STEPS = [0.012, 0.04, 0.42, 0.34, 0.27, 0.2, 0.12, 0];
const SPINE_STEPS = 18;
/** Centre line of the cloth case, from the front edge of the back board, around the spine, to that of the front board. */
export const caseProfile = (open: number): Profile => {
  const turn = open * Math.PI; const inner = mix(-0.02, BLOCK * 0.85, open);
  const groove = 0.075 * (1 - smooth(range(open, 0, 0.35)));
  // Two short steps round off the edge of the board; the rest shape the groove beside the spine.
  const board = [{ x: CASE.width, y: 0, thick: 0 }, ...BOARD_STEPS.map((step, i) => {
    if (i < 2) return { x: CASE.width - step, y: 0, thick: i ? 1 : 0.7 };
    return { x: mix(step - 0.02, Math.max(step, inner + step * 0.2), open), y: i === 4 || i === 5 ? groove : 0, thick: 1 };
  })];
  const away = BLOCK + BOARD / 2;
  const back = board.map(({ x, y, thick }) => ({ x, y: HINGE - away + y, thick }));
  const front = board.map(({ x, y, thick }) => {
    const up = away - y;
    return { x: x * Math.cos(turn) - up * Math.sin(turn), y: HINGE + x * Math.sin(turn) + up * Math.cos(turn), thick };
  }).reverse();
  const a = back[back.length - 1]; const b = front[0]; const bulge = 0.24 * (1 - open);
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const spine = Array.from({ length: SPINE_STEPS - 1 }, (_, i) => {
    const angle = (Math.PI * (i + 1)) / SPINE_STEPS; const s = (1 - Math.cos(angle)) / 2; const out = bulge * Math.sin(angle);
    return { x: mix(a.x, b.x, s) - ((b.y - a.y) / length) * out, y: mix(a.y, b.y, s) + ((b.x - a.x) / length) * out, thick: 1 };
  });
  return [...back, ...spine, ...front];
};

/** Rounded outline of the board's thickness, once around: [position along the spine, distance from the centre line]. */
const RING: [number, number][] = (() => {
  const corner = [[0, 1], [0.022, 0.9], [0.04, 0.55], [0.045, 0]] as const; const half = CASE.half - 0.045;
  const right = [...corner.map(([z, n]) => [half + z, n]), ...corner.slice(0, 3).reverse().map(([z, n]) => [half + z, -n])] as [number, number][];
  const left = right.map(([z, n]) => [-z, -n] as [number, number]);
  return [...right, ...left, right[0]];
})();

export const buildCase = (cloth: { map: Texture; normalMap: Texture }, spineTitle: Texture, gold: (map: Texture) => Material) => {
  const group = new Group();
  const start = caseProfile(0);
  const run = [0];
  start.slice(1).forEach((point, i) => run.push(run[i] + Math.hypot(point.x - start[i].x, point.y - start[i].y)));
  const material = new MeshStandardMaterial({ color: "#1d3f86", ...cloth, roughness: 0.88, side: DoubleSide, envMapIntensity: 0.55 });
  material.normalScale.set(1.1, 1.1);
  const shell = surface(start.length - 1, RING.length - 1, material, (i, j) => [run[i] / 1.5, RING[j][0] / 1.5]);
  // The title on the spine follows the cloth as it bends.
  const first = BOARD_STEPS.length + 4; const last = first + SPINE_STEPS - 7;
  const foil = surface(last - first, 1, gold(spineTitle), (i, j) => [j, i / (last - first)]);
  foil.mesh.castShadow = false;
  group.add(shell.mesh, foil.mesh);
  const shape = (open: number) => {
    const profile = caseProfile(open);
    const normals = profile.map((_, i) => {
      const a = profile[Math.max(0, i - 1)]; const b = profile[Math.min(profile.length - 1, i + 1)];
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return [-(b.y - a.y) / length, (b.x - a.x) / length];
    });
    const off = (i: number, distance: number): [number, number] => [profile[i].x + normals[i][0] * distance, profile[i].y + normals[i][1] * distance];
    shell.shape((i, j) => [...off(i, (RING[j][1] * profile[i].thick * BOARD) / 2), RING[j][0]]);
    foil.mesh.visible = open < 0.5;
    foil.shape((i, j) => [...off(first + i, BOARD / 2 + 0.004), j ? 1.6 : -1.6]);
  };
  return { group, shape };
};

/** Height of the front cover's outer face above the hinge, for the gold print that is fixed to it. */
export const COVER_FACE = BLOCK + BOARD + 0.004;

/** Striped bands at both ends of the spine, only seen while the book is closed. */
export const buildHeadbands = (material: Material) => {
  const group = new Group();
  for (const side of [1, -1]) {
    const band = surface(16, 6, material, (i, j) => [i, j / 6]);
    band.shape((i, j) => {
      const angle = (Math.PI * i) / 16; const around = (Math.PI * 2 * j) / 6; const radius = 0.17 + 0.03 * Math.cos(around);
      return [0.02 - radius * Math.sin(angle), HINGE - Math.cos(angle) * (BLOCK - 0.02), side * (HALF + 0.025 + 0.03 * Math.sin(around))];
    });
    group.add(band.mesh);
  }
  return group;
};

/** The ribbon hangs out of the spine and rests on the desk. */
export const buildRibbon = () => {
  const path: [number, number][] = [[HALF - 0.4, HINGE - BLOCK * 0.72], [HALF, HINGE - BLOCK * 0.72], [HALF + 0.12, HINGE - BLOCK * 0.76], [HALF + 0.22, 0.13], [HALF + 0.34, 0.05], [HALF + 0.55, 0.02], [HALF + 0.8, 0.035], [HALF + 1.05, 0.016]];
  const ribbon = surface(path.length - 1, 1, new MeshStandardMaterial({ color: "#a31521", roughness: 0.42, side: DoubleSide }), (i, j) => [j, i]);
  ribbon.shape((i, j) => [0.06 + (j ? 0.1 : -0.1) + 0.028 * i * i * 0.3, path[i][1], path[i][0]]);
  return ribbon.mesh;
};
