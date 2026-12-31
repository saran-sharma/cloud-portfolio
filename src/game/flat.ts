import { BOARD, PROBLEMS, TOOLS, pointAt, type ProblemId } from "./levels";
import type { Game } from "./engine";
import { isTall, type View } from "./view";

/** The same game drawn from above, for browsers without WebGL. */
export const createFlat = (canvas: HTMLCanvasElement, game: Game): View => {
  const g = canvas.getContext("2d"); let tall = false; let cell = 10; let left = 0; let top = 0; let ratio = 1;
  const shots: { from: [number, number]; to: [number, number]; colour: string; life: number }[] = [];
  const at = (x: number, y: number): [number, number] => (tall ? [left + (BOARD.height - y) * cell, top + x * cell] : [left + x * cell, top + y * cell]);
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas; ratio = Math.min(2, window.devicePixelRatio || 1); canvas.width = width * ratio; canvas.height = height * ratio;
    tall = isTall(width, height); const across = tall ? BOARD.height : BOARD.width; const down = tall ? BOARD.width : BOARD.height;
    cell = Math.min(width / across, height / down); left = (width - across * cell) / 2; top = (height - down * cell) / 2;
  };
  resize();
  return {
    resize, dispose: () => undefined,
    spots: () => game.pads.map(([x, y]) => { const [l, t] = at(x, y); return { left: l, top: t }; }),
    draw: (state, dt, focus) => {
      if (!g) return;
      g.setTransform(ratio, 0, 0, ratio, 0, 0); g.fillStyle = "#0b1022"; g.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      g.lineJoin = "round"; g.beginPath(); state.level.path.forEach(([x, y]) => g.lineTo(...at(x, y)));
      g.strokeStyle = "#31508f"; g.lineWidth = cell; g.stroke(); g.strokeStyle = "#18223f"; g.lineWidth = cell * 0.86; g.stroke();
      const dot = (x: number, y: number, size: number, colour: string) => { g.fillStyle = colour; g.beginPath(); g.arc(...at(x, y), size * cell, 0, 7); g.fill(); };
      state.pads.forEach(([x, y], i) => {
        const tool = state.tools[i]; dot(x, y, 0.5, "#1d2947"); if (tool) dot(x, y, 0.32 + tool.tier * 0.05, TOOLS[tool.kind].colour);
        g.strokeStyle = "#ffc94d"; g.lineWidth = i === focus.pad ? 3 : 1; g.beginPath(); g.arc(...at(x, y), cell * 0.5, 0, 7); g.stroke();
        if (i === focus.pad && focus.range) { g.strokeStyle = focus.colour; g.beginPath(); g.arc(...at(x, y), cell * focus.range, 0, 7); g.stroke(); }
      });
      for (const unit of state.units) {
        const { x, y } = pointAt(state.level.path, unit.travelled); g.globalAlpha = unit.seen ? 1 : 0.45;
        const problem = unit.kind === "clean" ? null : PROBLEMS[unit.kind as ProblemId]; dot(x, y, unit.fixed ? 0.16 : problem!.size * 0.75, unit.fixed ? "#ffd766" : problem!.colour); g.globalAlpha = 1;
      }
      for (const event of state.events) if (event.type === "shot") shots.push({ from: state.pads[event.pad], to: [event.x, event.y], colour: TOOLS[event.kind].colour, life: 0.12 });
      for (let i = shots.length - 1; i >= 0; i--) { const shot = shots[i]; shot.life -= dt; if (shot.life <= 0) { shots.splice(i, 1); continue; } g.strokeStyle = shot.colour; g.lineWidth = 2; g.beginPath(); g.moveTo(...at(...shot.from)); g.lineTo(...at(...shot.to)); g.stroke(); }
    },
  };
};
