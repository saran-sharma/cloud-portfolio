import { ConeGeometry, Mesh, MeshBasicMaterial } from "three";
import { sign, type Building, type Kit, type Parts } from "./buildings";
import { colours } from "./paper";
import { mix, range, smooth } from "./timeline";

export const INCIDENT_PARTS: Parts = {
  i_ground: [0, 0.12, 0.06], i_t0: [0.04, 0.4, 3.5], i_t1: [0.08, 0.42, 4], i_t2: [0.12, 0.4, 3.5], i_b5: [0.14, 0.38, 2.8],
  i_b0: [0.18, 0.34, 1.7], i_b1: [0.22, 0.34, 2], i_b2: [0.28, 0.36, 2.3], i_b3: [0.32, 0.34, 1.7], i_b4: [0.36, 0.34, 2.3],
  i_ops: [0.48, 0.34, 2.5], i_garage: [0.62, 0.24, 1], i_mast: [0.64, 0.24, 2.5], i_board: [0.72, 0.2, 0.5], i_trees: [0.76, 0.22, 0.6],
};
const PAD = { x: -3.2, y: 2.29, z: -1.45 };
const Z = -0.6;
/** The roofs the drone searches, in order. The incident is on the last one. */
const SEARCH = [{ x: -1.15, roof: 1.48 }, { x: -0.12, roof: 1.77 }, { x: 2.2, roof: 1.48 }, { x: 3.4, roof: 1.77 }, { x: 1.05, roof: 2.05 }];
const LEG = 0.1;
/** The engineer arrives and checks before anything is marked as done. */
export const MOMENTS = { found: 0.5, arrived: 0.76, validated: 0.84 };

/** A city with one alarm: the AI agent searches roof by roof, then an engineer drives out and confirms what it found. */
export const buildIncidentScene = (kit: Kit): Building => {
  const { group, lift, of } = kit.assemble(INCIDENT_PARTS);
  const agent = sign("AI agent", colours.blue, colours.cream, 0.66, 0.18); agent.position.set(PAD.x, 1.36, -1.2); of("i_ops").add(agent);
  const engineer = sign("Engineer", colours.ink, colours.cream, 0.5, 0.12); engineer.position.set(-3.2, 0.69, 0.314); of("i_garage").add(engineer);
  const [incident, validated] = [sign("Incident", colours.red, colours.cream, 0.94, 0.18), sign("Validated", "#1f6e52", colours.cream, 0.94, 0.18)];
  for (const label of [incident, validated]) { label.position.set(1.05, 0.3, 0.305); of("i_board").add(label); }
  const alarm = kit.paint("#e0220f", 0.4, 0); const calm = kit.paint("#23a05a", 0.4, 0);
  const beacon = kit.copy("h_lamp"); beacon.position.set(1.05, 2.4, Z); beacon.scale.setScalar(1.6); of("i_mast").add(beacon);
  const drone = kit.copy("i_drone"); const van = kit.copy("i_van"); group.add(van);
  const light = new Mesh(new ConeGeometry(0.42, 1, 32, 1, true), new MeshBasicMaterial({ color: "#9fd0ff", transparent: true, opacity: 0.34, depthWrite: false }));
  light.castShadow = false; group.add(light, drone);

  const update: Building["update"] = ({ rise, act }) => {
    lift(rise);
    const at = Math.min(SEARCH.length - 1, Math.floor(act / LEG)); const spot = SEARCH[at]; const from = SEARCH[at - 1];
    const go = smooth(range(act, at * LEG, at * LEG + 0.06)); const home = smooth(range(act, 0.86, 0.99));
    let x = mix(from?.x ?? PAD.x, spot.x, go); let y = mix(from ? from.roof + 0.85 : PAD.y, spot.roof + 0.85, go); let z = mix(from ? Z : PAD.z, Z, go);
    x = mix(x, PAD.x, home); z = mix(z, PAD.z, home); y = mix(y, PAD.y, home) + Math.sin(home * Math.PI) * 0.5;
    drone.position.set(x, y + of("i_ops").position.y, z); drone.visible = rise > 0.5; drone.rotation.z = -0.25 * Math.sin(go * Math.PI) * Math.sign(spot.x - (from?.x ?? PAD.x));
    light.visible = rise >= 0.98 && go > 0.97 && home === 0;
    light.scale.y = y - spot.roof; light.position.set(x, (y + spot.roof) / 2 - 0.05, z);

    const out = smooth(range(act, 0.52, 0.57)); const drive = smooth(range(act, 0.58, MOMENTS.arrived));
    van.visible = rise > 0.9; van.position.set(mix(-2.86, 1.05, drive), 0.013, mix(0.1, 1.07, out)); van.rotation.y = -Math.PI / 2 * (1 - smooth(range(act, 0.55, 0.6)));
    const done = act >= MOMENTS.validated;
    kit.repaint(beacon, done ? calm : alarm); incident.visible = !done; validated.visible = done;
  };
  return { group, update };
};
