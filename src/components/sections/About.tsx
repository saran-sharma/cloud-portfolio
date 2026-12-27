import { Link } from "react-router-dom";
import { portfolio } from "@/data/portfolio";

export const About = () => (
  <section id="about" className="pf-section pf-shell">
    <h2>About</h2>
    <div className="pf-about">
      <div className="pf-prose">
        {portfolio.about.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <p className="pf-muted">For something less formal, there is also <Link to="/universe">a game version of this portfolio</Link>.</p>
      </div>
      <div>
        <h3 className="pf-subhead">How I work</h3>
        <dl className="pf-principles">
          {portfolio.about.principles.map((principle) => <div key={principle.title}><dt>{principle.title}</dt><dd>{principle.text}</dd></div>)}
        </dl>
      </div>
    </div>
  </section>
);
