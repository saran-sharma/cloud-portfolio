import type { ReactNode } from "react";

export type DemoProps = { onDone: () => void };

/** The result of the visitor's last action, also read out by screen readers. */
export const Say = ({ good, children }: { good?: boolean; children: ReactNode }) => (
  <div className={`dm-say ${good === undefined ? "" : good ? "is-good" : "is-bad"}`} role="status">{children}</div>
);

/** A labelled group of choices where one can be on. */
export const Pick = <T extends string>({ label, options, value, onPick }: { label: string; options: readonly (readonly [T, string])[]; value: T | null; onPick: (value: T) => void }) => (
  <div className="dm-pick" role="group" aria-label={label}>
    <p>{label}</p>
    <div>{options.map(([id, text]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onPick(id)}>{text}</button>)}</div>
  </div>
);
