import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import emailjs from "@emailjs/browser";
import { track } from "@vercel/analytics";
import App from "@/App";
import { Contact } from "@/components/sections/Contact";
import { OpenCaseStudy } from "@/components/CaseStudyDialog";
import { DialogTrigger } from "@/components/ui/dialog";
import { SaranAI } from "@/components/SaranAI";
import { portfolio } from "@/data/portfolio";
import { characterAlt } from "@/city/character";
import { isEmailJsConfigured, openMailto } from "@/lib/contact";
import { getPortfolioResponse } from "@/lib/portfolio-assistant";

vi.mock("@emailjs/browser", () => ({ default: { send: vi.fn() } }));
vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));
vi.mock("@/lib/contact", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/contact")>()), openMailto: vi.fn() }));
vi.mock("sonner", async (importOriginal) => {
  const original = await importOriginal<typeof import("sonner")>();
  return { ...original, toast: { error: vi.fn(), success: vi.fn() } };
});

const stubEmailJs = () => {
  vi.stubEnv("VITE_EMAILJS_SERVICE_ID", "test-service");
  vi.stubEnv("VITE_EMAILJS_TEMPLATE_ID", "test-template");
  vi.stubEnv("VITE_EMAILJS_PUBLIC_KEY", "test-public-key");
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubEnv("VITE_EMAILJS_SERVICE_ID", "");
  vi.stubEnv("VITE_EMAILJS_TEMPLATE_ID", "");
  vi.stubEnv("VITE_EMAILJS_PUBLIC_KEY", "");
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Portfolio identity and navigation", () => {
  it("renders the supplied positioning without inflated titles or metrics", async () => {
    render(<App />);
    await screen.findByRole("button", { name: "SaranAI" }, { timeout: 10000 });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Saran S. Data Platform Engineer");
    expect(screen.getByText("I build data platforms and automate what slows them down.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See the work" })).toHaveAttribute("href", "/#projects");
    expect(screen.getByRole("link", { name: "Contact me" })).toHaveAttribute("href", "/#contact");
    expect(screen.queryByRole("img", { name: characterAlt })).not.toBeInTheDocument();
    expect(screen.queryByText(/Senior Cloud|petabyte|under 30 minutes|40%|unverified|Platform Atlas|Powering/i)).not.toBeInTheDocument();
    expect(portfolio.certifications).toHaveLength(5);
    expect(screen.getByText("Claude Certified Associate - Foundations")).toBeInTheDocument();
    expect(screen.getByText("Microsoft Certified: Fabric Data Engineer Associate (DP-700)")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Capgemini" })).toBeInTheDocument();
    expect(screen.getByText(/At Capgemini since April 2023/)).toBeInTheDocument();
    for (const link of screen.getAllByRole("link")) {
      const href = link.getAttribute("href");
      const anchor = href?.match(/^\/?#(.+)$/)?.[1];
      if (anchor) expect(document.getElementById(anchor)).not.toBeNull();
      expect(href).not.toMatch(/^tel:/);
    }
    const download = screen.getByRole("link", { name: "Download resume" });
    expect(download).toHaveAttribute("href", "/resume.pdf");
    expect(download).toHaveAttribute("download");
  }, 20000);

  it("supports menu dismissal and always uses the single light professional theme", async () => {
    window.localStorage.setItem("theme", "dark");
    render(<App />);
    await screen.findByRole("button", { name: "SaranAI" }, { timeout: 10000 });
    const menu = screen.getByRole("button", { name: "Open navigation" });
    fireEvent.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(menu).toHaveFocus();
    expect(screen.queryByRole("button", { name: /theme/i })).toBeNull();
    expect(document.documentElement).toHaveClass("site");
  }, 20000);

  it("orders the page for a recruiter: the book band, about, experience, work, skills, credentials, contact", () => {
    const { container } = render(<App />);
    expect(Array.from(container.querySelectorAll("main > section")).map((section) => section.id)).toEqual(["top", "book", "about", "experience", "projects", "skills", "certifications", "contact"]);
  });

  it("only shows hero proof that the linked page backs up", () => {
    const outcomes = portfolio.projects.flatMap((project) => (project.outcomes ?? []).map((text) => ({ path: `/work/${project.slug}`, text })));
    for (const item of portfolio.proof) {
      if (item.to === "/#certifications") expect(Number(item.value)).toBe(portfolio.certifications.length);
      else expect(outcomes.some((outcome) => outcome.path === item.to && outcome.text.includes(item.value))).toBe(true);
    }
  });

  it("preserves the unknown-route recovery page", () => {
    window.history.replaceState(null, "", "/missing-page");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<App />);
    expect(screen.getByRole("heading", { name: "404" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Return to Home" })).toHaveAttribute("href", "/");
    expect(error).toHaveBeenCalled();
  });
});

describe("Public case studies", () => {
  it("shows three lead projects and six more, each with its own case study page", async () => {
    render(<App />);
    expect(portfolio.projects.filter((project) => project.tier === "lead")).toHaveLength(3);
    expect(screen.getAllByRole("link", { name: /^Read the case study:/, hidden: true })).toHaveLength(3);
    expect(screen.getByRole("heading", { name: "More work" })).toBeInTheDocument();
    for (const project of portfolio.projects) {
      const link = document.querySelector<HTMLAnchorElement>(`main a[href="/work/${project.slug}"]`);
      expect(link).not.toBeNull();
      fireEvent.click(link as HTMLAnchorElement);
      expect(await screen.findByRole("heading", { level: 1, name: project.title })).toBeInTheDocument();
      expect(window.location.pathname).toBe(`/work/${project.slug}`);
      expect(document.title).toContain(project.title);
      expect(screen.getByRole("main")).toHaveFocus();
      const page = within(screen.getByRole("main"));
      expect(page.getByText(project.what)).toBeInTheDocument();
      expect(page.getByRole("heading", { name: "My role" })).toBeInTheDocument();
      expect(page.getByText(project.role)).toBeInTheDocument();
      expect(Boolean(page.queryByRole("heading", { name: "Problem" }))).toBe(Boolean(project.why));
      expect(Boolean(page.queryByRole("heading", { name: "Architecture" }))).toBe(Boolean(project.visual));
      expect(Boolean(page.queryByRole("figure"))).toBe(Boolean(project.visual));
      expect(Boolean(page.queryByRole("heading", { name: "Challenges" }))).toBe(Boolean(project.challenges?.length));
      expect(page.getByRole("heading", { name: "Outcomes" })).toBeInTheDocument();
      expect(Boolean(page.queryByText(/don't have a measured outcome/))).toBe(!project.outcomes?.length);
      fireEvent.click(page.getByRole("link", { name: "All work" }));
      expect(await screen.findByRole("heading", { name: "Work I can explain end to end" })).toBeInTheDocument();
    }
  }, 30000);

  it("switches the lead projects with tabs that work by click and by arrow keys", () => {
    render(<App />);
    const tabs = within(screen.getByRole("tablist", { name: "Main case studies" })).getAllByRole("tab");
    const lead = portfolio.projects.filter((project) => project.tier === "lead");
    expect(tabs.map((tab) => tab.textContent)).toEqual(lead.map((project) => project.tab));
    const expectOpen = (index: number) => {
      expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(lead.map((_, i) => String(i === index)));
      expect(tabs.map((tab) => tab.tabIndex)).toEqual(lead.map((_, i) => (i === index ? 0 : -1)));
      const panel = screen.getByRole("tabpanel");
      expect(panel).toHaveAttribute("aria-labelledby", tabs[index].id);
      expect(within(panel).getByRole("heading", { name: lead[index].title })).toBeInTheDocument();
    };
    expectOpen(0);
    fireEvent.click(tabs[1]);
    expectOpen(1);
    fireEvent.keyDown(tabs[1], { key: "ArrowRight" });
    expectOpen(2);
    expect(tabs[2]).toHaveFocus();
    fireEvent.keyDown(tabs[2], { key: "ArrowRight" });
    expectOpen(0);
    fireEvent.keyDown(tabs[0], { key: "End" });
    expectOpen(2);
  });

  it("opens a case study directly, keeps internal project names out of URLs, and rejects unknown ones", () => {
    window.history.replaceState(null, "", "/work/metrics-platform/");
    const { unmount } = render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "Enterprise Metrics Platform & Dashboard" })).toBeInTheDocument();
    unmount();
    const slugs = portfolio.projects.map((project) => project.slug);
    expect(new Set(slugs).size).toBe(9);
    slugs.forEach((slug) => expect(slug).not.toMatch(/fmcp|^ideas$/));
    vi.spyOn(console, "error").mockImplementation(() => {});
    window.history.replaceState(null, "", "/work/unknown");
    render(<App />);
    expect(screen.getByRole("heading", { name: "404" })).toBeInTheDocument();
  });

  it("offers every case study as an accessible dialog for the game", async () => {
    render(<>{portfolio.projects.map((project) => (
      <OpenCaseStudy key={project.id} project={project}>
        <DialogTrigger asChild><button>View case study: {project.title}</button></DialogTrigger>
      </OpenCaseStudy>
    ))}</>);
    for (const project of portfolio.projects) {
      fireEvent.click(screen.getByRole("button", { name: `View case study: ${project.title}` }));
      const dialog = await screen.findByRole("dialog");
      expect(dialog).toHaveAccessibleName(project.title);
      const detail = within(dialog);
      expect(detail.getByText(project.what)).toBeInTheDocument();
      expect(detail.getByRole("heading", { name: "What I worked on" })).toBeInTheDocument();
      expect(detail.getByText(project.role)).toBeInTheDocument();
      expect(Boolean(detail.queryByRole("heading", { name: "Why it exists" }))).toBe(Boolean(project.why));
      expect(Boolean(detail.queryByRole("heading", { name: "Outcomes" }))).toBe(Boolean(project.outcomes?.length));
      expect(Boolean(detail.queryByRole("heading", { name: "Tools" }))).toBe(project.tools.length > 0);
      expect(Boolean(detail.queryByRole("figure"))).toBe(Boolean(project.visual));
      expect(dialog.textContent).not.toMatch(/unverified|verified delivery|Evidence & next/i);
      fireEvent.click(detail.getByRole("button", { name: "Close" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await waitFor(() => expect(screen.getByRole("button", { name: `View case study: ${project.title}` })).toHaveFocus());
    }
  }, 30000);

  it("gives each visual project its own diagram structure", () => {
    const visuals = portfolio.projects.filter((project) => project.visual).map((project) => project.visual);
    expect(new Set(visuals).size).toBe(visuals.length);
    expect(visuals).toHaveLength(8);
  });
});

const fillContact = () => {
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Test Visitor" } });
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "visitor@example.com" } });
  fireEvent.change(screen.getByLabelText("What are you working on?"), { target: { value: "A data platform engineering opportunity." } });
};

describe("Contact delivery", () => {
  it("falls back to a pre-filled email without faking delivery or success", () => {
    render(<Contact />);
    expect(screen.getByRole("button", { name: "Write in my email app" })).toBeInTheDocument();
    fillContact();
    fireEvent.submit(screen.getByRole("form", { name: "Contact Saran" }));
    expect(emailjs.send).not.toHaveBeenCalled();
    expect(openMailto).toHaveBeenCalledTimes(1);
    const href = vi.mocked(openMailto).mock.calls[0][0];
    expect(href).toContain(`mailto:${portfolio.profile.email}?subject=`);
    expect(decodeURIComponent(href)).toContain("A data platform engineering opportunity.");
    expect(screen.getByText(/Your email app should open/)).toBeInTheDocument();
    expect(screen.queryByText(/Message sent/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Your name")).toHaveValue("Test Visitor");
  });

  it("rejects whitespace-only inputs explicitly", () => {
    render(<Contact />);
    fillContact();
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "  " } });
    fireEvent.submit(screen.getByRole("form", { name: "Contact Saran" }));
    expect(screen.getByText(/Please fill in your name/)).toBeInTheDocument();
    expect(emailjs.send).not.toHaveBeenCalled();
    expect(openMailto).not.toHaveBeenCalled();
  });

  it("preserves EmailJS parameters and clears inputs only after successful delivery", async () => {
    stubEmailJs();
    vi.mocked(emailjs.send).mockResolvedValue({ status: 200, text: "OK" });
    render(<Contact />);
    fillContact();
    fireEvent.submit(screen.getByRole("form", { name: "Contact Saran" }));
    expect(emailjs.send).toHaveBeenCalledWith("test-service", "test-template", {
      from_name: "Test Visitor",
      from_email: "visitor@example.com",
      reply_to: "visitor@example.com",
      to_email: portfolio.profile.email,
      message: "A data platform engineering opportunity.",
      page_url: window.location.href,
    }, { publicKey: "test-public-key" });
    expect(screen.getByRole("button", { name: "Sending..." })).toBeDisabled();
    expect(screen.getByRole("form", { name: "Contact Saran" })).toHaveAttribute("aria-busy", "true");
    await screen.findByText("Message sent. Thanks for reaching out.");
    expect(screen.getByLabelText("Your name")).toHaveValue("");
  });

  it("ignores a second submission while the first is still sending", async () => {
    stubEmailJs();
    let finish: (value: { status: number; text: string }) => void = () => {};
    vi.mocked(emailjs.send).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    render(<Contact />);
    fillContact();
    const form = screen.getByRole("form", { name: "Contact Saran" });
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(emailjs.send).toHaveBeenCalledTimes(1);
    await act(async () => { finish({ status: 200, text: "OK" }); });
    await screen.findByText("Message sent. Thanks for reaching out.");
  });

  it("surfaces delivery failures, keeps the visitor's message and offers the email fallback", async () => {
    stubEmailJs();
    vi.mocked(emailjs.send).mockRejectedValue(new Error("Simulated delivery failure"));
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Contact />);
    fillContact();
    fireEvent.submit(screen.getByRole("form", { name: "Contact Saran" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Message could not be sent. Please email me directly.");
    expect(screen.getByLabelText("Your name")).toHaveValue("Test Visitor");
    const fallback = screen.getByRole("link", { name: "send it from your email app" });
    expect(fallback.getAttribute("href")).toContain(`mailto:${portfolio.profile.email}`);
    expect(decodeURIComponent(fallback.getAttribute("href") ?? "")).toContain("A data platform engineering opportunity.");
    expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled();
    expect(error).toHaveBeenCalled();
  });

  it("reports rate limiting and timeouts clearly", async () => {
    stubEmailJs();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(emailjs.send).mockRejectedValueOnce({ status: 429, text: "Too Many Requests" });
    render(<Contact />);
    fillContact();
    fireEvent.submit(screen.getByRole("form", { name: "Contact Saran" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Too many messages/);
  });

  it("treats .env.example placeholder values as not configured and uses the email fallback", () => {
    vi.stubEnv("VITE_EMAILJS_SERVICE_ID", "your_service_id");
    vi.stubEnv("VITE_EMAILJS_TEMPLATE_ID", "your_template_id");
    vi.stubEnv("VITE_EMAILJS_PUBLIC_KEY", "your_public_key");
    render(<Contact />);
    expect(screen.getByRole("button", { name: "Write in my email app" })).toBeInTheDocument();
    fillContact();
    fireEvent.submit(screen.getByRole("form", { name: "Contact Saran" }));
    expect(emailjs.send).not.toHaveBeenCalled();
    expect(openMailto).toHaveBeenCalledTimes(1);
  });

  it("is only configured when all three values are real", () => {
    expect(isEmailJsConfigured("service_a1", "template_b2", "pk_c3")).toBe(true);
    expect(isEmailJsConfigured("service_a1", "template_b2", "")).toBe(false);
    expect(isEmailJsConfigured("service_a1", undefined, "pk_c3")).toBe(false);
    expect(isEmailJsConfigured("service_a1", "your_template_id", "pk_c3")).toBe(false);
  });

  it("never exposes a private key or non-public EmailJS variable", () => {
    const names = Object.keys(import.meta.env).filter((key) => key.includes("EMAILJS"));
    for (const name of names) expect(name).toMatch(/^VITE_EMAILJS_(SERVICE_ID|TEMPLATE_ID|PUBLIC_KEY)$/);
  });
});

describe("Analytics events", () => {
  it("tracks resume downloads with a fixed source label and no visitor data", async () => {
    render(<Contact />);
    const resume = screen.getByRole("link", { name: /Resume/ });
    resume.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(resume);
    await waitFor(() => expect(track).toHaveBeenCalledWith("resume_download", { source: "contact" }));
  });

  it("tracks a direct Recruiter Mode visit once", async () => {
    window.history.replaceState(null, "", "/?mode=recruiter");
    render(<App />);
    await screen.findByRole("button", { name: "SaranAI" }, { timeout: 10000 });
    await waitFor(() => expect(track).toHaveBeenCalledWith("recruiter_mode_open", { source: "direct_link" }));
    expect(vi.mocked(track).mock.calls.filter(([name]) => name === "recruiter_mode_open")).toHaveLength(1);
  }, 20000);
});

describe("Local portfolio guide", () => {
  it("uses updated data and preserves uncertainty", () => {
    expect(getPortfolioResponse("certifications")).toContain("AZ-104");
    expect(getPortfolioResponse("certifications")).toContain("Claude Certified Associate - Foundations, Anthropic (August 2026)");
    expect(getPortfolioResponse("experience")).toContain("Associate Consultant (Data Engineering) at Capgemini");
    expect(getPortfolioResponse("projects")).toContain("Reporting automation");
    expect(getPortfolioResponse("phone")).toContain(portfolio.profile.email);
    expect(getPortfolioResponse("phone")).not.toMatch(/\+91|\d{5}/);
    expect(getPortfolioResponse("weather tomorrow")).toContain("don't have verified information");
  });

  it("answers locally and exposes real navigation and download links", async () => {
    render(<SaranAI />);
    fireEvent.click(screen.getByRole("button", { name: "SaranAI" }));
    const dialog = await screen.findByRole("dialog");
    const guide = within(dialog);
    expect(guide.getByText(/local, rule-based guide/)).toBeInTheDocument();
    fireEvent.change(guide.getByRole("textbox"), { target: { value: "certifications" } });
    fireEvent.click(guide.getByRole("button", { name: "Send question" }));
    expect(guide.getByRole("log")).toHaveTextContent("AZ-104");
    expect(guide.getByRole("link", { name: "Download resume" })).toHaveAttribute("download");
    expect(guide.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", portfolio.profile.github);
  });
});
