import { Download, Github, Linkedin, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { SectionHeading } from "@/components/SectionHeading";
import { portfolio } from "@/data/portfolio";
import { trackResumeDownload } from "@/lib/analytics";

export const About = () => {
  const p = portfolio.profile;
  const [first, ...rest] = portfolio.about.paragraphs;
  return (
    <section id="about" className="pf-section pf-shell">
      <div className="pf-about">
        <div>
          <SectionHeading label="About" title="A little about me" />
          <div className="pf-prose">
            <p>{first}</p>
            <details className="pf-more">
              <summary>More about me</summary>
              {rest.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <p>For something less formal, there is also <Link to="/universe">a game version of this portfolio</Link>.</p>
            </details>
          </div>
        </div>
        <div className="pf-portrait">
          {p.photo
            ? <img src={p.photo} alt={`Portrait of ${p.name}`} width={560} height={700} loading="lazy" />
            : <span className="pf-initials" aria-hidden="true">{p.initials}</span>}
          <p><strong>{p.name}</strong> <span>{p.location}</span></p>
        </div>
        <div>
          <SectionHeading label="Find me" title="Say hello" />
          <ul className="pf-pills">
            <li><a href={`mailto:${p.email}`}><Mail size={17} aria-hidden="true" /> {p.email}</a></li>
            <li><a href={p.linkedin} target="_blank" rel="noreferrer"><Linkedin size={17} aria-hidden="true" /> LinkedIn</a></li>
            <li><a href={p.github} target="_blank" rel="noreferrer"><Github size={17} aria-hidden="true" /> GitHub</a></li>
            <li><a href={p.resumeUrl} download onClick={() => trackResumeDownload("about")}><Download size={17} aria-hidden="true" /> Resume</a></li>
          </ul>
        </div>
      </div>
      <h3 className="sr-only">How I work</h3>
      <dl className="pf-principles">
        {portfolio.about.principles.map((principle) => <div key={principle.title}><dt>{principle.title}</dt><dd>{principle.text}</dd></div>)}
      </dl>
    </section>
  );
};
