import { useRef, useState, type KeyboardEvent } from "react";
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

/** Phones show the project's scene from the book: its diagram gets too tall there and stays on the case study page. */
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

export const Projects = () => {
  const [open, setOpen] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (event: KeyboardEvent) => {
    const last = lead.length - 1;
    const next = { ArrowRight: open === last ? 0 : open + 1, ArrowLeft: open === 0 ? last : open - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setOpen(next);
    tabs.current[next]?.focus();
  };
  return (
    <section id="projects" className="pf-section pf-shell">
      <SectionHeading label="Work" title="Work I can explain end to end">Nine case studies. Client and internal details are anonymized.</SectionHeading>
      <div className="pf-tabs" role="tablist" aria-label="Main case studies">
        {lead.map((project, index) => (
          <button
            key={project.id} type="button" role="tab" id={`tab-${project.slug}`} aria-controls={`panel-${project.slug}`}
            aria-selected={index === open} tabIndex={index === open ? 0 : -1}
            ref={(element) => { tabs.current[index] = element; }} onClick={() => setOpen(index)} onKeyDown={onKeyDown}
          >{project.tab ?? project.title}</button>
        ))}
      </div>
      {lead.map((project, index) => (
        <article key={project.id} className="pf-lead" role="tabpanel" id={`panel-${project.slug}`} aria-labelledby={`tab-${project.slug}`} hidden={index !== open}>
          <div className="pf-lead-text">
            <h3><Link to={`/work/${project.slug}`}>{project.title}</Link></h3>
            <p>{project.summary}</p>
            {project.highlight && <p className="pf-result">{project.highlight}</p>}
            <Link className="pf-link" to={`/work/${project.slug}`} aria-label={`Read the case study: ${project.title}`}>Read the case study <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="pf-lead-visual"><ProjectVisual project={project} /></div>
          <img className="pf-lead-scene" src={SCENES[project.slug]} alt="" width={1200} height={750} loading="lazy" decoding="async" />
        </article>
      ))}
      <h3 className="pf-subhead">More work</h3>
      <ul className="pf-cards">
        {other.map((project) => (
          <li key={project.id}>
            <Link to={`/work/${project.slug}`}>
              <img src={DRAWINGS[project.slug]} alt="" width={900} height={500} loading="lazy" decoding="async" />
              <strong>{project.title}</strong>
              <em>{project.workType}</em>
              <span>{project.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
