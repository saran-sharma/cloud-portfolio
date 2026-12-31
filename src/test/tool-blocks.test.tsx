import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import layout from "@/assets/blocks/blocks.json";
import { Skills } from "@/components/sections/Skills";
import { portfolio } from "@/data/portfolio";
import { heroTools } from "@/data/tools";

const show = async () => { render(<MemoryRouter><Skills /></MemoryRouter>); await act(async () => {}); };

describe("tool blocks", () => {
  it("shows only tools the site already names, each on its own block", () => {
    const known = new Set([
      ...portfolio.skills.flatMap(({ items }) => items), ...portfolio.projects.flatMap(({ tools }) => tools), ...portfolio.certifications.map(({ name }) => name),
    ]);
    for (const { name, listed } of heroTools) expect(known, name).toContain(listed);
    expect(heroTools.map(({ id }) => id).sort()).toEqual(layout.filter(({ top }) => top).map(({ name }) => name).sort());
  });

  it("names every tool for screen readers and has an image for every block", async () => {
    await show();
    const list = screen.getByRole("list", { name: "Tools I work with" });
    expect(within(list).getAllByRole("listitem").map((item) => item.textContent)).toEqual(heroTools.map(({ name }) => name));
    const pictures = [...document.querySelectorAll(".pf-blocks img")];
    expect(pictures).toHaveLength(layout.length + 1);
    for (const picture of pictures) expect(picture).toHaveAttribute("src");
  });

  it("lets visitors pause the movement", async () => {
    await show();
    fireEvent.click(screen.getByRole("button", { name: "Pause the tools animation" }));
    expect(document.querySelector(".pf-blocks")).toHaveClass("is-paused");
    expect(screen.getByRole("button", { name: "Play the tools animation" })).toBeInTheDocument();
  });
});
