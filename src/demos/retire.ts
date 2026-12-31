/** The rules of "Retire the old accounts": users show up when they read, and can only be switched between two reads. A second is a day. */
export const LAST = 24;
/** Every user reads at least once in this many days. */
export const SEEN = 14;
export const READ = 1;
export const PASS = 2;
type Plan = [name: string, first: number, every: number];
export const ACCOUNTS: Plan[][] = [
  [["Daily copy", 0.6, 2.5], ["Finance views", 2, 3.4], ["Feature job", 4.5, 3], ["Month-end script", 11.5, 6]],
  [["Hourly load", 0.5, 2], ["Sales notebook", 1.6, 2.8], ["Backup job", 5, 4], ["Partner export", 8, 2.6], ["Old server", 13, 5]],
  [["Event stream", 0.4, 1.8], ["Risk views", 1.2, 2.3], ["Image archive", 3, 3.2], ["Test pipeline", 6, 2.1], ["Audit report", 10, 4], ["Quarterly job", 13.4, 6]],
];
export type User = { name: string; next: number; every: number; reading: number; seen: number | null; moved: boolean; stuck: number };
const users = (index: number): User[] => ACCOUNTS[index].map(([name, first, every]) => ({ name, next: first, every, reading: 0, seen: null, moved: false, stuck: 0 }));
export const createRetire = () => ({ index: 0, day: 0, users: users(0), found: 0, broken: 0, clean: 0, wait: 0, said: null as { text: string; good: boolean } | null, done: false });
export type Retire = ReturnType<typeof createRetire>;
/** The users that have shown up, in that order. */
export const visible = (game: Retire) => game.users.filter(({ seen }) => seen !== null).sort((a, b) => a.seen! - b.seen!);

export const move = (game: Retire, user: User | undefined) => {
  if (!user || game.done || game.wait > 0 || user.moved || user.stuck > 0) return false;
  if (user.reading > 0) { user.stuck = 3; game.broken++; game.said = { good: false, text: `${user.name} was in the middle of a read and broke. Switch it between two reads.` }; return false; }
  user.moved = true; game.said = null; return true;
};
export const retire = (game: Retire) => {
  if (game.done || game.wait > 0) return; const left = game.users.filter(({ moved }) => !moved); const unknown = left.filter(({ seen }) => seen === null); game.broken += left.length; if (!left.length) game.clean++;
  game.said = left.length ? { good: false, text: `${left.length === 1 ? "One user" : `${left.length} users`} broke: ${left.map(({ name }) => name).join(", ")}.${unknown.length ? ` ${unknown.length === 1 ? "One" : unknown.length} had not shown up yet.` : ""}` } : { good: true, text: "Retired. Every user was already on the new account, so nobody noticed." }; game.wait = left.length ? 3.2 : 1.8;
};
export const step = (game: Retire, dt: number) => {
  if (game.done) return;
  if (game.wait > 0) { game.wait -= dt; if (game.wait > 0) return; game.index++; if (game.index >= ACCOUNTS.length) { game.done = true; return; } Object.assign(game, { day: 0, users: users(game.index), found: 0, said: null }); return; }
  game.day += dt;
  for (const user of game.users) {
    user.stuck = Math.max(0, user.stuck - dt); user.reading = Math.max(0, user.reading - dt); user.next -= dt;
    if (user.next <= 0) { user.next += user.every; user.reading = READ; if (user.seen === null) user.seen = game.found++; }
  }
  if (game.day >= LAST) retire(game);
};
