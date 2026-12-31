import type { CSSProperties } from "react";
import { SectionHeading } from "@/components/SectionHeading";
import { portfolio } from "@/data/portfolio";

const VISIBLE_THEMES = 6;
const FIRST_YEAR = 2018;
const thisYear = new Date().getFullYear();
const lastYear = Math.max(2027, thisYear);
const years = Array.from({ length: lastYear - FIRST_YEAR + 1 }, (_, index) => FIRST_YEAR + index);

/** Reads "2018 - 2022" or "April 2023 - now" as the grid columns of the timeline, one per year. */
const span = (when: string): CSSProperties => {
  const [start, end = thisYear] = (when.match(/\d{4}/g) ?? []).map(Number);
  return { gridColumn: `${start - FIRST_YEAR + 1} / ${end - FIRST_YEAR + 2}` };
};

const Themes = ({ themes }: { themes: (typeof portfolio.experience)[number]["themes"] }) => (
  <ul className="pf-themes">
    {themes.map((theme) => <li key={theme.title}><h4>{theme.title}</h4><p>{theme.text}</p></li>)}
  </ul>
);

export const Experience = () => (
  <section id="experience" className="pf-section pf-shell">
    <SectionHeading title="Experience and education" />
    <div className="pf-timeline" style={{ "--years": years.length } as CSSProperties}>
      <div className="pf-years" aria-hidden="true">{years.map((year) => <span key={year}>{year}</span>)}</div>
      <ol>
        {portfolio.about.journey.map((step) => (
          <li key={step.title} style={span(step.when)} className={step.when.endsWith("now") ? "is-now" : undefined}>
            <strong>{step.title}</strong>
            <span>{step.detail}</span>
            <span>{step.when.replace(" - ", " to ")}</span>
          </li>
        ))}
      </ol>
    </div>
    {portfolio.experience.map((job) => (
      <div className="pf-job" key={job.company}>
        <h3>{job.company}</h3>
        <p className="pf-muted">{job.role}. {job.since}.</p>
        <Themes themes={job.themes.slice(0, VISIBLE_THEMES)} />
        <details className="pf-more">
          <summary>{job.themes.length - VISIBLE_THEMES} more areas of responsibility</summary>
          <Themes themes={job.themes.slice(VISIBLE_THEMES)} />
        </details>
      </div>
    ))}
  </section>
);
