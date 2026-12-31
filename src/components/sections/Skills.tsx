import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { SectionHeading } from "@/components/SectionHeading";
import { ToolBlocks } from "@/components/ToolBlocks";
import { portfolio } from "@/data/portfolio";

/** One group is open at a time. Each links to a related case study, which need not have used every tool in the group. */
export const Skills = () => (
  <section id="skills" className="pf-section pf-shell pf-toolkit">
    <ToolBlocks />
    <div>
      <SectionHeading title="Tools and skills" />
      <div className="pf-skills">
        {portfolio.skills.map((group, index) => {
          const project = portfolio.projects.find((item) => item.id === group.projectId);
          return (
            <details key={group.category} name="skills" open={index === 0}>
              <summary>{group.category}</summary>
              <ul className="pf-chips">{group.items.map((item) => <li key={item}>{item}</li>)}</ul>
              {project && <Link className="pf-link" to={`/work/${project.slug}`} aria-label={`Related work: ${project.title}`}>{project.title} <ArrowRight size={16} aria-hidden="true" /></Link>}
            </details>
          );
        })}
      </div>
    </div>
  </section>
);
