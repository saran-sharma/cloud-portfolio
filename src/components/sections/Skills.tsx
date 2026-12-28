import { SectionHeading } from "@/components/SectionHeading";
import { portfolio } from "@/data/portfolio";

export const Skills = () => (
  <section id="skills" className="pf-section pf-shell">
    <SectionHeading label="Skills" title="Tools I work with" />
    <dl className="pf-skills">
      {portfolio.skills.map((group) => (
        <div key={group.category}><dt>{group.category}</dt><dd>{group.items.join(", ")}</dd></div>
      ))}
    </dl>
  </section>
);
