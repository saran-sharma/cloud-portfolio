import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ToolOrbit } from "@/components/ToolOrbit";
import { portfolio } from "@/data/portfolio";
import { heroTools } from "@/data/tools";

describe("tools around the title", () => {
  it("shows only tools the site already names", () => {
    const known = new Set([
      ...portfolio.skills.flatMap(({ items }) => items), ...portfolio.projects.flatMap(({ tools }) => tools), ...portfolio.certifications.map(({ name }) => name),
    ]);
    for (const { name, listed } of heroTools) expect(known, name).toContain(listed);
    expect(new Set(heroTools.map(({ name }) => name)).size).toBe(heroTools.length);
  });

  it("can be paused and played again", () => {
    const { container } = render(<ToolOrbit />);
    expect(container.querySelectorAll("li")).toHaveLength(heroTools.length);
    fireEvent.click(screen.getByRole("button", { name: "Pause the tools animation" }));
    expect(container.firstElementChild).toHaveClass("is-paused");
    fireEvent.click(screen.getByRole("button", { name: "Play the tools animation" }));
    expect(container.firstElementChild).not.toHaveClass("is-paused");
  });
});
