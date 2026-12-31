import { INK, inside, meter, panel, write, type Area } from "./paint";
import { Cover, Stage, useKeys, useRound, type Size } from "./stage";
import { INCIDENTS, LINKS, PASS, SERVICES, choose, createTrace, fix, incident, patience, step, unusual } from "./trace";
import { Say, type DemoProps } from "./ui";

const WIDE = [[0.1, 0.2], [0.1, 0.52], [0.3, 0.84], [0.3, 0.36], [0.5, 0.58], [0.66, 0.26], [0.78, 0.66], [0.91, 0.3]]; const TALL = [[0.2, 0.11], [0.62, 0.11], [0.8, 0.33], [0.32, 0.33], [0.56, 0.5], [0.22, 0.62], [0.55, 0.76], [0.7, 0.93]];
const place = ({ width, height }: Size, i: number): Area => { const small = width < 620; const [x, y] = (small ? TALL : WIDE)[i]; return { x: x * width, y: y * (height - 14) + 14, w: small ? 112 : 124, h: 48 }; };

export const Incident = ({ onDone }: DemoProps) => {
  const { game, phase, on, show, tick, start } = useRound(createTrace, step, (now) => [now.index, now.fixed, Math.ceil(now.left), now.known, now.said, now.wait > 0], onDone);
  const draw = (g: CanvasRenderingContext2D, size: Size) => {
    const solved = game.wait > 0 && game.said?.good;
    for (const [from, to] of LINKS) {
      const a = place(size, from); const b = place(size, to); const hot = game.known.includes(from) && game.known.includes(to) && unusual(game, from) && unusual(game, to) && !solved;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = hot ? INK.bad : INK.line; g.lineWidth = hot ? 5 : 3; g.setLineDash([10, 9]); g.lineDashOffset = -game.time * (hot ? 46 : 22); g.stroke(); g.setLineDash([]);
    }
    SERVICES.forEach((name, i) => {
      const area = place(size, i); const known = game.known.includes(i); const bad = known && unusual(game, i) && !solved; const asking = game.asking?.service === i; const colour = solved ? INK.good : !known ? INK.line : bad ? INK.bad : INK.good;
      if (bad) { g.shadowColor = INK.bad; g.shadowBlur = 10 + Math.sin(game.time * 6) * 6; } panel(g, area, INK.panel, colour, known ? 3 : 2); g.shadowBlur = 0;
      write(g, `${i + 1}  ${name}`, area.x, area.y - 9, { size: 14, bold: true, room: area.w - 12 }); write(g, solved ? "Normal" : asking ? "Asking…" : !known ? "Not checked" : bad ? (game.tried.includes(i) ? "Failed again" : "Unusual") : "Normal", area.x, area.y + 11, { size: 13, colour: known || solved ? colour : INK.soft });
      if (!game.wait && incident(game).ai === i) { panel(g, { x: area.x + area.w / 2 - 12, y: area.y - area.h / 2, w: 30, h: 22 }, INK.gold); write(g, "AI", area.x + area.w / 2 - 12, area.y - area.h / 2 + 1, { size: 13, bold: true, colour: INK.back }); }
    });
    meter(g, 0, 0, size.width, game.left / patience(Math.min(game.index, INCIDENTS.length - 1)));
  };
  const go = (service: number) => { choose(game, service); show(); }; const trust = () => { fix(game, incident(game).ai); show(); };
  const press = (x: number, y: number, size: Size) => { if (!on) return; const hit = SERVICES.findIndex((_, i) => inside(place(size, i), x, y, 4)); if (hit >= 0) go(hit); };
  useKeys(on, (key) => (key === " " ? trust() : go(Number(key) - 1)), "12345678 "); const good = game.fixed >= PASS;
  return (
    <>
      <dl className="dm-hud"><div><dt>Incident</dt><dd>{Math.min(game.index + 1, INCIDENTS.length)} of {INCIDENTS.length}</dd></div><div><dt>Fixed</dt><dd>{game.fixed}</dd></div><div className={game.left < 6 ? "is-bad" : ""}><dt>Customers notice in</dt><dd>{Math.max(0, Math.ceil(game.left))}s</dd></div></dl>
      <div className={`dm-stage is-tall is-tap ${on ? "is-on" : ""}`}>
        <Stage label={`A map of eight services. ${SERVICES.map((name, i) => `${i + 1} ${name}: ${game.known.includes(i) ? (unusual(game, i) ? "unusual" : "normal") : "not checked"}`).join(", ")}. The assistant suggests ${SERVICES[incident(game).ai]}.`} running={on} step={tick} draw={draw} onPress={press} />
        {phase === "cover" && <Cover onStart={start}><p>The dashboard fails. Click a service to check it, and click it again to fix it. Only the place where it started is worth fixing.</p><p>The AI marks its suggestion, and it is wrong more often than right today. A wrong fix costs four seconds.</p></Cover>}
      </div>
      <div className="dm-tools"><button type="button" disabled={!on || game.wait > 0} onClick={trust}><b>Fix what the AI suggests</b><span>{SERVICES[incident(game).ai]}, key Space</span></button></div>
      {phase === "over" ? <Say good={good}>{game.fixed} of {INCIDENTS.length} incidents fixed in time{good ? "." : `, and ${PASS} is the goal.`} The AI's first suggestion was right in {INCIDENTS.filter(({ ai, cause }) => ai === cause).length} of them.</Say> : game.said && <Say good={game.said.good}>{game.said.text}</Say>}
    </>
  );
};
