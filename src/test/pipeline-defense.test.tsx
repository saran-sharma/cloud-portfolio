import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { portfolio } from "@/data/portfolio";
import { MAX_TIER, build, createGame, over, refund, rollBack, sell, stars, startWave, step, upgrade, upgradeCost, type Game } from "@/game/engine";
import { BOARD, LEVELS, PROBLEMS, TOOLS, getLevel, padsFor, pathLength, pointAt, type Level, type ProblemId, type ToolId } from "@/game/levels";
import { STORAGE_KEY, loadStars, saveStars } from "@/game/progress";

const run = (game: Game, seconds: number) => { for (let t = 0; t < seconds && !over(game); t += 1 / 30) step(game, 1 / 30); };
/** A level with a single wave, for looking at one rule at a time. */
const lab = (kind: ProblemId, count = 1): Level => ({ ...getLevel("month-end"), credits: 5000, toughness: 1, waves: [[[kind, count, 1]], [["null", 1, 1]]] });
/** Plays a whole level: builds the list of tools in order, then upgrades the cheapest. */
const play = (level: Level, plan: ToolId[]) => {
  const game = createGame(level); const order = game.pads.map((_, i) => i).sort((a, b) => Math.abs(game.pads[a][0] - 6) - Math.abs(game.pads[b][0] - 6)); let next = 0;
  for (let t = 0; t < 900 && !over(game); t += 1 / 30) {
    if (next < plan.length) { if (build(game, order[next], plan[next])) next++; }
    else if (plan.length) { const [cheapest] = game.tools.flatMap((tool, pad) => (tool && tool.tier < MAX_TIER ? [{ pad, cost: upgradeCost(tool) }] : [])).sort((a, b) => a.cost - b.cost); if (cheapest) upgrade(game, cheapest.pad); }
    startWave(game); step(game, 1 / 30); game.events.length = 0;
  }
  return game;
};
const PLANS: Record<string, ToolId[]> = {
  "intake": ["gate", "gate", "merge", "merge", "gate"],
  "platform": ["gate", "merge", "spark", "spark", "gate", "merge"],
  "devops": ["watermark", "gate", "merge", "spark", "cicd", "watermark", "gate", "merge"],
  "incidents": ["gate", "monitor", "merge", "spark", "watermark", "monitor", "gate"],
  "cost": ["gate", "monitor", "merge", "spark", "watermark", "monitor", "cicd", "gate", "spark"],
  "month-end": ["gate", "monitor", "merge", "spark", "watermark", "monitor", "cicd", "gate", "spark"],
};

describe("levels", () => {
  it("links every level to a real case study", () => {
    for (const level of LEVELS) expect(portfolio.projects.some(({ id }) => id === level.project)).toBe(true);
  });

  it.each(LEVELS.map((level) => [level.id, level] as const))("%s can be built on, and gives a tool for every problem", (_, level) => {
    const pads = padsFor(level.path); const steps = Array.from({ length: Math.floor(pathLength(level.path) * 4) }, (_, i) => pointAt(level.path, i / 4));
    expect(pads.length).toBeGreaterThanOrEqual(8);
    for (const [x, y] of pads) {
      expect(x > 0 && x < BOARD.width && y > 0 && y < BOARD.height).toBe(true);
      expect(Math.min(...steps.map((at) => Math.hypot(at.x - x, at.y - y)))).toBeGreaterThan(1);
    }
    const kinds = new Set(level.waves.flat().map(([kind]) => kind)); kinds.delete("clean");
    for (const kind of kinds) expect(level.tools.some((tool) => TOOLS[tool].strong.includes(kind as ProblemId))).toBe(true);
    if (kinds.has("hidden")) expect(level.tools).toContain("monitor");
  });

  it.each(LEVELS.map((level) => [level.id, level] as const))("%s is lost by doing nothing and won with a mix of the right tools", (id, level) => {
    expect(play(level, []).phase).toBe("lost");
    const won = play(level, PLANS[id]); expect(won.phase).toBe("won"); expect(stars(won.trust)).toBeGreaterThanOrEqual(2);
  });

  it("needs more than one kind of tool from the third level on", () => {
    for (const level of LEVELS.slice(2)) expect(play(level, Array(10).fill("gate")).phase).toBe("lost");
  });
});

