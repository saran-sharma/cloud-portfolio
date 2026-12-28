import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { renderPage } from "../../build/static-pages";
import { ACCESS_PARTS, VISITS, vaultOpen } from "@/book/accessScene";
import { METRICS_PARTS } from "@/book/metricsScene";
import { JOBS, PORT_PARTS } from "@/book/portScene";
import { SCENES, SCREENS, TOTAL_SCROLL, finishedAt, stateAt, stillAt } from "@/book/timeline";
import { portfolio } from "@/data/portfolio";
import { findPage } from "@/lib/page-meta";
import { BookTeaser } from "@/components/sections/BookTeaser";
import Book from "@/pages/Book";

describe("pop-up book timeline", () => {
  it("starts closed and ends on the last case study, fully built", () => {
    const closed = SCENES.map(() => ({ rise: 0, act: 0 }));
    expect(stateAt(0)).toEqual({ cover: 0, name: 0, turns: [0, 0, 0], scenes: closed });
    const end = stateAt(TOTAL_SCROLL);
    expect(end).toMatchObject({ cover: 1, name: 0, turns: [1, 1, 1] });
    expect(end.scenes.map(({ rise }) => rise)).toEqual([0, 0, 1]);
    expect(end.scenes[2].act).toBe(1);
  });

  it("only turns a page that has nothing standing on it, and never shows two scenes at once", () => {
    for (let scroll = 0; scroll <= TOTAL_SCROLL; scroll += 0.01) {
      const { cover, name, turns, scenes } = stateAt(scroll);
      if (name > 0.1) expect(cover).toBeGreaterThan(0.95);
      if (turns[0] > 0.1) expect(name).toBeLessThan(0.1);
      expect(scenes.filter(({ rise }) => rise > 0).length).toBeLessThanOrEqual(1);
      scenes.forEach(({ rise }, i) => {
        if (rise <= 0.02) return;
        expect(turns[i]).toBeGreaterThan(0.95);
        if (i + 1 < scenes.length) expect(turns[i + 1]).toBeLessThan(0.02);
      });
    }
  });

  it("finishes each scene's story before its buildings sink", () => {
    SCENES.forEach((_, i) => expect(stateAt(finishedAt(i)).scenes[i]).toEqual({ rise: 1, act: 1 }));
  });

  it("shows only finished scenes with reduced motion", () => {
    const scenes = new Set<string>();
    for (let scroll = 0; scroll <= TOTAL_SCROLL; scroll += 0.05) scenes.add(JSON.stringify(stillAt(scroll)));
    expect([...scenes].map((scene) => JSON.parse(scene))).toEqual([stateAt(0), stateAt(1.8), ...SCENES.map((_, i) => stateAt(finishedAt(i)))]);
  });

  it("matches the section heights in the stylesheet", () => {
    const css = readFileSync("src/styles/book.css", "utf8");
    expect(css).toContain(`.is-live .bk-name { height: ${SCREENS.name * 100}vh;`);
    expect(css).toContain(`.is-live .bk-scene { height: ${SCREENS.scene * 100}vh;`);
  });
});

describe("realistic buildings", () => {
  // A .glb starts with a 20 byte header; the JSON chunk follows and names every part.
  const file = readFileSync("src/assets/book/buildings.glb");
  const model = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString("utf8")) as { nodes: { name: string }[] };
  const sets = { METRICS_PARTS, PORT_PARTS, ACCESS_PARTS };

  it("contains every part the scenes use", () => {
    const names = new Set(model.nodes.map((node) => node.name));
    const moved = ["container", "wagon", "p_quay", "p_yardcrane", "p_truck", "s_arm", "s_car", "s_door", "s_file"];
    for (const part of [...Object.values(sets).flatMap(Object.keys), ...moved]) expect(names, part).toContain(part);
  });

  it.each(Object.entries(sets))("finishes building %s within the rise", (_, parts) => {
    const ends = Object.values(parts).map(([start, length]) => start + length);
    expect(Math.max(...ends)).toBeLessThanOrEqual(1.0001);
  });

  it("fills exactly the gaps that were modelled in the port's yard", () => {
    const gaps = readFileSync("tools/buildings/build.py", "utf8").match(/GAPS = \{(.*?)\}/)![1].match(/\(\d, \d\)/g)!;
    expect(JOBS.map(({ bay, row }) => `(${bay}, ${row})`).sort()).toEqual(gaps.sort());
  });

  it("always closes the vault again after a visit", () => {
    expect([0, 0.5, 0.78, 0.9, 1].map(vaultOpen)).toEqual([0, 0, 1, 0, 0]);
    for (const { start, length } of VISITS) expect(start + length).toBeLessThanOrEqual(1);
  });

  it("stays a reasonable download", () => {
    expect(file.length).toBeLessThan(5_000_000);
  });
});

describe("pop-up book page", () => {
  it("keeps the content, resume, contact and every case study available without WebGL", () => {
    const { container } = render(<MemoryRouter><Book /></MemoryRouter>);
    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelectorAll(".bk-still")).toHaveLength(5);
    expect(screen.getByRole("heading", { level: 1, name: "Saran S." })).toBeInTheDocument();
    for (const link of screen.getAllByRole("link", { name: /resume/i })) expect(link).toHaveAttribute("href", portfolio.profile.resumeUrl);
    expect(screen.getByRole("link", { name: "Contact me" })).toHaveAttribute("href", "/#contact");
    for (const project of portfolio.projects) expect(container.querySelector(`#all-work a[href="/work/${project.slug}"]`)).not.toBeNull();
  });

  it("is a public page of its own, linked from the home page and back", () => {
    const html = readFileSync("index.html", "utf8");
    const page = renderPage(html, findPage("/book")!);
    expect(page).toContain("<title>The pop-up book | Saran S.</title>");
    expect(page).not.toContain("noindex");
    const { unmount } = render(<MemoryRouter><BookTeaser /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Open the book" })).toHaveAttribute("href", "/book");
    unmount();
    render(<MemoryRouter><Book /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
  });
});
