import { PROBLEMS, TOOLS, padsFor, pathLength, pointAt, type Level, type Point, type ProblemId, type ToolId, type UnitKind } from "./levels";

/** The rules of Pipeline Defense, kept apart from the drawing so they can be tested and played by a script. */
export type Unit = {
  id: number; kind: UnitKind; hp: number; max: number; travelled: number;
  /** A fixed problem becomes a clean row and carries on to the dashboard. */
  fixed: boolean; slowed: number; seen: boolean; copied: boolean; done: boolean;
};
export type Built = { kind: ToolId; tier: number; wait: number; aim: number | null; spent: number };
export type Event =
  | { type: "shot"; pad: number; unit: number; kind: ToolId; x: number; y: number }
  | { type: "fixed"; kind: ProblemId; x: number; y: number }
  | { type: "leak"; kind: ProblemId; trust: number }
  | { type: "arrive"; pays: number }
  | { type: "wave"; done: boolean; bonus: number }
  | { type: "end"; won: boolean };
export type Game = {
  level: Level; pads: Point[]; length: number;
  credits: number; trust: number; wave: number; phase: "build" | "wave" | "won" | "lost"; time: number;
  tools: (Built | null)[]; units: Unit[]; queue: { kind: UnitKind; at: number }[]; clock: number;
  /** Seconds until a rollback can be used again. */
  rollback: number; fixed: number; missed: Partial<Record<ProblemId, number>>; nextId: number; events: Event[];
};

export const ROLLBACK_WAIT = 45;
const ROLLBACK_CELLS = 4;
export const MAX_TIER = 3;
const CLEAN_SPEED = 1.35;
/** What a tool gets done on a problem it was not made for. */
const WRONG_TOOL = 0.6;

export const createGame = (level: Level): Game => ({
  level, pads: padsFor(level.path), length: pathLength(level.path), credits: level.credits, trust: 100, wave: 0, phase: "build", time: 0,
  tools: padsFor(level.path).map(() => null), units: [], queue: [], clock: 0, rollback: 0, fixed: 0, missed: {}, nextId: 1, events: [],
});

export const rangeOf = ({ kind, tier }: Pick<Built, "kind" | "tier">) => TOOLS[kind].range + (tier - 1) * 0.25;
export const upgradeCost = ({ kind, tier }: Built) => Math.round((TOOLS[kind].cost * (tier === 1 ? 0.9 : 1.5)) / 5) * 5;
export const refund = ({ spent }: Built) => Math.floor(spent * 0.7);
export const stars = (trust: number) => (trust >= 90 ? 3 : trust >= 60 ? 2 : trust > 0 ? 1 : 0);
export const over = ({ phase }: Game) => phase === "won" || phase === "lost";

export const build = (game: Game, pad: number, kind: ToolId) => {
  const { cost } = TOOLS[kind];
  if (over(game) || game.tools[pad] !== null || !game.level.tools.includes(kind) || game.credits < cost) return false;
  game.credits -= cost; game.tools[pad] = { kind, tier: 1, wait: 0, aim: null, spent: cost };
  return true;
};
export const upgrade = (game: Game, pad: number) => {
  const tool = game.tools[pad]; if (over(game) || !tool || tool.tier >= MAX_TIER) return false;
  const cost = upgradeCost(tool); if (game.credits < cost) return false;
  game.credits -= cost; tool.tier++; tool.spent += cost;
  return true;
};
export const sell = (game: Game, pad: number) => {
  const tool = game.tools[pad]; if (over(game) || !tool) return false;
  game.credits += refund(tool); game.tools[pad] = null;
  return true;
};
export const startWave = (game: Game) => {
  if (game.phase !== "build") return false;
  let at = 0; const queue: Game["queue"] = [];
  // The groups of a wave overlap, so the next kind arrives while the first is still on the belt.
  for (const [kind, count, gap] of game.level.waves[game.wave]) { for (let i = 0; i < count; i++) queue.push({ kind, at: at + i * gap }); at += count * gap * 0.75; }
  game.queue = queue.sort((a, b) => a.at - b.at); game.clock = 0; game.phase = "wave"; game.wave++;
  return true;
};
/** Sends every problem back along the belt. */
export const rollBack = (game: Game) => {
  if (game.phase !== "wave" || game.rollback > 0) return false;
  for (const unit of game.units) if (unit.kind !== "clean" && !unit.fixed) unit.travelled = Math.max(0, unit.travelled - ROLLBACK_CELLS);
  game.rollback = ROLLBACK_WAIT;
  return true;
};

const spawn = (game: Game, kind: UnitKind, travelled = 0): Unit => {
  const hp = kind === "clean" ? 1 : Math.round(PROBLEMS[kind].hp * game.level.toughness * (1 + (game.wave - 1) * 0.2));
  const unit: Unit = { id: game.nextId++, kind, hp, max: hp, travelled, fixed: kind === "clean", slowed: 0, seen: kind !== "hidden", copied: false, done: false };
  game.units.push(unit);
  return unit;
};

