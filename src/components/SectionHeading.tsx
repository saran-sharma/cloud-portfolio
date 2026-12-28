import type { ReactNode } from "react";

/** The small label, title and optional line that open every section of the home page. */
export const SectionHeading = ({ label, title, children }: { label: string; title: string; children?: ReactNode }) => (
  <header className="pf-heading">
    <p className="pf-label">{label}</p>
    <h2>{title}</h2>
    {children && <p className="pf-section-intro">{children}</p>}
  </header>
);
