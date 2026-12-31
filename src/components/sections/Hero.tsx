import { ArrowRight, Download } from "lucide-react";
import { Link } from "react-router-dom";
import { Pipeline } from "@/components/Pipeline";
import { newYear } from "@/components/pipeline-scene";
import { portfolio } from "@/data/portfolio";
import { trackResumeDownload } from "@/lib/analytics";

export const Hero = () => {
  const p = portfolio.profile;
  const job = portfolio.experience[0];
  const year = newYear(new Date());
  return (
    <section id="top" className="pf-hero" aria-labelledby="hero-title">
      <div className="pf-hero-main pf-shell">
        <h1 id="hero-title">{p.name} <span>{p.role}</span></h1>
        <div>
          <p className="pf-value">{p.valueStatement}</p>
          <p className="pf-muted">{job.role} at {job.company}, {p.location}</p>
          <div className="pf-actions">
            <a className="pf-button" href={p.resumeUrl} download onClick={() => trackResumeDownload("recruiter_hero")}><Download size={17} aria-hidden="true" /> Download resume</a>
            <Link className="pf-button is-quiet" to="/#contact">Contact me</Link>
          </div>
        </div>
      </div>
      <Pipeline />
      <p className="pf-hero-note pf-shell">
        <span className="pf-muted">{year && <strong>Happy New Year {year}! </strong>}The rows are an illustration. The figures are from my metrics platform work.</span>
        <Link className="pf-link" to="/#projects">See the work <ArrowRight size={16} aria-hidden="true" /></Link>
      </p>
    </section>
  );
};
