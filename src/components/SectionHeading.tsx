import type { ReactNode } from "react";

/** The title and optional line that open every section of the home page. */
export const SectionHeading = ({ title, children }: { title: string; children?: ReactNode }) => (
  <header className="pf-heading">
    <h2>{title}</h2>
    {children && <p className="pf-section-intro">{children}</p>}
  </header>
);
