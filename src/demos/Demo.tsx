import { useState, type ComponentType, type ReactNode } from "react";
import { trackDemoComplete } from "@/lib/analytics";
import { Access } from "./Access";
import { Assistant } from "./Assistant";
import { Cost } from "./Cost";
import "./demos.css";
import { DEMOS } from "./demos";
import { Incident } from "./Incident";
import { Metrics } from "./Metrics";
import { Onboarding } from "./Onboarding";
import { Platform } from "./Platform";
import { Storage } from "./Storage";
import type { DemoProps } from "./ui";

const PARTS: Record<string, ComponentType<DemoProps>> = {
  "metrics-platform": Metrics, "dataset-onboarding": Onboarding, "pim-access-review": Access, "operational-health-cost": Cost,
  "incident-intelligence": Incident, "storage-modernization": Storage, "copilot-mcp-integration": Assistant, "azure-data-platform": Platform,
};

/** A small playable version of one case study. `heading` lets a dialog supply its own title element. */
export const Demo = ({ slug, heading }: { slug: string; heading?: ReactNode }) => {
  const [round, setRound] = useState(0); const [done, setDone] = useState(false); const Part = PARTS[slug]; const { title, task, lesson } = DEMOS[slug];
  return (
    <div className="dm">
      {heading ?? <h2>{title}</h2>}
      <p className="dm-task">{task}</p>
      <Part key={round} onDone={() => { setDone(true); trackDemoComplete(slug); }} />
      {done && <div className="dm-done"><p>{lesson}</p><button type="button" className="pf-button is-quiet is-small" onClick={() => { setDone(false); setRound(round + 1); }}>Start again</button></div>}
      <p className="dm-muted">Made-up sample data, and a simplified version of the real work.</p>
    </div>
  );
};
export default Demo;
