import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { portfolio } from "@/data/portfolio";
import { trackMissionComplete, trackRecruiterModeOpen } from "@/lib/analytics";
import { DISTRICTS, MISSIONS, isMissionId } from "@/city/data/districts";
import {
  earnedBadges,
  loadProgress,
  maxXp,
  progressReducer,
  saveProgress,
  totalXp,
  type Progress,
} from "@/city/state/game-state";
import { isLevelId } from "@/city/defense/levels";
import type { BadgeId, DistrictId, MissionId, Scene } from "@/city/types";

export type Toast = { key: string; badge: BadgeId };

type CityContextValue = {
  scene: Scene;
  playerAt: DistrictId | null;
  progress: Progress;
  xp: number;
  maxXp: number;
  percent: number;
  badges: BadgeId[];
  toasts: Toast[];
  canGoBack: boolean;
  go: (scene: Scene) => void;
  back: () => void;
  goHome: () => void;
  goToMap: () => void;
  /** Leaves the game for the professional page, optionally at one of its sections. */
  openPortfolio: (anchor?: string) => void;
  initialScroll: number;
  discoverDistrict: (id: DistrictId) => boolean;
  openProject: (id: string) => void;
  completeMission: (id: MissionId) => void;
  /** Keeps the stars of a finished level, if they beat the earlier ones. */
  defend: (id: DistrictId, stars: number) => void;
  markIntroSeen: () => void;
  reset: () => void;
  dismissToast: (key: string) => void;
};

type Visit = { scene: Scene; history: Scene[]; scrollY: number };

// The game unmounts when the visitor opens the portfolio. This keeps their place until they come back; a
// reload clears it.
let lastVisit: Visit | null = null;

const takeLastVisit = () => {
  const visit = lastVisit;
  lastVisit = null;
  return visit;
};

const CityContext = createContext<CityContextValue | null>(null);

const projectIds = () => portfolio.projects.map((project) => project.id);
const TOTAL_DISTRICTS = DISTRICTS.length;
const TOTAL_MISSIONS = Object.keys(MISSIONS).length;

export function CityProvider({ children }: { children: ReactNode }) {
  const [progress, dispatch] = useReducer(progressReducer, undefined, () => loadProgress(projectIds()));
  const navigate = useNavigate();
  const [resumed] = useState(takeLastVisit);
  const [scene, setScene] = useState<Scene>(() => {
    const params = new URLSearchParams(window.location.search);
    const mission = params.get("mission");
    if (isMissionId(mission)) return { name: "mission", id: mission };
    const level = params.get("play");
    if (isLevelId(level)) return { name: "defense", id: level };
    if (params.get("tour") === "1") return { name: "tour" };
    return resumed?.scene ?? { name: "intro" };
  });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [playerAt, setPlayerAt] = useState<DistrictId | null>(null);
  const history = useRef<Scene[]>(resumed?.history ?? []);
  const sceneRef = useRef(scene);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  sceneRef.current = scene;

  useEffect(() => saveProgress(progress), [progress]);

  const trackedMissions = useRef(progress.missions);
  useEffect(() => {
    const previous = trackedMissions.current;
    trackedMissions.current = progress.missions;
    for (const id of progress.missions) {
      if (!previous.includes(id)) trackMissionComplete(id);
    }
  }, [progress.missions]);

  useEffect(() => {
    if (scene.name === "district") setPlayerAt(scene.id);
    if (scene.name === "mission") setPlayerAt(MISSIONS[scene.id].districtId);
  }, [scene]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (scene.name === "mission") url.searchParams.set("mission", scene.id);
    else url.searchParams.delete("mission");
    if (scene.name === "defense") url.searchParams.set("play", scene.id);
    else url.searchParams.delete("play");
    if (scene.name === "tour") url.searchParams.set("tour", "1");
    else url.searchParams.delete("tour");
    const next = `${url.pathname}${url.search}${url.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [scene]);

  useEffect(() => {
    document.body.classList.add("sc-active");
    return () => document.body.classList.remove("sc-active");
  }, []);

  const badges = useMemo(() => earnedBadges(progress), [progress]);

  useEffect(() => {
    const fresh = badges.filter((badge) => !progress.announced.includes(badge));
    if (!fresh.length) return;
    dispatch({ type: "announce", ids: fresh });
    setToasts((list) => [...list, ...fresh.map((badge) => ({ key: `${badge}-${Date.now()}`, badge }))]);
  }, [badges, progress.announced]);

  const go = useCallback((next: Scene) => {
    history.current = [...history.current, sceneRef.current].slice(-20);
    setScene(next);
  }, []);

  const back = useCallback(() => {
    const previous = history.current[history.current.length - 1];
    history.current = history.current.slice(0, -1);
    setScene(previous ? previous : { name: "map" });
  }, []);

  const goHome = useCallback(() => {
    history.current = [];
    dispatch({ type: "intro-seen" });
    setScene({ name: "intro" });
  }, []);

  const goToMap = useCallback(() => {
    history.current = [];
    setScene({ name: "map" });
  }, []);

  const openPortfolio = useCallback((anchor?: string) => {
    trackRecruiterModeOpen("game", sceneRef.current.name);
    lastVisit = { scene: sceneRef.current, history: history.current, scrollY: window.scrollY };
    navigate(anchor ? `/#${anchor}` : "/");
  }, [navigate]);

  const discoverDistrict = useCallback((id: DistrictId) => {
    const isNew = !progressRef.current.discovered.includes(id);
    if (isNew) dispatch({ type: "discover", id });
    return isNew;
  }, []);

  const openProject = useCallback((id: string) => dispatch({ type: "project", id }), []);
  const completeMission = useCallback((id: MissionId) => dispatch({ type: "complete", id }), []);
  const defend = useCallback((id: DistrictId, stars: number) => dispatch({ type: "defend", id, stars }), []);
  const markIntroSeen = useCallback(() => dispatch({ type: "intro-seen" }), []);
  const reset = useCallback(() => {
    dispatch({ type: "reset" });
    setToasts([]);
  }, []);
  const dismissToast = useCallback((key: string) => setToasts((list) => list.filter((toast) => toast.key !== key)), []);

  const value = useMemo<CityContextValue>(() => {
    const max = maxXp(TOTAL_DISTRICTS, portfolio.projects.length, TOTAL_MISSIONS);
    const xp = totalXp(progress);
    return {
      scene,
      playerAt,
      progress,
      xp,
      maxXp: max,
      percent: Math.min(100, Math.round((xp / max) * 100)),
      badges,
      toasts,
      canGoBack: history.current.length > 0,
      go,
      back,
      goHome,
      goToMap,
      openPortfolio,
      initialScroll: resumed?.scrollY ?? 0,
      discoverDistrict,
      openProject,
      completeMission,
      defend,
      markIntroSeen,
      reset,
      dismissToast,
    };
  }, [scene, playerAt, progress, badges, toasts, go, back, goHome, goToMap, openPortfolio, resumed, discoverDistrict, openProject, completeMission, defend, markIntroSeen, reset, dismissToast]);

  return <CityContext.Provider value={value}>{children}</CityContext.Provider>;
}

export function useCity() {
  const context = useContext(CityContext);
  if (!context) throw new Error("useCity must be used inside CityProvider");
  return context;
}
