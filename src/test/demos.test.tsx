import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { portfolio } from "@/data/portfolio";
import { Demo } from "@/demos/Demo";
import { DEMOS } from "@/demos/demos";
import { ANSWERS, RULEBOOK, VISITORS } from "@/demos/desk";
import * as bill from "@/demos/bill";
import * as floor from "@/demos/floor";
import * as loader from "@/demos/loader";
import * as relay from "@/demos/relay";
import * as retire from "@/demos/retire";
import * as stream from "@/demos/stream";
import * as trace from "@/demos/trace";

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const said = () => screen.getByRole("status").textContent;
const solved = (slug: string) => screen.queryByText(DEMOS[slug].lesson) !== null;
const open = (slug: string) => render(<Demo slug={slug} />);
afterEach(() => vi.useRealTimers());

const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** Runs a game to its end. `act` is called every `pace` seconds, like a visitor who needs that long for a move. */
const run = <T extends { done: boolean }>(game: T, step: (game: T, dt: number) => void, pace: number, act: (game: T) => void) => {
  let next = pace; for (let i = 0; i < 60 * 300 && !game.done; i++) { step(game, 1 / 60); next -= 1 / 60; if (next <= 0) { next = pace; act(game); } } expect(game.done).toBe(true); return game;
};
const SEEDS = [11, 222, 3333, 44444];

describe("the rules of the pipeline game", () => {
  /** Plays a whole game. `pace` is the seconds between two catches, and `rules` whether credits are spent. */
  const play = (pace: number, rules: boolean, seed: number) => {
    const game = stream.createStream(); const random = seeded(seed); let next = pace;
    while (!game.done) {
      stream.step(game, 1 / 60, random); next -= 1 / 60; if (next > 0) continue; next = pace;
      const fault = stream.nextFault(game); if (game.leak !== null) stream.closeLeak(game); else if (fault) stream.pick(game, fault.id);
      if (rules) stream.RULES.forEach(({ id }) => stream.addRule(game, id));
    }
    return game;
  };
  it("is lost by watching, never quite won by hand at a normal pace, and won with the rules", () => {
    for (const seed of [11, 222, 3333, 44444]) {
      expect(stream.errors(play(Infinity, false, seed))).toBeGreaterThan(20);
      expect(stream.errors(play(1.6, false, seed))).toBeGreaterThan(0);
      const won = play(1.3, true, seed); expect(won.rules).toHaveLength(3); expect(stream.errors(won)).toBe(0); expect(stream.shown(won)).toBe(won.expected);
    }
  });
  it("counts a good row taken out by mistake as missing", () => {
    const game = stream.createStream(); game.rows.push({ id: 7, at: 0.3, kind: "good", gone: null });
    expect(stream.pick(game, 7)).toBe("good"); expect(stream.shown(game)).toBe(game.expected - 1); expect(game.credits).toBe(0); expect(stream.addRule(game, "backfill")).toBe(false);
  });
});

describe("the rules of the loading game", () => {
  const play = (act: (game: loader.Loader) => void) => { const game = loader.createLoader(); while (!game.done) { if (game.wait <= 0) act(game); loader.step(game, 1 / 30); } return game; };
  it("is lost by watching and won by giving each batch what it needs", () => {
    expect(play(() => {}).right).toBeLessThan(loader.PASS);
    const won = play((game) => { loader.needs(game).forEach((tool) => loader.apply(game, tool)); loader.drop(game); });
    expect(won.right).toBe(loader.TOTAL); expect(won.extra).toBe(6); expect(new Set(won.table.map(({ day }) => day)).size).toBe(won.table.length);
  });
  it("drops the batch lower when a tool was not needed", () => {
    const game = loader.createLoader(); expect(loader.apply(game, "replace")).toBe(false); expect(game.y).toBeCloseTo(0.12); expect(game.flash?.text).toMatch(/Not needed/);
  });
});

describe("the requests at the access desk", () => {
  it("each have the answer that the rules in force give", () => {
    VISITORS.forEach(({ who, asks, register, answer }, i) => {
      const broken = [asks.role !== register.role, register.status !== "Active", !asks.reason, asks.hours > 8, asks.role === "Owner" && asks.where === "Whole subscription"];
      const found = RULEBOOK.filter((rule, j) => rule.from <= i && broken[j]).map((rule) => rule.answer);
      expect(new Set(found.length ? found : ["approve"]), who).toEqual(new Set([answer]));
    });
  });
});

