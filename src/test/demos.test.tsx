import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { portfolio } from "@/data/portfolio";
import { Demo } from "@/demos/Demo";
import { DEMOS } from "@/demos/demos";
import { ANSWERS, RULEBOOK, VISITORS } from "@/demos/desk";
import * as loader from "@/demos/loader";
import * as stream from "@/demos/stream";

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const said = () => screen.getByRole("status").textContent;
const solved = (slug: string) => screen.queryByText(DEMOS[slug].lesson) !== null;
const open = (slug: string) => render(<Demo slug={slug} />);
afterEach(() => vi.useRealTimers());

describe("the rules of the pipeline game", () => {
  const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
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
    for (const slug of ["metrics-platform", "dataset-onboarding"]) { const { unmount } = open(slug); expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument(); unmount(); }
  });

  it("cost: explains the gap without changing the total", () => {
    open("operational-health-cost");
    click(/^Shared compute/); click(/^Spark pool B/); click("Ingestion team"); expect(solved("operational-health-cost")).toBe(false);
    expect(screen.getByText("17 credits")).toBeInTheDocument(); click("Reporting team");
    expect(screen.getByText("0 credits")).toBeInTheDocument(); expect(screen.getByText("100 credits")).toBeInTheDocument(); expect(solved("operational-health-cost")).toBe(true);
  });

  it("incident: needs the evidence before the right answer can be approved", () => {
    open("incident-intelligence");
    click("Approve"); expect(solved("incident-intelligence")).toBe(false); click("Reject");
    click(/403 permission denied/); expect(said()).toMatch(/symptom/); click(/Storage role removed/);
    click("Reject"); expect(solved("incident-intelligence")).toBe(false); click("Approve"); expect(solved("incident-intelligence")).toBe(true);
  });

  it("storage: breaks what was not switched, found or not", () => {
    open("storage-modernization");
    click("Move the account"); expect(said()).toMatch(/5 things stopped working: something you hadn't found/);
    for (const place of ["Data Factory", "Synapse", "Databricks"]) click(`Search ${place}`);
    for (const user of [/^Daily copy/, /^Finance/, /^Month-end/, /^Feature/]) click(user);
    click("Move the account"); expect(said()).toMatch(/1 thing stopped/); expect(solved("storage-modernization")).toBe(false);
    click("Search Access logs"); click(/^A script/); click("Move the account"); expect(solved("storage-modernization")).toBe(true);
  });

  it("assistant: finishes once all three results have been seen", async () => {
    open("copilot-mcp-integration"); const send = async (text: string) => { click("Send the request"); await screen.findByText(text, undefined, { timeout: 4000 }); };
    await send("Stopped at sign-in."); click("Signed in"); await send("Answered."); expect(solved("copilot-mcp-integration")).toBe(false);
    click("Close every incident"); await send("Stopped at permissions."); expect(solved("copilot-mcp-integration")).toBe(true);
  }, 15000);

  it("platform: stops at the first wrong service, then runs through", async () => {
    open("azure-data-platform"); const put = (service: string, job: RegExp) => { click(service); click(job); };
    put("Data Factory", /^Bring/); put("ADLS Gen2", /^Keep/); put("Purview", /^Clean/); put("Synapse serverless SQL", /^Answer/); put("Databricks", /^Know/);
    click("Run the data"); expect(await screen.findByText(/needs Spark/, undefined, { timeout: 4000 })).toBeInTheDocument();
    click(/^Clean/); click(/^Know/); put("Databricks", /^Clean/); put("Purview", /^Know/); click("Run the data");
    expect(await screen.findByText(DEMOS["azure-data-platform"].lesson, undefined, { timeout: 5000 })).toBeInTheDocument();
  }, 15000);
});

describe("demos on the case study pages", () => {
  beforeEach(() => { vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} }); window.scrollTo = () => undefined; });
  it("sit above the written case study", async () => {
    window.history.replaceState(null, "", "/work/pim-access-review"); render(<App />);
    const demo = await screen.findByRole("heading", { level: 2, name: DEMOS["pim-access-review"].title }, { timeout: 5000 });
    expect(demo.compareDocumentPosition(screen.getByRole("heading", { name: "Problem" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
