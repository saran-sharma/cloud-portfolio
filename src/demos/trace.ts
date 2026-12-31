/** The rules of "Find where it started": a failure passes from one service to the next, and only the first one is worth fixing. */
export const SERVICES = ["Identity", "Source files", "Network", "Pipeline", "Storage", "Spark", "SQL views", "Dashboard"];
/** From a service to the one that depends on it. */
export const LINKS: [number, number][] = [[0, 3], [1, 3], [3, 4], [2, 4], [4, 5], [5, 6], [6, 7]];
/** `also` was unusual at the same time and caused nothing. `ai` is what the assistant suggests. */
export const INCIDENTS: { cause: number; also?: number; ai: number }[] = [{ cause: 4, ai: 4 }, { cause: 0, ai: 4 }, { cause: 5, also: 2, ai: 2 }, { cause: 3, ai: 3 }, { cause: 6, also: 0, ai: 0 }, { cause: 2, also: 1, ai: 1 }];
export const PASS = 5;
export const patience = (index: number) => 20 - index * 1.2;
const next = (service: number) => LINKS.find(([from]) => from === service)?.[1];

export const createTrace = () => ({ index: 0, left: patience(0), known: [7], asking: null as { service: number; left: number } | null, tried: [] as number[], fixed: 0, wait: 0, time: 0, said: null as { text: string; good: boolean } | null, done: false });
export type Trace = ReturnType<typeof createTrace>;
export const incident = (game: Trace) => INCIDENTS[Math.min(game.index, INCIDENTS.length - 1)];
export const unusual = (game: Trace, service: number) => { const { cause, also } = incident(game); let at: number | undefined = cause; while (at !== undefined) { if (at === service) return true; at = next(at); } return service === also; };

const finish = (game: Trace, good: boolean, text: string) => { game.said = { good, text }; game.wait = good ? 2 : 3.2; game.asking = null; if (good) game.fixed++; };
export const ask = (game: Trace, service: number) => { if (game.done || game.wait > 0 || game.asking || game.known.includes(service)) return false; game.asking = { service, left: 0.55 }; return true; };
export const fix = (game: Trace, service: number) => {
  if (game.done || game.wait > 0) return false; const { cause, also } = incident(game); const name = SERVICES[service];
  if (service === cause) { finish(game, true, `Fixed. It started at ${name}, and everything after it recovered.`); return true; }
  if (!game.tried.includes(service)) game.tried.push(service); if (!game.known.includes(service)) game.known.push(service); game.left -= 4;
  game.said = { good: false, text: service === also ? `${name} was unusual at the same time, but ${SERVICES[next(service)!]} right after it was normal, so it caused nothing.` : unusual(game, service) ? `${name} came back and failed again. Something before it is broken.` : `${name} was working. The restart only interrupted it.` }; return false;
};
/** Asks an unknown service, and fixes a known one. */
export const choose = (game: Trace, service: number) => { if (game.known.includes(service)) fix(game, service); else ask(game, service); };
export const step = (game: Trace, dt: number) => {
  if (game.done) return; game.time += dt;
  if (game.wait > 0) { game.wait -= dt; if (game.wait > 0) return; game.index++; if (game.index >= INCIDENTS.length) { game.done = true; return; } Object.assign(game, { left: patience(game.index), known: [7], tried: [], said: null }); return; }
  if (game.asking) { game.asking.left -= dt; if (game.asking.left <= 0) { game.known.push(game.asking.service); game.asking = null; } }
  game.left -= dt; if (game.left <= 0) { game.left = 0; finish(game, false, `Too late, customers noticed. It started at ${SERVICES[incident(game).cause]}.`); }
};
