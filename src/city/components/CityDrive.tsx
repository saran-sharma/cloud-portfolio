import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowRight, Map as MapIcon, RotateCcw } from "lucide-react";
import { newYear } from "@/components/pipeline-scene";
import { DISTRICTS, MISSIONS, getDistrict } from "@/city/data/districts";
import { useCity } from "@/city/state/CityProvider";
import type { DistrictId } from "@/city/types";
import { forwardSpeed, type Controls } from "@/city/world/drive";
import { BOUNDS, GATES, PACKETS, ROADS } from "@/city/world/layout";
import type { World } from "@/city/world/scene";

const KEYS: Record<string, "up" | "down" | "left" | "right" | "brake" | "boost"> = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  Space: "brake", ShiftLeft: "boost", ShiftRight: "boost",
};
/** Packets stay collected while the visitor is inside a district. */
let collected: boolean[] = [];

const drawRadar = (canvas: HTMLCanvasElement, world: World) => {
  const g = canvas.getContext("2d"); if (!g) return;
  const { width, height } = canvas; const scale = Math.min(width / (BOUNDS.right - BOUNDS.left), height / (BOUNDS.bottom - BOUNDS.top));
  const at = (x: number, z: number) => [(x - BOUNDS.left) * scale, (z - BOUNDS.top) * scale] as const;
  g.clearRect(0, 0, width, height); g.fillStyle = "#454c68";
  for (const { axis, at: c, half, from, to } of ROADS) { const [x, y] = axis === "x" ? at(from, c - half) : at(c - half, from); const [w, h] = axis === "x" ? [to - from, half * 2] : [half * 2, to - from]; g.fillRect(x, y, w * scale, h * scale); }
  g.fillStyle = "#ffc94d"; world.packets().forEach((found, i) => { if (found) return; const [x, y] = at(...PACKETS[i]); g.fillRect(x - 3, y - 3, 6, 6); });
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = "600 24px Oswald, sans-serif";
  for (const { id, number, accent } of DISTRICTS) { const [x, y] = at(GATES[id].x, GATES[id].z); g.fillStyle = accent; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.fillStyle = "#070614"; g.fillText(String(Number(number)), x, y + 1); }
  const truck = world.truck(); const [x, y] = at(truck.x, truck.z);
  g.save(); g.translate(x, y); g.rotate(Math.PI - truck.heading); g.fillStyle = "#fff"; g.strokeStyle = "#070614"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
};

type Props = { onFlat: () => void; onFail: () => void };