describe("the rules of the cost game", () => {
  const play = (seed: number, pace: number) => { const random = seeded(seed); return run(bill.createBill(random), (game, dt) => bill.step(game, dt, random), pace, (game) => { const i = game.resources.findIndex(({ cable, team }) => cable !== team); if (i >= 0) bill.connect(game, i, game.resources[i].team); }); };
  it("is won by keeping up with the changes and lost by being slow", () => {
    for (const seed of SEEDS) { expect(bill.share(play(seed, 2))).toBeGreaterThanOrEqual(bill.PASS); expect(bill.share(play(seed, Infinity))).toBe(0); expect(bill.share(play(seed, 7))).toBeLessThan(bill.PASS); }
  });
  it("is lost by wiring once and never looking again", () => {
    for (const seed of SEEDS) { const random = seeded(seed); const game = bill.createBill(random); game.resources.forEach(({ team }, i) => bill.connect(game, i, team)); expect(bill.share(run(game, (one, dt) => bill.step(one, dt, random), Infinity, () => {}))).toBeLessThan(bill.PASS); }
  });
  it("sends every credit somewhere, and the bill doesn't depend on the wiring", () => {
    const [good, bad] = [play(11, 1), play(11, Infinity)]; expect(good.total).toBe(bad.total); expect(good.owned + good.unowned + good.wrong).toBe(good.total);
  });
});

describe("the rules of the incident game", () => {
  /** Checks from the dashboard backwards, and fixes the first service with nothing unusual before it. */
  const search = (game: trace.Trace) => {
    let at = 7; for (;;) {
      const before = trace.LINKS.filter(([, to]) => to === at).map(([from]) => from); const unknown = before.find((one) => !game.known.includes(one)); if (unknown !== undefined) { trace.ask(game, unknown); return; }
      const bad = before.find((one) => trace.unusual(game, one)); if (bad === undefined) { trace.fix(game, at); return; } at = bad;
    }
  };
  it("is won by following the evidence, and lost by trusting the assistant or by waiting", () => {
    expect(run(trace.createTrace(), trace.step, 1, search).fixed).toBe(trace.INCIDENTS.length);
    expect(run(trace.createTrace(), trace.step, 1, (game) => { trace.fix(game, trace.incident(game).ai); }).fixed).toBeLessThan(trace.PASS);
    expect(run(trace.createTrace(), trace.step, Infinity, () => {}).fixed).toBe(0);
  });
  it("never lets a coincidence look like the cause", () => {
    trace.INCIDENTS.forEach(({ also }, index) => { if (also === undefined) return; const game = { ...trace.createTrace(), index }; const after = trace.LINKS.find(([from]) => from === also)![1]; expect(trace.unusual(game, also)).toBe(true); expect(after === trace.INCIDENTS[index].cause || trace.unusual(game, after)).toBe(false); });
  });
});

describe("the rules of the storage game", () => {
  const tidy = (patient: boolean) => (game: retire.Retire) => { const idle = retire.visible(game).find(({ moved, reading, stuck }) => !moved && !reading && !stuck); if (idle) retire.move(game, idle); else if (retire.visible(game).every(({ moved }) => moved) && (!patient || game.day > retire.SEEN)) retire.retire(game); };
  it("is won by waiting for the rare users, and lost by retiring too soon or not at all", () => {
    const won = run(retire.createRetire(), retire.step, 0.8, tidy(true)); expect(won.broken).toBe(0); expect(won.clean).toBe(3);
    expect(run(retire.createRetire(), retire.step, 0.8, tidy(false)).broken).toBeGreaterThan(retire.PASS); expect(run(retire.createRetire(), retire.step, Infinity, () => {}).broken).toBe(15);
  });
  it("breaks a user that is switched during a read, and shows everyone in time", () => {
    const game = retire.createRetire(); while (!retire.visible(game).length) retire.step(game, 1 / 60); expect(retire.move(game, retire.visible(game)[0])).toBe(false); expect(game.broken).toBe(1);
    for (const plan of retire.ACCOUNTS) for (const [name, first] of plan) expect(first, name).toBeLessThan(retire.SEEN);
  });
});

