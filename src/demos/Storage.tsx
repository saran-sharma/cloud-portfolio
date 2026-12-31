import { useState } from "react";
import { Say, type DemoProps } from "./ui";

const PLACES = [
  { name: "Data Factory", users: ["Daily copy pipeline"] },
  { name: "Synapse", users: ["Finance views", "Month-end notebook"] },
  { name: "Databricks", users: ["Feature job"] },
  { name: "Access logs", users: ["A script on an old server"] },
];
const USERS = PLACES.flatMap(({ users }) => users);

export const Storage = ({ onDone }: DemoProps) => {
  const [looked, setLooked] = useState<string[]>([]); const [switched, setSwitched] = useState<string[]>([]); const [broken, setBroken] = useState<string[] | null>(null);
  const found = PLACES.filter(({ name }) => looked.includes(name)).flatMap(({ users }) => users); const moved = broken?.length === 0;
  const change = () => setBroken(null);
  return (
    <>
      <div className="dm-actions" role="group" aria-label="Look for users of the account">
        {PLACES.map(({ name }) => <button key={name} type="button" disabled={looked.includes(name) || moved} onClick={() => { change(); setLooked([...looked, name]); }}>{looked.includes(name) ? "Searched" : "Search"} {name}</button>)}
      </div>
      <div className="dm-links">
        <div className={`dm-node ${moved ? "is-off" : ""}`}><b>Old account</b><span>{moved ? "Empty, safe to retire" : `${found.length - switched.length} known ${found.length - switched.length === 1 ? "user" : "users"}`}</span></div>
        <ul>
          {found.length === 0 && <li className="dm-muted">No users found yet</li>}
          {found.map((user) => {
            const over = switched.includes(user);
            return <li key={user} className={broken?.includes(user) ? "is-bad" : over ? "is-over" : ""}><button type="button" disabled={over || moved} onClick={() => { change(); setSwitched([...switched, user]); }}><b>{user}</b><span>{over ? "uses the new account" : "switch to the new account"}</span></button></li>;
          })}
        </ul>
        <div className="dm-node"><b>New account</b><span>{switched.length} {switched.length === 1 ? "user" : "users"}</span></div>
      </div>
      <div className="dm-actions"><button type="button" className="is-main" disabled={moved} onClick={() => { const left = USERS.filter((user) => !switched.includes(user)); setBroken(left); if (!left.length) onDone(); }}>Move the account</button></div>
      {broken && <Say good={moved}>{moved ? "Moved. All five users were already on the new account, so nobody noticed." : `The move was undone. ${broken.length} ${broken.length === 1 ? "thing" : "things"} stopped working: ${broken.map((user) => (found.includes(user) ? user : "something you hadn't found")).filter((text, i, list) => list.indexOf(text) === i).join(", ")}.`}</Say>}
    </>
  );
};
