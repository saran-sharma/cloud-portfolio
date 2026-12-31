import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { portfolio } from "@/data/portfolio";
import { Demo } from "@/demos/Demo";
import { DEMOS } from "@/demos/demos";

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const said = () => screen.getByRole("status").textContent;
const solved = (slug: string) => screen.queryByText(DEMOS[slug].lesson) !== null;
const open = (slug: string) => render(<Demo slug={slug} />);
afterEach(() => vi.useRealTimers());

describe("the demos", () => {
  it("exist for every case study except GymFlow AI, which needs a recording of the app", () => {
    expect(portfolio.projects.map(({ slug }) => slug).filter((slug) => !DEMOS[slug])).toEqual(["gymflow-ai"]);
    expect(Object.keys(DEMOS)).toHaveLength(portfolio.projects.length - 1);
  });

  it("metrics: accepts only the layer where the fault starts and the fix that lasts", () => {
    open("metrics-platform");
    click("Tue, Gold: 0"); expect(said()).toMatch(/Look further back/);
    click("Tue, Source: 130"); expect(said()).toMatch(/still right/);
    click("Tue, Bronze: 0"); click("Type 130 into Gold"); expect(screen.getByText("3 of 5")).toBeInTheDocument();
    click("Load Tuesday again from the source"); expect(screen.getByText("4 of 5")).toBeInTheDocument(); expect(solved("metrics-platform")).toBe(false);
    click("Thu, Silver: 155"); click("Keep one row per key in Silver"); expect(screen.getByText("5 of 5")).toBeInTheDocument(); expect(solved("metrics-platform")).toBe(true);
    click("Start again"); expect(screen.getByText("3 of 5")).toBeInTheDocument(); expect(solved("metrics-platform")).toBe(false);
  });

  it("onboarding: deploys only what CHECK has passed", () => {
    open("dataset-onboarding");
    click("DEPLOY"); expect(said()).toMatch(/not been checked/);
    click("CHECK"); expect(screen.getAllByText(/^Fail:/)).toHaveLength(3); click("DEPLOY"); expect(said()).toMatch(/found problems/);
    click("Add them to the table"); click("Replace that day"); click("Take it from the run"); click("DEPLOY"); expect(solved("dataset-onboarding")).toBe(false);
    click("CHECK"); expect(screen.getAllByText(/^Pass:/)).toHaveLength(3); click("DEPLOY"); expect(solved("dataset-onboarding")).toBe(true);
  });

  it("access: logs every decision and explains the ones that differ", () => {
    open("pim-access-review");
    const answers = ["Approve", "Approve", "Ask for a reason", "Reject", "Reject"];
    answers.forEach((answer, i) => { click(answer); if (i === 1) expect(said()).toMatch(/I would have rejected/); if (i < 4) click("Next request"); });
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(6); expect(screen.getByText("4 of 5")).toBeInTheDocument(); expect(solved("pim-access-review")).toBe(true);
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
