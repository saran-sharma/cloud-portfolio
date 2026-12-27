import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { ProjectVisual } from "@/components/ProjectVisual";
import { portfolio } from "@/data/portfolio";

export const Projects = () => {
  const lead = portfolio.projects.filter((project) => project.tier === "lead");
  const other = portfolio.projects.filter((project) => project.tier === "other");
  return (
    <section id="projects" className="pf-section pf-shell">
      <h2>Work I can explain end to end</h2>
      <p className="pf-section-intro">Three case studies in detail, then the rest. Client and internal details are anonymized.</p>
      <div className="pf-leads">
        {lead.map((project) => (
          <article className="pf-lead" key={project.id}>
            <div>
              <h3><Link to={`/work/${project.slug}`}>{project.title}</Link></h3>
              <p>{project.summary}</p>
              {project.highlight && <p className="pf-result">{project.highlight}</p>}
              <Link className="pf-link" to={`/work/${project.slug}`} aria-label={`Read the case study: ${project.title}`}>Read the case study <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
            <div className="pf-lead-visual"><ProjectVisual project={project} /></div>
          </article>
        ))}
      </div>
      <h3 className="pf-subhead">More work</h3>
      <ul className="pf-rows">
        {other.map((project) => (
          <li key={project.id}>
            <Link to={`/work/${project.slug}`}>
              <strong>{project.title}</strong>
              <span>{project.summary}</span>
              <em>{project.workType}</em>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
