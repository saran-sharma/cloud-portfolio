import { useEffect, useRef, useState } from "react";
import { Pick, Say, type DemoProps } from "./ui";

const ASKS = [["read", "Show the open incidents"], ["close", "Close every incident"]] as const;
const STOPS = ["Copilot Studio", "Sign-in check", "Permission check", "Tool on Azure Functions", "Company API"];
type Result = "sign-in" | "permissions" | "answered";
const NAMES: Record<Result, string> = { "sign-in": "Stopped at sign-in", permissions: "Stopped at permissions", answered: "Answered" };
const TEXT: Record<Result, string> = {
  "sign-in": "Nobody is signed in, so Microsoft Entra ID gives no token. The request ends before any tool runs.",
  permissions: "The person is known, but this assistant may only read incidents. Closing them was never granted, so the tool refuses.",
  answered: "Signed in and allowed. The tool calls the API with a key that stays on the server, and the assistant gets only the answer: 3 open incidents.",
};
const END: Record<Result, number> = { "sign-in": 1, permissions: 2, answered: 4 };

export const Assistant = ({ onDone }: DemoProps) => {
  const [ask, setAsk] = useState<"read" | "close">("read"); const [who, setWho] = useState<"out" | "in">("out"); const [at, setAt] = useState<number | null>(null); const [result, setResult] = useState<Result | null>(null); const [seen, setSeen] = useState<Result[]>([]);
  const timer = useRef<number>(); useEffect(() => () => window.clearTimeout(timer.current), []);
  const busy = at !== null && result === null;
  const send = () => {
    const outcome: Result = who === "out" ? "sign-in" : ask === "close" ? "permissions" : "answered"; setResult(null);
    const go = (step: number) => {
      setAt(step); if (step < END[outcome]) { timer.current = window.setTimeout(() => go(step + 1), 350); return; }
      setResult(outcome); if (seen.includes(outcome)) return;
      const next = [...seen, outcome]; setSeen(next); if (next.length === 3) onDone();
    };
    go(0);
  };
  const clear = () => { setAt(null); setResult(null); };
  return (
    <>
      <div className="dm-settings">
        <Pick label="Ask the assistant to" options={ASKS} value={ask} onPick={(value) => { if (!busy) { setAsk(value); clear(); } }} />
        <Pick label="The person is" options={[["out", "Not signed in"], ["in", "Signed in"]] as const} value={who} onPick={(value) => { if (!busy) { setWho(value); clear(); } }} />
      </div>
      <div className="dm-actions"><button type="button" className="is-main" disabled={busy} onClick={send}>Send the request</button></div>
      <ol className="dm-path">{STOPS.map((name, i) => <li key={name} className={at === null || i > at ? "" : i === at && result && result !== "answered" ? "is-bad" : "is-good"}>{name}</li>)}</ol>
      {result && <Say good={result === "answered"}><b>{NAMES[result]}.</b> {TEXT[result]}</Say>}
      <p className="dm-muted">Seen: {seen.length ? seen.map((one) => NAMES[one].toLowerCase()).join(", ") : "nothing yet"} ({seen.length} of 3)</p>
    </>
  );
};
