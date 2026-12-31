/** The rules of "Load a source that keeps changing": batches fall towards a table and have to fit it when they land. */
export type Tool = "column" | "replace" | "date";
export type Batch = { day: number; extra: number; undated: boolean; replace: boolean; dated: boolean };
export type Landed = { day: number; extra: number; ok: boolean };
export const BASE = 45;
export const PASS = 13;
/** Day, new columns the source sends by then, and whether the date is missing. A repeated day is a rerun. */
const PLAN: [number, number, boolean?][] = [
  [1, 0], [2, 1], [3, 1], [3, 1], [4, 1, true], [5, 2], [6, 3], [6, 3], [7, 3, true], [8, 4, true], [8, 4], [9, 5], [10, 5, true], [10, 6], [11, 6, true], [11, 6],
];
export const TOTAL = PLAN.length;

export const createLoader = () => ({ index: 0, y: 0, batch: make(0), extra: 0, table: [] as Landed[], right: 0, flash: null as { text: string; good: boolean } | null, shake: 0, wait: 0, done: false });
export type Loader = ReturnType<typeof createLoader>;
function make(index: number): Batch { const [day, extra, undated = false] = PLAN[index]; return { day, extra, undated, replace: false, dated: false }; }

/** What still has to happen before the falling batch fits. */
export const needs = ({ batch, extra, table }: Loader): Tool[] => [
  ...(batch.extra > extra ? ["column" as const] : []),
  ...(batch.undated && !batch.dated ? ["date" as const] : []),
  ...(table.some(({ day }) => day === batch.day) && !batch.replace ? ["replace" as const] : []),
];
const WHY: Record<Tool, string> = { column: "a new column had nowhere to go, so its values were lost", date: "the rows have no date, so nobody knows their day", replace: "that day was already loaded, so its rows are in there twice" };
const TWICE: Record<Tool, string> = { column: "The table already has every column in this batch.", date: "This batch already has its date.", replace: "That day is not in the table yet." };

export const apply = (game: Loader, tool: Tool) => {
  if (game.done || game.wait > 0) return false;
  if (!needs(game).includes(tool)) { game.shake = 0.35; game.y = Math.min(0.97, game.y + 0.12); game.flash = { text: `Not needed. ${TWICE[tool]}`, good: false }; return false; }
  if (tool === "column") game.extra++; if (tool === "date") game.batch.dated = true; if (tool === "replace") game.batch.replace = true; game.flash = null; return true;
};
const land = (game: Loader) => {
  const missing = needs(game); const ok = missing.length === 0; const { day, extra, replace } = game.batch;
  if (replace) game.table = game.table.filter((one) => one.day !== day);
  game.table.push({ day, extra: Math.min(extra, game.extra), ok }); if (ok) game.right++;
  // A repair by hand puts the column in afterwards, so one miss does not spoil every later batch.
  game.extra = Math.max(game.extra, extra); game.flash = { good: ok, text: ok ? `Day ${day} loaded.` : `Day ${day} is damaged: ${missing.map((tool) => WHY[tool]).join(", and ")}.` }; game.wait = ok ? 0.45 : 1.6; game.y = 1;
};
export const drop = (game: Loader) => { if (!game.done && game.wait <= 0) land(game); };
export const step = (game: Loader, dt: number) => {
  if (game.done) return; game.shake = Math.max(0, game.shake - dt);
  if (game.wait > 0) { game.wait -= dt; if (game.wait > 0) return; game.index++; if (game.index >= TOTAL) { game.done = true; return; } game.batch = make(game.index); game.y = 0; return; }
  game.y += dt / (8 - (game.index / TOTAL) * 3.6); if (game.y >= 1) land(game);
};
