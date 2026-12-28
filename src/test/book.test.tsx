import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { renderPage } from "../../build/static-pages";
import { ACCESS_PARTS, VISITS, vaultOpen } from "@/book/accessScene";
import { HINGE, PAGE, caseProfile, dip, leafAngle } from "@/book/binding";
import { METRICS_PARTS } from "@/book/metricsScene";
import { JOBS, PORT_PARTS } from "@/book/portScene";
import { PLATES, SCENES, SCREENS, TOTAL_SCROLL, finishedAt, stateAt, stillAt } from "@/book/timeline";
import { CONTENTS, SPREADS } from "@/book/print";
import { portfolio } from "@/data/portfolio";
import { findPage } from "@/lib/page-meta";
import { BookTeaser } from "@/components/sections/BookTeaser";
import Book from "@/pages/Book";

describe("pop-up book timeline", () => {
  it("starts closed and ends on the last printed chapter, with nothing standing", () => {
    const closed = SCENES.map(() => ({ rise: 0, act: 0 }));
    expect(stateAt(0)).toEqual({ cover: 0, turns: [0, 0, 0, 0, 0, 0], scenes: closed });
    const end = stateAt(TOTAL_SCROLL);
    expect(end).toMatchObject({ cover: 1, turns: [1, 1, 1, 1, 1, 1] });
    expect(end.scenes.map(({ rise }) => rise)).toEqual([0, 0, 0]);
  });

  it("only turns a page that has nothing standing on it, and never shows two scenes at once", () => {
    for (let scroll = 0; scroll <= TOTAL_SCROLL; scroll += 0.01) {
      const { cover, turns, scenes } = stateAt(scroll);
      if (turns[0] > 0) expect(cover).toBe(1);
      expect(scenes.filter(({ rise }) => rise > 0).length).toBeLessThanOrEqual(1);
      scenes.forEach(({ rise }, i) => {
        if (rise <= 0.02) return;
        expect(turns[i]).toBeGreaterThan(0.95);
        expect(turns[i + 1]).toBeLessThan(0.02);
      });
    }
  });

  it("finishes each scene's story before its buildings sink", () => {
    SCENES.forEach((_, i) => expect(stateAt(finishedAt(i)).scenes[i]).toEqual({ rise: 1, act: 1 }));
  });

  it("shows only finished scenes with reduced motion", () => {
    const scenes = new Set<string>();
    for (let scroll = 0; scroll <= TOTAL_SCROLL; scroll += 0.05) scenes.add(JSON.stringify(stillAt(scroll)));
    expect([...scenes].map((scene) => JSON.parse(scene))).toEqual([stateAt(0), stateAt(1.2), ...[...SCENES, ...PLATES].map((_, i) => stateAt(finishedAt(i)))]);
  });

  it("matches the section heights in the stylesheet", () => {
    const css = readFileSync("src/styles/book.css", "utf8");
    expect(css).toContain(`.is-live .bk-title { height: ${SCREENS.title * 100}vh;`);
    expect(css).toContain(`.is-live .bk-scene { height: ${SCREENS.scene * 100}vh;`);
    expect(css).toContain(`.is-live .bk-plate { height: ${SCREENS.plate * 100}vh;`);
  });
});

describe("hardcover binding", () => {
  const span = (open: number) => { const xs = caseProfile(open).map(({ x }) => x); return [Math.min(...xs), Math.max(...xs)]; };

  it("closes to one cover's width with a rounded spine, and opens flat on the desk", () => {
    const [left, right] = span(0);
    expect(left).toBeLessThan(-0.2); expect(left).toBeGreaterThan(-0.4); expect(right).toBeGreaterThan(PAGE.width);
    expect(span(1)[0]).toBeCloseTo(-span(1)[1], 5);
    for (const { y } of caseProfile(1)) expect(y).toBeCloseTo(caseProfile(1)[0].y, 5);
  });

  it("never pushes the cover through the desk while it opens", () => {
    for (let open = 0; open <= 1; open += 0.05) for (const { y } of caseProfile(open)) expect(y).toBeGreaterThan(-0.12);
  });

  it("keeps the pages level away from the spine, where the buildings stand", () => {
    expect(dip(0, 1)).toBeGreaterThan(0.2); expect(dip(0, 1)).toBeLessThan(HINGE); expect(dip(1.5, 1)).toBeLessThan(0.001);
  });

  it("lays a turned sheet down as the mirror image of how it rested", () => {
    for (const u of [0, 0.5, 1]) { expect(leafAngle(0.4, 0, u)).toBeCloseTo(0.4); expect(leafAngle(0.4, 1, u)).toBeCloseTo(Math.PI - 0.4); }
  });

  it("prints one spread for each scene, in the order the page tells them", () => {
    const { container } = render(<MemoryRouter><Book /></MemoryRouter>);
    const links = [...container.querySelectorAll(".bk-scene a")].map((link) => link.getAttribute("href"));
    expect(SPREADS.map(({ slug }) => `/work/${slug}`)).toEqual(links);
    expect(SPREADS).toHaveLength(SCENES.length);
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
  it("has a chapter for every case study, once, with a link to read it", () => {
    const slugs = CONTENTS.map(({ slug }) => slug);
    expect([...slugs].sort()).toEqual(portfolio.projects.map(({ slug }) => slug).sort());
    const pages = CONTENTS.map(({ page }) => page);
    expect(new Set(pages).size).toBe(pages.length); expect([...pages].sort((a, b) => a - b)).toEqual(pages);
    const { container } = render(<MemoryRouter><Book /></MemoryRouter>);
    expect([...container.querySelectorAll(".bk-note a")].map((link) => link.getAttribute("href"))).toEqual(slugs.map((slug) => `/work/${slug}`));
  });

  it("keeps the content, resume, contact and every case study available without WebGL", () => {
    const { container } = render(<MemoryRouter><Book /></MemoryRouter>);
    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelectorAll(".bk-still")).toHaveLength(8);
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
