import { useState } from "react";
import { JOBS, PASS, PATIENCE, SERVICES, SLOTS, TOTAL, createFloor, send, step, urgent, type Load } from "./floor";
import { INK, inside, meter, panel, write, type Area } from "./paint";
import { Cover, Stage, useKeys, useRound, type Size } from "./stage";
import { Say, type DemoProps } from "./ui";

const card = ({ width }: Size, i: number): Area => { const small = width < 620; const w = width / (small ? 2 : 4); return { x: w * ((small ? i % 2 : i) + 0.5), y: small ? 46 + Math.floor(i / 2) * 80 : 64, w: w - 14, h: small ? 70 : 92 }; };
const desk = ({ width, height }: Size, i: number): Area => { const small = width < 620; const w = width / (small ? 2 : 5); return small ? { x: i === 4 ? width / 2 : w * ((i % 2) + 0.5), y: 220 + Math.floor(i / 2) * 84, w: w - 14, h: 74 } : { x: w * (i + 0.5), y: height - 96, w: w - 14, h: 150 }; };

export const Platform = ({ onDone }: DemoProps) => {
  const { game, phase, on, show, tick, start } = useRound(createFloor, step, (now) => [now.sent, now.delivered, now.late, now.said, now.loads.map(({ name, at, jobs }) => [name, at, jobs.length])], onDone);
  const [held, setHeld] = useState<Load | null>(null); const [hand] = useState<{ at: { x: number; y: number } | null }>({ at: null });
  const draw = (g: CanvasRenderingContext2D, size: Size) => {
    const small = size.width < 620;
    SERVICES.forEach(({ name, does, takes }, i) => {
      const area = desk(size, i); const load = game.loads.find(({ at }) => at === i); const over = held && hand.at && inside(area, hand.at.x, hand.at.y); panel(g, area, INK.panel, load ? (load.wrong ? INK.bad : INK.good) : over ? INK.gold : INK.line, load || over ? 4 : 2);
      const top = area.y - area.h / 2; write(g, `${i + 1}  ${name}`, area.x, top + 18, { size: 15, bold: true, room: area.w - 12 }); write(g, load ? load.name : does, area.x, top + (small ? 39 : 42), { size: 13, colour: load ? INK.gold : INK.soft, room: area.w - 12 });
      if (load) { const part = 1 - load.work / (load.wrong ? 1.8 : takes); g.fillStyle = INK.line; g.fillRect(area.x - area.w / 2 + 14, area.y + area.h / 2 - 18, area.w - 28, 7); g.fillStyle = load.wrong ? INK.bad : INK.good; g.fillRect(area.x - area.w / 2 + 14, area.y + area.h / 2 - 18, (area.w - 28) * part, 7); if (!small) { g.save(); g.translate(area.x, area.y + 14); g.rotate(game.time * 3); g.strokeStyle = load.wrong ? INK.bad : INK.good; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 16, 0, 4.6); g.stroke(); g.restore(); } }
    });
    for (let i = 0; i < SLOTS; i++) { const area = card(size, i); g.setLineDash([6, 6]); panel(g, area, INK.back, INK.line, 1); g.setLineDash([]); }
    // The load in the hand comes last, above everything else.
    [...game.loads].sort((a, b) => Number(a === held) - Number(b === held)).forEach((load) => {
      const home = card(size, load.slot); const area = load === held && hand.at ? { ...home, x: hand.at.x, y: hand.at.y } : home; g.globalAlpha = load.at === null ? 1 : 0.3; panel(g, area, "#f4ecda", load === held ? INK.gold : undefined, 4);
      const top = area.y - area.h / 2; const left = area.x - area.w / 2; write(g, load.name, area.x, top + 17, { size: 13, colour: "#6c6151", room: area.w - 12 }); write(g, JOBS[load.jobs[0]], area.x, top + (small ? 38 : 44), { size: small ? 16 : 18, bold: true, colour: "#2a241c", room: area.w - 12 });
      load.jobs.slice(1).forEach((_, i) => { g.fillStyle = "#a89a7f"; g.beginPath(); g.arc(area.x - (load.jobs.length - 2) * 7 + i * 14, top + (small ? 54 : 66), 3.5, 0, 7); g.fill(); }); meter(g, left + 8, area.y + area.h / 2 - 9, area.w - 16, load.left / PATIENCE); g.globalAlpha = 1;
    });
  };
  const drop = (load: Load | null | undefined, service: number) => { send(game, load ?? undefined, service); hand.at = null; setHeld(null); show(); };
  const find = (x: number, y: number, size: Size) => ({ load: game.loads.find((one) => one.at === null && inside(card(size, one.slot), x, y, 4)), service: SERVICES.findIndex((_, i) => inside(desk(size, i), x, y, 4)) });
  const press = (x: number, y: number, size: Size) => { if (!on) return; const { load, service } = find(x, y, size); if (load) { setHeld(load); hand.at = { x, y }; } else if (service >= 0 && held) drop(held, service); else setHeld(null); };
  const release = (x: number, y: number, size: Size) => { if (!hand.at) return; const { load, service } = find(x, y, size); hand.at = null; if (service >= 0) drop(held, service); else if (load !== held) setHeld(null); };
  useKeys(on, (key) => drop(urgent(game), Number(key) - 1), "12345"); const good = game.delivered >= PASS;
  return (
    <>
      <dl className="dm-hud"><div><dt>Arrived</dt><dd>{game.sent} of {TOTAL}</dd></div><div><dt>Delivered</dt><dd>{game.delivered}</dd></div><div className={game.late ? "is-bad" : ""}><dt>Late</dt><dd>{game.late}</dd></div></dl>
      <div className={`dm-stage is-tall is-drag ${on ? "is-on" : ""}`}>
        <Stage label={`Loads waiting: ${game.loads.filter(({ at }) => at === null).map(({ name, jobs }) => `${name}, ${JOBS[jobs[0]]}`).join("; ") || "none"}. Keys 1 to 5 send the most urgent one to ${SERVICES.map(({ name }) => name).join(", ")}.`} running={on} step={tick} draw={draw} onPress={press} onMove={(x, y) => { if (hand.at) hand.at = { x, y }; }} onRelease={release} />
        {phase === "cover" && <Cover onStart={start}><p>Loads arrive and say what they need next. Drag each one to the service that does that job, then to the next, until it is ready.</p><p>A service takes one load at a time, and loads don't wait for ever.</p></Cover>}
      </div>
      <p className="dm-muted">Drag, or click a load and then a service. Keyboard: 1 to 5 send the load that is closest to running out.</p>
      {phase === "over" ? <Say good={good}>{game.delivered} of {TOTAL} loads were ready in time{good ? "." : `, and it takes ${PASS}.`}</Say> : game.said && <Say good={game.said.good}>{game.said.text}</Say>}
    </>
  );
};
