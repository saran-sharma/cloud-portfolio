import type { ReactNode } from "react";

export type DemoProps = { onDone: () => void };

/** The result of the visitor's last action, also read out by screen readers. */
export const Say = ({ good, children }: { good?: boolean; children: ReactNode }) => (
  <div className={`dm-say ${good === undefined ? "" : good ? "is-good" : "is-bad"}`} role="status">{children}</div>
);
