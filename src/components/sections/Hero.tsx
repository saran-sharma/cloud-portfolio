import { ArrowRight, Download } from "lucide-react";
import { Link } from "react-router-dom";
import arch from "@/assets/miniatures/arch.webp";
import brick from "@/assets/miniatures/brick.webp";
import crane from "@/assets/miniatures/crane.webp";
import hall from "@/assets/miniatures/hall.webp";
import ship from "@/assets/miniatures/ship.webp";
import silos from "@/assets/miniatures/silos.webp";
import tower from "@/assets/miniatures/tower.webp";
import vault from "@/assets/miniatures/vault.webp";
import { portfolio } from "@/data/portfolio";
import { trackResumeDownload } from "@/lib/analytics";

/** Buildings from the pop-up book, standing around the title. Decoration only. */
const MINIATURES = { arch, tower, silos, ship, brick, vault, crane, hall };

export const Hero = () => {
  const p = portfolio.profile;
  const job = portfolio.experience[0];
  return (
    <section id="top" className="pf-hero" aria-labelledby="hero-title">
      <div className="pf-miniatures" aria-hidden="true">
        {Object.entries(MINIATURES).map(([name, picture]) => <img key={name} className={`is-${name}`} src={picture} alt="" decoding="async" />)}
      </div>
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
      <ul className="pf-proof pf-shell" aria-label="Proof">
        {portfolio.proof.map((item) => (
          <li key={item.label}><Link to={item.to}><strong>{item.value}</strong> <span>{item.label}</span></Link></li>
        ))}
      </ul>
    </section>
  );
};
