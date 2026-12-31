import { useState } from "react";
import { Play } from "lucide-react";
import { Link } from "react-router-dom";
import { LEVELS } from "./levels";
import { Stars } from "./Stars";
import { loadStars } from "./progress";

export const LevelPicker = () => {
  const [earned] = useState(loadStars); const next = LEVELS.find(({ id }) => !earned[id]) ?? LEVELS[0];
  return (
    <div className="pd-picker pf-shell">
      <h1>Pipeline Defense</h1>
      <p className="pf-lede">Bad data is heading for the dashboard. Place the tools I use at work beside the pipeline and fix it on the way. Each level is one part of my job.</p>
      <Link className="pf-button" to={`/universe?play=${next.id}`}><Play size={18} aria-hidden="true" /> {Object.keys(earned).length ? "Continue" : "Play"}: {next.title}</Link>
      <ol aria-label="Levels">
        {LEVELS.map(({ id, title, story }) => (
          <li key={id}><Link to={`/universe?play=${id}`} aria-labelledby={`level-${id}`}><h2 id={`level-${id}`}>{title}</h2><p>{story}</p><Stars count={earned[id] ?? 0} /></Link></li>
        ))}
      </ol>
    </div>
  );
};
