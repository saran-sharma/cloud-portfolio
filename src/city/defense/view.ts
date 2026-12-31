import type { Game } from "./engine";

/** What the board should point out: the place in use, and how far a tool there would reach. */
export type Focus = { pad: number | null; range: number; colour: string };
export type Spot = { left: number; top: number };
/** Something that can draw a game. The 3D and the flat board share this shape. */
export type View = {
  draw: (game: Game, dt: number, focus: Focus) => void;
  resize: () => void;
  /** Where each place to build is on the canvas, in CSS pixels. */
  spots: () => Spot[];
  dispose: () => void;
};
/** Narrow screens turn the board a quarter, so the pipeline runs down the page. */
export const isTall = (width: number, height: number) => width / height < 1;
