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
  /** 0 folded flat, 1 standing: the paper letters on the first spread. */
  name: number;
  /** How far each page has been turned: 0 it lies on the right, 1 on the left. */
  turns: number[];
  /** One entry per case study, in the order of SCENES. */
  scenes: SceneState[];
};

export const SCENES = ["metrics", "port", "access"] as const;

/** Heights of the sections in screens. The canvas is sticky, so scrolling covers one screen less in total. */
export const SCREENS = { cover: 1, name: 2, scene: 3.3 } as const;
export const TOTAL_SCROLL = SCREENS.cover + SCREENS.name + SCREENS.scene * SCENES.length - 1;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const range = (value: number, from: number, to: number) => clamp((value - from) / (to - from));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where each case study's section reaches the top of the screen. */
export const sceneStart = (index: number) => SCREENS.cover + SCREENS.name + index * SCREENS.scene;
const isLast = (index: number) => index === SCENES.length - 1;

export const stateAt = (scroll: number): BookState => ({
  cover: smooth(range(scroll, 0.08, 0.95)),
  name: range(scroll, 0.85, 1.5) * (1 - range(scroll, 2.15, 2.55)),
  turns: SCENES.map((_, i) => smooth(range(scroll, sceneStart(i) - 0.55, sceneStart(i) + 0.05))),
  scenes: SCENES.map((_, i) => {
    const start = sceneStart(i);
    // Buildings sink back into the page before it turns. The last scene stays.
    const sink = isLast(i) ? 0 : range(scroll, start + SCREENS.scene - 0.95, start + SCREENS.scene - 0.55);
    return { rise: range(scroll, start - 0.05, start + 0.85) * (1 - sink), act: range(scroll, start + 0.65, start + SCREENS.scene - 1.12) };
  }),
});

/** The scroll position at which a scene is finished and still standing. */
export const finishedAt = (index: number) => sceneStart(index) + SCREENS.scene - 1.05;

/** With reduced motion the book does not animate: it shows one finished picture per section. */
export const stillAt = (scroll: number): BookState => {
  if (scroll < 0.5) return stateAt(0);
  if (scroll < sceneStart(0) - 0.4) return stateAt(1.8);
  const index = SCENES.findIndex((_, i) => isLast(i) || scroll < sceneStart(i + 1) - 0.5);
  return stateAt(finishedAt(index));
};
