import { useState } from "react";
import { Say, type DemoProps } from "./ui";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const LAYERS = ["Source", "Bronze", "Silver", "Gold"];
const ACCEPTED = [120, 130, 110, 140, 125];
type Fault = { day: number; layer: number; found: string; fixes: { text: string; right?: boolean; result: string }[] };
const FAULTS: Fault[] = [
  { day: 1, layer: 1, found: "The source has 130 rows for Tuesday, but none of them arrived in Bronze. The load was missed that day.", fixes: [
    { text: "Type 130 into Gold", result: "The dashboard would match today, but there are still no rows behind the number. The next rerun would set it back to 0." },
    { text: "Rerun Silver and Gold", result: "Both read from Bronze, and Bronze is still empty for Tuesday. The result is 0 again." },
    { text: "Load Tuesday again from the source", right: true, result: "Tuesday's rows are in Bronze, and Silver and Gold follow." },
  ] },
  { day: 3, layer: 2, found: "Bronze has 140 rows for Thursday and Silver has 155. A retry delivered 15 rows twice, and Silver counted both.", fixes: [
    { text: "Subtract 15 in Gold", result: "That hides the copies for one day. The next retry would bring the problem back with a different number." },
    { text: "Keep one row per key in Silver", right: true, result: "Silver keeps the latest copy of each row, so retries no longer change the total." },
    { text: "Delete Thursday from Bronze", result: "Bronze holds the rows as they arrived. Deleting them removes the good ones too, and the trace of what happened." },
  ] },
];
const START = (fixed: number[]) => DAYS.map((_, day) => LAYERS.map((__, layer) => {
  const fault = FAULTS.findIndex((item) => item.day === day);
  return fault < 0 || fixed.includes(fault) || layer < FAULTS[fault].layer ? ACCEPTED[day] : fault === 0 ? 0 : 155;
}));

export const Metrics = ({ onDone }: DemoProps) => {
  const [fixed, setFixed] = useState<number[]>([]); const [open, setOpen] = useState<number | null>(null); const [said, setSaid] = useState<{ good?: boolean; text: string } | null>(null);
  const rows = START(fixed); const matching = rows.filter((row, day) => row[3] === ACCEPTED[day]).length; const fault = open === null ? null : FAULTS[open];
  const look = (day: number, layer: number) => {
    const index = FAULTS.findIndex((item) => item.day === day); setOpen(null);
    if (rows[day][3] === ACCEPTED[day]) { setSaid({ text: `${DAYS[day]} matches the accepted dashboard. Look at a day that doesn't.` }); return; }
    if (layer === FAULTS[index].layer) { setOpen(index); setSaid({ good: true, text: FAULTS[index].found }); return; }
    setSaid({ good: false, text: layer < FAULTS[index].layer ? `${LAYERS[layer]} is still right here. The number changes later.` : `${LAYERS[layer]} is wrong, but it only repeats what it was given. Look further back.` });
  };
  return (
    <>
      <div className="dm-scroll">
        <table className="dm-table">
          <caption>Rows per day, <b>{matching} of 5</b> days match</caption>
          <thead><tr><th scope="col">Day</th>{LAYERS.map((name) => <th scope="col" key={name}>{name}</th>)}<th scope="col">Accepted</th></tr></thead>
          <tbody>{rows.map((row, day) => (
            <tr key={DAYS[day]} className={row[3] === ACCEPTED[day] ? "is-good" : "is-bad"}>
              <th scope="row">{DAYS[day]}</th>
              {row.map((value, layer) => <td key={LAYERS[layer]}><button type="button" aria-label={`${DAYS[day]}, ${LAYERS[layer]}: ${value}`} aria-pressed={fault?.day === day && fault.layer === layer} onClick={() => look(day, layer)}>{value}</button></td>)}
              <td>{ACCEPTED[day]} <span className="dm-mark">{row[3] === ACCEPTED[day] ? "matches" : "differs"}</span></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {said && <Say good={said.good}>{said.text}</Say>}
      {fault && (
        <div className="dm-actions" role="group" aria-label="Choose a fix">
          {fault.fixes.map(({ text, right, result }) => (
            <button key={text} type="button" onClick={() => {
              setSaid({ good: Boolean(right), text: result }); if (!right || open === null) return;
              const next = [...fixed, open]; setFixed(next); setOpen(null); if (next.length === FAULTS.length) onDone();
            }}>{text}</button>
          ))}
        </div>
      )}
    </>
  );
};
