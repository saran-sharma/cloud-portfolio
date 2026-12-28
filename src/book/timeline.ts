/**
 * What the book shows at each scroll position. Positions are in screen heights from the top of the book section.
 * Kept apart from the 3D code so it can be tested without a browser.
 */
export type SceneState = {
  /** 0 below the page, 1 standing. */
  rise: number;
  /** 0 to 1: the scene's own story, such as containers travelling along the viaduct. */
  act: number;
};

export type BookState = {
  /** 0 closed, 1 cover fully open. */
  cover: number;
  /** How far each page has been turned: 0 it lies on the right, 1 on the left. One entry per spread. */
  turns: number[];
  /** One entry per case study, in the order of SCENES. */
  scenes: SceneState[];
};

export const SCENES = ["metrics", "port", "access"] as const;

/** The other case studies: printed chapters without buildings, two on each spread. */
export const PLATES = [["operational-health-cost", "incident-intelligence"], ["storage-modernization", "azure-data-platform"], ["copilot-mcp-integration", "gymflow-ai"]] as const;

/** Heights of the sections in screens. The canvas is sticky, so scrolling covers one screen less in total. */
export const SCREENS = { cover: 1, title: 1.6, scene: 3.3, plate: 1.7 } as const;
export const TOTAL_SCROLL = SCREENS.cover + SCREENS.title + SCREENS.scene * SCENES.length + SCREENS.plate * PLATES.length - 1;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const range = (value: number, from: number, to: number) => clamp((value - from) / (to - from));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where the section of each spread reaches the top of the screen: first the scenes, then the printed chapters. */
export const spreadStart = (index: number) => SCREENS.cover + SCREENS.title + Math.min(index, SCENES.length) * SCREENS.scene + Math.max(0, index - SCENES.length) * SCREENS.plate;
const SPREAD_COUNT = SCENES.length + PLATES.length;

export const stateAt = (scroll: number): BookState => ({
  cover: smooth(range(scroll, 0.08, 0.95)),
  turns: Array.from({ length: SPREAD_COUNT }, (_, i) => smooth(range(scroll, spreadStart(i) - 0.55, spreadStart(i) + 0.05))),
  scenes: SCENES.map((_, i) => {
    const start = spreadStart(i);
    // Buildings sink back into the page before it turns.
    const sink = range(scroll, start + SCREENS.scene - 0.95, start + SCREENS.scene - 0.55);
    return { rise: range(scroll, start - 0.05, start + 0.85) * (1 - sink), act: range(scroll, start + 0.65, start + SCREENS.scene - 1.12) };
  }),
});

/** The scroll position at which a spread is complete: a scene is finished and still standing, or a page lies flat. */
export const finishedAt = (index: number) => spreadStart(index) + (index < SCENES.length ? SCREENS.scene - 1.05 : 0.4);

/** With reduced motion the book does not animate: it shows one finished picture per section. */
export const stillAt = (scroll: number): BookState => {
  if (scroll < 0.5) return stateAt(0);
  if (scroll < spreadStart(0) - 0.4) return stateAt(1.2);
  let index = 0;
  while (index < SPREAD_COUNT - 1 && scroll >= spreadStart(index + 1) - 0.5) index++;
  return stateAt(finishedAt(index));
};
