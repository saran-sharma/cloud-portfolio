import { sign, type Building, type Kit, type Parts } from "./buildings";
import { colours } from "./paper";
import { mix, range, smooth } from "./timeline";

export const GYM_PARTS: Parts = {
  y_ground: [0, 0.12, 0.06], y_t0: [0.04, 0.4, 3.5], y_t1: [0.08, 0.4, 2.9], y_b0: [0.12, 0.36, 2.4], y_b1: [0.16, 0.36, 2.3],
  y_gym: [0.24, 0.34, 1.6], y_api: [0.32, 0.34, 1.8], y_phone: [0.44, 0.34, 2.5], y_bell: [0.52, 0.32, 2.2], y_sign: [0.6, 0.28, 2.3], y_rig: [0.66, 0.22, 0.8], y_trees: [0.76, 0.22, 0.6],
};
const TRACK = { x: -2.25, z: 0.28, rx: 1.62, rz: 0.77 };
const RUNNERS = [{ at: 0, laps: 1, colour: "#1f4fc4" }, { at: 0.3, laps: 1.25, colour: "#e0452b" }, { at: 0.62, laps: 0.9, colour: "#f4b73b" }];
const ROWS = [0, 1, 2, 3];
const ticked = (row: number) => 0.12 + row * 0.21;

/** A gym: members train, the app on the phone ticks off the plan, and every tick goes to the API. */
export const buildGymScene = (kit: Kit): Building => {
  const { group, lift, of } = kit.assemble(GYM_PARTS);
  ([["GymFlow AI", colours.blue, "y_gym", -2.3, 1.3, -0.895, 1.46, 0.22], ["Mobile app", colours.ink, "y_phone", 1.75, 1.97, 0.17, 0.86, 0.19], ["API", "#0f6e70", "y_sign", 3.5, 1.6, 0.025, 0.62, 0.18]] as const).forEach(([text, colour, part, x, y, z, width, tall]) => {
    const label = sign(text, colour, colours.cream, width, tall); label.position.set(x, y, z); of(part).add(label);
  });
  const bar = kit.copy("y_bar"); group.add(bar);
  const runners = RUNNERS.map(({ colour }) => { const runner = kit.copy("y_runner"); kit.repaint(runner, kit.paint(colour, 0.6, 0)); group.add(runner); return runner; });
  const ticks = ROWS.map((row) => { const tick = kit.copy("y_tick"); tick.position.set(1.365, 1.605 - row * 0.36, 0.185); of("y_phone").add(tick); return tick; });
  const pulse = kit.copy("y_pulse"); kit.repaint(pulse, kit.paint("#23a05a", 0.4, 0)); group.add(pulse);

  const update: Building["update"] = ({ rise, act }) => {
    lift(rise);
    const below = of("y_rig").position.y;
    bar.visible = rise > 0.66; bar.position.set(TRACK.x, 0.375 + below + 0.27 * Math.abs(Math.sin(act * Math.PI * 7)), TRACK.z - 0.1);
    runners.forEach((runner, i) => {
      const { at, laps } = RUNNERS[i]; const angle = (at + laps * act) * Math.PI * 2;
      runner.visible = rise > 0.8; runner.position.set(TRACK.x + TRACK.rx * Math.cos(angle), mix(-0.25, 0.018, smooth(range(rise, 0.8, 1))) + 0.03 * Math.abs(Math.sin(angle * 9)), TRACK.z - TRACK.rz * Math.sin(angle));
    });
    let sent = 0;
    ticks.forEach((tick, row) => {
      const t = range(act, ticked(row), ticked(row) + 0.04); tick.visible = t > 0; tick.scale.setScalar(Math.max(0.01, 1.25 * smooth(t)));
      const flight = range(act, ticked(row) + 0.03, ticked(row) + 0.17); if (flight > 0 && flight < 1) sent = flight;
    });
    pulse.visible = rise >= 0.98 && sent > 0;
    pulse.position.set(mix(2.35, 3.5, sent), mix(1.9, 2.05, sent) + 0.45 * Math.sin(sent * Math.PI), mix(0.1, -0.38, sent));
  };
  return { group, update };
};
