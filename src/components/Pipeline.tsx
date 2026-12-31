import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/city/hooks/use-reduced-motion";
import { portfolio } from "@/data/portfolio";
import { drawPipeline, newYear, type PipelineSize } from "./pipeline-scene";

const stages = [
  { id: "bronze", name: "Bronze", text: "Raw data, loaded incrementally" },
  { id: "silver", name: "Silver", text: "Validated, with failures quarantined" },
  { id: "gold", name: "Gold", text: "Seven domains, one metrics layer" },
] as const;

/** The metrics platform as a moving picture, with the real figure for each stage underneath. */
export const Pipeline = () => {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef(20);
  const [paused, setPaused] = useState(false);
  const still = useReducedMotion();
  const [year] = useState(() => newYear(new Date()));

  useEffect(() => {
    const surface = canvas.current;
    const context = surface?.getContext("2d");
    if (!surface || !context) return;
    let size: PipelineSize = { width: 0, height: 0, gates: [0, 0, 0] };
    let frame = 0;
    let last = 0;
    let visible = true;

    const measure = () => {
      const box = surface.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      surface.width = Math.round(box.width * ratio);
      surface.height = Math.round(box.height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const starts = [...(root.current?.querySelectorAll("[data-stage]") ?? [])].map((stage) => stage.getBoundingClientRect().left - box.left);
      size = { width: box.width, height: box.height, gates: [starts[0], starts[1], starts[2]] };
      drawPipeline(context, size, clock.current, year);
    };
    const tick = (now: number) => {
      clock.current += Math.min(0.05, (now - last) / 1000);
      last = now;
      drawPipeline(context, size, clock.current, year);
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!visible || paused || still) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const resize = new ResizeObserver(measure);
    resize.observe(surface);
    const onScreen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    onScreen.observe(surface);
    measure();
    update();
    return () => { cancelAnimationFrame(frame); resize.disconnect(); onScreen.disconnect(); };
  }, [paused, still, year]);

  return (
    <div className="pf-pipeline" ref={root}>
      <canvas ref={canvas} aria-hidden="true" />
      {!still && (
        <div className="pf-shell pf-pipeline-control">
          <button type="button" aria-label={paused ? "Play the pipeline animation" : "Pause the pipeline animation"} onClick={() => setPaused(!paused)}>
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>
        </div>
      )}
      <ol className="pf-stages pf-shell" aria-label="How data moves through the metrics platform">
        {stages.map((stage) => {
          const proof = portfolio.proof.find((item) => item.stage === stage.id);
          return (
            <li key={stage.id} data-stage={stage.id}>
              <h2>{stage.name}</h2>
              <p className="pf-muted">{stage.text}</p>
              {proof && <p className="pf-figure"><strong>{proof.value}</strong> <span>{proof.label}</span></p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
};
