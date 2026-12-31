import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ANSWERS, RULEBOOK, VISITORS, patience, type Answer } from "./desk";
import { Cover, useKeys } from "./stage";
import { Say, type DemoProps } from "./ui";

type Entry = { who: string; answer: Answer | "left"; ok: boolean };
const word = (answer: Entry["answer"]) => (answer === "left" ? "Left waiting" : ANSWERS.find(({ id }) => id === answer)!.stamp);

export const Access = ({ onDone }: DemoProps) => {
  const [on, setOn] = useState(false); const [index, setIndex] = useState(0); const [log, setLog] = useState<Entry[]>([]); const [given, setGiven] = useState<Entry["answer"] | null>(null); const [left, setLeft] = useState(patience(0));
  const [drag, setDrag] = useState<{ id: Answer; x: number; y: number; over: boolean } | null>(null); const from = useRef({ x: 0, y: 0, moved: false }); const paper = useRef<HTMLDivElement>(null);
  const visitor = VISITORS[index]; const over = log.length === VISITORS.length; const waiting = on && given === null; const right = log.filter(({ ok }) => ok).length; const fresh = RULEBOOK.filter((rule) => rule.from === index && index > 0);
  const answer = (value: Entry["answer"]) => {
    if (!waiting) return; const next = [...log, { who: visitor.who, answer: value, ok: value === visitor.answer }]; setGiven(value); setLog(next); setDrag(null); if (next.length === VISITORS.length) onDone();
  };
  const latest = useRef(answer); latest.current = answer;
  useEffect(() => {
    if (!waiting) return; const end = patience(index); setLeft(end); let gone = 0;
    const timer = window.setInterval(() => { if (document.hidden) return; gone += 0.25; setLeft(end - gone); if (gone >= end) latest.current("left"); }, 250); return () => window.clearInterval(timer);
  }, [waiting, index]);
  const next = () => { setIndex(index + 1); setGiven(null); };
  useEffect(() => { if (!given || given !== visitor.answer || over) return; const timer = window.setTimeout(() => { setIndex((i) => i + 1); setGiven(null); }, 1700); return () => window.clearTimeout(timer); }, [given, visitor, over]);
  useKeys(on, (key) => { if (key === " ") { if (given && !over) next(); } else if (key !== "4") answer(ANSWERS[Number(key) - 1].id); });

  const inside = (event: PointerEvent) => { const box = paper.current?.getBoundingClientRect(); return Boolean(box && event.clientX > box.left && event.clientX < box.right && event.clientY > box.top && event.clientY < box.bottom); };
  const lift = (event: PointerEvent, id: Answer) => { if (!waiting) return; event.currentTarget.setPointerCapture(event.pointerId); from.current = { x: event.clientX, y: event.clientY, moved: false }; setDrag({ id, x: 0, y: 0, over: false }); };
  const move = (event: PointerEvent) => { if (!drag) return; const x = event.clientX - from.current.x; const y = event.clientY - from.current.y; if (Math.hypot(x, y) > 6) from.current.moved = true; setDrag({ ...drag, x, y, over: inside(event) }); };
  const release = (event: PointerEvent) => { if (!drag) return; const { id } = drag; setDrag(null); if (from.current.moved && inside(event)) answer(id); };
  const { asks, register } = visitor;
  return (
    <>
      <dl className="dm-hud"><div><dt>Request</dt><dd>{index + 1} of {VISITORS.length}</dd></div><div><dt>Right</dt><dd>{right}</dd></div><div className="dm-wait"><dt>Patience</dt><dd><span className={left < 7 ? "is-low" : ""} style={{ width: `${Math.max(0, left / patience(index)) * 100}%` }} /></dd></div></dl>
      <div className={`dm-stage dm-desk ${on && !over ? "is-on" : ""}`}>
        <div className="dm-counter" key={index} aria-hidden="true">
          <svg viewBox="0 0 120 120" className={given ? "is-leaving" : ""}>{visitor.robot
            ? <><rect x="30" y="26" width="60" height="48" rx="8" fill="#8fa5cf" /><circle cx="48" cy="50" r="6" fill="#0d1a36" /><circle cx="72" cy="50" r="6" fill="#0d1a36" /><path d="M60 26V12" stroke="#8fa5cf" strokeWidth="5" /><rect x="22" y="80" width="76" height="40" rx="8" fill="#5d74a5" /></>
            : <><circle cx="60" cy="44" r="25" fill={["#d9a57c", "#a86f49", "#e4bc98", "#7d5136"][index % 4]} /><path d={index % 2 ? "M34 44a26 26 0 0 1 52 0c-10-12-34-14-52 0z" : "M34 40a26 26 0 0 1 52 0l-4 4c-8-14-30-16-44 0z"} fill="#1f1a24" /><path d="M14 120c2-34 24-44 46-44s44 10 46 44z" fill={["#4c7bd0", "#2f9c86", "#b45a7e", "#c08a2e"][index % 4]} /></>}</svg>
          <span>{VISITORS.length - index - 1} in the queue</span>
        </div>
        <div ref={paper} key={`paper-${index}`} className={`dm-paper ${drag?.over ? "is-target" : ""} ${given ? "is-done" : ""}`}>
          <h3>{visitor.who}</h3><p>Access request</p>
          <dl><dt>Role</dt><dd>{asks.role}</dd><dt>Where</dt><dd>{asks.where}</dd><dt>Hours</dt><dd>{asks.hours}</dd><dt>Reason</dt><dd>{asks.reason || <span aria-label="none">&nbsp;</span>}</dd></dl>
          {given && <strong className={`dm-stamp is-${given}`}>{word(given)}</strong>}
        </div>
        <div className="dm-register"><h3>Register</h3><dl><dt>May use</dt><dd>{register.role}</dd><dt>Status</dt><dd>{register.status}</dd></dl></div>
        <div className="dm-book"><h3>Rules</h3><ul>{RULEBOOK.filter((rule) => rule.from <= index).map(({ text, answer: result, from: start }) => <li key={text} className={start === index && index > 0 ? "is-new" : ""}>{text}: <b>{ANSWERS.find(({ id }) => id === result)!.name.toLowerCase()}</b></li>)}<li>Everything in order: <b>approve</b></li></ul></div>
        {!on && <Cover onStart={() => setOn(true)}><p>Compare each request with the register and the rules, then drag a stamp onto the paper. Clicking a stamp works too.</p><p>People don't wait for ever, and the rules grow during the shift.</p></Cover>}
      </div>
      <div className="dm-stamps" role="group" aria-label="Stamps">
        {ANSWERS.map(({ id, name }, i) => <button key={id} type="button" className={`is-${id} ${drag?.id === id ? "is-held" : ""}`} disabled={!waiting} style={drag?.id === id ? { transform: `translate(${drag.x}px, ${drag.y}px) rotate(-6deg)` } : undefined}
          onPointerDown={(event) => lift(event, id)} onPointerMove={move} onPointerUp={release} onPointerCancel={() => setDrag(null)} onClick={() => { if (!from.current.moved) answer(id); from.current.moved = false; }}><b>{name}</b><span>Key {i + 1}</span></button>)}
      </div>
      {given ? (
        <Say good={given === visitor.answer}><p>{given === visitor.answer ? "" : given === "left" ? "They gave up waiting. " : `Later: ${visitor.later} `}{visitor.why}</p>{given !== visitor.answer && !over && <button type="button" onClick={next}>Next person</button>}</Say>
      ) : fresh.length > 0 && <Say>New rule: {fresh.map(({ text }) => text).join(", ")}.</Say>}
      {log.length > 0 && <details className="dm-audit" open={over}><summary>Audit log, {log.length} {log.length === 1 ? "entry" : "entries"}{over && `, ${right} of ${VISITORS.length} right`}</summary><ol>{log.map((entry) => <li key={entry.who} className={entry.ok ? "is-good" : "is-bad"}><span>{entry.who}</span><b>{word(entry.answer)}</b><span>{entry.ok ? "Right" : "Wrong"}</span></li>)}</ol></details>}
    </>
  );
};
