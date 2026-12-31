export type LevelId = "intake" | "platform" | "devops" | "incidents" | "cost" | "month-end";
export type ToolId = "gate" | "merge" | "spark" | "watermark" | "monitor" | "cicd";
export type ProblemId = "null" | "dup" | "late" | "surge" | "hidden" | "cost" | "boss";
export type UnitKind = ProblemId | "clean";
export type Point = [x: number, y: number];

export type Tool = {
  name: string; does: string; cost: number; range: number;
  /** Seconds between shots, and how much of a problem one shot fixes. */
  every: number; power: number;
  /** How many problems one shot reaches. */
  targets: number;
  splash?: number; slow?: number; reveals?: boolean; boost?: number;
  strong: ProblemId[]; colour: string;
};
export const TOOLS: Record<ToolId, Tool> = {
  gate: { name: "Quality gate", does: "Checks one row at a time, quickly. Best against missing values.", cost: 60, range: 2.2, every: 0.55, power: 8, targets: 1, strong: ["null"], colour: "#ffc14d" },
  merge: { name: "Delta MERGE", does: "Fixes two problems at once. Best against duplicates.", cost: 80, range: 2.1, every: 0.8, power: 9, targets: 2, strong: ["dup"], colour: "#ff8a3d" },
  watermark: { name: "Watermark", does: "Slows everything in reach. Best against late data.", cost: 70, range: 2.1, every: 0.5, power: 3, targets: 3, slow: 0.45, strong: ["late"], colour: "#38d6ff" },
  spark: { name: "Spark pool", does: "Works on a whole crowd at once. Best against volume spikes.", cost: 120, range: 2.3, every: 1.4, power: 17, targets: 1, splash: 1.1, strong: ["surge", "boss"], colour: "#ff5a36" },
  monitor: { name: "Azure Monitor", does: "Long reach, and the only tool that reveals silent errors.", cost: 90, range: 3.6, every: 1.5, power: 24, targets: 1, reveals: true, strong: ["hidden", "cost"], colour: "#4f8dff" },
  cicd: { name: "CI/CD pipeline", does: "Fixes nothing itself. Tools beside it work faster.", cost: 100, range: 2.4, every: 0, power: 0, targets: 0, boost: 0.35, strong: [], colour: "#43e0a0" },
};

export type Problem = { name: string; about: string; hp: number; speed: number; trust: number; pays: number; colour: string; size: number };
export const PROBLEMS: Record<ProblemId, Problem> = {
  null: { name: "Missing values", about: "Rows with empty fields.", hp: 26, speed: 0.95, trust: 4, pays: 7, colour: "#b9a7ff", size: 0.34 },
  dup: { name: "Duplicates", about: "Each one copies itself halfway along.", hp: 32, speed: 0.9, trust: 4, pays: 7, colour: "#ff9a3d", size: 0.34 },
  late: { name: "Late data", about: "Arrives in a rush.", hp: 30, speed: 1.75, trust: 4, pays: 8, colour: "#38d6ff", size: 0.3 },
  surge: { name: "Volume spikes", about: "Huge and slow.", hp: 170, speed: 0.55, trust: 12, pays: 22, colour: "#ff5a4d", size: 0.55 },
  hidden: { name: "Silent errors", about: "No tool can touch them until Azure Monitor sees them.", hp: 44, speed: 0.85, trust: 8, pays: 12, colour: "#8c93a8", size: 0.34 },
  cost: { name: "Runaway queries", about: "Each burns 40 credits if it gets through.", hp: 78, speed: 0.8, trust: 5, pays: 14, colour: "#5fe07a", size: 0.4 },
  boss: { name: "Month-end load", about: "Everything at once.", hp: 1150, speed: 0.4, trust: 45, pays: 90, colour: "#ff3d6e", size: 0.85 },
};

export type Wave = [kind: UnitKind, count: number, gap: number][];
export type Level = {
  id: LevelId; title: string; story: string; lesson: string; path: Point[]; tools: ToolId[]; credits: number;
  /** How much harder each problem is to fix than on the first level. */
  toughness: number; waves: Wave[];
  /** The case study behind the level. */
  project: string; real: string;
};
/** The board, in cells. The path runs from the left edge to the dashboard on the right. */
export const BOARD = { width: 16, height: 9 };
export const PADS = 10;

