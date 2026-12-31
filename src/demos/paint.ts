/** Small drawing helpers and the colours the canvas games share. */
export const INK = { back: "#0d1a36", panel: "#17284d", line: "#3d5587", text: "#eef3fb", soft: "#b3c1dc", gold: "#f3bf49", good: "#7fd6a4", bad: "#ff9d93", blue: "#4cc9f0" };
type G = CanvasRenderingContext2D;
export type Area = { x: number; y: number; w: number; h: number };
/** Areas are given by their centre. */
export const inside = ({ x, y, w, h }: Area, px: number, py: number, spare = 0) => Math.abs(px - x) <= w / 2 + spare && Math.abs(py - y) <= h / 2 + spare;
export const panel = (g: G, { x, y, w, h }: Area, fill: string, edge?: string, width = 2) => {
  g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 7); g.fillStyle = fill; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(); }
};
export const write = (g: G, text: string, x: number, y: number, { size = 14, colour = INK.text, bold = false, align = "center", room }: { size?: number; colour?: string; bold?: boolean; align?: CanvasTextAlign; room?: number } = {}) => {
  g.font = `${bold ? 700 : 500} ${size}px Supreme, DM Sans, sans-serif`; g.fillStyle = colour; g.textAlign = align; g.textBaseline = "middle"; g.fillText(text, x, y, room);
};
/** Writes centred text on as many lines as it needs. */
export const wrap = (g: G, text: string, x: number, y: number, room: number, options: { size?: number; colour?: string; bold?: boolean } = {}) => {
  const size = options.size ?? 14; g.font = `${options.bold ? 700 : 500} ${size}px Supreme, DM Sans, sans-serif`; const lines: string[] = [""];
  for (const word of text.split(" ")) { const next = `${lines[lines.length - 1]} ${word}`.trim(); if (g.measureText(next).width > room && lines[lines.length - 1]) lines.push(word); else lines[lines.length - 1] = next; }
  lines.forEach((line, i) => write(g, line, x, y + (i - (lines.length - 1) / 2) * size * 1.25, options));
};
/** A bar that empties from right to left. */
export const meter = (g: G, x: number, y: number, w: number, part: number) => { g.fillStyle = INK.line; g.fillRect(x, y, w, 5); g.fillStyle = part < 0.3 ? INK.bad : INK.gold; g.fillRect(x, y, w * Math.max(0, Math.min(1, part)), 5); };
