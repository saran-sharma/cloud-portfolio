import { sign, type Building, type Kit, type Parts } from "./buildings";
import { colours } from "./paper";
import { mix, range, smooth } from "./timeline";

export const HEALTH_PARTS: Parts = {
  h_ground: [0, 0.12, 0.06], h_t0: [0.04, 0.4, 3.5], h_t1: [0.08, 0.42, 3.8], h_cool: [0.1, 0.4, 2.8], h_b0: [0.16, 0.36, 2.6], h_b1: [0.2, 0.34, 1.9],
  h_station: [0.3, 0.36, 2.2], h_tanks: [0.46, 0.34, 1.7], h_posts: [0.7, 0.2, 0.45], h_trees: [0.76, 0.22, 0.6],
};
const TANKS = [0, 1, 2, 3, 4].map((i) => 0.35 + i * 0.8);
/** How full each tank ends up. Decoration: the case study has no such numbers. */
const LEVELS = [0.82, 0.6, 0.72, 0.5, 0.66];

/** A power station: a round checks every meter, the tanks fill and the big dial moves into the green. */
export const buildHealthScene = (kit: Kit): Building => {
  const { group, lift, of } = kit.assemble(HEALTH_PARTS);
  const health = sign("Weekly health", colours.ink, colours.cream, 0.98, 0.18); health.position.set(-2, 0.28, -0.192); of("h_station").add(health);
  const cost = sign("Monthly cost", colours.blue, colours.cream, 0.96, 0.18); cost.position.set(1.95, 0.26, 0.125); of("h_tanks").add(cost);
  const needle = kit.copy("h_needle"); needle.position.set(-2, 1.13, -0.145); of("h_station").add(needle);
  const waiting = kit.paint("#e08a14", 0.5, 0); const checked = kit.paint("#23a05a", 0.5, 0); const full = kit.paint("#2b78c5", 0.3, 0.1);
  const lamps = TANKS.map((x) => { const lamp = kit.copy("h_lamp"); lamp.position.set(x, 0.42, 0.62); of("h_posts").add(lamp); return lamp; });
  const fills = TANKS.map((x) => { const fill = kit.copy("h_fill"); kit.repaint(fill, full); fill.position.set(x, 0.14, -0.5); of("h_tanks").add(fill); return fill; });
  const car = kit.copy("s_car"); kit.repaint(car, kit.paint("#f2f3f5", 0.35, 0.2)); group.add(car);

  const update: Building["update"] = ({ rise, act }) => {
    lift(rise);
    const x = mix(-4.1, 4.1, range(act, 0, 0.92));
    car.visible = rise >= 0.98 && act > 0 && act < 0.92;
    car.position.set(x, 0.012, 1.07); car.scale.setScalar(Math.max(0.01, smooth(range(x, -4.1, -3.8)) * (1 - smooth(range(x, 3.85, 4.1)))));
    TANKS.forEach((at, i) => {
      kit.repaint(lamps[i], x > at ? checked : waiting);
      fills[i].scale.y = mix(0.12, 1.24 * LEVELS[i], smooth(range(x, at - 0.1, at + 0.7)));
    });
    needle.rotation.z = mix(1.85, -0.75, smooth(range(act, 0.3, 1)));
  };
  return { group, update };
};
