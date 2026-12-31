import { track } from "@vercel/analytics";

/**
 * Custom events for Vercel Web Analytics. Properties are short, fixed labels only:
 * never names, emails, messages or anything a visitor typed.
 * Custom events require a Vercel plan that includes them; on other plans the calls are ignored.
 */
const send = (name: string, properties?: Record<string, string | number | boolean>) => {
  const run = () => {
    try {
      track(name, properties);
    } catch {
      // Analytics must never break the page.
    }
  };
  // track() silently drops events until the Analytics component has initialised window.va. Effects of
  // children run before it does, so an event fired on first render waits one tick.
  if (typeof window !== "undefined" && !(window as { va?: unknown }).va) window.setTimeout(run, 0);
  else run();
};

export type ResumeSource = "about" | "recruiter_hero" | "contact" | "assistant" | "book_header" | "book_hero" | "book_footer";

export const trackResumeDownload = (source: ResumeSource) => send("resume_download", { source });

export const trackRecruiterModeOpen = (source: "direct_link") => send("recruiter_mode_open", { source });

export const trackDriveComplete = () => send("drive_complete", {});
export const trackDemoComplete = (demo: string) => send("demo_complete", { demo });
export const trackLevelComplete = (level: string, stars: number) => send("level_complete", { level, stars });