export const LEVELS: Level[] = [
  {
    id: "intake", title: "Getting data in", story: "Rows arrive from source systems with gaps and duplicates in them.",
    lesson: "Check data where it enters. A gap caught at the door never reaches a report.",
    path: [[-1, 2], [4, 2], [4, 6.5], [9, 6.5], [9, 2], [13, 2], [13, 5.5], [16, 5.5]], tools: ["gate", "merge"], credits: 200, toughness: 0.9,
    waves: [[["clean", 3, 1], ["null", 5, 1.3]], [["null", 9, 0.95], ["clean", 3, 0.8]], [["dup", 6, 1.3], ["clean", 3, 0.8]], [["null", 8, 0.7], ["dup", 6, 0.9]], [["dup", 10, 0.7], ["null", 14, 0.45]]],
    project: "fmcp-dashboard", real: "On my metrics platform, 964,111 rows were validated after data quality fixes.",
  },
  {
    id: "platform", title: "Azure platform", story: "Storage and compute have to survive sudden volume.",
    lesson: "One big job needs different capacity from many small ones. Size for the load you have.",
    path: [[-1, 7], [3, 7], [3, 2], [7, 2], [7, 7], [11, 7], [11, 2], [16, 2]], tools: ["gate", "merge", "spark"], credits: 240, toughness: 1.15,
    waves: [[["clean", 3, 0.8], ["null", 9, 0.9]], [["surge", 2, 4], ["dup", 5, 1]], [["null", 12, 0.5], ["surge", 2, 3]], [["dup", 10, 0.7], ["surge", 3, 2.6]], [["surge", 5, 2.2], ["null", 16, 0.4]]],
    project: "storage-modernization", real: "I assessed storage across Azure subscriptions to plan the move from Gen1 to ADLS Gen2.",
  },
  {
    id: "devops", title: "DevOps and automation", story: "Releases never stop, and late data turns up in a rush.",
    lesson: "Automation does not fix a problem by itself. It makes everything around it faster.",
    path: [[-1, 4.5], [2.5, 4.5], [2.5, 1.5], [6.5, 1.5], [6.5, 7.5], [10.5, 7.5], [10.5, 1.5], [14, 1.5], [14, 5], [16, 5]], tools: ["gate", "merge", "spark", "watermark", "cicd"], credits: 260, toughness: 1.3,
    waves: [[["clean", 3, 0.8], ["late", 6, 1.1]], [["late", 12, 0.6], ["null", 8, 0.7]], [["dup", 10, 0.7], ["late", 8, 0.6]], [["surge", 3, 2.6], ["late", 14, 0.45]], [["dup", 12, 0.5], ["late", 16, 0.35], ["surge", 3, 2]]],
    project: "access-review", real: "My PowerShell runbooks on Azure Automation produce access review reports and audit evidence.",
  },
  {
    id: "incidents", title: "AI and incident intelligence", story: "Some errors raise no alarm at all.",
    lesson: "You cannot fix what you cannot see. Watch first, then act on the evidence.",
    path: [[-1, 1.5], [5, 1.5], [5, 4.5], [1.8, 4.5], [1.8, 7.5], [9, 7.5], [9, 2.5], [13, 2.5], [13, 7], [16, 7]], tools: ["gate", "merge", "spark", "watermark", "monitor"], credits: 280, toughness: 1.15,
    waves: [[["null", 8, 0.8], ["hidden", 2, 1.5]], [["hidden", 6, 1.1], ["dup", 6, 0.8]], [["late", 12, 0.5], ["hidden", 7, 0.8]], [["surge", 3, 2.4], ["hidden", 9, 0.7]], [["hidden", 14, 0.5], ["dup", 10, 0.6], ["surge", 3, 2]]],
    project: "incident-intelligence", real: "My incident design pairs KQL with AI agents, and an engineer validates every conclusion.",
  },
  {
    id: "cost", title: "Monitoring and cost", story: "Runaway queries burn the budget you need for repairs.",
    lesson: "Cost is a signal too. A query nobody watches is a leak.",
    path: [[-1, 7.5], [13.5, 7.5], [13.5, 4.5], [2.5, 4.5], [2.5, 1.5], [16, 1.5]], tools: ["gate", "merge", "spark", "watermark", "monitor", "cicd"], credits: 260, toughness: 1.3,
    waves: [[["cost", 3, 1.8], ["null", 8, 0.7]], [["cost", 5, 1.3], ["dup", 8, 0.7]], [["hidden", 8, 0.8], ["cost", 6, 1]], [["surge", 4, 2], ["cost", 8, 0.8], ["late", 10, 0.4]], [["cost", 12, 0.6], ["hidden", 12, 0.5], ["surge", 4, 1.8]]],
    project: "operational-health", real: "I automated Azure cost and operational health reporting down to subscription and resource level.",
  },
  {
    id: "month-end", title: "Month-end", story: "The whole job at once. Everything arrives together.",
    lesson: "No single tool runs a platform. The job is knowing which one the moment needs.",
    path: [[-1, 4.5], [1.8, 4.5], [1.8, 1.5], [8, 1.5], [8, 4.5], [4.8, 4.5], [4.8, 7.5], [11.2, 7.5], [11.2, 1.5], [14.2, 1.5], [14.2, 5], [16, 5]], tools: ["gate", "merge", "spark", "watermark", "monitor", "cicd"], credits: 300, toughness: 1.35,
    waves: [[["null", 10, 0.6], ["dup", 8, 0.7]], [["late", 14, 0.4], ["hidden", 6, 0.9]], [["surge", 4, 2], ["cost", 6, 0.9]], [["hidden", 10, 0.6], ["dup", 14, 0.5], ["late", 12, 0.4]], [["surge", 6, 1.6], ["cost", 8, 0.7], ["null", 16, 0.3]], [["boss", 1, 1], ["late", 16, 0.5], ["dup", 14, 0.5], ["hidden", 8, 0.7]]],
    project: "fmcp-dashboard", real: "All 3,499 date and metric pairs on my platform were reconciled against the accepted dashboard.",
  },
];
export const getLevel = (id: LevelId) => LEVELS.find((level) => level.id === id)!;
export const isLevelId = (id: string | null): id is LevelId => LEVELS.some((level) => level.id === id);

