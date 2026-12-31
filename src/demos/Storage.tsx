import { INK, inside, panel, wrap, write, type Area } from "./paint";
import { ACCOUNTS, LAST, PASS, READ, SEEN, createRetire, move, retire, step, visible } from "./retire";
import { Cover, Stage, useKeys, useRound, type Size } from "./stage";
import { Say, type DemoProps } from "./ui";

const row = ({ width, height }: Size, i: number): Area => ({ x: width / 2, y: ((height - 20) / 6) * (i + 0.5) + 10, w: width < 620 ? 142 : 250, h: 48 });

export const Storage = ({ onDone }: DemoProps) => {
  const { game, phase, on, show, tick, start } = useRound(createRetire, step, (now) => [now.index, Math.floor(now.day), now.broken, now.found, now.said, now.users.map(({ moved }) => moved), now.wait > 0], onDone);
  const draw = (g: CanvasRenderingContext2D, size: Size) => {
    const small = size.width < 620; const w = small ? 74 : 150; const old: Area = { x: 10 + w / 2, y: size.height / 2, w, h: size.height * 0.62 }; const fresh: Area = { ...old, x: size.width - 10 - w / 2 };
    const list = visible(game); const busy = list.filter(({ moved }) => !moved).length;
    list.forEach((user, i) => {
      const area = row(size, i); const side = user.moved ? 1 : -1; const from = area.x + (side * area.w) / 2; const to = user.moved ? fresh.x - w / 2 : old.x + w / 2; const end = size.height / 2 + (area.y - size.height / 2) * 0.55; const reading = user.reading > 0; const colour = user.moved ? INK.good : user.stuck > 0 ? INK.bad : reading ? INK.gold : INK.line;
      g.beginPath(); g.moveTo(from, area.y); g.lineTo(to, end); g.strokeStyle = colour; g.lineWidth = reading ? 5 : 2; g.stroke();
      if (reading) { const t = user.reading / READ; g.beginPath(); g.arc(from + (to - from) * t, area.y + (end - area.y) * t, 8, 0, 7); g.fillStyle = colour; g.fill(); }
      panel(g, area, INK.panel, colour, reading || user.stuck > 0 ? 4 : 2); write(g, `${i + 1}  ${user.name}`, area.x, area.y - 8, { size: 14, bold: true, room: area.w - 12 });
      write(g, user.moved ? "Switched" : user.stuck > 0 ? "Broken, restarting" : reading ? "Reading" : "Idle", area.x, area.y + 11, { size: 13, colour: colour === INK.line ? INK.soft : colour, room: area.w - 12 });
    });
    panel(g, old, INK.panel, busy ? INK.gold : INK.line, 3); wrap(g, "Old account", old.x, old.y - 26, w - 8, { size: 15, bold: true }); wrap(g, busy ? `${busy} known` : "No known users", old.x, old.y + 26, w - 8, { size: 13, colour: INK.soft });
    panel(g, fresh, INK.panel, INK.good, 3); wrap(g, "New account", fresh.x, fresh.y - 26, w - 8, { size: 15, bold: true }); wrap(g, `${list.length - busy} switched`, fresh.x, fresh.y + 26, w - 8, { size: 13, colour: INK.soft });
    if (!list.length) wrap(g, "Watching for reads", size.width / 2, size.height / 2, 130, { colour: INK.soft });
  };
  const go = (i: number) => { move(game, visible(game)[i]); show(); }; const end = () => { retire(game); show(); };
  const press = (x: number, y: number, size: Size) => { if (!on) return; const hit = visible(game).findIndex((_, i) => inside(row(size, i), x, y, 4)); if (hit >= 0) go(hit); };
  useKeys(on, (key) => (key === " " ? end() : go(Number(key) - 1)), "123456 "); const good = game.broken <= PASS;
  return (
    <>
      <dl className="dm-hud"><div><dt>Account</dt><dd>{Math.min(game.index + 1, ACCOUNTS.length)} of {ACCOUNTS.length}</dd></div><div className={LAST - game.day < 5 ? "is-bad" : ""}><dt>Day</dt><dd>{Math.min(LAST, Math.floor(game.day))} of {LAST}</dd></div><div className={good ? "" : "is-bad"}><dt>Broken</dt><dd>{game.broken}</dd></div></dl>
      <div className={`dm-stage is-tall is-tap ${on ? "is-on" : ""}`}>
        <Stage label={`Users of the old account: ${visible(game).map(({ name, moved }, i) => `${i + 1} ${name}, ${moved ? "switched" : "on the old account"}`).join("; ") || "none seen yet"}.`} running={on} step={tick} draw={draw} onPress={press} />
        {phase === "cover" && <Cover onStart={start}><p>Users appear when they read the old account. Click each one to switch it, but only while it is idle.</p><p>Then retire the account. Some users read rarely, yet every one shows up within {SEEN} days. On day {LAST} it closes by itself.</p></Cover>}
      </div>
      <div className="dm-tools"><button type="button" className="is-main" disabled={!on || game.wait > 0} onClick={end}><b>Retire the old account</b><span>Key Space. Keys 1 to 6 switch users.</span></button></div>
      {phase === "over" ? <Say good={good}>{game.clean} of {ACCOUNTS.length} accounts retired without anyone noticing, and {game.broken} {game.broken === 1 ? "thing" : "things"} broke{good ? "." : `. The goal is ${PASS} or fewer.`}</Say> : game.said && <Say good={game.said.good}>{game.said.text}</Say>}
    </>
  );
};
