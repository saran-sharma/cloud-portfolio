import { Pause, Play } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { heroTools } from "@/data/tools";

/** Tools as small cloth-bound books that circle the title. Decoration: the Skills section lists them all as text. */
export const ToolOrbit = () => {
  const [paused, setPaused] = useState(false);
  return (
    <div className={paused ? "pf-orbit is-paused" : "pf-orbit"}>
      <ul aria-hidden="true">
        {heroTools.map(({ name, logo }, i) => (
          <li key={name} style={{ "--i": i } as CSSProperties}>
            <div className="pf-orbit-depth"><div className="pf-tool"><span><img src={logo} alt="" decoding="async" /></span><b>{name}</b></div></div>
          </li>
        ))}
      </ul>
      <button type="button" className="pf-orbit-toggle" aria-label={paused ? "Play the tools animation" : "Pause the tools animation"} onClick={() => setPaused(!paused)}>
        {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
      </button>
    </div>
  );
};
