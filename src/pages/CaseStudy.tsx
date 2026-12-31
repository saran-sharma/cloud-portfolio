import { Suspense, lazy } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ProjectVisual } from "@/components/ProjectVisual";
import { SiteLayout } from "@/components/SiteLayout";
import { portfolio } from "@/data/portfolio";
import { DEMOS } from "@/demos/demos";
import NotFound from "@/pages/NotFound";

const Demo = lazy(() => import("@/demos/Demo"));

const List = ({ items }: { items: string[] }) => <ul className="pf-list">{items.map((item) => <li key={item}>{item}</li>)}</ul>;

const CaseStudy = () => {
  const { slug } = useParams();
  const index = portfolio.projects.findIndex((item) => item.slug === slug);
  if (index < 0) return <NotFound />;
  const project = portfolio.projects[index];
  const next = portfolio.projects[(index + 1) % portfolio.projects.length];

  const sections: { title: string; body: React.ReactNode }[] = [
    { title: "Problem", body: project.why && <p>{project.why}</p> },
    { title: "My role", body: <p>{project.role}</p> },
    { title: "Architecture", body: project.visual && <ProjectVisual project={project} /> },
    { title: "Challenges", body: project.challenges?.length ? <List items={project.challenges} /> : null },
    { title: "Outcomes", body: project.outcomes?.length ? <List items={project.outcomes} /> : <p>I don't have a measured outcome to publish for this one, so this page describes the work and its scope only.</p> },
    { title: "Tools", body: <p>{project.tools.join(", ")}</p> },
  ];

  return (
    <SiteLayout>
      <article className="pf-shell pf-case">
        <Link className="pf-link pf-back" to="/#projects"><ArrowLeft size={16} aria-hidden="true" /> All work</Link>
        <header className="pf-case-head">
          <h1>{project.title}</h1>
          <p className="pf-lede">{project.what}</p>
          <dl className="pf-case-facts">
            <div><dt>Type of work</dt><dd>{project.workType}</dd></div>
            <div><dt>My part</dt><dd>{project.myPart}</dd></div>
            {project.highlight && <div><dt>Result</dt><dd>{project.highlight}</dd></div>}
          </dl>
        </header>
        {DEMOS[project.slug] && <section className="pf-case-demo" aria-label="Demo"><Suspense fallback={<p role="status">Loading the demo</p>}><Demo key={project.slug} slug={project.slug} /></Suspense></section>}
        {sections.filter((section) => section.body).map((section) => (
          <section className="pf-case-section" key={section.title}><h2>{section.title}</h2><div>{section.body}</div></section>
        ))}
        <p className="pf-note">Internal names, identifiers and financial data are left out of this case study.</p>
        <nav className="pf-case-next" aria-label="Continue reading">
          <Link to={`/work/${next.slug}`}><span>Next case study</span><strong>{next.title} <ArrowRight size={20} aria-hidden="true" /></strong></Link>
          <Link className="pf-button" to="/#contact">Contact me</Link>
        </nav>
      </article>
    </SiteLayout>
  );
};

export default CaseStudy;
