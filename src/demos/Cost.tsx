import { useState } from "react";
import { Say, type DemoProps } from "./ui";

type Resource = { name: string; cost: number; owner: string | null; facts: string };
const GROUPS: { name: string; resources: Resource[] }[] = [
  { name: "Ingestion", resources: [
    { name: "Pipelines", cost: 18, owner: "Ingestion team", facts: "Tagged with its owner." }, { name: "Landing storage", cost: 12, owner: "Ingestion team", facts: "Tagged with its owner." },
  ] },
  { name: "Shared compute", resources: [
    { name: "Spark pool A", cost: 25, owner: "Ingestion team", facts: "Tagged with its owner." }, { name: "Spark pool B", cost: 17, owner: null, facts: "It was replaced last month and the new one has no owner tag. Its jobs start every morning at 6 and write to the tables behind the weekly report." },
  ] },
  { name: "Reporting", resources: [
    { name: "SQL views", cost: 10, owner: "Reporting team", facts: "Tagged with its owner." }, { name: "Dashboards", cost: 18, owner: "Reporting team", facts: "Tagged with its owner." },
  ] },
];
const TEAMS = ["Ingestion team", "Reporting team", "Split between everyone"];
const sum = (items: Resource[]) => items.reduce((total, { cost }) => total + cost, 0);

export const Cost = ({ onDone }: DemoProps) => {
  const [group, setGroup] = useState<number | null>(null); const [item, setItem] = useState<string | null>(null); const [given, setGiven] = useState<string | null>(null);
  const solved = given === "Reporting team"; const resource = group === null ? undefined : GROUPS[group].resources.find(({ name }) => name === item);
  const owner = ({ name, owner: known }: Resource) => known ?? (solved && name === "Spark pool B" ? "Reporting team" : null);
  const all = GROUPS.flatMap(({ resources }) => resources); const lost = sum(all.filter((one) => !owner(one)));
  const bar = (cost: number, missing: number) => <span className="dm-bar" aria-hidden="true"><i style={{ width: `${(cost - missing) * 2}%` }} /><i className="is-lost" style={{ width: `${missing * 2}%` }} /></span>;
  return (
    <>
      <dl className="dm-figures"><div><dt>Total bill</dt><dd>{sum(all)} credits</dd></div><div className={lost ? "is-bad" : "is-good"}><dt>Without an owner</dt><dd>{lost} credits</dd></div></dl>
      <ul className="dm-tree">
        {GROUPS.map(({ name, resources }, i) => {
          const missing = sum(resources.filter((one) => !owner(one)));
          return (
            <li key={name}>
              <button type="button" aria-expanded={group === i} onClick={() => { setGroup(group === i ? null : i); setItem(null); }}><b>{name}</b>{bar(sum(resources), missing)}<span>{sum(resources)}{missing > 0 && `, ${missing} without an owner`}</span></button>
              {group === i && <ul>{resources.map((one) => <li key={one.name}><button type="button" aria-pressed={item === one.name} onClick={() => setItem(one.name)}><b>{one.name}</b>{bar(one.cost, owner(one) ? 0 : one.cost)}<span>{one.cost}, {owner(one) ?? "no owner"}</span></button></li>)}</ul>}
            </li>
          );
        })}
      </ul>
      {resource && !solved && <Say>{resource.name}: {resource.facts}</Say>}
      {resource && !resource.owner && !solved && <div className="dm-actions" role="group" aria-label="Assign the cost to">{TEAMS.map((team) => <button key={team} type="button" onClick={() => { setGiven(team); if (team === "Reporting team") onDone(); }}>{team}</button>)}</div>}
      {given && resource && <Say good={solved}>{solved ? "Its jobs feed the weekly report, so the cost belongs with reporting. The mapping now follows the replacement pool too."
        : given === "Ingestion team" ? "Ingestion uses pool A. Nothing in the evidence links them to pool B." : "Splitting it makes the gap disappear from the report, but every team would then see a cost that isn't theirs."}</Say>}
    </>
  );
};
