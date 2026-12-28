import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { renderPage } from "../../build/static-pages";
import { PARTS } from "@/book/realCity";
import { SCREENS, TOTAL_SCROLL, stateAt, stillAt } from "@/book/timeline";
import { portfolio } from "@/data/portfolio";
import { findPage } from "@/lib/page-meta";
import Book from "@/pages/Book";

describe("pop-up book timeline", () => {
  it("starts closed and ends with the finished metrics spread", () => {
    expect(stateAt(0)).toEqual({ cover: 0, name: 0, turn: 0, city: 0, travel: 0 });
    expect(stateAt(TOTAL_SCROLL)).toEqual({ cover: 1, name: 0, turn: 1, city: 1, travel: 1 });
  });

  it("never turns the page while the letters stand or raises the city on an unturned page", () => {
    for (let scroll = 0; scroll <= TOTAL_SCROLL; scroll += 0.01) {
      const state = stateAt(scroll);
      if (state.turn > 0.1) expect(state.name).toBeLessThan(0.1);
      if (state.city > 0.1) expect(state.turn).toBeGreaterThan(0.95);
      if (state.name > 0.1) expect(state.cover).toBeGreaterThan(0.95);
    }
  });

  it("shows only finished scenes with reduced motion", () => {
    const scenes = new Set<string>();
    for (let scroll = 0; scroll <= TOTAL_SCROLL; scroll += 0.05) scenes.add(JSON.stringify(stillAt(scroll)));
    expect([...scenes].map((scene) => JSON.parse(scene))).toEqual([
      { cover: 0, name: 0, turn: 0, city: 0, travel: 0 },
      { cover: 1, name: 1, turn: 0, city: 0, travel: 0 },
      { cover: 1, name: 0, turn: 1, city: 1, travel: 1 },
    ]);
  });

  it("matches the section heights in the stylesheet", () => {
    const css = readFileSync("src/styles/book.css", "utf8");
    expect(css).toContain(`.is-live .bk-name { height: ${SCREENS.name * 100}vh;`);
    expect(css).toContain(`.is-live .bk-metrics { height: ${SCREENS.metrics * 100}vh;`);
  });
});

describe("realistic city", () => {
  // A .glb starts with a 20 byte header; the JSON chunk follows and names every part.
  const file = readFileSync("src/assets/book/city.glb");
  const model = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString("utf8")) as { nodes: { name: string }[] };

  it("contains every part the scene animates", () => {
    const names = new Set(model.nodes.map((node) => node.name));
    for (const part of [...Object.keys(PARTS), "container", "wagon"]) expect(names, part).toContain(part);
  });

  it("finishes building the city exactly when the scroll does", () => {
    const ends = Object.values(PARTS).map(([start, length]) => start + length);
    expect(Math.max(...ends)).toBeCloseTo(1);
  });

  it("stays a small download", () => {
    expect(file.length).toBeLessThan(3_000_000);
  });
});

describe("pop-up book page", () => {
  it("keeps the content, resume, contact and every case study available without WebGL", () => {
    const { container } = render(<MemoryRouter><Book /></MemoryRouter>);
    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelectorAll(".bk-still")).toHaveLength(3);
    expect(screen.getByRole("heading", { level: 1, name: "Saran S." })).toBeInTheDocument();
    for (const link of screen.getAllByRole("link", { name: /resume/i })) expect(link).toHaveAttribute("href", portfolio.profile.resumeUrl);
    expect(screen.getByRole("link", { name: "Contact me" })).toHaveAttribute("href", "/#contact");
    for (const project of portfolio.projects) expect(container.querySelector(`#all-work a[href="/work/${project.slug}"]`)).not.toBeNull();
  });

  it("is a real URL that search engines are told to skip", () => {
    const html = readFileSync("index.html", "utf8");
    expect(renderPage(html, findPage("/book")!)).toContain('<meta name="robots" content="noindex" />');
    expect(renderPage(html, findPage("/")!)).not.toContain("noindex");
  });
});
