import { Link } from "react-router-dom";
import { SectionHeading } from "@/components/SectionHeading";
import { portfolio } from "@/data/portfolio";

export const About = () => {
  const p = portfolio.profile;
  return (
    <section id="about" className="pf-section pf-shell">
      <div className="pf-about">
        <div className="pf-portrait">
          {p.photo
            ? <img src={p.photo} alt={`Portrait of ${p.name}`} width={560} height={700} loading="lazy" />
            : <span className="pf-initials" aria-hidden="true">{p.initials}</span>}
        </div>
        <div>
          <SectionHeading title="From cloud platforms to the data on them" />
          <div className="pf-prose">
            {portfolio.about.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            <p>For something less formal, there is also <Link to="/universe">a game version of this portfolio</Link>.</p>
          </div>
        </div>
      </div>
      <h3 className="sr-only">How I work</h3>
      <dl className="pf-principles">
        {portfolio.about.principles.map((principle) => <div key={principle.title}><dt>{principle.title}</dt><dd>{principle.text}</dd></div>)}
      </dl>
    </section>
  );
};