/** Moves the game on by `dt` seconds. */
export const step = (game: Game, dt: number) => {
  if (over(game)) return;
  game.time += dt; game.rollback = Math.max(0, game.rollback - (game.phase === "wave" ? dt : 0));
  if (game.phase === "wave") { game.clock += dt; while (game.queue.length && game.queue[0].at <= game.clock) spawn(game, game.queue.shift()!.kind); }

  const { level: { path }, length } = game;
  for (const unit of [...game.units]) {
    const problem = unit.kind === "clean" ? null : PROBLEMS[unit.kind];
    unit.travelled += (unit.fixed ? CLEAN_SPEED : problem!.speed * (1 - unit.slowed)) * dt; unit.slowed = 0;
    if (unit.kind === "dup" && !unit.copied && !unit.fixed && unit.travelled > length * 0.4) { unit.copied = true; const copy = spawn(game, "dup", unit.travelled - 0.7); copy.copied = true; copy.hp = copy.max = unit.hp; }
    if (unit.travelled < length) continue;
    unit.done = true;
    if (unit.fixed) { const pays = problem ? problem.pays : 4; game.credits += pays; game.events.push({ type: "arrive", pays }); }
    else {
      const kind = unit.kind as ProblemId; game.trust = Math.max(0, game.trust - problem!.trust); game.missed[kind] = (game.missed[kind] ?? 0) + 1;
      if (kind === "cost") game.credits = Math.max(0, game.credits - 40);
      game.events.push({ type: "leak", kind, trust: problem!.trust });
    }
  }
  game.units = game.units.filter((unit) => !unit.done);

  // Furthest along first: that is the one closest to doing harm.
  const problems = game.units.filter((unit) => !unit.fixed && unit.travelled > 0.6).map((unit) => ({ unit, ...pointAt(path, unit.travelled) })).sort((a, b) => b.unit.travelled - a.unit.travelled);
  const reach = (pad: number, tool: Built) => problems.filter(({ x, y }) => Math.hypot(x - game.pads[pad][0], y - game.pads[pad][1]) <= rangeOf(tool));
  for (const { unit } of problems) if (unit.kind === "hidden") unit.seen = false;
  game.tools.forEach((tool, pad) => { if (tool && TOOLS[tool.kind].reveals) for (const { unit } of reach(pad, tool)) unit.seen = true; });

  game.tools.forEach((tool, pad) => {
    if (!tool) return;
    const { every, power, targets, splash, slow, strong } = TOOLS[tool.kind]; if (!every) return;
    const inReach = reach(pad, tool).filter(({ unit }) => unit.seen && !unit.fixed);
    if (slow) for (const { unit } of inReach) unit.slowed = Math.max(unit.slowed, (slow + (tool.tier - 1) * 0.07) * (unit.kind === "boss" ? 0.5 : 1));
    tool.aim = inReach[0]?.unit.id ?? null; tool.wait -= dt;
    if (tool.wait > 0 || !inReach.length) return;
    const boost = game.tools.reduce((most, other, at) => {
      const extra = other && TOOLS[other.kind].boost;
      return other && extra && Math.hypot(game.pads[at][0] - game.pads[pad][0], game.pads[at][1] - game.pads[pad][1]) <= rangeOf(other) + 0.5 ? Math.max(most, extra + (other.tier - 1) * 0.2) : most;
    }, 0);
    tool.wait = every / (1 + boost);
    const work = power * 1.75 ** (tool.tier - 1);
    // A tool looks for the problem it is best at before it takes the nearest one.
    const ordered = [...inReach.filter(({ unit }) => strong.includes(unit.kind as ProblemId)), ...inReach.filter(({ unit }) => !strong.includes(unit.kind as ProblemId))];
    const first = ordered[0]; const hits = splash ? inReach.filter(({ x, y }) => Math.hypot(x - first.x, y - first.y) <= splash) : ordered.slice(0, targets);
    for (const { unit, x, y } of hits) {
      const kind = unit.kind as ProblemId; unit.hp -= work * (strong.includes(kind) ? 2 : WRONG_TOOL);
      if (!splash || unit === first.unit) game.events.push({ type: "shot", pad, unit: unit.id, kind: tool.kind, x, y });
      if (unit.hp <= 0 && !unit.fixed) { unit.fixed = true; unit.hp = 0; unit.seen = true; game.fixed++; game.events.push({ type: "fixed", kind, x, y }); }
    }
  });

  if (game.trust <= 0) { game.phase = "lost"; game.events.push({ type: "end", won: false }); return; }
  if (game.phase === "wave" && !game.queue.length && !game.units.length) {
    const last = game.wave === game.level.waves.length; const bonus = last ? 0 : 25 + game.wave * 10;
    game.credits += bonus; game.phase = last ? "won" : "build"; game.events.push({ type: "wave", done: last, bonus });
    if (last) game.events.push({ type: "end", won: true });
  }
};
