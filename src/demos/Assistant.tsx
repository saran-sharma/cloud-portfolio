import { useState } from "react";
import { INK, panel, wrap, write } from "./paint";
import { GATES, PASS, REQUESTS, createRelay, steer, step } from "./relay";
import { Cover, Stage, useKeys, useRound, type Size } from "./stage";
import { Say, type DemoProps } from "./ui";

const TOP = 58;
export const Assistant = ({ onDone }: DemoProps) => {
  const { game, phase, on, show, tick, start } = useRound(createRelay, step, (now) => [now.index, now.gate, now.lane, now.handled, now.said, now.doors], onDone); const [ship] = useState({ y: 1 });
  const { ask } = REQUESTS[game.index];
  const draw = (g: CanvasRenderingContext2D, { width, height }: Size) => {
    const small = width < 620; const lane = (height - TOP) / 3; const me = small ? 40 : 90; const w = small ? 170 : 230; const middle = (i: number) => TOP + lane * (i + 0.5);
    g.fillStyle = INK.panel; g.fillRect(0, 0, width, TOP); write(g, ask, 16, TOP / 2, { size: small ? 16 : 19, bold: true, colour: INK.gold, align: "left", room: width - 130 }); write(g, `${GATES[game.gate]}, ${game.gate + 1} of 3`, width - 14, TOP / 2, { size: 13, colour: INK.soft, align: "right" });
    g.strokeStyle = INK.line; g.lineWidth = 2; g.setLineDash([16, 14]); g.lineDashOffset = game.time * 150; for (const i of [1, 2]) { g.beginPath(); g.moveTo(0, TOP + lane * i); g.lineTo(width, TOP + lane * i); g.stroke(); } g.setLineDash([]);
    g.fillStyle = "rgba(243, 191, 73, .08)"; g.fillRect(0, TOP + lane * game.lane, width, lane);
    const x = width - w / 2 - 8 + (me + w / 2 + 22 - (width - w / 2 - 8)) * game.at;
    game.doors.forEach(({ text, right }, i) => {
      const chosen = game.hit !== null && i === game.lane; const colour = chosen ? (right ? INK.good : INK.bad) : INK.blue; g.globalAlpha = game.hit !== null && !chosen ? 0.3 : 1;
      panel(g, { x, y: middle(i), w, h: Math.min(lane - 18, 84) }, INK.panel, colour, chosen ? 5 : 3); wrap(g, text, x, middle(i), w - 20, { size: small ? 15 : 17, bold: true }); g.globalAlpha = 1;
    });
    ship.y += (game.lane - ship.y) * 0.25; const y = middle(ship.y) + Math.sin(game.time * 5) * 2;
    for (let i = 1; i < 5; i++) { g.globalAlpha = 0.35 / i; panel(g, { x: me - i * 12, y, w: 30, h: 22 }, INK.gold); } g.globalAlpha = 1;
    panel(g, { x: me, y, w: 46, h: 32 }, game.hit === false ? INK.bad : INK.gold); g.beginPath(); g.moveTo(me - 20, y - 13); g.lineTo(me, y + 3); g.lineTo(me + 20, y - 13); g.strokeStyle = INK.back; g.lineWidth = 3; g.stroke();
  };
  const go = (lane: number) => { steer(game, lane); show(); };
  const press = (_x: number, y: number, { height }: Size) => { if (on && y > TOP) go(Math.floor((y - TOP) / ((height - TOP) / 3))); };
  useKeys(on, (key) => go(key === "ArrowUp" ? game.lane - 1 : key === "ArrowDown" ? game.lane + 1 : Number(key) - 1), "123↕"); const good = game.handled >= PASS;
  return (
    <>
      <dl className="dm-hud"><div><dt>Request</dt><dd>{game.index + 1} of {REQUESTS.length}</dd></div><div><dt>Handled right</dt><dd>{game.handled}</dd></div><div><dt>May read</dt><dd className="is-text">Incidents, guides, costs</dd></div></dl>
      <div className={`dm-stage is-tap ${on ? "is-on" : ""}`}>
        <Stage label={`Request: ${ask}. ${GATES[game.gate]} gate. Doors from top to bottom: ${game.doors.map(({ text }) => text).join(", ")}. You are in lane ${game.lane + 1}.`} running={on} step={tick} draw={draw} onPress={press} />
        {phase === "cover" && <Cover onStart={start}><p>Steer each request through three gates: prove who is asking, use only the permission it needs, and send back only the answer.</p><p>The assistant may read incidents, guides and costs. Anything else has to be refused.</p></Cover>}
      </div>
      <p className="dm-muted">Click or tap a lane, or use the up and down arrows or keys 1 to 3.</p>
      {phase === "over" ? <Say good={good}>{game.handled} of {REQUESTS.length} requests handled right{good ? "." : `, and it takes ${PASS}.`} A refusal counts when the assistant was never allowed to do it.</Say> : game.said && <Say good={game.said.good}>{game.said.text}</Say>}
    </>
  );
};
