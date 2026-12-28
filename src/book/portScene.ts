import { createHoist, sign, type Building, type Kit, type Parts } from "./buildings";
import { colours } from "./paper";
import { mix, range, smooth } from "./timeline";

export const PORT_PARTS: Parts = {
  p_ground: [0, 0.12, 0.06],
  p_t0: [0.04, 0.4, 2.9], p_t1: [0.08, 0.4, 3.2], p_s2: [0.1, 0.36, 1.4],
  p_light: [0.14, 0.34, 1.8], p_b0: [0.16, 0.34, 1.7], p_b1: [0.2, 0.34, 1.7], p_s0: [0.24, 0.32, 1], p_s1: [0.28, 0.32, 1], p_silos: [0.32, 0.34, 1.6], p_b2: [0.36, 0.34, 1.7],
  p_ship: [0.42, 0.3, 1.3], p_yard: [0.5, 0.26, 0.5], p_check: [0.6, 0.24, 0.9], p_deploy: [0.64, 0.24, 0.9],
};
const LANE = 0.02;
const RETURN_LANE = -0.3;
const DECK = 0.066;
const SHIP = { z: 0.85, y: 0.49 };
const QUAY_CRANE = { beam: 1.33, high: 1.02 };
const YARD_CRANE = { beam: 0.96, high: 0.6 };
/** Ship bay each container leaves from, and the gap in the yard it fills. The gaps match GAPS in tools/buildings/build.py. */
export const JOBS = [
  { from: -0.95, bay: 4, row: 2 }, { from: -1.4, bay: 3, row: 3 }, { from: -1.85, bay: 1, row: 3 }, { from: -2.3, bay: 0, row: 2 },
];
const STEP = 0.2;
const LENGTH = 0.4;
const slot = ({ bay, row }: (typeof JOBS)[number]) => ({ x: 1.95 + bay * 0.45, y: 0.204, z: 0.4 + row * 0.21 });
const local = (act: number, job: number) => (act - job * STEP) / LENGTH;

/** Position of a crane that serves the jobs one after another: `busy` is when it may not move along the quay. */
const craneX = (act: number, stops: number[], busy: [number, number]) => {
  for (let i = stops.length - 1; i > 0; i--) {
    const leaves = (i - 1) * STEP + busy[1] * LENGTH; const arrives = i * STEP + busy[0] * LENGTH;
    if (act >= leaves) return mix(stops[i - 1], stops[i], smooth(range(act, leaves, arrives)));
  }
  return stops[0];
};

/** A container port: a ship is unloaded, every container is checked, then deployed into the gaps in the yard. */
export const buildPortScene = (kit: Kit): Building => {
  const { group, lift, of } = kit.assemble(PORT_PARTS);
  ([["p_check", "Check", 0.35, "#d9480f"], ["p_deploy", "Deploy", 1.2, "#0f6e70"]] as const).forEach(([part, text, x, colour]) => {
    const label = sign(text, colour, colours.cream, 0.58, 0.18);
    label.position.set(x, 0.7, 0.238); of(part).add(label);
  });
  const quayCrane = kit.copy("p_quay"); const yardCrane = kit.copy("p_yardcrane");
  const quayHoist = createHoist(); const yardHoist = createHoist();
  quayCrane.add(quayHoist.group); yardCrane.add(yardHoist.group);
  const trucks = [kit.copy("p_truck"), kit.copy("p_truck")];
  const raw = kit.paint("#a89a86", 0.8, 0); const checked = kit.paint("#e2661c", 0.45, 0.1); const deployed = kit.paint("#168c8e", 0.45, 0.1);
  const containers = JOBS.map(() => kit.copy("container"));
  group.add(quayCrane, yardCrane, ...trucks, ...containers);
  const stops = JOBS.map((job) => slot(job).x);

  const update: Building["update"] = ({ rise, act }) => {
    lift(rise);
    const cranes = smooth(range(rise, 0.62, 0.95));
    quayCrane.position.set(craneX(act, JOBS.map((job) => job.from), [0, 0.42]), -2.1 * (1 - cranes), 0);
    yardCrane.position.set(craneX(act, stops, [0.66, 1]), -1.2 * (1 - cranes), 0);
    quayCrane.visible = yardCrane.visible = cranes > 0;

    let quay = { hook: QUAY_CRANE.high + 0.2, z: SHIP.z }; let yard = { hook: YARD_CRANE.high + 0.2, z: LANE };
    containers.forEach((container, i) => {
      const t = local(act, i); const job = JOBS[i]; const to = slot(job);
      const up = smooth(range(t, 0.06, 0.16)); const over = smooth(range(t, 0.16, 0.28)); const down = smooth(range(t, 0.28, 0.38));
      const drive = smooth(range(t, 0.4, 0.68));
      const up2 = smooth(range(t, 0.7, 0.78)); const over2 = smooth(range(t, 0.78, 0.88)); const down2 = smooth(range(t, 0.88, 0.97));
      const x = mix(job.from, to.x, drive);
      const y = t < 0.39 ? mix(mix(SHIP.y, QUAY_CRANE.high, up), DECK, down) : mix(mix(DECK, YARD_CRANE.high, up2), to.y, down2);
      const z = t < 0.39 ? mix(SHIP.z, LANE, over) : mix(LANE, to.z, over2);
      // Until the ship has risen, its containers rise with it.
      container.position.set(x, y + of("p_ship").position.y, z);
      container.visible = rise > 0.42;
      kit.repaint(container, x > 1.2 ? deployed : x > 0.35 ? checked : raw);
      if (t > -0.06 && t < 0.44) {
        const reach = smooth(range(t, -0.06, 0.05)); const release = smooth(range(t, 0.39, 0.44));
        quay = { hook: mix(mix(QUAY_CRANE.high + 0.2, y + 0.2, reach), QUAY_CRANE.high + 0.2, release), z: mix(i ? LANE : SHIP.z, z, reach) };
      }
      if (t > 0.62) {
        const reach = smooth(range(t, 0.64, 0.7)); const release = smooth(range(t, 0.97, 1.04));
        yard = { hook: mix(mix(YARD_CRANE.high + 0.2, y + 0.2, reach), YARD_CRANE.high + 0.2, release), z: t < 0.7 ? mix(yard.z, LANE, reach) : z };
      }
    });
    quayHoist.set(quay.hook, QUAY_CRANE.beam, quay.z); yardHoist.set(yard.hook, YARD_CRANE.beam, yard.z);

    // Two trucks take turns: one drives to the yard while the other comes back along the far lane.
    trucks.forEach((truck, k) => {
      let x = JOBS[k].from; let z = LANE; let heading = 0;
      for (let i = k; i < JOBS.length; i += 2) {
        const t = local(act, i);
        if (t < 0.4) break;
        const end = slot(JOBS[i]).x; const next = JOBS[i + 2];
        x = mix(JOBS[i].from, end, smooth(range(t, 0.4, 0.68)));
        if (!next || t < 0.8) continue;
        const back = range(t, 0.8, 1.26); const swing = smooth(range(back, 0, 0.18)); const swingBack = smooth(range(back, 0.82, 1));
        x = mix(end, next.from, smooth(back)); z = mix(mix(LANE, RETURN_LANE, swing), LANE, swingBack); heading = Math.PI * (swing + swingBack);
      }
      const shown = smooth(range(rise, 0.86, 1));
      truck.visible = shown > 0; truck.position.set(x, 0.014 - 0.2 * (1 - shown), z); truck.rotation.y = heading;
    });
  };
  return { group, update };
};
