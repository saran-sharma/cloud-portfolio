/**
 * What the book shows at each scroll position. Positions are in screen heights from the top of the book section.
 * Kept apart from the 3D code so it can be tested without a browser.
 */
export type BookState = {
  /** 0 closed, 1 cover fully open. */
  cover: number;
  /** 0 folded flat, 1 standing: the paper letters on the first spread. */
  name: number;
  /** 0 the page lies on the right, 1 it has been turned to the left. */
  turn: number;
  /** 0 folded flat, 1 standing: the city and viaduct on the metrics spread. */
  city: number;
  /** 0 to 1: the blocks travelling along the viaduct. */
  travel: number;
};

/** Heights of the three sections in screens. The canvas is sticky, so scrolling covers one screen less in total. */
export const SCREENS = { cover: 1, name: 2, metrics: 3.2 } as const;
export const TOTAL_SCROLL = SCREENS.cover + SCREENS.name + SCREENS.metrics - 1;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const range = (value: number, from: number, to: number) => clamp((value - from) / (to - from));
export const smooth = (t: number) => t * t * (3 - 2 * t);

export const stateAt = (scroll: number): BookState => ({
  cover: smooth(range(scroll, 0.08, 0.95)),
  name: range(scroll, 0.85, 1.5) * (1 - range(scroll, 2.15, 2.55)),
  turn: smooth(range(scroll, 2.45, 3.05)),
  city: range(scroll, 2.95, 3.85),
  travel: range(scroll, 3.65, TOTAL_SCROLL - 0.15),
});

/** With reduced motion the book does not animate: it shows one finished scene per section. */
export const stillAt = (scroll: number): BookState => stateAt(scroll < 0.5 ? 0 : scroll < 2.6 ? 1.8 : TOTAL_SCROLL);
