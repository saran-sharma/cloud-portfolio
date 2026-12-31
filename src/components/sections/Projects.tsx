import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import accessScene from "@/assets/book/access.webp";
import metricsScene from "@/assets/book/metrics.webp";
import portScene from "@/assets/book/port.webp";
import azureDrawing from "@/assets/drawings/azure-data-platform.webp";
import copilotDrawing from "@/assets/drawings/copilot-mcp-integration.webp";
import gymflowDrawing from "@/assets/drawings/gymflow-ai.webp";
import incidentDrawing from "@/assets/drawings/incident-intelligence.webp";
import costDrawing from "@/assets/drawings/operational-health-cost.webp";
import storageDrawing from "@/assets/drawings/storage-modernization.webp";
import { ProjectVisual } from "@/components/ProjectVisual";
import { SectionHeading } from "@/components/SectionHeading";
import { portfolio } from "@/data/portfolio";

/** Scenes from the pop-up book. The first project shows its diagram instead, except on phones, where that gets too tall. */
const SCENES: Record<string, string> = { "metrics-platform": metricsScene, "dataset-onboarding": portScene, "pim-access-review": accessScene };
const DRAWINGS: Record<string, string> = {
  "operational-health-cost": costDrawing,
  "incident-intelligence": incidentDrawing,
  "storage-modernization": storageDrawing,
  "azure-data-platform": azureDrawing,
  "copilot-mcp-integration": copilotDrawing,
  "gymflow-ai": gymflowDrawing,
};
const lead = portfolio.projects.filter((project) => project.tier === "lead");
const other = portfolio.projects.filter((project) => project.tier === "other");

export const Projects = () => (
  <section id="projects" className="pf-section pf-shell">
    <SectionHeading title="Case studies">Nine pieces of work I can explain end to end. Client and internal details are anonymized.</SectionHeading>
    <div className="pf-leads">
      {lead.map((project, index) => (
        <article key={project.id} className="pf-lead">
          <div className="pf-lead-text">
            <h3><Link to={`/work/${project.slug}`}>{project.title}</Link></h3>
            <p>{project.summary}</p>
            {project.highlight && <p className="pf-result">{project.highlight}</p>}
            <Link className="pf-link" to={`/work/${project.slug}`} aria-label={`Read the case study: ${project.title}`}>Read the case study <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          {index === 0 && <div className="pf-lead-visual"><ProjectVisual project={project} /></div>}
          <img className="pf-lead-scene" src={SCENES[project.slug]} alt="" width={1200} height={750} loading="lazy" decoding="async" />
        </article>
      ))}
    </div>
    <h3 className="pf-subhead">More work</h3>
    <ul className="pf-index">
      {other.map((project) => (
        <li key={project.id}>
          <Link to={`/work/${project.slug}`}>
            <img src={DRAWINGS[project.slug]} alt="" width={900} height={500} loading="lazy" decoding="async" />
            <span className="pf-index-title"><strong>{project.title}</strong> <span>{project.workType}</span></span>
            <span className="pf-index-text">{project.summary}</span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
);
