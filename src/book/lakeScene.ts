import { sign, type Building, type Kit, type Parts } from "./buildings";
import { colours } from "./paper";
import { mix, range, smooth } from "./timeline";

export const LAKE_PARTS: Parts = {
  l_ground: [0, 0.12, 0.06], l_hills: [0.06, 0.4, 1.3], l_wood: [0.12, 0.42, 1.7], l_report: [0.16, 0.42, 3], l_mill: [0.26, 0.36, 1.7], l_basin: [0.36, 0.2, 0.25],
  l_src0: [0.44, 0.28, 0.9], l_src1: [0.5, 0.28, 0.9], l_src2: [0.56, 0.28, 0.9], l_screen: [0.6, 0.3, 1.6], l_dock: [0.68, 0.2, 0.35], l_boards: [0.7, 0.28, 1.9], l_trees: [0.76, 0.22, 0.6],
};
/** The oval of the lake, and where the three pipes end. Both match tools/buildings/build_more.py. */
const LAKE = { x: -0.6, z: 0.1, rx: 1.75, rz: 0.92 };
const PIPES = [-0.85, 0.1, 0.95].map((z) => { const at = z * 0.8 + 0.02; return { z: at, x: LAKE.x - LAKE.rx * Math.sqrt(Math.max(0.05, 1 - ((at - LAKE.z) / LAKE.rz) ** 2)) + 0.13 }; });
const BOATS = [{ start: 0.24, z: -0.32, colour: "#a9592b" }, { start: 0.4, z: 0.14, colour: "#c3cad4" }, { start: 0.56, z: 0.5, colour: "#f0a21a" }];
const CROSSING = 0.18;
const BARS = [0.34, 0.52, 0.76];
const DOCK = { x: 0.46, z: 0.16 };

/** Three sources fill a lake, barges carry its cargo to a mill, and each delivery adds a bar to the report. */
export const buildLakeScene = (kit: Kit): Building => {
  const { group, lift, of } = kit.assemble(LAKE_PARTS);
  ([["Sources", "#4c5561", -3.72, 0.25, 1.335, 0.68], ["Lake", colours.blue, -0.6, 0.25, 1.245, 0.56], ["Spark", "#b8430c", 2.3, 0.25, 0.625, 0.56], ["Reports", "#0f6e70", 3.65, 1.67, -0.095, 0.68]] as const).forEach(([text, colour, x, y, z, width]) => {
    const label = sign(text, colour, colours.cream, width, 0.16); label.position.set(x, y, z); of("l_boards").add(label);
  });
  const water = kit.copy("l_water"); const wheel = kit.copy("l_wheel"); wheel.position.set(2.3, 0.56, 0.17); of("l_mill").add(wheel); group.add(water);
  const stream = kit.paint("#5fb2e0", 0.15, 0.1);
  const flows = PIPES.map(({ x, z }) => { const flow = kit.copy("l_flow"); kit.repaint(flow, stream); flow.position.set(x, 0, z); group.add(flow); return flow; });
  const boats = BOATS.map(({ colour }) => { const boat = kit.copy("l_boat"); kit.repaint(boat, kit.paint(colour, 0.45, 0.2)); group.add(boat); return boat; });
  const bars = BOATS.map(({ colour }, i) => { const bar = kit.copy("l_bar"); kit.repaint(bar, kit.paint(colour, 0.45, 0.2)); bar.position.set(3.4 + i * 0.25, 0.592, -0.1); of("l_screen").add(bar); return bar; });

  const update: Building["update"] = ({ rise, act }) => {
    lift(rise);
    const level = mix(0.05, 0.145, smooth(range(act, 0, 0.26)));
    water.visible = rise >= 0.6 && act > 0; water.position.y = level;
    flows.forEach((flow, i) => { flow.visible = rise >= 0.98 && act > 0.01 * i; flow.position.y = level - 0.01; flow.scale.y = 0.3 - level; });
    boats.forEach((boat, i) => {
      const { start, z } = BOATS[i]; const there = smooth(range(act, start, start + CROSSING)); const back = smooth(range(act, start + CROSSING + 0.03, start + CROSSING * 2 + 0.03));
      // Each barge ties up at the dock, then returns to its own side in a curve.
      const across = there - back; const home = -1.55 + Math.abs(z - LAKE.z) * 0.5;
      boat.visible = rise >= 0.98 && act > start - 0.08; boat.scale.setScalar(Math.max(0.01, smooth(range(act, start - 0.08, start))));
      boat.position.set(mix(home, DOCK.x, across), level - 0.012, mix(z, DOCK.z, smooth(across)) + (back > 0 && back < 1 ? Math.sin(back * Math.PI) * 0.22 : 0));
      boat.rotation.y = Math.PI * smooth(range(back, 0, 0.25)) * (1 - smooth(range(back, 0.8, 1)));
      bars[i].scale.y = Math.max(0.01, BARS[i] * smooth(range(act, start + CROSSING, start + CROSSING + 0.14)));
    });
    wheel.rotation.z = -Math.max(0, act - BOATS[0].start - CROSSING) * 14;
  };
  return { group, update };
};
