import type { StopId } from "./stops";

/**
 * The plan of the 3D city in metres: x runs east, z runs south. Three columns of blocks lie north and south of a
 * boulevard, inside a ring road, with the sea to the south and west.
 */
export const BOUNDS = { left: -264, right: 272, top: -170, bottom: 166 };
/** Metres per unit of the building models. */
export const SCALE = 14;
export const KERB = 0.16;

export type Road = { axis: "x" | "z"; at: number; half: number; from: number; to: number };
export const ROADS: Road[] = [
  { axis: "x", at: 0, half: 9, from: -240, to: 240 },
  { axis: "x", at: -144, half: 7, from: -247, to: 247 },
  { axis: "x", at: 144, half: 7, from: -247, to: 247 },
  ...[-240, -80, 80, 240].map((at): Road => ({ axis: "z", at, half: 7, from: -151, to: 151 })),
];
export const onRoad = (x: number, z: number) => ROADS.some(({ axis, at, half, from, to }) => {
  const [along, across] = axis === "x" ? [x, z] : [z, x];
  return Math.abs(across - at) < half && along > from && along < to;
});

/** Where each scene of the book stands. `turned` faces it north instead of south. */
export type Plot = { x: number; z: number; turned: boolean };
const FRONT = 33;
const BACK = 113;
/** The shelves of the access scene and the crane of the metrics scene reach further forward, so those two stand back. */
export const PLOTS = {
  storage: { x: -160, z: -FRONT, turned: false },
  health: { x: 0, z: -FRONT, turned: false },
  incident: { x: 160, z: -FRONT, turned: false },
  lake: { x: -160, z: FRONT, turned: true },
  access: { x: 0, z: FRONT + 6, turned: true },
  gym: { x: 160, z: FRONT, turned: true },
  port: { x: -160, z: BACK, turned: false },
  metrics: { x: 0, z: 9 - BACK, turned: true },
  cable: { x: 160, z: -BACK, turned: true },
} satisfies Record<string, Plot>;
/** Plots without a scene of their own, filled with ordinary streets. */
export const STREETS: Plot[] = [{ x: -160, z: -BACK, turned: true }, { x: 0, z: BACK, turned: false }, { x: 160, z: BACK, turned: false }];

/** Where to stop for each case study, in front of its building. The heading faces along the road. */
export type Gate = { x: number; z: number; heading: number };
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;
export const GATES: Record<StopId, Gate> = {
  port: { x: -160, z: 144, heading: EAST },
  storage: { x: -136, z: -4.5, heading: WEST },
  access: { x: 24, z: 4.5, heading: EAST },
  incident: { x: 136, z: -4.5, heading: WEST },
  health: { x: -24, z: -4.5, heading: WEST },
  gym: { x: 184, z: 4.5, heading: EAST },
  lake: { x: -184, z: 4.5, heading: EAST },
  metrics: { x: 8, z: -144, heading: WEST },
  cable: { x: 160, z: -144, heading: WEST },
};
export const GATE_RADIUS = 6.5;
/** On the boulevard, facing the sunset. */
export const START: Gate = { x: 58, z: -4.5, heading: WEST };

export const gateAt = (x: number, z: number): StopId | null => {
  const near = Object.entries(GATES).find(([, gate]) => Math.hypot(gate.x - x, gate.z - z) < GATE_RADIUS);
  return near ? (near[0] as StopId) : null;
};

/** Data packets to collect, spread over every road so that finding them all shows the whole city. */
export const PACKETS: [number, number][] = [
  [10, -4.5], [-60, -4.5], [-110, 4], [-200, -4], [-240, -40], [-240, -105], [-190, -144], [-110, -144],
  [-80, -75], [-30, -144], [40, -144], [80, -100], [80, -45], [130, -144], [200, -144], [240, -70],
  [215, 4], [110, 4], [240, 70], [185, 144], [100, 144], [80, 72], [20, 144], [-50, 144],
  [-80, 80], [-120, 144], [-215, 144], [-240, 75],
];

/** Loose things to drive into: rows of cones and stacks of crates and drums. */
export type Loose = { kind: "cone" | "crate" | "drum"; x: number; z: number; level: number };
const stack = (kind: Loose["kind"], x: number, z: number, size: number): Loose[] => [3, 2, 1].flatMap((count, level) =>
  Array.from({ length: count }, (_, i) => ({ kind, x, z: z + (i - (count - 1) / 2) * size, level })));
export const LOOSE: Loose[] = [
  ...Array.from({ length: 9 }, (_, i): Loose => ({ kind: "cone", x: -60 + i * 14, z: 144 + (i % 2 ? 2 : -2), level: 0 })),
  ...Array.from({ length: 9 }, (_, i): Loose => ({ kind: "cone", x: 240 + (i % 2 ? 2 : -2), z: -30 - i * 9, level: 0 })),
  ...stack("crate", 70, 144, 1.5), ...stack("drum", -240, 40, 0.95), ...stack("crate", -110, -4, 1.5),
  ...stack("drum", 100, -4.5, 0.95), ...stack("crate", -30, -144, 1.5), ...stack("drum", 200, 4.5, 0.95), ...stack("crate", 160, 144, 1.5),
];

/** Traffic keeps right. Each route is a closed loop of corners. */
export type Route = { corners: [number, number][]; cars: number };
export const ROUTES: Route[] = [
  { corners: [[-243.5, -147.5], [-243.5, 147.5], [243.5, 147.5], [243.5, -147.5]], cars: 5 },
  { corners: [[-76.5, 140.5], [76.5, 140.5], [76.5, -140.5], [-76.5, -140.5]].reverse() as [number, number][], cars: 3 },
];
const CORNER = 9;
/** Position and heading along a route, with rounded corners. */
export const along = ({ corners }: Route, distance: number): Gate => {
  const sides = corners.map((from, i) => { const to = corners[(i + 1) % corners.length]; return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) }; });
  const total = sides.reduce((sum, { length }) => sum + length, 0);
  let left = ((distance % total) + total) % total;
  const i = sides.findIndex(({ length }) => { if (left < length) return true; left -= length; return false; });
  const side = sides[Math.max(0, i)];
  const heading = ({ from, to }: typeof side) => Math.atan2(to[0] - from[0], to[1] - from[1]);
  const at = ({ from, to, length }: typeof side, d: number) => [from[0] + ((to[0] - from[0]) * d) / length, from[1] + ((to[1] - from[1]) * d) / length];
  const bend = (into: typeof side, out: typeof side, t: number): Gate => {
    const a = at(into, into.length - CORNER); const b = into.to; const c = at(out, CORNER);
    const mix = (k: 0 | 1) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k];
    const change = heading(out) - heading(into);
    return { x: mix(0), z: mix(1), heading: heading(into) + Math.atan2(Math.sin(change), Math.cos(change)) * t };
  };
  if (left > side.length - CORNER) return bend(side, sides[(i + 1) % sides.length], (left - side.length + CORNER) / CORNER / 2);
  if (left < CORNER) return bend(sides[(i + sides.length - 1) % sides.length], side, 0.5 + left / CORNER / 2);
  const [x, z] = at(side, left);
  return { x, z, heading: heading(side) };
};
export const routeLength = ({ corners }: Route) => corners.reduce((sum, [x, z], i) => sum + Math.hypot(corners[(i + 1) % corners.length][0] - x, corners[(i + 1) % corners.length][1] - z), 0);
