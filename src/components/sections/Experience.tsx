import { SectionHeading } from "@/components/SectionHeading";
import { portfolio, type Portfolio } from "@/data/portfolio";

const VISIBLE_THEMES = 4;

const Themes = ({ themes }: { themes: Portfolio["experience"][number]["themes"] }) => (
  <ul className="pf-themes">
    {themes.map((theme) => <li key={theme.title}><h4>{theme.title}</h4><p>{theme.text}</p></li>)}
  </ul>
);

export const Experience = () => (
  <section id="experience" className="pf-section pf-band">
    <div className="pf-shell">
      <SectionHeading label="Experience" title="Where I work">{portfolio.experience[0].intro}</SectionHeading>
      {portfolio.experience.map((job) => (
        <div className="pf-job" key={job.company}>
          <div className="pf-job-head">
            <div>
              <h3>{job.company}</h3>
              <p>{job.since}<br />{job.location}</p>
            </div>
            <p>{job.role}</p>
            <ul className="pf-chips" aria-label={`Main tools at ${job.company}`}>{job.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
          </div>
          <Themes themes={job.themes.slice(0, VISIBLE_THEMES)} />
          <details className="pf-more">
            <summary>{job.themes.length - VISIBLE_THEMES} more areas of responsibility</summary>
            <Themes themes={job.themes.slice(VISIBLE_THEMES)} />
          </details>
        </div>
      ))}
    </div>
  </section>
);
