import { Suspense, lazy, useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { newYear } from "@/components/pipeline-scene";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { portfolio } from "@/data/portfolio";
import { DEMOS } from "@/demos/demos";
import { trackDriveComplete } from "@/lib/analytics";
import { clock, loadBest, saveBest } from "./best";
import { forwardSpeed, type Controls } from "./drive";
import "./drive.css";
import { BOUNDS, GATES, PACKETS, ROADS } from "./layout";
import type { World } from "./scene";
import { STOPS, type StopId } from "./stops";

const Demo = lazy(() => import("@/demos/Demo"));

const KEYS: Record<string, "up" | "down" | "left" | "right" | "brake" | "boost"> = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  Space: "brake", ShiftLeft: "boost", ShiftRight: "boost",
};
/** The run so far. It waits here while the visitor reads a case study. */
const fresh = () => ({ found: [] as boolean[], seconds: 0, at: null as StopId | null, done: false, best: false });
let run = fresh();

const drawRadar = (canvas: HTMLCanvasElement, world: World) => {
  const g = canvas.getContext("2d"); if (!g) return;
  const { width, height } = canvas; const scale = Math.min(width / (BOUNDS.right - BOUNDS.left), height / (BOUNDS.bottom - BOUNDS.top));
  const at = (x: number, z: number) => [(x - BOUNDS.left) * scale, (z - BOUNDS.top) * scale] as const;
  g.clearRect(0, 0, width, height); g.fillStyle = "#454c68";
  for (const { axis, at: c, half, from, to } of ROADS) { const [x, y] = axis === "x" ? at(from, c - half) : at(c - half, from); const [w, h] = axis === "x" ? [to - from, half * 2] : [half * 2, to - from]; g.fillRect(x, y, w * scale, h * scale); }
  g.fillStyle = "#ffc94d"; world.packets().forEach((found, i) => { if (found) return; const [x, y] = at(...PACKETS[i]); g.fillRect(x - 3, y - 3, 6, 6); });
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 24px Supreme, sans-serif";
  STOPS.forEach(({ id, accent }, i) => { const [x, y] = at(GATES[id].x, GATES[id].z); g.fillStyle = accent; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.fillStyle = "#070614"; g.fillText(String(i + 1), x, y + 1); });
  const truck = world.truck(); const [x, y] = at(truck.x, truck.z);
  g.save(); g.translate(x, y); g.rotate(Math.PI - truck.heading); g.fillStyle = "#fff"; g.strokeStyle = "#070614"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
};

const projectOf = (id: string) => portfolio.projects.find((project) => project.id === id)!;

