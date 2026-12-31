import { useState } from "react";
import { Pick, Say, type DemoProps } from "./ui";

const LOG = [
  { time: "01:12", from: "Access", text: "Storage role removed from the pipeline identity", key: true },
  { time: "01:40", from: "Storage", text: "Health check passed" },
  { time: "02:00", from: "Pipeline", text: "Nightly load started" },
  { time: "02:01", from: "Storage", text: "403 permission denied for the pipeline identity" },
  { time: "02:03", from: "Storage", text: "Read by the reporting identity succeeded" },
  { time: "02:06", from: "Pipeline", text: "Nightly load failed after 3 attempts" },
  { time: "02:10", from: "Storage", text: "Health check passed" },
];
type Source = "all" | "Pipeline" | "Storage" | "Access";
const SOURCES: readonly (readonly [Source, string])[] = [["all", "Everything"], ["Pipeline", "Pipeline"], ["Storage", "Storage"], ["Access", "Access"]];

export const Incident = ({ onDone }: DemoProps) => {
  const [source, setSource] = useState<Source>("Pipeline"); const [round, setRound] = useState(0); const [said, setSaid] = useState<{ good: boolean; text: string } | null>(null); const [finished, setFinished] = useState(false);
  const pin = (line: (typeof LOG)[number]) => {
    if (round !== 1) return;
    if (line.key) { setRound(2); setSaid({ good: true, text: "That happened 48 minutes before the load, and it explains why only this identity was refused. The assistant has a new suggestion." }); }
    else setSaid({ good: false, text: line.text.startsWith("403") ? "That is the symptom. Something earlier made storage refuse this identity." : "That line doesn't explain why the pipeline was refused." });
  };
  return (
    <>
      <div className="dm-card">
        <h3>The assistant suggests</h3>
        <p>{round < 2 ? "Storage returned errors at 02:01, so storage was down. Restart the storage service." : "The pipeline identity lost its storage role at 01:12, so its reads were refused at 02:01. Give the role back and run the load again."}</p>
        {round !== 1 && !finished && (
          <div className="dm-actions" role="group" aria-label="Your decision">
            <button type="button" onClick={() => {
              if (round === 0) { setSaid({ good: false, text: "Look at storage in the log. It passed its health checks and answered another identity at 02:03. A restart would interrupt that work and fix nothing." }); return; }
              setFinished(true); setSaid({ good: true, text: "Approved. The role is back, the load runs, and the log shows why the decision was made." }); onDone();
            }}>Approve</button>
            <button type="button" onClick={() => {
              if (round === 0) { setRound(1); setSource("all"); setSaid({ good: true, text: "Right, storage was working. Now select the log line that explains the failure." }); }
              else setSaid({ good: false, text: "Check it again: the order, the identity and the error all fit this one." });
            }}>Reject</button>
          </div>
        )}
      </div>
      {said && <Say good={said.good}>{said.text}</Say>}
      <Pick<Source> label="Show log lines from" options={SOURCES} value={source} onPick={setSource} />
      <ol className="dm-log" aria-label="Log">
        {LOG.filter(({ from }) => source === "all" || from === source).map((line) => {
          const body = <><span>{line.time}</span><b>{line.from}</b><span>{line.text}</span></>;
          return <li key={line.time} className={round === 2 && line.key ? "is-key" : ""}>{round === 1 ? <button type="button" onClick={() => pin(line)}>{body}</button> : <div>{body}</div>}</li>;
        })}
      </ol>
    </>
  );
};
