import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { portfolio } from "@/data/portfolio";
import { BEST_KEY, clock, loadBest, saveBest } from "@/drive/best";
import { PACKETS } from "@/drive/layout";
import type { Options } from "@/drive/scene";
import { STOPS } from "@/drive/stops";

const world = vi.hoisted(() => ({ options: [] as unknown[] }));
/** Stands in for the drawn city, which needs WebGL. */
vi.mock("@/drive/scene", () => ({
  createWorld: async (options: Options) => {
    world.options.push(options); options.events.packets(options.found.filter(Boolean).length); let found = options.found;
    return { resize() {}, frame() {}, reset() {}, look() {}, dispose() {}, truck: () => ({ x: 0, z: 0, heading: 0, vx: 0, vz: 0 }), packets: () => (found = found.length ? found : PACKETS.map((_, i) => i < 3)) };
  },
}));
const latest = () => world.options[world.options.length - 1] as Options;
const openGame = () => { window.history.replaceState(null, "", "/universe?play=drive"); return render(<App />); };

beforeEach(() => {
  world.options = []; window.localStorage.clear(); window.scrollTo = () => undefined;
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("City Drive", () => {
  it("has a stop for every case study", () => {
    expect(STOPS.map(({ projectId }) => projectId).sort()).toEqual(portfolio.projects.map(({ id }) => id).sort());
  });

  it("offers the case studies and the other game when 3D is not available", async () => {
    openGame();
    expect(await screen.findByRole("heading", { name: "This game needs 3D graphics" })).toBeInTheDocument();
    for (const { title, slug } of portfolio.projects) expect(screen.getByRole("link", { name: title })).toHaveAttribute("href", `/work/${slug}`);
    expect(screen.getByRole("link", { name: "Play Pipeline Defense" })).toBeInTheDocument();
  });

  it("plays the demo at a stop, links its case study, keeps the run for the way back, and records a finished run", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) => (kind === "webgl2" ? {} : null)) as never);
    const { unmount } = openGame();
    await screen.findByRole("button", { name: "Back to start" });
    act(() => latest().events.near("port"));
    fireEvent.keyDown(window, { code: "KeyE" });
    const dialog = await screen.findByRole("dialog", { name: "Load a source that keeps changing" });
    expect(await within(dialog).findByRole("button", { name: "Play" })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("link", { name: "Read the full case study" }));
    await waitFor(() => expect(window.location.pathname).toBe("/work/dataset-onboarding"));
    unmount(); openGame();
    await screen.findByRole("button", { name: "Back to start" });
    expect(latest().start).toBe("port"); expect(latest().found.filter(Boolean)).toHaveLength(3);
    act(() => latest().events.packets(PACKETS.length));
    expect(await screen.findByText(`All ${PACKETS.length} packets in`, { exact: false })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Drive again" }));
    await waitFor(() => expect(latest().found).toEqual([]));
    expect(latest().start).toBeNull();
  });
});

describe("a stop without a demo", () => {
  it("opens the case study", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) => (kind === "webgl2" ? {} : null)) as never);
    openGame(); await screen.findByRole("button", { name: "Back to start" });
    act(() => latest().events.near("gym")); fireEvent.click(screen.getByRole("button", { name: /Read the case study/ }));
    await waitFor(() => expect(window.location.pathname).toBe("/work/gymflow-ai"));
  });
});

describe("best time", () => {
  it("keeps the fastest run and ignores damaged storage", () => {
    expect(saveBest(200)).toBe(true); expect(saveBest(250)).toBe(false); expect(saveBest(125.4)).toBe(true); expect(loadBest()).toBe(125.4); expect(clock(125.4)).toBe("2:05");
    for (const bad of ["not json", "-4", "\"60\"", "{}"]) { window.localStorage.setItem(BEST_KEY, bad); expect(loadBest()).toBeNull(); }
  });
});