describe("the rules of the request game", () => {
  it("is won by the right doors only", () => {
    for (const seed of SEEDS) {
      const play = (act: (game: relay.Relay) => void) => { const random = seeded(seed); return run(relay.createRelay(random), (game, dt) => relay.step(game, dt, random), 0.5, act).handled; };
      expect(play((game) => relay.steer(game, game.doors.findIndex(({ right }) => right)))).toBe(relay.REQUESTS.length); expect(play(() => {})).toBeLessThan(relay.PASS); expect(play((game) => relay.steer(game, game.doors.findIndex(({ right }) => !right)))).toBe(0);
    }
  });
  it("has one right door in every gate, and refuses what isn't reading", () => {
    for (const { ask, door, wrong } of relay.REQUESTS) { expect(new Set([door, ...wrong]).size, ask).toBe(3); expect(door === relay.REFUSE, ask).toBe(!/^(Show|Find)/.test(ask)); }
  });
});

describe("the rules of the platform game", () => {
  const play = (pace: number, wrong = false) => run(floor.createFloor(), floor.step, pace, (game) => { const load = game.loads.filter(({ at, jobs }) => at === null && !floor.busy(game, jobs[0])).sort((a, b) => a.left - b.left)[0]; if (load) floor.send(game, load, wrong ? (load.jobs[0] + 1) % 5 : load.jobs[0]); });
  it("is won at a calm pace, and lost by waiting or guessing", () => {
    expect(play(1.6).delivered).toBeGreaterThanOrEqual(floor.PASS); expect(play(Infinity).delivered).toBe(0); expect(play(1.6, true).delivered).toBe(0); expect(play(5).delivered).toBeLessThan(floor.PASS);
  });
  it("counts every load once and takes one at a time", () => {
    const game = play(2.4); expect(game.delivered + game.late).toBe(floor.TOTAL); const fresh = floor.createFloor(); while (fresh.loads.length < 2) floor.step(fresh, 1 / 60);
    expect(floor.send(fresh, fresh.loads[0], 0)).toBe(true); expect(floor.send(fresh, fresh.loads[1], 0)).toBe(false);
  });
});

describe("the demos", () => {
  it("exist for every case study except GymFlow AI, which needs a recording of the app", () => {
    expect(portfolio.projects.map(({ slug }) => slug).filter((slug) => !DEMOS[slug])).toEqual(["gymflow-ai"]);
    expect(Object.keys(DEMOS)).toHaveLength(portfolio.projects.length - 1);
  });

  it("access: takes stamps by click and key, shows what a wrong one leads to, and logs all of them", () => {
    vi.useFakeTimers(); open("pim-access-review"); click("Play");
    VISITORS.forEach(({ answer, later }, i) => {
      const given = i === 1 ? "approve" : answer; const at = ANSWERS.findIndex(({ id }) => id === given);
      if (i % 2) fireEvent.keyDown(window, { key: String(at + 1) }); else click(new RegExp(`^${ANSWERS[at].name}`));
      if (i === 1) { expect(said()).toContain(later); click("Next person"); } else if (i < VISITORS.length - 1) act(() => { vi.advanceTimersByTime(1800); });
    });
    expect(screen.getByText(/9 of 10 right/)).toBeInTheDocument(); expect(solved("pim-access-review")).toBe(true);
  });

  it("access: people leave when nobody decides", () => {
    vi.useFakeTimers(); open("pim-access-review"); click("Play");
    act(() => { vi.advanceTimersByTime(27000); }); expect(said()).toMatch(/gave up waiting/);
  });

  it("start with a cover, and nothing moves until Play", () => {
    for (const slug of Object.keys(DEMOS)) { const { unmount } = open(slug); expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument(); unmount(); }
  });
});

describe("demos on the case study pages", () => {
  beforeEach(() => { vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} }); window.scrollTo = () => undefined; });
  it("sit above the written case study", async () => {
    window.history.replaceState(null, "", "/work/pim-access-review"); render(<App />);
    const demo = await screen.findByRole("heading", { level: 2, name: DEMOS["pim-access-review"].title }, { timeout: 5000 });
    expect(demo.compareDocumentPosition(screen.getByRole("heading", { name: "Problem" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
