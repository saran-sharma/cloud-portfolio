import { useEffect, useRef, useState } from "react";
import { Say, type DemoProps } from "./ui";

const JOBS = [
  { job: "Bring the data in on a schedule", service: "Data Factory", hint: "Nothing arrives. This job needs something that runs on a schedule and copies from many sources." },
  { job: "Keep every file, raw and cleaned", service: "ADLS Gen2", hint: "There is nowhere to put the files. This job needs large, cheap storage." },
  { job: "Clean and join billions of rows", service: "Databricks", hint: "The rows arrive but stay raw. This job needs Spark, spread over many machines." },
  { job: "Answer SQL from the dashboard", service: "Synapse serverless SQL", hint: "The dashboard has nothing to ask. This job needs SQL on top of the cleaned files." },
  { job: "Know what the data is and where it came from", service: "Purview", hint: "The numbers arrive, but nobody can say where they came from. This job needs a catalogue with lineage." },
];
const SERVICES = ["Purview", "Databricks", "Data Factory", "Synapse serverless SQL", "ADLS Gen2"];

export const Platform = ({ onDone }: DemoProps) => {
  const [held, setHeld] = useState<string | null>(null); const [slots, setSlots] = useState<(string | null)[]>(JOBS.map(() => null)); const [at, setAt] = useState<number | null>(null); const [stopped, setStopped] = useState(false);
  const timer = useRef<number>(); useEffect(() => () => window.clearTimeout(timer.current), []);
  const done = stopped && at === JOBS.length; const busy = at !== null && !stopped;
  const put = (i: number) => {
    if (busy || done) return; setAt(null); setStopped(false);
    setSlots(slots.map((service, j) => (j === i ? held : service === held ? null : service))); setHeld(null);
  };
  const run = () => {
    setStopped(false);
    const go = (step: number) => {
      setAt(step); if (step === JOBS.length) { setStopped(true); onDone(); return; }
      if (slots[step] !== JOBS[step].service) { setStopped(true); return; }
      timer.current = window.setTimeout(() => go(step + 1), 350);
    };
    go(0);
  };
  return (
    <>
      <div className="dm-actions" role="group" aria-label="Services">{SERVICES.map((name) => <button key={name} type="button" aria-pressed={held === name} disabled={slots.includes(name) || done} onClick={() => setHeld(held === name ? null : name)}>{name}</button>)}</div>
      <p className="dm-muted">{held ? `Now choose the job for ${held}.` : "Choose a service, then its job. Select a filled job to empty it."}</p>
      <ol className="dm-jobs">{JOBS.map(({ job }, i) => (
        <li key={job} className={at === null || i > at ? "" : i === at && stopped ? "is-bad" : "is-good"}><button type="button" onClick={() => put(i)}><span>{job}</span><b>{slots[i] ?? "Empty"}</b></button></li>
      ))}</ol>
      <div className="dm-actions"><button type="button" className="is-main" disabled={slots.includes(null) || busy || done} onClick={run}>Run the data</button></div>
      {stopped && at !== null && <Say good={done}>{done ? "The data went all the way through, and every number can be traced back." : JOBS[at].hint}</Say>}
    </>
  );
};
