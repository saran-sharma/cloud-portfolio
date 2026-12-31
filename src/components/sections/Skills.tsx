import { Link } from "react-router-dom";
import { SectionHeading } from "@/components/SectionHeading";
import { portfolio } from "@/data/portfolio";

/** Each group links to one related case study. The project need not have used every tool in the group. */
export const Skills = () => (
  <section id="skills" className="pf-section pf-shell">
    <SectionHeading title="Skills, with related work" />
    <ul className="pf-rows pf-skills">
      {portfolio.skills.map((group) => {
        const project = portfolio.projects.find((item) => item.id === group.projectId);
        return (
          <li key={group.category}>
            <h3>{group.category}</h3>
            <p>{group.items.join(", ")}</p>
            {project && <Link className="pf-link" to={`/work/${project.slug}`}>{project.title}</Link>}
          </li>
        );
      })}
    </ul>
  </section>
);
