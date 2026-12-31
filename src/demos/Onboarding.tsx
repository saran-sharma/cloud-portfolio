import { useState } from "react";
import { BASE, PASS, TOTAL, apply, createLoader, drop, needs, step, type Tool } from "./loader";
import { Cover, Stage, useGame, useKeys, type Size } from "./stage";
import { Say, type DemoProps } from "./ui";

const TOOLS: { id: Tool; name: string; when: string }[] = [
  { id: "column", name: "Add a column", when: "The batch is wider than the table" }, { id: "replace", name: "Replace that day", when: "The day is already in the table" }, { id: "date", name: "Set the date", when: "The batch says No date" },
];
const COLOURS = ["#4cc9f0", "#7fd6a4", "#ff9d5c", "#c79bff", "#ff8fb8", "#d7e06a"];

export const Onboarding = ({ onDone }: DemoProps) => {
  const [game, sync] = useGame(createLoader); const [phase, setPhase] = useState<"cover" | "on" | "over">("cover");
  const show = () => sync([game.index, game.right, game.extra, game.flash, game.batch, game.done]);
  const tick = (dt: number) => { step(game, dt); show(); if (game.done && phase === "on") { setPhase("over"); onDone(); } };
  const draw = (g: CanvasRenderingContext2D, { width, height }: Size) => {
    const small = width < 620; const cell = small ? 19 : 42; const label = small ? 66 : 110; const full = width - (small ? 16 : 60); const wide = full - label - cell * 6; const left = (width - full) / 2; const row = 30; const lines = 5; const top = height - row * lines - 34;
    const font = (px: number, weight = 700) => { g.font = `${weight} ${px}px Supreme, DM Sans, sans-serif`; }; g.textBaseline = "middle";
    const strip = (y: number, text: string, extra: number, tone: string, alarm: boolean) => {
      g.textAlign = "left"; g.fillStyle = alarm ? "#ff9d93" : "#eef3fb"; font(small ? 13 : 15); g.fillText(text, left, y + row / 2);
      g.fillStyle = tone; g.beginPath(); g.roundRect(left + label, y + 2, wide - 3, row - 4, 4); g.fill(); g.fillStyle = "#0d1a36"; g.textAlign = "center"; font(small ? 12 : 14, 500); g.fillText(`${BASE} columns`, left + label + wide / 2, y + row / 2 + 1);
      for (let i = 0; i < extra; i++) { g.fillStyle = COLOURS[i]; g.beginPath(); g.roundRect(left + label + wide + i * cell, y + 2, cell - 3, row - 4, 4); g.fill(); }
    };
    // The table: only the latest days fit in view.
    const edge = left + label + wide + game.extra * cell; g.strokeStyle = "#6f86b4"; g.lineWidth = 2; g.beginPath(); g.moveTo(left + label - 6, top - 8); g.lineTo(left + label - 6, height - 26); g.lineTo(edge + 3, height - 26); g.lineTo(edge + 3, top - 8); g.stroke();
    for (let i = 0; i < 6; i++) { const x = left + label + wide + i * cell; if (i < game.extra) continue; g.setLineDash([4, 4]); g.strokeStyle = "#2c3f68"; g.strokeRect(x + 3, top, cell - 7, row * lines - 2); g.setLineDash([]); }
    game.table.slice(-lines).forEach((one, i, list) => strip(height - 32 - row * (list.length - i), `Day ${one.day}`, one.extra, one.ok ? "#8fa5cf" : "#b0564f", !one.ok));
    g.textAlign = "left"; g.fillStyle = "#b3c1dc"; font(13, 500); g.fillText(`Table: ${BASE + game.extra} columns`, left + label - 6, height - 12);
    if (game.wait > 0 || game.done) return;
    const { batch } = game; const missing = needs(game); const wobble = game.shake > 0 ? Math.sin(game.shake * 60) * 7 : 0; const land = height - 32 - row * (Math.min(game.table.length, lines - 1) + 1);
    const y = 14 + (land - 14) * Math.min(1, game.y); g.save(); g.translate(wobble, 0); g.fillStyle = "rgba(243, 191, 73, .10)"; g.fillRect(left + label, 0, wide + batch.extra * cell - 3, y);
    if (missing.length === 0) { g.shadowColor = "#7fd6a4"; g.shadowBlur = 16; }
    strip(y, batch.undated && !batch.dated ? "No date" : `Day ${batch.day}`, batch.extra, "#f3bf49", batch.undated && !batch.dated); g.restore();
  };
  const go = (tool: Tool) => { apply(game, tool); show(); }; const fall = () => { drop(game); show(); };
  useKeys(phase === "on", (key) => { if (key === " ") fall(); else if (key !== "4") go(TOOLS[Number(key) - 1].id); });
  const passed = game.right >= PASS;
  return (
    <>
      <dl className="dm-hud"><div><dt>Batch</dt><dd>{Math.min(game.index + 1, TOTAL)} of {TOTAL}</dd></div><div><dt>Loaded cleanly</dt><dd>{game.right}</dd></div><div><dt>Columns</dt><dd>{BASE + game.extra}</dd></div></dl>
      <div className={`dm-stage ${phase === "on" ? "is-on" : ""}`}>
        <Stage label={`A batch falling towards a table. Day ${game.batch.day}, ${BASE + game.batch.extra} columns${game.batch.undated && !game.batch.dated ? ", no date" : ""}.`} running={phase === "on"} step={tick} draw={draw} />
        {phase === "cover" && <Cover onStart={() => setPhase("on")}><p>Batches fall towards the table. Before each one lands, make it fit.</p><p>Some need a new column, some a date, and some replace a day you already loaded. A few need two things, and most of the plain ones need nothing.</p></Cover>}
      </div>
      <div className="dm-tools" role="group" aria-label="Fix the batch">
        {TOOLS.map(({ id, name, when }, i) => <button key={id} type="button" disabled={phase !== "on"} onClick={() => go(id)}><b>{name}</b><span>{when}</span><span>Key {i + 1}</span></button>)}
        <button type="button" className="is-main" disabled={phase !== "on"} onClick={fall}><b>Load it now</b><span>When it is ready</span><span>Space</span></button>
      </div>
      {phase === "over" ? <Say good={passed}>{passed ? `${game.right} of ${TOTAL} batches loaded cleanly. This one can go to production.` : `${game.right} of ${TOTAL} batches loaded cleanly. It takes ${PASS} to go to production, so this stays in pre-production.`}</Say> : game.flash && <Say good={game.flash.good}>{game.flash.text}</Say>}
    </>
  );
};
