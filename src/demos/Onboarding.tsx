import { useState } from "react";
import { Pick, Say, type DemoProps } from "./ui";

const SETTINGS = {
  columns: { label: "Six new columns", options: [["drop", "Leave them out"], ["stop", "Stop the load"], ["add", "Add them to the table"]] },
  rerun: { label: "When a day is loaded twice", options: [["append", "Add the rows again"], ["replace", "Replace that day"]] },
  date: { label: "Snapshot date", options: [["empty", "Leave it empty"], ["run", "Take it from the run"]] },
} as const;
type Config = { columns: "drop" | "stop" | "add"; rerun: "append" | "replace"; date: "empty" | "run" };

/** What CHECK reports for a configuration, without loading anything. */
const check = ({ columns, rerun, date }: Config) => columns === "stop"
  ? [{ ok: false, name: "Load", text: "Stopped at the first new column. No rows would arrive, today or tomorrow." }]
  : [
    { ok: columns === "add", name: "Columns", text: columns === "add" ? "51 of 51. Older rows stay empty in the six new ones." : "45 of 51. Six columns would be lost without an error." },
    { ok: rerun === "replace", name: "Rows after a rerun", text: rerun === "replace" ? "1,000 in the source, 1,000 in the table." : "1,000 in the source, 2,000 in the table. Every row is there twice." },
    { ok: date === "run", name: "Snapshot date", text: date === "run" ? "Filled in every row." : "Empty in 1,000 rows, so nobody can tell which day they belong to." },
  ];

export const Onboarding = ({ onDone }: DemoProps) => {
  const [config, setConfig] = useState<Config>({ columns: "drop", rerun: "append", date: "empty" });
  const [report, setReport] = useState<ReturnType<typeof check> | null>(null); const [live, setLive] = useState<"no" | "early" | "yes">("no");
  const passed = report?.every(({ ok }) => ok) ?? false;
  const set = <K extends keyof Config>(key: K, value: Config[K]) => { if (live === "yes") return; setConfig({ ...config, [key]: value }); setReport(null); setLive("no"); };
  return (
    <>
      <div className="dm-settings">
        <Pick {...SETTINGS.columns} value={config.columns} onPick={(value) => set("columns", value)} />
        <Pick {...SETTINGS.rerun} value={config.rerun} onPick={(value) => set("rerun", value)} />
        <Pick {...SETTINGS.date} value={config.date} onPick={(value) => set("date", value)} />
      </div>
      <div className="dm-actions">
        <button type="button" onClick={() => { setReport(check(config)); setLive("no"); }} disabled={live === "yes"}>CHECK</button>
        <button type="button" disabled={live === "yes"} onClick={() => { if (!passed) { setLive("early"); return; } setLive("yes"); onDone(); }}>DEPLOY</button>
      </div>
      <Say good={live === "yes" ? true : live === "early" ? false : report ? passed : undefined}>
        {live === "early" ? <p>{report ? "DEPLOY refused: CHECK found problems. Change a setting and check again." : "DEPLOY refused: these settings have not been checked yet."}</p>
          : live === "yes" ? <p>Deployed. The table has 51 columns and matches the source.</p>
            : !report && <p>Nothing has been checked yet.</p>}
        {report && <ul className="dm-report">{report.map(({ ok, name, text }) => <li key={name} className={ok ? "is-good" : "is-bad"}><b>{ok ? "Pass" : "Fail"}: {name}</b> {text}</li>)}</ul>}
      </Say>
    </>
  );
};
