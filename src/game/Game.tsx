import { useSearchParams } from "react-router-dom";
import { SiteLayout } from "@/components/SiteLayout";
import "@/styles/site.css";
import "./game.css";
import { Level } from "./Level";
import { LevelPicker } from "./LevelPicker";
import { isLevelId } from "./levels";

/** Pipeline Defense, at /universe. The address holds the level, so Back and shared links work. */
const Game = () => {
  const id = useSearchParams()[0].get("play");
  return isLevelId(id) ? <Level key={id} id={id} /> : <SiteLayout><LevelPicker /></SiteLayout>;
};
export default Game;