/** The city as a place to drive through. The flat map and the district list stay available beside it. */
export const CityDrive = ({ onFlat, onFail }: Props) => {
  const { go, playerAt, progress } = useCity();
  const canvas = useRef<HTMLCanvasElement>(null); const radar = useRef<HTMLCanvasElement>(null); const speed = useRef<HTMLSpanElement>(null); const knob = useRef<HTMLSpanElement>(null);
  const world = useRef<World | null>(null); const held = useRef(new Set<string>()); const stick = useRef({ x: 0, y: 0 });
  const [ready, setReady] = useState(false); const [near, setNear] = useState<DistrictId | null>(null); const [found, setFound] = useState(0); const [moved, setMoved] = useState(false);
  const [start] = useState(playerAt); const nearby = useRef(near); nearby.current = near;
  const fail = useRef(onFail); fail.current = onFail;
  const enter = useCallback((id: DistrictId) => go({ name: "district", id }), [go]);

  useEffect(() => {
    const element = canvas.current; if (!element) return;
    let stopped = false; let request = 0; let last = 0; let count = 0;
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
      if (document.querySelector('[role="dialog"]')) { controls.throttle = 0; controls.steer = 0; controls.brake = true; }
      current.frame(dt, controls);
      if (count++ % 4 === 0) {
        if (radar.current) drawRadar(radar.current, current);
        if (speed.current) speed.current.textContent = String(Math.round(Math.abs(forwardSpeed(current.truck())) * 3.6));
      }
    };
    const size = new ResizeObserver(() => world.current?.resize()); size.observe(element);
    import("@/city/world/scene").then(({ createWorld }) => createWorld({
      canvas: element, start, found: collected, rich: window.matchMedia("(min-width: 900px) and (pointer: fine)").matches, celebrate: Boolean(newYear(new Date())),
      events: { near: setNear, packets: setFound }, cancelled: () => stopped,
    })).then((made) => {
      if (!made) return;
      if (stopped) { made.dispose(); return; }
      world.current = made; setReady(true); request = requestAnimationFrame(loop);
    }).catch((error) => { console.error("The 3D city could not start", error); if (!stopped) fail.current(); });
    return () => {
      stopped = true; cancelAnimationFrame(request); size.disconnect(); element.removeEventListener("webglcontextlost", lost);
      if (world.current) { collected = [...world.current.packets()]; world.current.dispose(); world.current = null; }
    };
  }, [start]);

  useEffect(() => {
    const keys = held.current;
    // Keys drive the truck only while nothing else on the page is using them.
    const free = () => { const active = document.activeElement; return !active || active === document.body || active.id === "sc-main" || Boolean(active.closest(".sc-drive-view")); };
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || !world.current || !free()) return;
      if (event.code === "KeyE" && nearby.current) { enter(nearby.current); return; }
      if (event.code === "KeyR") { world.current.reset(); return; }
      const key = KEYS[event.code]; if (!key) return;
      event.preventDefault(); keys.add(key); setMoved(true);
    };
    const up = (event: KeyboardEvent) => { const key = KEYS[event.code]; if (key) keys.delete(key); };
    const release = () => keys.clear();
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", release);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", release); keys.clear(); };
  }, [enter]);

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

  const district = near ? getDistrict(near) : null; const done = district ? district.missionIds.filter((id) => progress.missions.includes(id)).length : 0;
  return (
    <div className={`sc-drive ${ready ? "is-ready" : ""}`}>
      <div className="sc-drive-view">
        <canvas ref={canvas} tabIndex={0} role="application" aria-label="3D city. Drive with W, A, S and D or the arrow keys. Press E at a district to enter it. The list below opens the same districts." onPointerDown={lookDown} onPointerMove={lookMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
        {ready && <div className="sc-stick" aria-hidden="true" onPointerDown={steer} onPointerMove={steer} onPointerUp={letGo} onPointerCancel={letGo}><span ref={knob} /></div>}
      </div>
      {!ready && <p className="sc-drive-loading" role="status">Loading the 3D city, about 9 MB</p>}
      {ready && (
        <>
          <div className="sc-drive-panel" aria-hidden="true">
            <canvas ref={radar} width={420} height={264} />
            <p><span><b ref={speed}>0</b> km/h</span><span><b>{found}</b>/{PACKETS.length} data packets</span></p>
          </div>
          <p className="sr-only" role="status">{district ? `At ${district.name}. Press E to enter.` : ""}</p>
          {!moved && !district && (
            <p className="sc-drive-help">
              <span className="is-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows to drive, <kbd>Space</kbd> to drift, <kbd>Shift</kbd> to boost, drag to look around</span>
              <span className="is-touch">Use the stick to drive. Drag the picture to look around.</span>
            </p>
          )}
          {district && (
            <div className="sc-drive-gate" style={{ ["--accent" as string]: district.accent }}>
              <div><strong>{district.name}</strong><span>{MISSIONS[district.missionIds[0]].title}{district.missionIds.length > 1 && ` and ${district.missionIds.length - 1} more`}, {done}/{district.missionIds.length} complete</span></div>
              <button type="button" className="sc-btn" onClick={() => enter(district.id)}>Enter <kbd>E</kbd><ArrowRight size={18} aria-hidden="true" /></button>
            </div>
          )}
          {found === PACKETS.length && !district && <p className="sc-drive-help">All {PACKETS.length} packets collected. You have driven the whole city.</p>}
        </>
      )}
      <div className="sc-drive-tools">
        {ready && <button type="button" className="sc-hud-btn" onClick={() => { world.current?.reset(); canvas.current?.focus({ preventScroll: true }); }}><RotateCcw size={16} aria-hidden="true" /> Restart</button>}
        <button type="button" className="sc-hud-btn" onClick={onFlat}><MapIcon size={16} aria-hidden="true" /> Flat map</button>
      </div>
    </div>
  );
};
