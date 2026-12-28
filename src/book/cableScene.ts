import { sign, type Building, type Kit, type Parts } from "./buildings";
import { colours } from "./paper";
import { mix, range, smooth } from "./timeline";

/** Stations as in tools/buildings/build_more.py: middle, width, floors and front wall. */
const STATIONS = [
  { text: "Copilot Studio", x: -3.35, width: 0.95, floors: 4, z0: -0.75, z1: 0.1 },
  { text: "MCP server", x: -0.2, width: 1.1, floors: 4, z0: -0.75, z1: 0.1 },
  { text: "API", x: 2.45, width: 0.9, floors: 2, z0: -0.1, z1: 0.55 },
  { text: "API", x: 3.6, width: 0.95, floors: 4, z0: -1.15, z1: -0.4 },
  { text: "API", x: 2.35, width: 0.9, floors: 6, z0: -2.0, z1: -1.25 },
];
const height = (station: number) => 0.32 + STATIONS[station].floors * 0.285;
const stop = (station: number) => ({ x: STATIONS[station].x, y: height(station) + 0.62, z: (STATIONS[station].z0 + STATIONS[station].z1) / 2 });

export const CABLE_PARTS: Parts = {
  c_ground: [0, 0.12, 0.06], c_t0: [0.04, 0.4, 3.8], c_t1: [0.08, 0.4, 3.3], c_t2: [0.12, 0.42, 4], c_t3: [0.14, 0.4, 3.8],
  c_s4: [0.2, 0.36, 2.2], c_s3: [0.24, 0.34, 1.7], c_s0: [0.28, 0.34, 1.7], c_s1: [0.32, 0.34, 1.7], c_s2: [0.38, 0.3, 1.2],
  c_s4_top: [0.52, 0.28, 3.1], c_s3_top: [0.54, 0.28, 2.6], c_s0_top: [0.56, 0.28, 2.6], c_s1_top: [0.58, 0.28, 2.6], c_s2_top: [0.6, 0.28, 2], c_lamps: [0.64, 0.26, 2.2], c_cables: [0.7, 0.3, 2.8], c_trees: [0.76, 0.22, 0.6],
};
export const TRIPS = [2, 3, 4];
/** The signal turns green only after the cabin has stopped at the guarded station. */
export const SIGNAL = { stops: 0.3, green: 0.38, leaves: 0.44 };
const LENGTH = 1 / TRIPS.length;

/** A cable car carries each request through a guarded station to one of three services, and brings the answer back. */
export const buildCableScene = (kit: Kit): Building => {
  const { group, lift, of } = kit.assemble(CABLE_PARTS);
  STATIONS.forEach(({ text, x, width, z1 }, i) => {
    const label = sign(text, i === 0 ? colours.blue : i === 1 ? "#1f6e52" : "#0f6e70", colours.cream, width * 0.92 - 0.03, 0.175);
    label.position.set(x, height(i) + 0.885, z1 + 0.065); of(`c_s${i}_top`).add(label);
  });
  const entra = sign("Entra ID", "#1f6e52", colours.cream, 0.76, 0.2); entra.position.set(-0.2, 0.62, 0.14); of("c_s1").add(entra);
  const cabin = kit.copy("c_cabin"); group.add(cabin);
  const request = kit.paint("#1f4fc4", 0.35, 0.1); const answer = kit.paint("#f0a21a", 0.35, 0.1);
  const colour = { red: kit.paint("#e0220f", 0.4, 0), green: kit.paint("#23a05a", 0.4, 0), off: kit.paint("#3a3f46", 0.6, 0) };
  const lamps = [1.91, 1.8].map((y) => { const lamp = kit.copy("h_lamp"); lamp.position.set(0.44, y, 0.18); lamp.scale.setScalar(0.72); of("c_lamps").add(lamp); return lamp; });

  const update: Building["update"] = ({ rise, act }) => {
    lift(rise);
    const trip = Math.min(TRIPS.length - 1, Math.floor(act / LENGTH)); const t = act / LENGTH - trip;
    const [start, gate, service] = [stop(0), stop(1), stop(TRIPS[trip])];
    // The last cabin stays at its service, so the finished picture shows a request that has arrived.
    const last = trip === TRIPS.length - 1;
    const toGate = smooth(range(t, 0.02, SIGNAL.stops)); const toService = smooth(range(t, SIGNAL.leaves, 0.66));
    const back = last ? 0 : smooth(range(t, 0.74, 0.86)); const home = last ? 0 : smooth(range(t, 0.86, 1));
    const place = (key: "x" | "y" | "z") => mix(mix(mix(start[key], gate[key], toGate), mix(service[key], gate[key], back), toService), start[key], home);
    cabin.position.set(place("x"), place("y") + of("c_s0_top").position.y, place("z")); cabin.visible = rise > 0.56;
    kit.repaint(cabin, t > 0.7 ? answer : request);
    const open = t >= SIGNAL.green && (last || t < 0.95);
    kit.repaint(lamps[0], open ? colour.off : colour.red); kit.repaint(lamps[1], open ? colour.green : colour.off);
  };
  return { group, update };
};
