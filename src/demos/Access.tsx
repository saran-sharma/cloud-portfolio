import { useState } from "react";
import { Say, type DemoProps } from "./ui";

type Answer = "approve" | "reject" | "ask";
const WORDS: Record<Answer, string> = { approve: "Approved", reject: "Rejected", ask: "Asked for a reason" };
const REQUESTS: { who: string; role: string; scope: string; time: string; reason: string; note: string; answer: Answer; why: string }[] = [
  { who: "Support engineer", role: "Reader", scope: "One resource group", time: "2 hours", reason: "Check why last night's pipeline failed", note: "Eligible for this role", answer: "approve", why: "A small role, a short time and a clear reason. This is what the process is for." },
  { who: "Contractor", role: "Owner", scope: "The whole subscription", time: "8 hours", reason: "Need full access", note: "Not eligible for this role", answer: "reject", why: "They are not eligible, and Owner on everything is far more than any single task needs." },
  { who: "Data engineer", role: "Contributor", scope: "One resource group", time: "4 hours", reason: "", note: "Eligible for this role", answer: "ask", why: "The access may be fine, but policy asks for a reason, and an empty one leaves a hole in the audit log." },
  { who: "Report automation", role: "Contributor", scope: "The whole subscription", time: "Permanent", reason: "Reads usage for a weekly report", note: "Managed identity", answer: "reject", why: "It only reads. Reader on the resources in the report is enough, so the request should come back smaller." },
  { who: "Former team member", role: "Reader", scope: "One resource group", time: "1 year", reason: "Same as last year", note: "Left the team in March", answer: "reject", why: "Access outlived the job. Finding these is the reason for a regular review." },
];

export const Access = ({ onDone }: DemoProps) => {
  const [log, setLog] = useState<Answer[]>([]); const [seen, setSeen] = useState(true);
  const at = seen ? log.length : log.length - 1; const request = REQUESTS[at]; const given = seen ? null : log[at];
  const right = log.filter((answer, i) => answer === REQUESTS[i].answer).length;
  const decide = (answer: Answer) => { const next = [...log, answer]; setLog(next); setSeen(false); if (next.length === REQUESTS.length) onDone(); };
  return (
    <div className="dm-two">
      <div>
        {request && (
          <div className="dm-card">
            <h3>{request.who}</h3>
            <p className="dm-muted">Request {at + 1} of {REQUESTS.length}</p>
            <dl><dt>Role</dt><dd>{request.role}</dd><dt>Where</dt><dd>{request.scope}</dd><dt>For how long</dt><dd>{request.time}</dd><dt>Reason</dt><dd>{request.reason || "None given"}</dd><dt>On record</dt><dd>{request.note}</dd></dl>
          </div>
        )}
        {given === null ? (
          <div className="dm-actions" role="group" aria-label="Your decision">
            <button type="button" onClick={() => decide("approve")}>Approve</button><button type="button" onClick={() => decide("ask")}>Ask for a reason</button><button type="button" onClick={() => decide("reject")}>Reject</button>
          </div>
        ) : (
          <>
            <Say good={given === request.answer}>{given === request.answer ? "" : `I would have ${request.answer === "ask" ? "asked for a reason" : WORDS[request.answer].toLowerCase()} here. `}{request.why}</Say>
            {log.length < REQUESTS.length && <div className="dm-actions"><button type="button" onClick={() => setSeen(true)}>Next request</button></div>}
          </>
        )}
      </div>
      <div className="dm-scroll">
        <table className="dm-table is-text">
          <caption>Audit log{log.length === REQUESTS.length && <>, <b>{right} of {REQUESTS.length}</b> as I would decide</>}</caption>
          <thead><tr><th scope="col">Who</th><th scope="col">Role</th><th scope="col">Decision</th></tr></thead>
          <tbody>{log.length === 0 ? <tr><td colSpan={3}>No decisions yet</td></tr> : log.map((answer, i) => <tr key={REQUESTS[i].who}><td>{REQUESTS[i].who}</td><td>{REQUESTS[i].role}</td><td>{WORDS[answer]}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
};
