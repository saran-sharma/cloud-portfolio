import { createHoist, sign, type Building, type Kit, type Parts } from "./buildings";
import { colours } from "./paper";
import { mix, range, smooth } from "./timeline";

export const METRICS_PARTS: Parts = {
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

/** A railway: containers pass the Bronze, Silver and Gold gates, and a crane lifts the bad one into quarantine. */
export const buildMetricsScene = (kit: Kit): Building => {
  const { group, lift, of } = kit.assemble(METRICS_PARTS);
  LABELS.forEach(([text, background, colour], i) => {
    const label = sign(text, background, colour, 0.76, 0.22);
    label.position.set(GATES[i], 1.745, 0.988); of(`g${i}`).add(label);
  });
  const quarantine = sign("Quarantine", colours.red, colours.cream, 0.7, 0.13);
  quarantine.position.set(CRANE.x, 0.095, 2.412); of("yard").add(quarantine);

  const stages = [kit.paint("#85796a", 0.85, 0), kit.paint("#9a4a1f", 0.45, 0.45), kit.paint("#c3cad4", 0.35, 0.55), kit.paint("#f0a21a", 0.35, 0.5)];
  const rejected = kit.paint("#c8200f", 0.45, 0.1);
  const cars = Array.from({ length: 5 }, () => {
    const wagon = kit.copy("wagon"); const container = kit.copy("container");
    group.add(wagon, container);
    return { wagon, container };
  });
  const hoist = createHoist();
  hoist.group.position.x = CRANE.x; of("crane").add(hoist.group);

  const update: Building["update"] = ({ rise, act }) => {
    lift(rise);
    // The train stops with the rejected container under the crane, then moves on.
    const stop = CRANE.x + REJECTED * SPACING;
    const lead = act < 0.5 ? mix(-4.6, stop, smooth(range(act, 0, 0.5))) : mix(stop, 4.06, smooth(range(act, 0.76, 1)));
    const up = smooth(range(act, 0.52, 0.59)); const across = smooth(range(act, 0.58, 0.69)); const down = smooth(range(act, 0.68, 0.76));
    const deck = RAIL + 0.05;
    const heldY = mix(mix(deck, CRANE.high, up), 0.016, down); const heldZ = mix(LINE, CRANE.z, across);
    cars.forEach(({ wagon, container }, i) => {
      const x = lead - i * SPACING;
      const visible = rise >= 0.98 && x > -4.12;
      wagon.visible = visible; container.visible = visible;
      wagon.scale.setScalar(0.94); wagon.position.set(x, RAIL, LINE);
      const bad = i === REJECTED;
      kit.repaint(container, bad && x > GATES[1] ? rejected : stages[GATES.filter((gate) => x > gate).length]);
      container.position.set(bad ? Math.min(x, CRANE.x) : x, bad ? heldY : deck, bad ? heldZ : LINE);
    });
    const holding = act > 0.52 && act < 0.76;
    const hook = holding ? heldY + 0.2 : act < 0.52 ? mix(1.72, deck + 0.2, smooth(range(act, 0.44, 0.52))) : mix(0.216, 1.72, smooth(range(act, 0.76, 0.88)));
    hoist.set(hook, 1.9, heldZ);
  };
  return { group, update };
};
