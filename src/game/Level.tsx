import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, FastForward, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { portfolio } from "@/data/portfolio";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { trackLevelComplete } from "@/lib/analytics";
import { MAX_TIER, build, createGame, rangeOf, refund, rollBack, sell, stars, startWave, step, upgrade, upgradeCost, type Game } from "./engine";
import { LEVELS, PROBLEMS, TOOLS, getLevel, type Level as LevelData, type LevelId, type ProblemId, type ToolId } from "./levels";
import { Stars } from "./Stars";
import { saveStars } from "./progress";
import type { createSound } from "./sound";
import type { Spot, View } from "./view";

const has3d = () => { try { return Boolean(document.createElement("canvas").getContext("webgl2")); } catch { return false; } };
/** The tools made for a problem, for the guide before a level and the list of what comes next. */
const cures = (level: LevelData, problem: ProblemId) => level.tools.filter((tool) => TOOLS[tool].strong.includes(problem)).map((tool) => TOOLS[tool].name);
const problemsOf = (level: LevelData) => [...new Set(level.waves.flat().map(([kind]) => kind))].filter((kind): kind is ProblemId => kind !== "clean");
const look = (game: Game) => ({ credits: game.credits, trust: game.trust, wave: game.wave, phase: game.phase, rollback: Math.ceil(game.rollback), fixed: game.fixed, tools: game.tools.map((tool) => (tool ? `${tool.kind}${tool.tier}` : "")).join() });

const Dot = ({ colour }: { colour: string }) => <i className="pd-dot" style={{ background: colour }} aria-hidden="true" />;

