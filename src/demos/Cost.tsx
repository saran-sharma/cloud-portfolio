import { useState } from "react";
import { LENGTH, PASS, TEAMS, connect, createBill, following, share, step } from "./bill";
import { INK, inside, panel, wrap, write, type Area } from "./paint";
import { Cover, Stage, useKeys, useRound, type Size } from "./stage";
import { Say, type DemoProps } from "./ui";

const COLOURS = ["#4cc9f0", "#f3bf49", "#c79bff"];
const place = ({ width, height }: Size) => {
  const small = width < 620; const w = small ? 172 : 250; const t = small ? 92 : 170; const row = height / 5;
  return { slot: (i: number): Area => ({ x: 10 + w / 2, y: row * (i + 0.5), w, h: row - 12 }), team: (i: number): Area => ({ x: width - 10 - t / 2, y: (height / 3) * (i + 0.5), w: t, h: small ? 92 : 84 }) };
};
type Point = { x: number; y: number };
/** A hanging cable, and the point at `t` along it. */
const bend = (a: Point, b: Point, t: number) => { const mid = (a.x + b.x) / 2; const u = 1 - t; const mix = (p: number, q: number, r: number, s: number) => u ** 3 * p + 3 * u * u * t * q + 3 * u * t * t * r + t ** 3 * s; return { x: mix(a.x, mid, mid, b.x), y: mix(a.y, a.y + 14, b.y + 14, b.y) }; };

export const Cost = ({ onDone }: DemoProps) => {
  const { game, phase, on, show, tick, start } = useRound(createBill, step, (now) => [Math.ceil(LENGTH - now.time), share(now), now.unowned, now.wrong, now.said, now.resources.map(({ team, cable }) => [team, cable])], onDone);
  const [held, setHeld] = useState<number | null>(null); const [hand] = useState<{ at: Point | null }>({ at: null });
  const draw = (g: CanvasRenderingContext2D, size: Size) => {
    const { slot, team } = place(size); const out = (i: number) => { const { x, y, w } = slot(i); return { x: x + w / 2, y }; }; const into = (i: number) => { const { x, y, w } = team(i); return { x: x - w / 2, y }; };
    const cable = (a: Point, b: Point, colour: string) => { const mid = (a.x + b.x) / 2; g.beginPath(); g.moveTo(a.x, a.y); g.bezierCurveTo(mid, a.y + 14, mid, b.y + 14, b.x, b.y); g.strokeStyle = colour; g.lineWidth = 4; g.stroke(); };
    game.resources.forEach((one, i) => { if (one.cable !== null) cable(out(i), into(one.cable), COLOURS[one.cable]); });
    if (held !== null && hand.at) { g.setLineDash([8, 6]); cable(out(held), hand.at, INK.text); g.setLineDash([]); }
    for (const coin of game.coins) {
      const a = out(coin.from); const spot = coin.to === null ? { x: a.x + 14 + coin.at * 26, y: a.y + coin.at ** 2 * 60 } : bend(a, into(coin.to), coin.at);
      g.globalAlpha = coin.to === null ? 1 - coin.at : 1; g.beginPath(); g.arc(spot.x, spot.y, 7, 0, 7); g.fillStyle = coin.right ? INK.good : INK.bad; g.fill(); g.strokeStyle = INK.back; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
    }
    game.resources.forEach((one, i) => {
      const area = slot(i); const fresh = game.time - one.changed < 1.6; panel(g, area, INK.panel, held === i ? INK.gold : fresh ? INK.bad : INK.line, held === i || fresh ? 4 : 2); const left = area.x - area.w / 2 + 12;
      write(g, `${one.name}${one.version > 1 ? ` ${one.version}` : ""}`, left, area.y - 11, { size: 15, bold: true, align: "left", room: area.w - 32 }); write(g, one.work, left, area.y + 11, { size: size.width < 620 ? 13 : 14, colour: INK.soft, align: "left", room: area.w - 28 });
      g.beginPath(); g.arc(area.x + area.w / 2, area.y, 7, 0, 7); g.fillStyle = one.cable === null ? INK.bad : COLOURS[one.cable]; g.fill();
    });
    TEAMS.forEach((name, i) => { const area = team(i); panel(g, area, INK.panel, COLOURS[i], 3); wrap(g, name, area.x, area.y, area.w - 12, { size: 15, bold: true, colour: COLOURS[i] }); });
  };
  const at = (x: number, y: number, size: Size) => { const { slot, team } = place(size); return { slot: game.resources.findIndex((_, i) => inside(slot(i), x, y, 5)), team: TEAMS.findIndex((_, i) => inside(team(i), x, y, 14)) }; };
  const join = (team: number) => { if (held === null) return; connect(game, held, team); hand.at = null; setHeld(null); show(); };
  const press = (x: number, y: number, size: Size) => { if (!on) return; const spot = at(x, y, size); if (spot.slot >= 0) { setHeld(spot.slot); hand.at = { x, y }; } else if (spot.team >= 0) join(spot.team); else setHeld(null); };
  const release = (x: number, y: number, size: Size) => { if (!hand.at) return; const { team, slot } = at(x, y, size); hand.at = null; if (team >= 0) join(team); else if (slot !== held) setHeld(null); };
  useKeys(on, (key) => { if (key === " ") { hand.at = null; setHeld(following(game, held)); } else join(Number(key) - 1); }, "123 ");
  const good = share(game) >= PASS;
  return (
    <>
      <dl className="dm-hud"><div><dt>Time left</dt><dd>{Math.max(0, Math.ceil(LENGTH - game.time))}s</dd></div><div className={good ? "is-good" : "is-bad"}><dt>Explained</dt><dd>{share(game)}%</dd></div><div><dt>No owner / wrong</dt><dd>{game.unowned} / {game.wrong}</dd></div></dl>
      <div className={`dm-stage is-tall is-drag ${on ? "is-on" : ""}`}>
        <Stage label={`Five resources and three teams. ${game.resources.map(({ name, work, cable }) => `${name} ${work}, ${cable === null ? "no owner" : TEAMS[cable]}`).join(". ")}. Space selects a resource, and 1 to 3 connect it to a team.`} running={on} step={tick} draw={draw} onPress={press} onMove={(x, y) => { if (hand.at) hand.at = { x, y }; }} onRelease={release} />
        {phase === "cover" && <Cover onStart={start}><p>Every resource costs money all the time. Read what it does, then drag a cable from it to the team it works for.</p><p>Resources get replaced or change their work, so keep checking.</p></Cover>}
      </div>
      <p className="dm-muted">Drag, or click a resource and then a team. Keyboard: Space selects a resource, 1 to 3 pick the team from top to bottom.</p>
      {phase === "over" ? <Say good={good}>{share(game)}% of the bill reached the right team{good ? "." : `, and it takes ${PASS}%.`} {game.unowned} credits had no owner and {game.wrong} went to a team that did not use them. The bill was {game.total} credits either way.</Say> : game.said && <Say>{game.said}</Say>}
    </>
  );
};
