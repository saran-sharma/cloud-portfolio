import { LEVELS, type LevelId } from "./levels";

export const STORAGE_KEY = "pipeline-defense:stars:v1";
export type Earned = Partial<Record<LevelId, number>>;

/** The most stars earned on each level. Anything unexpected in storage is ignored. */
export const loadStars = (): Earned => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return Object.fromEntries(LEVELS.flatMap(({ id }) => ([1, 2, 3].includes(saved?.[id]) ? [[id, saved[id]]] : [])));
  } catch { return {}; }
};
export const saveStars = (id: LevelId, count: number) => {
  const earned = loadStars(); if ((earned[id] ?? 0) >= count) return;
  // Without storage, as in some private windows, stars last until the page is closed.
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...earned, [id]: count })); } catch { /* nothing to do */ }
};
