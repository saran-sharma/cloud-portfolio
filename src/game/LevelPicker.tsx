import { useState } from "react";
import { Play } from "lucide-react";
import { Link } from "react-router-dom";
import defenseImage from "@/assets/game/preview.webp";
import driveImage from "@/assets/drive/preview.webp";
import { LEVELS } from "./levels";
import { loadStars } from "./progress";
import { Stars } from "./Stars";

/** The first screen of /universe: both games, then the levels of Pipeline Defense. */
export const LevelPicker = () => {
  const [earned] = useState(loadStars); const next = LEVELS.find(({ id }) => !earned[id]) ?? LEVELS[0];
  return (
    <div className="pd-picker pf-shell">
      <h1>Two small games about my work</h1>
      <div className="pd-games">
        <section aria-labelledby="game-defense">
          <img src={defenseImage} width={1200} height={600} alt="A glowing pipeline with tools beside it, leading to a dashboard" />
          <h2 id="game-defense">Pipeline Defense</h2>
          <p>Bad data is heading for the dashboard. Place the tools I use at work beside the pipeline and fix it on the way.</p>
          <Link className="pf-button" to={`/universe?play=${next.id}`}><Play size={18} aria-hidden="true" /> {Object.keys(earned).length ? "Continue" : "Play"}: {next.title}</Link>
        </section>
        <section aria-labelledby="game-drive">
          <img src={driveImage} width={1200} height={600} alt="A yellow truck on a city road at dusk, driving into a glowing ring" />
          <h2 id="game-drive">City Drive</h2>
          <p>Drive a truck through a city where the buildings hold short demos of my work. Collect every data packet against the clock.</p>
          <Link className="pf-button" to="/universe?play=drive"><Play size={18} aria-hidden="true" /> Play: City Drive</Link>
        </section>
      </div>
      <h2 id="levels">Pipeline Defense levels</h2>
      <ol aria-labelledby="levels">
        {LEVELS.map(({ id, title, story }) => (
          <li key={id}><Link to={`/universe?play=${id}`} aria-labelledby={`level-${id}`}><h3 id={`level-${id}`}>{title}</h3><p>{story}</p><Stars count={earned[id] ?? 0} /></Link></li>
        ))}
      </ol>
    </div>
  );
};
