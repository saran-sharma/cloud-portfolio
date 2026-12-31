import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { DISTRICTS, MISSIONS, START_POINT, getDistrict } from "@/city/data/districts";
import { CityDrive } from "@/city/components/CityDrive";
import { LevelPicker } from "@/city/defense/LevelPicker";
import { getLevel } from "@/city/defense/levels";
import { MapArt } from "@/city/components/MapArt";
import { PlayerFace } from "@/city/components/PlayerFace";
import { useReducedMotion } from "@/city/hooks/use-reduced-motion";
import { useCity } from "@/city/state/CityProvider";
import type { District, DistrictId } from "@/city/types";
import { useIsMobile } from "@/hooks/use-mobile";

const missionsDone = (district: District, completed: string[]) => district.missionIds.filter((id) => completed.includes(id)).length;

const canDrive = () => {
  try { return Boolean(document.createElement("canvas").getContext("webgl2")); } catch { return false; }
};
/** The visitor's choice of map lasts until they leave the site. */
let chosen: boolean | null = null;

export const CityWorldMap = () => {
  const { go, progress, playerAt } = useCity();
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();
  const [hover, setHover] = useState<DistrictId | null>(null);
  const [zoom, setZoom] = useState<DistrictId | null>(null);
  const timer = useRef<number>();
  const [able, setAble] = useState(canDrive);
  const [wanted, setWanted] = useState(chosen);
  const driving = able && wanted === true;
  const choose = (value: boolean) => { chosen = value; setWanted(value); };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const player = playerAt ? getDistrict(playerAt) : START_POINT;
  const active = hover ? getDistrict(hover) : null;
  const zoomed = zoom ? getDistrict(zoom) : null;

  const enter = (district: District) => {
    if (zoom) return;
    if (reduced || isMobile) {
      go({ name: "district", id: district.id });
      return;
    }
    setZoom(district.id);
    timer.current = window.setTimeout(() => go({ name: "district", id: district.id }), 720);
  };

  const routePath = active ? `M${player.x},${player.y} Q${(player.x + active.x) / 2},${Math.min(player.y, active.y) - 70} ${active.x},${active.y}` : null;
  const target = zoomed ?? player;
  const discovered = progress.discovered.length;

  return (
    <>
    {driving && <CityDrive onFlat={() => choose(false)} onFail={() => setAble(false)} />}
    <LevelPicker />
    <section className="sc-map-screen" aria-labelledby="sc-map-title">
      <header className="sc-map-head">
        <p className="sc-kicker">SARAN UNIVERSE</p>
        <h1 id="sc-map-title">Choose a district</h1>
        <p>The districts also hold the case studies and short simulations behind each part of the job. {discovered} of {DISTRICTS.length} discovered.</p>
        {able && !driving && <button type="button" className="sc-btn is-quiet" onClick={() => choose(true)}>Drive through the city in 3D</button>}
      </header>

      <div className="sc-harbor-feature">
        <div><small>Featured mission · Data Docks</small><strong>{MISSIONS["harbor-dispatch"].title}</strong></div>
        <div className="sc-ops-actions">
          <button type="button" className="sc-btn is-quiet" onClick={() => go({ name: "mission", id: "harbor-dispatch" })}>
            {progress.missions.includes("harbor-dispatch") ? "Replay night shift" : "Take the night shift"}
          </button>
          <button type="button" className="sc-btn is-quiet" onClick={() => go({ name: "tour" })}>
            3-minute tour <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {!driving && <div className={`sc-map-frame ${zoom ? "is-zooming" : ""}`}>
        <div
          className="sc-map-stage"
          style={{ transformOrigin: `${(target.x / 1000) * 100}% ${(target.y / 600) * 100}%` }}
        >
          <MapArt animate={!reduced} />

          <svg className="sc-route" viewBox="0 0 1000 600" aria-hidden="true">
            {routePath && <path key={hover} d={routePath} className="sc-route-line" style={{ stroke: active?.accent }} />}
          </svg>

          {DISTRICTS.map((district) => {
            const done = missionsDone(district, progress.missions);
            const seen = progress.discovered.includes(district.id);
            return (
              <button
                key={district.id}
                type="button"
                className={`sc-marker ${seen ? "is-seen" : "is-new"} ${hover === district.id ? "is-hover" : ""} ${done === district.missionIds.length ? "is-done" : ""}`}
                style={{ left: `${district.x / 10}%`, top: `${district.y / 6}%`, ["--accent" as string]: district.accent }}
                onMouseEnter={() => setHover(district.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(district.id)}
                onBlur={() => setHover(null)}
                onClick={() => enter(district)}
                aria-label={`${district.name}, district ${district.number}. ${seen ? "Discovered" : "Not yet explored"}. Mission: ${district.missionHeadline}. ${done} of ${district.missionIds.length} complete.`}
              >
                <span className="sc-marker-beam" aria-hidden="true" />
                <span className="sc-marker-ring" aria-hidden="true" />
                <span className="sc-marker-core" aria-hidden="true">{district.number}</span>
                <span className="sc-marker-flag" aria-hidden="true">{done === district.missionIds.length ? <Check size={11} strokeWidth={3} /> : "!"}</span>
                <span className="sc-marker-name" aria-hidden="true">{district.name}</span>
              </button>
            );
          })}

          <div className="sc-player" style={{ left: `${player.x / 10}%`, top: `${player.y / 6}%` }} aria-hidden="true">
            <PlayerFace />
            <span className="sc-player-tag">YOU</span>
          </div>

          {active && (
            <div
              className={`sc-tooltip ${active.x > 700 ? "is-left" : ""} ${active.y < 260 ? "is-below" : ""}`}
              style={{ left: `${active.x / 10}%`, top: `${active.y / 6}%`, ["--accent" as string]: active.accent }}
              role="tooltip"
            >
              <b>{active.number} · {active.name}</b>
              <span>{getLevel(active.id).topic}</span>
              <em>Mission: {active.missionHeadline}</em>
            </div>
          )}
        </div>
        <div className="sc-map-fade" aria-hidden="true" />
      </div>}

      <ul className="sc-district-list" aria-label="Districts">
        {DISTRICTS.map((district) => {
          const done = missionsDone(district, progress.missions);
          return (
            <li key={district.id}>
              <button type="button" onClick={() => enter(district)} style={{ ["--accent" as string]: district.accent }}>
                <span className="sc-list-number">{district.number}</span>
                <span className="sc-list-text">
                  <strong>{district.name}</strong>
                  <span>{getLevel(district.id).topic}</span>
                  <em>{district.missionHeadline} · {done}/{district.missionIds.length} complete</em>
                </span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      <p className="sc-footnote">Missions: {Object.values(MISSIONS).filter((mission) => mission.id !== "engineer").length} engineering simulations plus the HQ dossier. Exploration XP shows how much of this site you have explored. It is not a measure of skill.</p>
    </section>
    </>
  );
};
