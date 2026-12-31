import { Suspense, lazy } from "react";
import { useSearchParams } from "react-router-dom";
import { SiteLayout } from "@/components/SiteLayout";
import "@/styles/site.css";
import "./game.css";
import { Level } from "./Level";
import { LevelPicker } from "./LevelPicker";
import { isLevelId } from "./levels";

const CityDrive = lazy(() => import("@/drive/CityDrive").then((module) => ({ default: module.CityDrive })));

/** The games, at /universe. The address holds the level, or "drive" for City Drive, so Back and shared links work. */
const Game = () => {
  const id = useSearchParams()[0].get("play");
  if (id === "drive") return <Suspense fallback={<p className="app-loading" role="status">Loading the game</p>}><CityDrive /></Suspense>;
  return isLevelId(id) ? <Level key={id} id={id} /> : <SiteLayout><LevelPicker /></SiteLayout>;
};
export default Game;
