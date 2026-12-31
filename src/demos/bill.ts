/** The rules of "Wire the bill": every resource costs money all the time, and the work it does says which team it belongs to. */
export const TEAMS = ["Ingestion", "Reporting", "Data science"];
const WORK = [["loads the daily files", "copies source tables", "lands new events"], ["fills the weekly report", "refreshes the dashboard", "serves the summary"], ["trains the forecast", "tests the model", "builds features"]];
const NAMES = ["Spark pool", "SQL database", "Storage", "Notebook", "Cluster"];
export const LENGTH = 60;
export const PASS = 75;
export type Resource = { name: string; version: number; team: number; work: string; cable: number | null; next: number; changed: number };
export type Coin = { from: number; to: number | null; right: boolean; at: number };

const job = (random: () => number, not?: Resource) => { let team = Math.floor(random() * 3) % 3; if (not && team === not.team) team = (team + 1) % 3; return { team, work: WORK[team][Math.floor(random() * 3) % 3] }; };
export const createBill = (random: () => number = Math.random) => ({
  time: 0, resources: NAMES.map((name, i): Resource => ({ name, version: 1, ...job(random), cable: null, next: 0.3 + i * 0.17, changed: -9 })), coins: [] as Coin[], change: 11, total: 0, owned: 0, unowned: 0, wrong: 0, said: "", done: false,
});
export type Bill = ReturnType<typeof createBill>;
export const share = ({ total, owned }: Bill) => (total ? Math.round((owned / total) * 100) : 0);

export const step = (game: Bill, dt: number, random: () => number = Math.random) => {
  if (game.done) return; game.time += dt; const { resources } = game;
  resources.forEach((one, i) => {
    one.next -= dt; if (one.next > 0) return; one.next += 0.9; game.total++; const right = one.cable === one.team;
    if (right) game.owned++; else if (one.cable === null) game.unowned++; else game.wrong++; game.coins.push({ from: i, to: one.cable, right, at: 0 });
  });
  for (const coin of game.coins) coin.at += dt / 0.8; game.coins = game.coins.filter(({ at }) => at < 1);
  game.change -= dt;
  if (game.change <= 0) {
    game.change = 6.5 - (game.time / LENGTH) * 3; const one = resources[Math.floor(random() * resources.length) % resources.length]; Object.assign(one, job(random, one)); one.changed = game.time;
    // A replacement arrives without its mapping. A resource that only changes its work keeps a cable that is now wrong.
    if (random() < 0.5) { one.version++; one.cable = null; game.said = `${one.name} was replaced. The new one has no owner yet.`; } else game.said = `${one.name} does different work now. Check its cable.`;
  }
  if (game.time >= LENGTH) game.done = true;
};
export const connect = (game: Bill, resource: number, team: number) => { if (!game.done) game.resources[resource].cable = team; };
/** The next resource to look at with the keyboard: one without a cable, or else the next in line. */
export const following = ({ resources }: Bill, now: number | null) => { const order = resources.map((_, i) => ((now ?? -1) + 1 + i) % resources.length); return order.find((i) => resources[i].cable === null) ?? order[0]; };
