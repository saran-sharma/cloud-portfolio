import { portfolio, type Portfolio } from "@/data/portfolio";

const VISIBLE_THEMES = 4;

const Themes = ({ themes }: { themes: Portfolio["experience"][number]["themes"] }) => (
  <ul className="pf-themes">
    {themes.map((theme) => <li key={theme.title}><h4>{theme.title}</h4><p>{theme.text}</p></li>)}
  </ul>
);

export const Experience = () => (
  <section id="experience" className="pf-section pf-shell">
    <h2>Experience</h2>
    {portfolio.experience.map((job) => (
      <div className="pf-job" key={job.company}>
        <div className="pf-job-head">
          <h3>{job.company}</h3>
          <p>{job.role}</p>
          <p className="pf-muted">{job.since}<br />{job.location}</p>
        </div>
        <div>
          <p className="pf-job-intro">{job.intro}</p>
          <Themes themes={job.themes.slice(0, VISIBLE_THEMES)} />
          <details className="pf-more">
            <summary>{job.themes.length - VISIBLE_THEMES} more areas of responsibility</summary>
            <Themes themes={job.themes.slice(VISIBLE_THEMES)} />
          </details>
        </div>
      </div>
    ))}
  </section>
);
