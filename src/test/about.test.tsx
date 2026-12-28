import { existsSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import { About } from "@/components/sections/About";
import { portfolio } from "@/data/portfolio";

it("shows a portrait that exists in the About section", () => {
  render(<MemoryRouter><About /></MemoryRouter>);
  expect(screen.getByRole("img", { name: "Portrait of Saran S." })).toHaveAttribute("src", portfolio.profile.photo);
  expect(existsSync(`public${portfolio.profile.photo}`)).toBe(true);
});
