import { sign, type Building, type Kit, type Parts } from "./buildings";
import { colours } from "./paper";
import { mix, range, smooth } from "./timeline";

export const ACCESS_PARTS: Parts = {
  s_ground: [0, 0.12, 0.06],
  s_t0: [0.04, 0.4, 3.2], s_b2: [0.08, 0.4, 3.1], s_t1: [0.12, 0.42, 3.8], s_b3: [0.16, 0.38, 2.4],
  s_b0: [0.14, 0.34, 2], s_b1: [0.18, 0.34, 1.7], s_hq: [0.22, 0.42, 3.3], s_hall: [0.32, 0.32, 1.5], s_vault: [0.4, 0.32, 1.5],
  s_fence: [0.56, 0.2, 0.3], s_booth0: [0.6, 0.22, 0.4], s_booth1: [0.64, 0.22, 0.4], s_tunnel0: [0.6, 0.22, 0.4], s_tunnel1: [0.64, 0.22, 0.4],
  s_justify: [0.68, 0.24, 0.9], s_approve: [0.72, 0.24, 0.9], s_trees: [0.74, 0.22, 0.6], s_shelf: [0.76, 0.22, 0.65],
};
const ROAD = 0.95;
const START = -4.12;
const END = 4.12;
const GATES = [{ x: -2.0, wait: -2.25 }, { x: 0.2, wait: -0.05 }];
const VAULT = { x: 2.7, y: 0.54, z: 0.372, stop: 3.1 };
/** When each visitor sets off and how long the visit takes, as shares of the scene. */
export const VISITS = [{ start: 0, length: 0.58 }, { start: 0.42, length: 0.58 }];
/** Moments of a visit that leave a record: justified, approved, vault opened, vault closed. */
const RECORDS = [0.2, 0.46, 0.72, 0.9];

/** Car position during a visit: two checkpoints, a stop at the vault, then out. */
const along = (t: number) => {
  if (t < 0.24) return mix(START, GATES[0].wait, smooth(range(t, 0, 0.16)));
  if (t < 0.5) return mix(GATES[0].wait, GATES[1].wait, smooth(range(t, 0.24, 0.4)));
  if (t < 0.88) return mix(GATES[1].wait, VAULT.stop, smooth(range(t, 0.5, 0.66)));
  return mix(VAULT.stop, END, smooth(range(t, 0.9, 1)));
};
/** 0 shut, 1 open. Access is only open for part of the visit and always closes again. */
export const vaultOpen = (t: number) => smooth(range(t, 0.66, 0.74)) * (1 - smooth(range(t, 0.82, 0.9)));
const gateOpen = (t: number, gate: number) => (gate ? smooth(range(t, 0.46, 0.51)) * (1 - smooth(range(t, 0.6, 0.65))) : smooth(range(t, 0.2, 0.25)) * (1 - smooth(range(t, 0.34, 0.4))));

/** A guarded campus: a visitor is justified and approved, the vault opens for a limited time, and every step is filed. */
export const buildAccessScene = (kit: Kit): Building => {
  const { group, lift, of } = kit.assemble(ACCESS_PARTS);
  ([["s_justify", "Justify", -1.62, colours.blue], ["s_approve", "Approve", 0.58, "#1f6e52"]] as const).forEach(([part, text, x, colour]) => {
    const label = sign(text, colour, colours.cream, 0.82, 0.23);
    label.position.set(x, 0.685, 1.288); of(part).add(label);
  });
  const evidence = sign("Audit evidence", colours.ink, colours.cream, 1.0, 0.17);
  evidence.position.set(0.8, 0.6, 2.12); of("s_shelf").add(evidence);

  const door = kit.copy("s_door"); door.position.set(VAULT.x, VAULT.y, VAULT.z); of("s_vault").add(door);
  const arms = GATES.map(({ x }, i) => { const arm = kit.copy("s_arm"); arm.position.set(x + 0.17, 0.15, 0.69); of(`s_booth${i}`).add(arm); return arm; });
  const coats = [kit.paint("#d9dde2", 0.35, 0.2), kit.paint("#b3261a", 0.35, 0.2)];
  const cars = VISITS.map((_, i) => { const car = kit.copy("s_car"); kit.repaint(car, coats[i]); group.add(car); return car; });
  const files = VISITS.flatMap((visit, v) => RECORDS.map((moment, i) => {
    const file = kit.copy("s_file"); group.add(file);
    return { file, at: visit.start + moment * visit.length, x: 0.44 + i * 0.24, y: v ? 0.274 : 0.044 };
  }));

  const update: Building["update"] = ({ rise, act }) => {
    lift(rise);
    const visits = VISITS.map(({ start, length }) => (act - start) / length);
    cars.forEach((car, i) => {
      const t = visits[i];
      car.visible = rise >= 0.98 && t > 0 && t < 1;
      car.position.set(along(t), 0, ROAD);
    });
    arms.forEach((arm, gate) => { arm.rotation.x = -1.35 * Math.max(...visits.map((t) => gateOpen(t, gate))); });
    door.rotation.y = -1.9 * Math.max(...visits.map(vaultOpen));
    files.forEach(({ file, at, x, y }) => {
      // Each record slides onto its shelf from the front.
      const t = smooth(range(act, at, at + 0.045));
      file.visible = rise > 0.9 && t > 0; file.position.set(x, y, mix(2.5, 1.94, t)); file.scale.setScalar(Math.max(0.01, Math.min(1, t * 3)));
    });
  };
  return { group, update };
};
