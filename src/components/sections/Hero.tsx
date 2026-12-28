import { ArrowRight, Download } from "lucide-react";
import { Link } from "react-router-dom";
import { PlatformDiagram } from "@/components/PlatformDiagram";
import { portfolio } from "@/data/portfolio";
import { moreTools } from "@/data/tools";
import { trackResumeDownload } from "@/lib/analytics";

export const Hero = () => {
  const p = portfolio.profile;
  const job = portfolio.experience[0];
  return (
    <section id="top" className="pf-hero" aria-labelledby="hero-title">
      <div className="pf-hero-main pf-shell">
        <div className="pf-hero-text">
          <h1 id="hero-title">{p.name} <span>{p.role}</span></h1>
          <p className="pf-value">{p.valueStatement}</p>
          <p className="pf-hero-job">{job.role} at {job.company}, {p.location}</p>
          <div className="pf-actions">
            <a className="pf-button" href={p.resumeUrl} download onClick={() => trackResumeDownload("recruiter_hero")}><Download size={17} aria-hidden="true" /> Download resume</a>
            <Link className="pf-button is-quiet" to="/#contact">Contact me</Link>
            <Link className="pf-link" to="/#projects">See the work <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
        <PlatformDiagram />
      </div>
      <ul className="pf-logos pf-shell" aria-label="More tools I work with">
        {moreTools.map(({ name, logo }) => <li key={name}><img src={logo} alt="" width={20} height={20} /> {name}</li>)}
      </ul>
      <ul className="pf-proof pf-shell" aria-label="Proof">
        {portfolio.proof.map((item) => (
          <li key={item.label}><Link to={item.to}><strong>{item.value}</strong> <span>{item.label}</span></Link></li>
        ))}
      </ul>
    </section>
  );
};
