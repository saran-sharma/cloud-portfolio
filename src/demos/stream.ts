/** The rules of "Keep the dashboard true": rows run through a pipeline, and some of them are copies, empty or lost. */
export type Kind = "good" | "copy" | "empty";
export type Row = { id: number; at: number; kind: Kind; gone: number | null; how?: "fixed" | "lost" | "arrived" };
export type Rule = "dedupe" | "quality" | "backfill";
export const RULES: { id: Rule; name: string; cost: number; does: string }[] = [
  { id: "dedupe", name: "One row per key", cost: 5, does: "Silver drops every copy" },
  { id: "quality", name: "Quality gate", cost: 5, does: "Silver sets empty rows aside" },
  { id: "backfill", name: "Backfill", cost: 5, does: "Closes leaks and reloads lost rows" },
];
export const LENGTH = 60;
/** Where Silver sits along the pipeline, from 0 to 1. */
export const SILVER = 0.52;
export const LEAKS = [0.14, 0.3, 0.72];

export const createStream = () => ({
  time: 0, rows: [] as Row[], next: 0.4, id: 0, leak: null as number | null, leakAt: 9, credits: 0, rules: [] as Rule[],
  expected: 0, wrong: { copy: 0, empty: 0, lost: 0 }, caught: 0, done: false,
});
export type Stream = ReturnType<typeof createStream>;

export const errors = ({ wrong }: Stream) => wrong.copy + wrong.empty + wrong.lost;
/** What the visitor's dashboard shows. Lost rows are missing from it, bad ones are counted in. */
export const shown = (game: Stream) => game.expected - game.wrong.lost + game.wrong.copy + game.wrong.empty;

const remove = (row: Row, time: number, how: Row["how"]) => { row.gone = time; row.how = how; };

export const step = (game: Stream, dt: number, random: () => number = Math.random) => {
  if (game.done) return;
  game.time += dt; const heat = Math.min(1, game.time / LENGTH); const has = (rule: Rule) => game.rules.includes(rule);
  if (game.time < LENGTH) {
    game.next -= dt;
    if (game.next <= 0) {
      game.next = 0.62 - heat * 0.3; const roll = random(); const bad = 0.2 + heat * 0.22;
      const kind: Kind = roll < bad / 2 ? "copy" : roll < bad ? "empty" : "good"; game.rows.push({ id: game.id++, at: 0, kind, gone: null });
    }
    if (game.leak === null && !has("backfill") && game.time >= game.leakAt) { game.leak = LEAKS[Math.floor(random() * LEAKS.length) % LEAKS.length]; game.leakAt = Infinity; }
  }
  const pace = 0.1 + heat * 0.05;
  for (const row of game.rows) {
    if (row.gone !== null) continue;
    const before = row.at; row.at += pace * dt; const passed = (place: number) => before < place && row.at >= place;
    if (row.kind === "good" && game.leak !== null && passed(game.leak)) { remove(row, game.time, "lost"); game.expected++; game.wrong.lost++; }
    else if (passed(SILVER) && ((row.kind === "copy" && has("dedupe")) || (row.kind === "empty" && has("quality")))) remove(row, game.time, "fixed");
    else if (row.at >= 1) { remove(row, game.time, "arrived"); if (row.kind === "good") game.expected++; else game.wrong[row.kind]++; }
  }
  game.rows = game.rows.filter(({ gone }) => gone === null || game.time - gone < 0.6);
  if (game.time >= LENGTH && !game.rows.some(({ gone }) => gone === null)) game.done = true;
};

/** Takes one row out by hand. A good one is then missing. */
export const pick = (game: Stream, id: number) => {
  const row = game.rows.find((one) => one.id === id && one.gone === null); if (!row || game.done) return null;
  if (row.kind === "good") { remove(row, game.time, "lost"); game.expected++; game.wrong.lost++; return "good" as const; }
  remove(row, game.time, "fixed"); game.caught++; game.credits++; return row.kind;
};
export const closeLeak = (game: Stream) => { if (game.leak === null) return false; game.leak = null; game.leakAt = game.time + 9; game.credits++; return true; };
/** Adds a rule. Running it again over the old data also repairs what already got through. */
export const addRule = (game: Stream, id: Rule) => {
  const { cost } = RULES.find((rule) => rule.id === id)!; if (game.done || game.rules.includes(id) || game.credits < cost) return false;
  game.credits -= cost; game.rules.push(id);
  if (id === "dedupe") game.wrong.copy = 0; if (id === "quality") game.wrong.empty = 0;
  if (id === "backfill") { game.wrong.lost = 0; game.leak = null; }
  return true;
};
/** The faulty row closest to the dashboard, for playing with the keyboard. */
export const nextFault = (game: Stream) => game.rows.filter(({ gone, kind }) => gone === null && kind !== "good").sort((a, b) => b.at - a.at)[0];
