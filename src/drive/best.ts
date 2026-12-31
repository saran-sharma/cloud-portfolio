export const BEST_KEY = "city-drive:best:v1";

/** The fastest full run in seconds, or null. Anything unexpected in storage is ignored. */
export const loadBest = (): number | null => {
  try { const saved = JSON.parse(window.localStorage.getItem(BEST_KEY) ?? "null"); return typeof saved === "number" && Number.isFinite(saved) && saved > 0 ? saved : null; } catch { return null; }
};
/** Returns true when this run is the fastest so far. */
export const saveBest = (seconds: number) => {
  const best = loadBest(); if (best !== null && best <= seconds) return false;
  // Without storage, as in some private windows, the time is shown but not kept.
  try { window.localStorage.setItem(BEST_KEY, JSON.stringify(seconds)); } catch { /* nothing to do */ }
  return true;
};
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