export const pathLength = (path: Point[]) => path.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - path[i][0], y - path[i][1]), 0);
/** A place on the path, `distance` cells from its start. */
export const pointAt = (path: Point[], distance: number): { x: number; y: number; angle: number } => {
  let left = Math.max(0, distance);
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1]; const [bx, by] = path[i]; const length = Math.hypot(bx - ax, by - ay);
    if (left <= length || i === path.length - 1) { const t = Math.min(1, left / length); return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, angle: Math.atan2(by - ay, bx - ax) }; }
    left -= length;
  }
  return { x: path[0][0], y: path[0][1], angle: 0 };
};

/** The places to build: beside the path, where a tool reaches the most of it, and never too close together. */
export const padsFor = (path: Point[]): Point[] => {
  const steps = Array.from({ length: Math.floor(pathLength(path) / 0.25) }, (_, i) => pointAt(path, i * 0.25)).filter(({ x }) => x > 0 && x < 15.2);
  const spots: { at: Point; reach: number }[] = [];
  for (let x = 0.75; x <= BOARD.width - 1.5; x += 0.25) for (let y = 0.5; y <= BOARD.height - 0.5; y += 0.25) {
    const gaps = steps.map((step) => Math.hypot(step.x - x, step.y - y)); const near = Math.min(...gaps);
    if (near >= 1.05 && near <= 1.5) spots.push({ at: [x, y], reach: gaps.filter((gap) => gap < 2.2).length });
  }
  const chosen: Point[] = [];
  for (const { at } of spots.sort((a, b) => b.reach - a.reach || a.at[0] - b.at[0] || a.at[1] - b.at[1])) {
    if (chosen.length < PADS && chosen.every(([x, y]) => Math.hypot(x - at[0], y - at[1]) >= 1.9)) chosen.push(at);
  }
  return chosen.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
