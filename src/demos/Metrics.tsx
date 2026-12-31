import { useState } from "react";
import { Cover, Stage, useGame, useKeys, type Size } from "./stage";
import { LENGTH, RULES, SILVER, addRule, closeLeak, createStream, errors, nextFault, pick, shown, step, type Rule } from "./stream";
import { Say, type DemoProps } from "./ui";

type Point = [number, number];
const WIDE: Point[] = [[-0.02, 0.2], [0.93, 0.2], [0.93, 0.52], [0.07, 0.52], [0.07, 0.84], [0.8, 0.84]];
const TALL: Point[] = [[-0.04, 0.12], [0.86, 0.12], [0.86, 0.36], [0.14, 0.36], [0.14, 0.6], [0.86, 0.6], [0.86, 0.84], [0.44, 0.84]];
const place = ({ width, height }: Size) => {
  const points = (width < 620 ? TALL : WIDE).map(([x, y]) => [x * width, y * height] as Point);
  const sides = points.slice(1).map((to, i) => ({ from: points[i], to, length: Math.hypot(to[0] - points[i][0], to[1] - points[i][1]) })); const total = sides.reduce((sum, { length }) => sum + length, 0);
  return { points, at: (t: number): Point => { let left = Math.max(0, Math.min(1, t)) * total; for (const { from, to, length } of sides) { if (left <= length) return [from[0] + ((to[0] - from[0]) * left) / length, from[1] + ((to[1] - from[1]) * left) / length]; left -= length; } return points[points.length - 1]; } };
};
const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 5) => { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, r); };

