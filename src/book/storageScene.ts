import { sign, type Building, type Kit, type Parts } from "./buildings";
import { colours } from "./paper";
import { mix, range, smooth } from "./timeline";

export const STORAGE_PARTS: Parts = {
  m_ground: [0, 0.12, 0.06], m_t0: [0.04, 0.4, 3.5], m_t1: [0.08, 0.42, 4], m_t2: [0.12, 0.42, 3.8], m_b0: [0.16, 0.36, 2.1], m_b1: [0.2, 0.36, 2.4],
  m_old: [0.26, 0.36, 2.1], m_hall: [0.34, 0.36, 2.5], m_rack: [0.5, 0.3, 1.8], m_belt: [0.6, 0.24, 0.3], m_gate: [0.68, 0.24, 1.2], m_trees: [0.76, 0.22, 0.6],
};
const TIERS = [["Hot", "#d9480f"], ["Cool", "#2b78c5"], ["Archive", "#64748b"]] as const;
/** Drums that arrive while you scroll, and those already in place. No two may share a slot. */
export const JOBS = [{ tier: 0, bay: 1 }, { tier: 2, bay: 3 }, { tier: 1, bay: 0 }, { tier: 0, bay: 3 }, { tier: 1, bay: 2 }, { tier: 2, bay: 1 }];
export const STORED = [{ tier: 0, bay: 0 }, { tier: 0, bay: 4 }, { tier: 1, bay: 4 }, { tier: 2, bay: 0 }, { tier: 2, bay: 4 }];
const LENGTH = 0.244;
const STEP = (1 - LENGTH) / (JOBS.length - 1);
const slot = ({ tier, bay }: (typeof JOBS)[number]) => ({ x: 1.87 + bay * 0.5, y: 0.105 + tier * 0.52 });
const BELT = { from: -2.4, to: 1.32, y: 0.19, z: 0.44 };
const LANE = 0.1;
const SHELF = -0.38;
const GATE = -0.55;

/** Old drums leave the brick warehouse, are assessed at the gate, and are filed on the hot, cool or archive shelf. */
export const buildStorageScene = (kit: Kit): Building => {
  const { group, lift, of } = kit.assemble(STORAGE_PARTS);
  const label = (part: string, text: string, colour: string, width: number, height: number, position: [number, number, number]) => {
    const mesh = sign(text, colour, colours.cream, width, height); mesh.position.set(...position); of(part).add(mesh);
  };
  label("m_old", "Gen1", "#8a2c1c", 0.74, 0.18, [-3.05, 0.8, 0.825]); label("m_gate", "Assess", "#0f6e70", 0.68, 0.18, [GATE, 0.96, 0.8]); label("m_hall", "Gen2", colours.blue, 0.84, 0.22, [2.85, 2.14, -0.695]);
  TIERS.forEach(([text, colour], i) => label("m_rack", text, colour, 0.5, 0.115, [2.87, 0.045 + i * 0.52, -0.12]));
  const raw = kit.paint("#7a6a58", 0.8, 0.1); const paints = TIERS.map(([, colour]) => kit.paint(colour, 0.42, 0.15));
  STORED.forEach((job) => { const drum = kit.copy("m_drum"); const { x, y } = slot(job); kit.repaint(drum, paints[job.tier]); drum.position.set(x, y, SHELF); of("m_rack").add(drum); });
  const drums = JOBS.map(() => kit.copy("m_drum")); const mast = kit.copy("m_mast"); const fork = kit.copy("m_fork");
  group.add(...drums, mast, fork);

  const update: Building["update"] = ({ rise, act }) => {
    lift(rise);
    let carriage = { x: BELT.to, y: BELT.y };
    drums.forEach((drum, i) => {
      const t = (act - i * STEP) / LENGTH; const to = slot(JOBS[i]);
      const lifted = smooth(range(t, 0.58, 0.86)); const x = t < 0.5 ? mix(BELT.from, BELT.to, range(t, 0, 0.5)) : mix(BELT.to, to.x, lifted);
      drum.visible = rise >= 0.98 && t > 0;
      drum.position.set(x, mix(BELT.y, to.y, lifted), t < 0.8 ? mix(BELT.z, LANE, smooth(range(t, 0.5, 0.58))) : mix(LANE, SHELF, smooth(range(t, 0.86, 1))));
      kit.repaint(drum, x > GATE ? paints[JOBS[i].tier] : raw);
      if (t > 0.5) {
        const back = i === JOBS.length - 1 ? 0 : smooth(range(t, 1, 1.12));
        carriage = { x: mix(x, BELT.to, back), y: mix(mix(BELT.y, to.y, lifted), BELT.y, back) };
      }
    });
    const shown = smooth(range(rise, 0.7, 0.98));
    mast.visible = fork.visible = shown > 0;
    mast.position.set(carriage.x, 0.012 - 1.9 * (1 - shown), 0); fork.position.set(carriage.x, carriage.y - 1.9 * (1 - shown), 0.04);
  };
  return { group, update };
};