export const Level = ({ id }: { id: LevelId }) => {
  const level = getLevel(id); const navigate = useNavigate(); const leave = () => navigate("/universe"); const calm = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null); const panel = useRef<HTMLDivElement>(null); const sound = useRef<ReturnType<typeof createSound> | null>(null);
  const [round, setRound] = useState(0); const [solid, setSolid] = useState(has3d);
  const game = useRef<Game>(null!); if (!game.current) game.current = createGame(level);
  const [state, setState] = useState(() => look(game.current)); const [ready, setReady] = useState(false); const [spots, setSpots] = useState<Spot[]>([]);
  const [playing, setPlaying] = useState(false); const [speed, setSpeed] = useState(1); const [loud, setLoud] = useState(false); const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const [held, setHeld] = useState<ToolId | null>(null); const [chosen, setChosen] = useState<number | null>(null); const [hovered, setHovered] = useState<number | null>(null);

  const refresh = useCallback(() => setState((before) => { const now = look(game.current); return (Object.keys(now) as (keyof typeof now)[]).every((key) => now[key] === before[key]) ? before : now; }), []);
  const started = state.wave > 0; const finished = state.phase === "won" || state.phase === "lost"; const built = state.tools.replace(/,/g, "") !== "";
  const pad = hovered ?? chosen; const standing = pad === null ? null : game.current.tools[pad];
  const reach = standing ?? (held ? { kind: held, tier: 1 } : null);
  // The drawing loop reads these without being started again.
  const live = useRef({ playing, speed, pad, reach }); live.current = { playing, speed, pad, reach };

  useEffect(() => {
    const element = canvas.current; if (!element) return;
    let stopped = false; let request = 0; let last = 0; let view: View | null = null;
    const lost = (event: Event) => { event.preventDefault(); if (!stopped) setSolid(false); };
    const place = () => { if (!view) return; view.resize(); setSpots(view.spots()); };
    const size = new ResizeObserver(place);
    const loop = (now: number) => {
      request = requestAnimationFrame(loop); if (!view) return;
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016); last = now; const { current } = game; const { playing: on, speed: rate, pad: at, reach: tool } = live.current;
      if (on && !document.querySelector('[role="dialog"]')) for (let left = dt * rate; left > 0; left -= 1 / 60) step(current, Math.min(left, 1 / 60));
      view.draw(current, dt, { pad: at, range: tool ? rangeOf(tool) : 0, colour: tool ? TOOLS[tool.kind].colour : "#ffc94d" });
      for (const event of current.events) {
        if (event.type === "shot" || event.type === "fixed" || event.type === "leak") sound.current?.play(event.type);
        if (event.type === "leak") setMessage({ text: `${PROBLEMS[event.kind].name} reached the dashboard. Trust fell by ${event.trust}.`, bad: true });
        if (event.type === "wave" && !event.done) { sound.current?.play("wave"); setMessage({ text: `Wave ${current.wave} handled. You earned ${event.bonus} extra credits.` }); }
        if (event.type === "end") sound.current?.play(event.won ? "won" : "lost");
      }
      if (current.events.length || on) { current.events.length = 0; refresh(); }
    };
    const begin = (made: View) => { view = made; size.observe(element); place(); setReady(true); request = requestAnimationFrame(loop); };
    element.addEventListener("webglcontextlost", lost);
    if (solid) {
      import("./board").then(({ createBoard }) => createBoard({ canvas: element, game: game.current, rich: window.matchMedia("(min-width: 900px) and (pointer: fine)").matches, calm, cancelled: () => stopped }))
        .then((made) => { if (!made) return; if (stopped) made.dispose(); else begin(made); }).catch((error) => { console.error("The 3D board could not start", error); if (!stopped) setSolid(false); });
    } else import("./flat").then(({ createFlat }) => { if (!stopped) begin(createFlat(element, game.current)); });
    return () => { stopped = true; cancelAnimationFrame(request); size.disconnect(); element.removeEventListener("webglcontextlost", lost); view?.dispose(); setReady(false); };
  }, [round, solid, calm, refresh]);

  useEffect(() => () => sound.current?.close(), []);
  useEffect(() => { if (state.phase === "won") { saveStars(id, stars(game.current.trust)); trackLevelComplete(id, stars(game.current.trust)); } }, [state.phase, id]);
  useEffect(() => { if (finished) panel.current?.focus({ preventScroll: true }); }, [finished]);
  useEffect(() => { if (!message) return; const timer = window.setTimeout(() => setMessage(null), 3600); return () => window.clearTimeout(timer); }, [message]);

  const act = useCallback((done: boolean, name: "build" | "wave" = "build") => { if (done) sound.current?.play(name); refresh(); return done; }, [refresh]);
  const put = useCallback((at: number, kind: ToolId) => {
    if (act(build(game.current, at, kind))) { setChosen(null); if (game.current.credits < TOOLS[kind].cost) setHeld(null); return; }
    setMessage({ text: `${TOOLS[kind].name} costs ${TOOLS[kind].cost} credits. Clean rows that reach the dashboard earn more.`, bad: true });
  }, [act]);
  const pick = useCallback((kind: ToolId) => { if (chosen !== null && !game.current.tools[chosen]) put(chosen, kind); else { setChosen(null); setHeld((now) => (now === kind ? null : kind)); } }, [chosen, put]);
  const press = (at: number) => { if (game.current.tools[at]) { setHeld(null); setChosen((now) => (now === at ? null : at)); } else if (held) put(at, held); else setChosen((now) => (now === at ? null : at)); };
  const send = useCallback(() => { act(startWave(game.current), "wave"); }, [act]);
  const back = useCallback(() => { if (act(rollBack(game.current))) setMessage({ text: "Rolled back. Every problem was sent back along the pipeline." }); }, [act]);
  const restart = () => { game.current = createGame(level); setState(look(game.current)); setChosen(null); setHeld(null); setMessage(null); setRound((n) => n + 1); setPlaying(true); };

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setHeld(null); setChosen(null); return; }
      if (event.ctrlKey || event.metaKey || event.altKey || (!playing && event.code !== "KeyP") || (event.target as HTMLElement).closest?.("input, textarea, [role=dialog]")) return;
      const number = Number(event.key); const tool = level.tools[number - 1];
      if (tool) pick(tool); else if (event.code === "KeyN") send(); else if (event.code === "KeyR") back(); else if (event.code === "KeyP" && started) setPlaying((now) => !now);
      else if (event.code === "KeyU" && chosen !== null) act(upgrade(game.current, chosen)); else if (event.code === "KeyX" && chosen !== null) act(sell(game.current, chosen));
    };
    window.addEventListener("keydown", down); return () => window.removeEventListener("keydown", down);
  }, [playing, started, level, chosen, pick, send, back, act]);

  const toggleSound = async () => { if (sound.current) { sound.current.close(); sound.current = null; setLoud(false); return; } try { sound.current = (await import("./sound")).createSound(); setLoud(true); } catch { setMessage({ text: "This browser cannot play the sounds." }); } };

  const project = portfolio.projects.find((item) => item.id === level.project)!; const following = LEVELS[LEVELS.indexOf(level) + 1];
  const selected = chosen === null ? null : game.current.tools[chosen]; const cost = selected ? upgradeCost(selected) : 0;
  const coming = level.waves[state.wave]?.filter(([kind]) => kind !== "clean") ?? [];
  const hint = !built ? (held ? "Now choose a gold hexagon beside the pipeline." : chosen !== null ? "Choose a tool to build here." : "Choose a tool below, then a gold hexagon beside the pipeline.") : !started ? "Start the first wave when you are ready." : null;
  const intro = !playing && !started && !finished; const paused = !playing && started && !finished;

  return (
    <main id="main-content" tabIndex={-1} className="pd pf-page" aria-labelledby="pd-title">
      <header className="pd-top">
        <Link className="pd-back" to="/universe" aria-label="All levels"><ArrowLeft size={18} aria-hidden="true" /><span>Levels</span></Link>
        <h1 id="pd-title">{level.title}</h1>
        <dl className="pd-stats">
          <div className={state.trust <= 40 ? "is-low" : ""}><dt>Data trust</dt><dd>{state.trust}%<span className="pd-bar" aria-hidden="true"><i style={{ width: `${state.trust}%` }} /></span></dd></div>
          <div><dt>Credits</dt><dd>{state.credits}</dd></div>
          <div><dt>Wave</dt><dd>{state.wave} of {level.waves.length}</dd></div>
        </dl>
        <div className="pd-tools">
          <button type="button" onClick={() => setPlaying((now) => !now)} disabled={intro || finished} aria-label={paused ? "Resume" : "Pause"} title="P">{paused ? <Play size={18} /> : <Pause size={18} />}</button>
          <button type="button" onClick={() => setSpeed((now) => (now === 1 ? 2 : 1))} aria-pressed={speed === 2} aria-label="Double speed"><FastForward size={18} /></button>
          <button type="button" onClick={toggleSound} aria-pressed={loud} aria-label="Sound">{loud ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
        </div>
      </header>

      <div className={`pd-board ${ready ? "is-ready" : ""} ${held ? "is-placing" : ""}`}>
        <canvas key={`${round}-${solid}`} ref={canvas} aria-hidden="true" />
        {ready && !intro && !finished && spots.map((spot, at) => {
          const tool = game.current.tools[at];
          return <button key={at} type="button" className={`pd-pad ${chosen === at ? "is-chosen" : ""} ${tool ? "is-built" : ""}`} style={spot} onClick={() => press(at)} onMouseEnter={() => setHovered(at)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(at)} onBlur={() => setHovered(null)}
            aria-label={tool ? `Place ${at + 1}: ${TOOLS[tool.kind].name}, tier ${tool.tier}` : `Place ${at + 1}: empty`} aria-pressed={chosen === at} />;
        })}
        {!ready && <p className="pd-loading" role="status">Loading the board</p>}
        <p className={`pd-message ${message?.bad ? "is-bad" : ""}`} role="status">{message?.text ?? (playing && hint)}</p>

        {(intro || paused || finished) && (
          <div className="pd-sheet" ref={panel} tabIndex={-1}>
            {intro && <>
              <h2>{level.title}</h2>
              <p>{level.story} Stop bad rows before they reach the dashboard.</p>
              <h3>What is coming</h3>
              <ul className="pd-guide">{problemsOf(level).map((kind) => { const best = cures(level, kind); return <li key={kind}><Dot colour={PROBLEMS[kind].colour} /><span><strong>{PROBLEMS[kind].name}</strong> {PROBLEMS[kind].about}{best.length > 0 && <em> Best tool: {best.join(" or ")}.</em>}</span></li>; })}</ul>
              <div className="pd-actions"><button type="button" className="pf-button" onClick={() => setPlaying(true)}><Play size={18} aria-hidden="true" /> Play</button><button type="button" className="pf-button is-quiet" onClick={leave}>All levels</button></div>
            </>}
            {paused && <><h2>Paused</h2><div className="pd-actions"><button type="button" className="pf-button" onClick={() => setPlaying(true)}>Resume</button><button type="button" className="pf-button is-quiet" onClick={restart}>Start again</button><button type="button" className="pf-button is-quiet" onClick={leave}>All levels</button></div></>}
            {finished && <>
              {state.phase === "won" && <Stars count={stars(state.trust)} />}
              <h2>{state.phase === "won" ? "The dashboard can be trusted" : "Nobody trusts the dashboard"}</h2>
              <p>{state.phase === "won" ? `You fixed ${state.fixed} problems and kept trust at ${state.trust}%.` : `You fixed ${state.fixed} problems. What got through: ${Object.entries(game.current.missed).map(([kind, count]) => `${count} × ${PROBLEMS[kind as ProblemId].name.toLowerCase()}`).join(", ")}.`}</p>
              {state.phase === "won" ? <><p className="pd-lesson">{level.lesson}</p><h3>In my real work</h3><p>{level.real} <Link to={`/work/${project.slug}`}>Read the case study</Link></p></>
                : <p className="pd-lesson">{level.tools.map((tool) => TOOLS[tool]).filter((tool) => tool.strong.some((kind) => game.current.missed[kind])).map((tool) => `${tool.name}: ${tool.does}`).slice(0, 2).join(" ")}</p>}
              <div className="pd-actions">
                {state.phase === "won" && following && <button type="button" className="pf-button" onClick={() => navigate(`/universe?play=${following.id}`)}>Next: {following.title} <ArrowRight size={18} aria-hidden="true" /></button>}
                <button type="button" className={`pf-button ${state.phase === "won" && following ? "is-quiet" : ""}`} onClick={restart}><RotateCcw size={16} aria-hidden="true" /> Play again</button>
                <button type="button" className="pf-button is-quiet" onClick={leave}>All levels</button>
              </div>
            </>}
          </div>
        )}
      </div>

      <div className="pd-dock" {...(intro || finished ? { inert: "" } : {})}>
        {selected && chosen !== null ? (
          <div className="pd-chosen">
            <p><strong>{TOOLS[selected.kind].name}, tier {selected.tier}</strong> {TOOLS[selected.kind].does}</p>
            <div>
              {selected.tier < MAX_TIER ? <button type="button" className="pf-button is-small" disabled={state.credits < cost} onClick={() => act(upgrade(game.current, chosen))}>Upgrade for {cost}</button> : <span>Fully upgraded</span>}
              <button type="button" className="pf-button is-quiet is-small" onClick={() => { act(sell(game.current, chosen)); setChosen(null); }}>Remove, get {refund(selected)} back</button>
              <button type="button" className="pf-button is-quiet is-small" onClick={() => setChosen(null)}>Close</button>
            </div>
          </div>
        ) : (
          <ul className="pd-shop" aria-label="Tools">
            {level.tools.map((kind, i) => { const tool = TOOLS[kind]; return (
              <li key={kind}><button type="button" aria-pressed={held === kind} disabled={state.credits < tool.cost && held !== kind} onClick={() => pick(kind)} style={{ ["--tool" as string]: tool.colour }} title={`${tool.does} Key ${i + 1}.`}>
                <span className="pd-shop-name"><Dot colour={tool.colour} />{tool.name}</span><b>{tool.cost}</b><small>{tool.strong.length ? `Best on ${tool.strong.filter((item) => item !== "boss").map((item) => PROBLEMS[item].name.toLowerCase()).join(", ")}` : "Speeds up tools nearby"}</small>
              </button></li>); })}
          </ul>
        )}
        <div className="pd-wave">
          {state.phase === "build" ? <>
            <p><span>Next</span>{coming.map(([kind, count], i) => <span key={i}><Dot colour={PROBLEMS[kind as ProblemId].colour} />{count} {PROBLEMS[kind as ProblemId].name.toLowerCase()}</span>)}</p>
            <button type="button" className="pf-button" onClick={send} disabled={!playing} title="N">Start wave {state.wave + 1}</button>
          </> : <>
            <p>Send every problem back along the pipeline. Ready again after 45 seconds.</p>
            <button type="button" className="pf-button is-quiet" onClick={back} disabled={state.rollback > 0 || !playing} title="R"><RotateCcw size={16} aria-hidden="true" /> {state.rollback > 0 ? `Rollback in ${state.rollback}s` : "Roll back"}</button>
          </>}
        </div>
      </div>
    </main>
  );
};
