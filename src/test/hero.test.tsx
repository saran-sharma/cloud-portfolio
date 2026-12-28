import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { Hero } from "@/components/sections/Hero";
import { portfolio } from "@/data/portfolio";
import { moreTools, platformSteps } from "@/data/tools";

describe("home page hero", () => {
  it("shows only tools the site already names, each once", () => {
    const known = new Set([
      ...portfolio.skills.flatMap(({ items }) => items), ...portfolio.projects.flatMap(({ tools }) => tools), ...portfolio.certifications.map(({ name }) => name),
    ]);
    for (const { name, listed } of moreTools) expect(known, name).toContain(listed);
    const names = [...moreTools, ...platformSteps].map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("draws the platform from tools of its case study, and links to it", () => {
    render(<MemoryRouter><Hero /></MemoryRouter>);
    const diagram = screen.getByRole("link", { name: /How my metrics platform works/ });
    const project = portfolio.projects.find(({ slug }) => slug === "metrics-platform")!;
    expect(diagram).toHaveAttribute("href", "/work/metrics-platform");
    for (const tool of ["Azure Data Factory", "PySpark", "Delta Lake", "Serverless SQL", "Power BI"]) {
      expect(project.tools).toContain(tool); expect(diagram).toHaveTextContent(tool);
    }
    expect(within(diagram).getAllByRole("listitem")).toHaveLength(platformSteps.length);
  });
});
