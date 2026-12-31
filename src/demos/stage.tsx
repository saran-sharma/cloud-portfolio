import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Play } from "lucide-react";

export type Size = { width: number; height: number };

/** A canvas that redraws every frame while `running`. `step` gets the seconds since the last frame. */
export const Stage = ({ label, running, step, draw, onPress }: { label: string; running: boolean; step: (dt: number) => void; draw: (g: CanvasRenderingContext2D, size: Size) => void; onPress?: (x: number, y: number, size: Size) => void }) => {
  const canvas = useRef<HTMLCanvasElement>(null); const latest = useRef({ step, draw }); latest.current = { step, draw };
  useEffect(() => {
    const element = canvas.current; if (!element) return;
    const g = element.getContext("2d"); let request = 0; let last = 0;
    const paint = () => {
      if (!g) return;
      const width = element.clientWidth; const height = element.clientHeight; const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (element.width !== Math.round(width * ratio) || element.height !== Math.round(height * ratio)) { element.width = Math.round(width * ratio); element.height = Math.round(height * ratio); }
      g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, width, height); latest.current.draw(g, { width, height });
    };
    const loop = (now: number) => { if (last) latest.current.step(Math.min((now - last) / 1000, 0.1)); last = now; paint(); request = requestAnimationFrame(loop); };
    if (running) request = requestAnimationFrame(loop); else paint();
    const size = new ResizeObserver(paint); size.observe(element);
    return () => { cancelAnimationFrame(request); size.disconnect(); };
  }, [running]);
  const press = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect(); onPress?.(event.clientX - box.left, event.clientY - box.top, { width: box.width, height: box.height });
  };
  return <canvas ref={canvas} className="dm-canvas" role="img" aria-label={label} onPointerDown={press} />;
};

/** The cover over a game before it starts. */
export const Cover = ({ children, onStart }: { children: ReactNode; onStart: () => void }) => (
  <div className="dm-cover"><div>{children}<button type="button" className="pf-button" onClick={onStart}><Play size={18} aria-hidden="true" /> Play</button></div></div>
);

/** Calls `press` for number keys and the space bar while a game is on, unless the visitor is typing or on another button. */
export const useKeys = (on: boolean, press: (key: string) => void) => {
  const latest = useRef(press); latest.current = press;
  useEffect(() => {
    if (!on) return;
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const target = event.target as HTMLElement; if (target.closest?.("input, textarea, select")) return;
      if (event.key === " " && target.closest?.("a, button")) return;
      if (/^[1-4 ]$/.test(event.key)) { event.preventDefault(); latest.current(event.key); }
    };
    window.addEventListener("keydown", down); return () => window.removeEventListener("keydown", down);
  }, [on]);
};

/** State that lives outside React for speed, with a way to show the latest values. */
export const useGame = <T,>(make: () => T) => {
  const [game] = useState(make); const [, show] = useState(0); const last = useRef("");
  /** Redraws the numbers only when they changed. */
  const sync = (view: unknown) => { const next = JSON.stringify(view); if (next !== last.current) { last.current = next; show((n) => n + 1); } };
  return [game, sync] as const;
};
