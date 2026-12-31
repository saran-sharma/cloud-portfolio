/** The rules of "Run the data floor": each load needs a few jobs in order, and each service does one kind of job, one load at a time. */
export const SERVICES = [
  { name: "Data Factory", does: "copies data in", takes: 2 }, { name: "ADLS Gen2", does: "keeps files", takes: 1.6 }, { name: "Databricks", does: "cleans with Spark", takes: 3 }, { name: "Synapse SQL", does: "answers SQL", takes: 2 }, { name: "Purview", does: "records origin", takes: 1.6 },
];
/** What a load asks for, by service. It never names the service. */
export const JOBS = ["Bring it in", "Keep the files", "Join the rows", "Query it", "Trace its origin"];
const PLAN: [string, number[]][] = [
  ["Sales files", [0, 1]], ["Weekly report", [0, 2, 3]], ["Audit", [4, 3]], ["Sensor data", [0, 1, 2]], ["Archive", [0, 1]], ["Forecast", [2, 1]], ["Customer list", [0, 4, 3]], ["Web events", [0, 1, 2]], ["Month end", [2, 3]], ["Partner feed", [0, 1, 4]], ["Dashboard", [2, 3]], ["Contracts", [0, 1]],
];
export const TOTAL = PLAN.length;
export const PASS = 9;
export const PATIENCE = 22;
export const SLOTS = 4;
export type Load = { name: string; jobs: number[]; slot: number; left: number; at: number | null; work: number; wrong: boolean };
export const createFloor = () => ({ time: 0, sent: 0, next: 0.4, loads: [] as Load[], delivered: 0, late: 0, said: null as { text: string; good: boolean } | null, done: false });
export type Floor = ReturnType<typeof createFloor>;

export const busy = (game: Floor, service: number) => game.loads.some(({ at }) => at === service);
export const send = (game: Floor, load: Load | undefined, service: number) => {
  if (!load || game.done || load.at !== null || !SERVICES[service]) return false;
  if (busy(game, service)) { game.said = { good: false, text: `${SERVICES[service].name} is busy with another load.` }; return false; }
  load.at = service; load.wrong = load.jobs[0] !== service; load.work = load.wrong ? 1.8 : SERVICES[service].takes; game.said = load.wrong ? { good: false, text: `${SERVICES[service].name} ${SERVICES[service].does}. It can't do "${JOBS[load.jobs[0]].toLowerCase()}".` } : null; return true;
};
/** The waiting load that runs out of time first. */
export const urgent = (game: Floor) => game.loads.filter(({ at }) => at === null).sort((a, b) => a.left - b.left)[0];
export const step = (game: Floor, dt: number) => {
  if (game.done) return; game.time += dt; game.next -= dt;
  if (game.next <= 0 && game.sent < TOTAL) {
    const slot = [0, 1, 2, 3].find((one) => !game.loads.some((load) => load.slot === one));
    if (slot !== undefined) { const [name, jobs] = PLAN[game.sent++]; game.loads.push({ name, jobs: [...jobs], slot, left: PATIENCE, at: null, work: 0, wrong: false }); game.next = 6 - (game.sent / TOTAL) * 2.2; }
  }
  for (const load of game.loads) {
    load.left -= dt; if (load.at === null) continue; load.work -= dt; if (load.work > 0) continue; load.at = null; if (load.wrong) { load.wrong = false; continue; }
    load.jobs.shift(); if (!load.jobs.length) { game.delivered++; game.said = { good: true, text: `${load.name} is ready.` }; }
  }
  game.loads = game.loads.filter((load) => { if (!load.jobs.length) return false; if (load.left > 0) return true; game.late++; game.said = { good: false, text: `${load.name} came too late.` }; return false; });
  if (game.sent >= TOTAL && !game.loads.length) game.done = true;
};