const Drive = ({ onFail, onAgain }: { onFail: () => void; onAgain: () => void }) => {
  const navigate = useNavigate();
  const canvas = useRef<HTMLCanvasElement>(null); const radar = useRef<HTMLCanvasElement>(null); const speed = useRef<HTMLElement>(null); const time = useRef<HTMLElement>(null); const knob = useRef<HTMLSpanElement>(null);
  const world = useRef<World | null>(null); const held = useRef(new Set<string>()); const stick = useRef({ x: 0, y: 0 });
  const [ready, setReady] = useState(false); const [near, setNear] = useState<StopId | null>(null); const [found, setFound] = useState(0); const [moved, setMoved] = useState(false); const [finished, setFinished] = useState(run.done);
  const [start] = useState(run.at); const [best] = useState(loadBest); const nearby = useRef(near); nearby.current = near;
  const fail = useRef(onFail); fail.current = onFail;
  const [playing, setPlaying] = useState<string | null>(null);
  /** Opens the demo at a stop, or the case study when it has no demo. */
  const open = useCallback((id: StopId) => {
    const { slug } = projectOf(STOPS.find((stop) => stop.id === id)!.projectId); held.current.clear();
    if (DEMOS[slug]) setPlaying(slug); else navigate(`/work/${slug}`);
  }, [navigate]);

  useEffect(() => {
    const element = canvas.current; if (!element) return;
    // "Drive again" starts a new run before this one is cleaned up.
    const mine = run; let stopped = false; let request = 0; let last = 0; let count = 0; let moving = false;
    const lost = (event: Event) => { event.preventDefault(); if (!stopped) fail.current(); };
    element.addEventListener("webglcontextlost", lost);
    const loop = (now: number) => {
      request = requestAnimationFrame(loop);
      const current = world.current; if (!current) return;
      const dt = last ? (now - last) / 1000 : 0.016; last = now;
      const on = (key: string) => (held.current.has(key) ? 1 : 0);
      const controls: Controls = {
        throttle: on("up") - on("down") || -stick.current.y, steer: on("left") - on("right") || -stick.current.x, brake: on("brake") > 0, boost: on("boost") > 0,
      };
      const paused = Boolean(document.querySelector('[role="dialog"]'));
      if (paused) { controls.throttle = 0; controls.steer = 0; controls.brake = true; }
      current.frame(dt, controls);
      moving ||= controls.throttle !== 0;
      if (moving && !paused && !mine.done) mine.seconds += Math.min(dt, 0.1);
      if (count++ % 4 === 0) {
        if (radar.current) drawRadar(radar.current, current);
        if (time.current) time.current.textContent = clock(mine.seconds);
        if (speed.current) speed.current.textContent = String(Math.round(Math.abs(forwardSpeed(current.truck())) * 3.6));
      }
    };
    const size = new ResizeObserver(() => world.current?.resize()); size.observe(element);
    import("./scene").then(({ createWorld }) => createWorld({
      canvas: element, start, found: mine.found, rich: window.matchMedia("(min-width: 900px) and (pointer: fine)").matches, celebrate: Boolean(newYear(new Date())),
      events: { near: setNear, packets: (count) => {
        setFound(count);
        if (count < PACKETS.length || mine.done) return;
        mine.done = true; mine.best = saveBest(mine.seconds); setFinished(true); trackDriveComplete();
      } }, cancelled: () => stopped,
    })).then((made) => {
      if (!made) return;
      if (stopped) { made.dispose(); return; }
      world.current = made; setReady(true); request = requestAnimationFrame(loop);
    }).catch((error) => { console.error("The 3D city could not start", error); if (!stopped) fail.current(); });
    return () => {
      stopped = true; cancelAnimationFrame(request); size.disconnect(); element.removeEventListener("webglcontextlost", lost);
      if (world.current) { mine.found = [...world.current.packets()]; mine.at = nearby.current; world.current.dispose(); world.current = null; }
    };
  }, [start]);

  useEffect(() => {
    const keys = held.current;
    // Keys drive the truck only while nothing else on the page is using them.
    const free = () => { const active = document.activeElement; return !active || active === document.body || active.id === "main-content" || Boolean(active.closest(".cd-view")); };
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || !world.current || !free()) return;
      if (event.code === "KeyE" && nearby.current) { open(nearby.current); return; }
      if (event.code === "KeyR") { world.current.reset(); return; }
      const key = KEYS[event.code]; if (!key) return;
      event.preventDefault(); keys.add(key); setMoved(true);
    };
    const up = (event: KeyboardEvent) => { const key = KEYS[event.code]; if (key) keys.delete(key); };
    const release = () => keys.clear();
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", release);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", release); keys.clear(); };
  }, [open]);

  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const lookDown = (event: PointerEvent) => { canvas.current?.focus({ preventScroll: true }); event.currentTarget.setPointerCapture(event.pointerId); drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }; };
  const lookMove = (event: PointerEvent) => {
    if (drag.current?.id !== event.pointerId) return;
    world.current?.look(event.clientX - drag.current.x, event.clientY - drag.current.y); drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const steer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.type === "pointerdown") event.currentTarget.setPointerCapture(event.pointerId);
    else if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = event.currentTarget.getBoundingClientRect(); const reach = box.width / 2 - 22;
    let x = (event.clientX - box.left - box.width / 2) / reach; let y = (event.clientY - box.top - box.height / 2) / reach; const length = Math.hypot(x, y); if (length > 1) { x /= length; y /= length; }
    stick.current = { x: Math.abs(x) < 0.12 ? 0 : x, y: Math.abs(y) < 0.12 ? 0 : y }; setMoved(true);
    if (knob.current) knob.current.style.transform = `translate(${x * reach}px, ${y * reach}px)`;
  };
  const letGo = () => { stick.current = { x: 0, y: 0 }; if (knob.current) knob.current.style.transform = ""; };

  const stop = near ? STOPS.find(({ id }) => id === near)! : null; const project = stop && projectOf(stop.projectId);
  return (
    <div className={`cd-game ${ready ? "is-ready" : ""}`}>
      <div className="cd-view">
        <canvas ref={canvas} tabIndex={0} role="application" aria-label="3D city. Drive with W, A, S and D or the arrow keys. Press E at a building to play its demo. The same case studies are on the home page." onPointerDown={lookDown} onPointerMove={lookMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
        {ready && <div className="cd-stick" aria-hidden="true" onPointerDown={steer} onPointerMove={steer} onPointerUp={letGo} onPointerCancel={letGo}><span ref={knob} /></div>}
      </div>
      {!ready && <p className="cd-loading" role="status">Loading the city, about 9 MB</p>}
      {ready && (
        <>
          <div className="cd-panel" aria-hidden="true">
            <canvas ref={radar} width={420} height={264} />
            <p><span><b ref={time}>0:00</b>{best !== null && ` best ${clock(best)}`}</span><span><b>{found}</b>/{PACKETS.length} packets</span><span><b ref={speed}>0</b> km/h</span></p>
          </div>
          <button type="button" className="cd-reset pf-button is-quiet is-small" onClick={() => { world.current?.reset(); canvas.current?.focus({ preventScroll: true }); }}><RotateCcw size={16} aria-hidden="true" /> Back to start</button>
          <p className="sr-only" role="status">{project ? `At ${project.title}. Press E to open it.` : ""}</p>
          {project && near ? (
            <div className="cd-card cd-stop" style={{ ["--accent" as string]: stop.accent }}>
              <strong>{DEMOS[project.slug]?.title ?? project.title}</strong>
              <button type="button" className="pf-button" onClick={() => open(near)}>{DEMOS[project.slug] ? "Play the demo" : "Read the case study"} <kbd>E</kbd><ArrowRight size={18} aria-hidden="true" /></button>
            </div>
          ) : finished ? (
            <div className="cd-card" role="status">
              <strong>All {PACKETS.length} packets in {clock(run.seconds)}{run.best && best !== null ? ", your best time" : ""}</strong>
              <button type="button" className="pf-button" onClick={onAgain}>Drive again</button>
            </div>
          ) : !moved && (
            <div className="cd-card cd-help">
              <strong>Collect all {PACKETS.length} gold packets as fast as you can</strong>
              <span className="is-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows to drive, <kbd>Space</kbd> to drift, <kbd>Shift</kbd> to boost</span>
              <span className="is-touch">Use the stick to drive. Drag the picture to look around.</span>
              <span>Stop in a glowing ring to play a short demo of my work.</span>
            </div>
          )}
        </>
      )}
      <Dialog open={playing !== null} onOpenChange={(next) => { if (!next) setPlaying(null); }}>
        {playing && (
          <DialogContent className="dm-dialog" onCloseAutoFocus={(event) => { event.preventDefault(); canvas.current?.focus({ preventScroll: true }); }}>
            <DialogDescription className="sr-only">A playable demo of one case study. The drive is paused.</DialogDescription>
            <Suspense fallback={<><DialogTitle>{DEMOS[playing].title}</DialogTitle><p role="status">Loading the demo</p></>}>
              <Demo slug={playing} heading={<DialogTitle asChild><h2>{DEMOS[playing].title}</h2></DialogTitle>} />
            </Suspense>
            <Link className="pf-link" to={`/work/${playing}`}>Read the full case study <ArrowRight size={18} aria-hidden="true" /></Link>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
};

const canDrive = () => {
  try { return Boolean(document.createElement("canvas").getContext("webgl2")); } catch { return false; }
};

/** City Drive: a truck, nine buildings that open the case studies, and packets to collect against the clock. */
export const CityDrive = () => {
  const [able, setAble] = useState(canDrive); const [round, setRound] = useState(0);
  return (
    <main id="main-content" tabIndex={-1} className="cd pf-page">
      <div className="cd-top">
        <Link className="cd-back" to="/universe"><ArrowLeft size={18} aria-hidden="true" /> Games</Link>
        <h1>City Drive</h1>
      </div>
      {able ? <Drive key={round} onFail={() => setAble(false)} onAgain={() => { run = fresh(); setRound((n) => n + 1); }} /> : (
        <div className="cd-unable">
          <h2>This game needs 3D graphics</h2>
          <p>This browser can't draw the city, or its graphics stopped. Pipeline Defense works without 3D, and the buildings hold these case studies.</p>
          <Link className="pf-button" to="/universe?play=intake">Play Pipeline Defense</Link>
          <ul>{STOPS.map(({ id, projectId }) => { const project = projectOf(projectId); return <li key={id}><Link className="pf-link" to={`/work/${project.slug}`}>{project.title}</Link></li>; })}</ul>
        </div>
      )}
    </main>
  );
};