export const Metrics = ({ onDone }: DemoProps) => {
  const [game, sync] = useGame(createStream); const [phase, setPhase] = useState<"cover" | "on" | "over">("cover"); const [said, setSaid] = useState("");
  const show = () => sync([Math.ceil(LENGTH - game.time), game.credits, game.expected, game.wrong, game.rules.length, game.leak]);
  const tick = (dt: number) => { step(game, dt); show(); if (game.done && phase === "on") { setPhase("over"); onDone(); } };
  const draw = (g: CanvasRenderingContext2D, size: Size) => {
    const { points, at } = place(size); const font = (px: number, weight = 700) => { g.font = `${weight} ${px}px Supreme, DM Sans, sans-serif`; }; g.textAlign = "center"; g.textBaseline = "middle";
    const trace = () => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#31456f"; g.lineWidth = 34; trace(); g.strokeStyle = "#0d1a36"; g.lineWidth = 28; trace();
    g.setLineDash([3, 21]); g.lineDashOffset = -game.time * 60; g.strokeStyle = "#3d5587"; g.lineWidth = 3; trace(); g.setLineDash([]);
    if (game.leak !== null) {
      const [x, y] = at(game.leak); const beat = 1 + Math.sin(game.time * 8) * 0.12;
      g.fillStyle = "#ff7a6e"; g.beginPath(); g.arc(x, y, 21 * beat, 0, 7); g.fill(); g.fillStyle = "#0d1a36"; g.beginPath(); g.arc(x, y, 13 * beat, 0, 7); g.fill(); g.fillStyle = "#ff9d93"; font(14); g.fillText("Leak", x, y - 34);
    }
    for (const row of game.rows) {
      const [x, y] = at(row.at); const since = row.gone === null ? 0 : (game.time - row.gone) / 0.6; g.save(); g.translate(x, y); g.globalAlpha = 1 - since;
      if (row.how === "lost") g.translate(0, since * 60); if (row.how === "fixed") g.scale(1 + since, 1 + since);
      if (row.kind === "good") { g.fillStyle = "#f3bf49"; box(g, 0, 0, 18, 18); g.fill(); }
      else if (row.kind === "copy") { g.fillStyle = "#4cc9f0"; box(g, -5, -5, 18, 18); g.fill(); g.strokeStyle = "#0d1a36"; g.lineWidth = 2; box(g, 5, 5, 18, 18); g.fill(); g.stroke(); }
      else { g.strokeStyle = "#ff7a6e"; g.lineWidth = 3; box(g, 0, 0, 19, 19); g.fillStyle = "#0d1a36"; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-5, 5); g.lineTo(5, -5); g.stroke(); }
      g.restore();
    }
    ([["Bronze", 0.2, "#d99a62"], ["Silver", SILVER, "#cfd9ea"], ["Gold", 0.86, "#f3bf49"]] as const).forEach(([name, t, colour]) => {
      const [x, y] = at(t); const guard = name === "Silver" && game.rules.some((rule) => rule !== "backfill");
      g.fillStyle = "#17284d"; g.strokeStyle = colour; g.lineWidth = guard ? 4 : 2; if (guard) { g.shadowColor = colour; g.shadowBlur = 18; } box(g, x, y, 72, 50, 8); g.fill(); g.stroke(); g.shadowBlur = 0;
      g.fillStyle = colour; font(14); g.fillText(name, x, y + 1);
    });
    const end = points[points.length - 1]; const wrong = errors(game); const colour = wrong ? "#ff9d93" : "#7fd6a4"; const wide = size.width >= 620; const w = wide ? Math.min(170, size.width * 0.17) : 130; const x = wide ? end[0] + w / 2 + 6 : end[0] - w / 2 + 6;
    g.fillStyle = "#17284d"; g.strokeStyle = colour; g.lineWidth = 3; box(g, x, end[1], w, 92, 8); g.fill(); g.stroke();
    g.fillStyle = "#b3c1dc"; font(13, 500); g.fillText("Your dashboard", x, end[1] - 30); g.fillStyle = "#eef3fb"; font(32); g.fillText(String(shown(game)), x, end[1] - 1); g.fillStyle = colour; font(13, 500); g.fillText(`accepted: ${game.expected}`, x, end[1] + 29);
  };
  const press = (x: number, y: number, size: Size) => {
    if (phase !== "on") return; const { at } = place(size);
    if (game.leak !== null) { const [lx, ly] = at(game.leak); if (Math.hypot(lx - x, ly - y) < 30 && closeLeak(game)) { setSaid("Leak closed."); show(); return; } }
    const near = game.rows.filter(({ gone }) => gone === null).map((row) => { const [rx, ry] = at(row.at); return { row, away: Math.hypot(rx - x, ry - y) - (row.kind === "good" ? 0 : 12) }; }).filter(({ away }) => away < 18).sort((a, b) => a.away - b.away)[0];
    if (near && pick(game, near.row.id) === "good") setSaid("That was a good row. It is now missing from your total."); show();
  };
  const add = (id: Rule) => { if (addRule(game, id)) { setSaid(`${RULES.find((rule) => rule.id === id)!.name} is running, and it has repaired the earlier rows too.`); show(); } };
  useKeys(phase === "on", (key) => { if (key === " ") { const fault = nextFault(game); if (fault) pick(game, fault.id); else closeLeak(game); show(); } else if (key === "4") { closeLeak(game); show(); } else add(RULES[Number(key) - 1].id); });
  const wrong = errors(game);
  return (
    <>
      <dl className="dm-hud"><div><dt>Time left</dt><dd>{Math.max(0, Math.ceil(LENGTH - game.time))}s</dd></div><div className={wrong ? "is-bad" : "is-good"}><dt>Difference</dt><dd>{wrong ? `${wrong} ${wrong === 1 ? "row" : "rows"}` : "None"}</dd></div><div><dt>Credits</dt><dd>{game.credits}</dd></div></dl>
      <div className={`dm-stage is-stream ${phase === "on" ? "is-on" : ""}`}>
        <Stage label="A pipeline with rows moving from the source to a dashboard. Press Space to take out the next faulty row, 4 to close a leak, and 1 to 3 to add a rule." running={phase === "on"} step={tick} draw={draw} onPress={press} />
        {phase === "cover" && <Cover onStart={() => setPhase("on")}><p>Click copies and empty rows before they reach your dashboard. Click leaks to close them.</p><p>Every catch earns a credit. Spend five on a rule that does the work for you.</p></Cover>}
      </div>
      <ul className="dm-key"><li><i className="k-good" />Good row, let it pass</li><li><i className="k-copy" />Copy</li><li><i className="k-empty" />Empty row</li></ul>
      <div className="dm-tools" role="group" aria-label="Rules">{RULES.map(({ id, name, cost, does }, i) => { const has = game.rules.includes(id); return <button key={id} type="button" aria-pressed={has} disabled={phase !== "on" || has || game.credits < cost} onClick={() => add(id)}><b>{name}</b><span>{does}</span><span>{has ? "Running" : `${cost} credits, key ${i + 1}`}</span></button>; })}</div>
      {phase === "over" ? <Say good={!wrong}>{wrong ? `Your total is off by ${wrong} ${wrong === 1 ? "row" : "rows"}. You caught ${game.caught} by hand, and adding all three rules is what closes the gap.` : `Every row matches. You caught ${game.caught} by hand, and the rules did the rest.`}</Say> : said && <Say>{said}</Say>}
    </>
  );
};
