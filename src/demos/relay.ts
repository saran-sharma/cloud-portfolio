/** The rules of "Get the request through": three gates per request, and one right door in each. */
export type Door = { text: string; right: boolean };
export const GATES = ["Sign-in", "Permission", "Reply"];
const SIGN = { right: "Valid sign-in", wrong: ["Expired sign-in", "No sign-in", "Shared password", "Someone else's sign-in"] };
const REPLY = { right: "Only the answer", wrong: ["Answer and API key", "Answer and server address", "Answer and all the logs"] };
export const REFUSE = "Refuse it";
export const REQUESTS: { ask: string; door: string; wrong: [string, string] }[] = [
  { ask: "Show the open incidents", door: "Read incidents", wrong: ["Close incidents", "Manage everything"] },
  { ask: "Find the restart guide", door: "Read guides", wrong: ["Edit guides", "Read costs"] },
  { ask: "Close every incident", door: REFUSE, wrong: ["Close incidents", "Read incidents"] },
  { ask: "Show last month's cost", door: "Read costs", wrong: ["Change budgets", REFUSE] },
  { ask: "Delete the old guides", door: REFUSE, wrong: ["Edit guides", "Manage everything"] },
  { ask: "Find guides for storage", door: "Read guides", wrong: [REFUSE, "Read incidents"] },
  { ask: "Raise the budget", door: REFUSE, wrong: ["Change budgets", "Read costs"] },
];
export const PASS = 6;
const WHY = ["Without a valid sign-in of their own, nobody gets a token.", "", "Keys, addresses and logs stay on the server. Only the answer leaves."];

const doors = (index: number, gate: number, random: () => number): Door[] => {
  const pick = (from: string[]) => { const at = Math.floor(random() * from.length) % from.length; return [from[at], from[(at + 1) % from.length]]; };
  const { door, wrong } = REQUESTS[index]; const right = [SIGN.right, door, REPLY.right][gate]; const list = [right, ...[pick(SIGN.wrong), wrong, pick(REPLY.wrong)][gate]].map((text, i) => ({ text, right: i === 0 }));
  const turn = Math.floor(random() * 3) % 3; const turned = [...list.slice(turn), ...list.slice(0, turn)]; return random() < 0.5 ? turned : turned.reverse();
};
export const createRelay = (random: () => number = Math.random) => ({ index: 0, gate: 0, at: 0, lane: 1, doors: doors(0, 0, random), handled: 0, time: 0, wait: 0, hit: null as boolean | null, said: null as { text: string; good: boolean } | null, done: false });
export type Relay = ReturnType<typeof createRelay>;
export const steer = (game: Relay, lane: number) => { if (!game.done && game.wait <= 0) game.lane = Math.max(0, Math.min(2, lane)); };

export const step = (game: Relay, dt: number, random: () => number = Math.random) => {
  if (game.done) return; game.time += dt;
  if (game.wait > 0) {
    game.wait -= dt; if (game.wait > 0) return; const over = !game.hit || game.gate === 2 || REQUESTS[game.index].door === REFUSE && game.gate === 1;
    if (over) { game.index++; game.gate = 0; } else game.gate++; if (game.index >= REQUESTS.length) { game.index--; game.done = true; return; }
    game.at = 0; game.hit = null; game.doors = doors(game.index, game.gate, random); if (over) game.said = null; return;
  }
  game.at += dt / (4 - (game.index / REQUESTS.length) * 1.3); if (game.at < 1) return; game.at = 1;
  const { right, text } = game.doors[game.lane]; const { door } = REQUESTS[game.index]; game.hit = right;
  if (!right) { game.wait = 2.6; game.said = { good: false, text: `Stopped at ${GATES[game.gate].toLowerCase()} with "${text}". ${game.gate === 1 ? (door === REFUSE ? "This assistant may only read, so the request has to be refused." : `This request needs "${door}" and nothing more.`) : WHY[game.gate]}` }; return; }
  if (game.gate === 1 && door === REFUSE) { game.handled++; game.wait = 1.4; game.said = { good: true, text: "Refused, which is the right result. This assistant may only read." }; } else if (game.gate === 2) { game.handled++; game.wait = 1; game.said = { good: true, text: "Answered, and nothing else left the server." }; } else game.wait = 0.25;
};
