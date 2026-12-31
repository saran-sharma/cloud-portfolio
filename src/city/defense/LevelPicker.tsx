import { Play } from "lucide-react";
import { getDistrict } from "@/city/data/districts";
import { useCity } from "@/city/state/CityProvider";
import { LEVELS } from "./levels";
import { Stars } from "./Stars";

/** The way into the game. It also says, in plain words, what each district of the city stands for. */
export const LevelPicker = () => {
  const { go, progress } = useCity(); const next = LEVELS.find(({ id }) => !progress.defense[id]) ?? LEVELS[0];
  return (
    <section className="pd-picker" aria-labelledby="pd-picker-title">
      <header>
        <h2 id="pd-picker-title">Pipeline Defense</h2>
        <p>Bad data is heading for the dashboard. Place the tools I use at work beside the pipeline and fix it on the way. The six districts are the six parts of my job, and each one is a level.</p>
        <button type="button" className="sc-btn is-big" onClick={() => go({ name: "defense", id: next.id })}><Play size={18} aria-hidden="true" /> {Object.keys(progress.defense).length ? "Continue" : "Play"}: {getDistrict(next.id).name}</button>
      </header>
      <ol>
        {LEVELS.map(({ id, topic, story }) => { const district = getDistrict(id); return (
          <li key={id}><button type="button" onClick={() => go({ name: "defense", id })} style={{ ["--accent" as string]: district.accent }}>
            <strong>{topic}</strong><span>{district.name}</span><p>{story}</p><Stars count={progress.defense[id] ?? 0} />
          </button></li>); })}
      </ol>
    </section>
  );
};
