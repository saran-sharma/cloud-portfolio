import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import layout from "@/assets/blocks/blocks.json";
import { heroTools } from "@/data/tools";

const images = import.meta.glob<string>("@/assets/blocks/*.webp", { eager: true, import: "default" });
const image = (name: string) => Object.entries(images).find(([path]) => path.endsWith(`/${name}.webp`))?.[1];
const place = ([left, top, width, height]: number[]) => ({ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });

/** Tools as a stack of blocks (rendered by tools/blocks). They rise into place, then drift up and down until paused. */
export const ToolBlocks = () => {
  const stage = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState<string>();

  // The blocks only make sense together, so none shows until all of them have loaded.
  useEffect(() => {
    let mounted = true;
    const pictures = [...(stage.current?.querySelectorAll("img") ?? [])];
    Promise.allSettled(pictures.map((picture) => picture.decode?.())).then(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);

  return (
    <div ref={stage} className={`pf-blocks${ready ? " is-ready" : ""}${paused ? " is-paused" : ""}`}>
      <div aria-hidden="true">
        <img className="pf-blocks-shadow" src={image("shadow")} alt="" />
        {layout.map(({ name, box, depth, top }) => (
          <img key={name} src={image(name)} alt="" className={`pf-block${top ? " is-tool" : ""}${active === name ? " is-active" : ""}`}
            style={{ ...place(box), zIndex: 10 - depth, "--depth": depth } as CSSProperties} />
        ))}
      </div>
      <ul aria-label="Tools I work with" onPointerLeave={() => setActive(undefined)}>
        {heroTools.map(({ id, name }) => (
          <li key={id} className={active === id ? "is-active" : undefined} style={place(layout.find((block) => block.name === id)?.top ?? [])}>
            <span className="pf-block-top" onPointerEnter={() => setActive(id)}
              onPointerLeave={(event) => { if (event.pointerType === "mouse") setActive(undefined); }} />
            <span className="pf-block-name">{name}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="pf-blocks-toggle" aria-label={paused ? "Play the tools animation" : "Pause the tools animation"} onClick={() => setPaused(!paused)}>
        {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
      </button>
    </div>
  );
};
