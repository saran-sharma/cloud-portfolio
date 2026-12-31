import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrowserRouter } from "react-router-dom";
import App from "@/App";
import { Hero } from "@/components/sections/Hero";
import { gameIntroVideo, recruiterIntroVideo, shouldPlayIntroVideo } from "@/city/videos";

vi.mock("@emailjs/browser", () => ({ default: { send: vi.fn() } }));

const originalMatchMedia = window.matchMedia;
const originalConnection = (navigator as Navigator & { connection?: unknown }).connection;

const mockMedia = (matching: (query: string) => boolean) => {
  window.matchMedia = ((query: string) => ({
    matches: matching(query),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
    onchange: null,
  })) as typeof window.matchMedia;
};

const desktop = (query: string) => query.includes("min-width: 768px");


beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  Object.defineProperty(navigator, "connection", { configurable: true, value: originalConnection });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("video asset and playback guards", () => {
  it("points the opening clip at public/ and keeps the Recruiter clip optional and absent", () => {
    expect(gameIntroVideo.src).toMatch(/videos\/saran-universe-intro\.mp4$/);
    expect(gameIntroVideo.poster).toMatch(/videos\/saran-universe-intro-poster\.jpg$/);
    expect(recruiterIntroVideo.hasVideo).toBe(false);
  });

  it("blocks intro video on reduced motion, save-data, and narrow viewports", () => {
    mockMedia(desktop);
    expect(shouldPlayIntroVideo()).toBe(true);

    mockMedia((q) => q.includes("reduce") || desktop(q));
    expect(shouldPlayIntroVideo()).toBe(false);

    mockMedia(desktop);
    Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: true } });
    expect(shouldPlayIntroVideo()).toBe(false);

    Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: false } });
    mockMedia(() => false);
    expect(shouldPlayIntroVideo()).toBe(false);
    expect(shouldPlayIntroVideo({ allowSmallViewport: true })).toBe(true);
  });
});

describe("Recruiter Mode and the video", () => {
  it("never mounts or requests the opening clip when opened directly", async () => {
    mockMedia(desktop);
    window.history.replaceState(null, "", "/?mode=recruiter");
    const { container } = render(<App />);
    expect(await screen.findByRole("link", { name: "Download resume" }, { timeout: 10000 })).toBeInTheDocument();
    expect(container.querySelector("video")).toBeNull();
    expect(document.querySelector(`[src*="saran-universe-intro"]`)).toBeNull();
  });

  it("renders the hero name, title and resume without a video", () => {
    mockMedia(desktop);
    const { container } = render(<BrowserRouter><Hero /></BrowserRouter>);
    expect(container.querySelector("video")).toBeNull();
    expect(screen.getAllByText(/Saran S\./i).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /Download resume/i })).toBeInTheDocument();
  });
});
