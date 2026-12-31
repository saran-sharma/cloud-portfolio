import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Pipeline } from "@/components/Pipeline";
import { drawPipeline, newYear } from "@/components/pipeline-scene";
import { portfolio } from "@/data/portfolio";

afterEach(() => vi.restoreAllMocks());

/** Records where each square lands and in which colour. */
const draw = (seconds: number, year?: string) => {
  const squares: { x: number; y: number; color: string }[] = [];
  const context = {
    fillStyle: "", globalAlpha: 1, clearRect() {}, fillRect() {}, beginPath() {}, fill() {},
    roundRect(x: number, y: number, size: number) { squares.push({ x: x + size / 2, y: y + size / 2, color: this.fillStyle }); },
  };
  drawPipeline(context as unknown as CanvasRenderingContext2D, { width: 1200, height: 300, gates: [100, 450, 800] }, seconds, year);
  return squares;
};

describe("pipeline hero", () => {
  it("lists the stages in order, each with its figure", () => {
    render(<Pipeline />);
    const stages = within(screen.getByRole("list", { name: /metrics platform/ })).getAllByRole("listitem");
    expect(stages.map((stage) => within(stage).getByRole("heading").textContent)).toEqual(["Bronze", "Silver", "Gold"]);
    for (const [index, id] of ["bronze", "silver", "gold"].entries()) {
      expect(stages[index]).toHaveTextContent(portfolio.proof.find((item) => item.stage === id)?.value ?? "missing");
    }
  });

  it("can be paused", () => {
    render(<Pipeline />);
    fireEvent.click(screen.getByRole("button", { name: "Pause the pipeline animation" }));
    expect(screen.getByRole("button", { name: "Play the pipeline animation" })).toBeInTheDocument();
  });

  it("needs no pause button when visitors prefer reduced motion", () => {
    const original = window.matchMedia;
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({ ...original(query), matches: query.includes("reduced-motion") }));
    render(<Pipeline />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("sorts scattered rows into seven lanes by the Gold stage, and moves over time", () => {
    const squares = draw(12);
    const lanes = (from: number, to: number) => new Set(squares.filter(({ x, color }) => x > from && x < to && color !== "#ec7f72").map(({ y }) => Math.round(y))).size;
    expect(lanes(100, 250)).toBeGreaterThan(7);
    expect(lanes(850, 1200)).toBe(7);
    expect(draw(12)).toEqual(squares);
    expect(draw(12.4)).not.toEqual(squares);
  });

  it("writes the new year in the Gold rows for one week, then goes back to normal by itself", () => {
    expect(newYear(new Date(2026, 11, 30))).toBeUndefined();
    expect(newYear(new Date(2026, 11, 31))).toBe("2027");
    expect(newYear(new Date(2027, 0, 7))).toBe("2027");
    expect(newYear(new Date(2027, 0, 8))).toBeUndefined();
    const bright = (year?: string) => draw(12, year).filter(({ color }) => color === "#fff6dc").length;
    expect(bright("2027")).toBeGreaterThan(20);
    expect(bright()).toBe(0);
    expect(draw(12, "2027").map(({ x, y }) => [x, y])).toEqual(draw(12).map(({ x, y }) => [x, y]));
  });
});
