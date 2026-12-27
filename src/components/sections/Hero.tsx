import { ArrowRight, Download } from "lucide-react";
import { Link } from "react-router-dom";
import { portfolio } from "@/data/portfolio";
import { trackResumeDownload } from "@/lib/analytics";

export const Hero = () => {
  const p = portfolio.profile;
  const job = portfolio.experience[0];
  return (
    <section id="top" className="pf-hero pf-shell" aria-labelledby="hero-title">
      <div className="pf-identity">
        {p.photo
          ? <img src={p.photo} alt={`Portrait of ${p.name}`} width={72} height={72} />
          : <span className="pf-initials" aria-hidden="true">{p.initials}</span>}
        <p>{job.role} at {job.company}<br /><span>{p.location}</span></p>
      </div>
      <h1 id="hero-title">{p.name} <span>{p.role}</span></h1>
      <p className="pf-value">{p.valueStatement}</p>
      <div className="pf-actions">
        <a className="pf-button" href={p.resumeUrl} download onClick={() => trackResumeDownload("recruiter_hero")}><Download size={17} aria-hidden="true" /> Download resume</a>
        <Link className="pf-button is-quiet" to="/#contact">Contact me</Link>
        <Link className="pf-link" to="/#projects">See the work <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <ul className="pf-proof" aria-label="Proof">
        {portfolio.proof.map((item) => (
          <li key={item.label}><Link to={item.to}><strong>{item.value}</strong> <span>{item.label}</span></Link></li>
        ))}
      </ul>
    </section>
  );
};