describe("rules", () => {
  it("charges for building and upgrading, and gives part of it back", () => {
    const game = createGame(getLevel("intake"));
    expect(build(game, 0, "spark")).toBe(false); // not part of this level
    expect(build(game, 0, "gate")).toBe(true); expect(game.credits).toBe(140);
    expect(build(game, 0, "gate")).toBe(false); // taken
    expect(upgrade(game, 0)).toBe(true); expect(game.tools[0]!.tier).toBe(2);
    const back = refund(game.tools[0]!); const before = game.credits;
    expect(sell(game, 0)).toBe(true); expect(game.credits).toBe(before + back); expect(game.tools[0]).toBeNull();
    game.credits = 10; expect(build(game, 1, "gate")).toBe(false);
  });

  it("copies a duplicate once, and only while it is not fixed", () => {
    const game = createGame(lab("dup")); startWave(game); run(game, 60);
    expect(game.missed.dup).toBe(2);
  });

  it("hides silent errors from every tool but Azure Monitor", () => {
    const blind = createGame(lab("hidden")); blind.pads.forEach((_, pad) => build(blind, pad, "gate")); startWave(blind); run(blind, 70);
    expect(blind.fixed).toBe(0); expect(blind.missed.hidden).toBe(1);
    const watched = createGame(lab("hidden")); watched.pads.forEach((_, pad) => build(watched, pad, pad % 2 ? "monitor" : "gate")); startWave(watched); run(watched, 70);
    expect(watched.fixed).toBe(1);
  });

  it("burns credits when a runaway query gets through, but never below zero", () => {
    const game = createGame(lab("cost")); game.credits = 25; startWave(game); run(game, 60);
    expect(game.missed.cost).toBe(1); expect(game.credits).toBe(35); // 0, then the bonus for the wave
  });

  it("slows rows at a watermark and speeds up tools beside CI/CD", () => {
    const plain = createGame(lab("surge")); const slowed = createGame(lab("surge")); slowed.pads.forEach((_, pad) => build(slowed, pad, "watermark"));
    for (const game of [plain, slowed]) { startWave(game); run(game, 12); }
    expect(slowed.units[0].travelled).toBeLessThan(plain.units[0].travelled);
    const shots = (helper: ToolId | null) => { const game = createGame(lab("boss")); build(game, 0, "gate"); if (helper) game.pads.forEach((_, pad) => build(game, pad, helper)); startWave(game); let count = 0; for (let t = 0; t < 40; t += 1 / 30) { step(game, 1 / 30); count += game.events.filter((event) => event.type === "shot" && event.pad === 0).length; game.events.length = 0; } return count; };
    expect(shots("cicd")).toBeGreaterThan(shots(null));
  });

  it("rolls problems back along the pipeline, then needs time", () => {
    const game = createGame(lab("null")); expect(rollBack(game)).toBe(false); startWave(game); run(game, 8);
    const before = game.units[0].travelled; expect(rollBack(game)).toBe(true); expect(game.units[0].travelled).toBeCloseTo(before - 4); expect(rollBack(game)).toBe(false);
  });

  it("gives the same result whatever the frame rate", () => {
    const results = [1 / 60, 1 / 30].map((dt) => { const game = createGame(getLevel("intake")); build(game, 3, "gate"); build(game, 4, "gate"); startWave(game); for (let t = 0; t < 40; t += dt) step(game, dt); return [game.fixed, game.trust]; });
    expect(results[0]).toEqual(results[1]);
  });

  it("never pays for a problem that got through", () => {
    for (const kind of Object.keys(PROBLEMS) as ProblemId[]) { const game = createGame(lab(kind)); startWave(game); run(game, 110); expect(game.trust).toBeLessThan(100); expect(game.credits).toBeLessThanOrEqual(5035); }
  });
});

describe("saved stars", () => {
  beforeEach(() => window.localStorage.clear());

  it("keeps the best result", () => {
    saveStars("intake", 2); saveStars("intake", 1); expect(loadStars()).toEqual({ intake: 2 });
    saveStars("intake", 3); saveStars("cost", 1); expect(loadStars()).toEqual({ intake: 3, cost: 1 });
  });

  it.each(["not json", "null", "[]", JSON.stringify({ intake: 9, nowhere: 2 })])("starts again from damaged storage: %s", (value) => {
    window.localStorage.setItem(STORAGE_KEY, value); expect(loadStars()).toEqual({});
  });
});

describe("the game screen", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
    window.localStorage.clear(); window.scrollTo = () => undefined;
    // jsdom has no layout, so there is nothing to observe.
    window.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
  });

  it("opens a level from its link, explains it, and lets the visitor build with the keyboard or mouse", async () => {
    window.history.replaceState(null, "", "/universe?play=intake"); render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Getting data in" })).toBeInTheDocument();
    expect(screen.getByText("Best tool: Quality gate.", { exact: false })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    const place = await screen.findByRole("button", { name: "Place 1: empty" });
    fireEvent.keyDown(window, { key: "1", code: "Digit1" }); fireEvent.click(place);
    expect(await screen.findByRole("button", { name: "Place 1: Quality gate, tier 1" })).toBeInTheDocument();
    expect(screen.getByText("140")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Place 1:/ })); fireEvent.click(screen.getByRole("button", { name: /Upgrade for/ }));
    expect(await screen.findByRole("button", { name: "Place 1: Quality gate, tier 2" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Start wave 1" }));
    await waitFor(() => expect(screen.getByText("1 of 5")).toBeInTheDocument());
    expect(window.location.search).toBe("?play=intake");
  });

  it("offers both games and every level with its stars, and nothing of the earlier city", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ intake: 3 }));
    window.history.replaceState(null, "", "/universe"); render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Two small games about my work" })).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Pipeline Defense levels" });
    expect(screen.getByRole("link", { name: "Play: City Drive" })).toHaveAttribute("href", "/universe?play=drive");
    for (const { title } of LEVELS) expect(within(list).getByRole("link", { name: title })).toBeInTheDocument();
    expect(within(list).getByRole("img", { name: "3 of 3 stars" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\bdistricts?\b|\bmissions?\b|Saran Universe|\bXP\b|Recruiter Mode/);
    fireEvent.click(screen.getByRole("link", { name: "Continue: Azure platform" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Azure platform" })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("link", { name: "All levels" })[0]);
    expect(await screen.findByRole("heading", { level: 1, name: "Two small games about my work" })).toBeInTheDocument();
  });

  it.each(["/?mission=pipeline", "/?tour=1", "/universe?mission=platform-day", "/universe?play=nowhere"])("opens the levels from the old link %s", async (url) => {
    window.history.replaceState(null, "", url); render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Two small games about my work" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/universe");
  });

  it.each(["/?mode=recruiter&mission=pipeline", "/universe?mode=recruiter"])("still opens the portfolio from %s", async (url) => {
    window.history.replaceState(null, "", url); render(<App />);
    expect(await screen.findByRole("form", { name: "Contact Saran" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });
});
