import { useState } from "react";
import type { Project } from "@/data/portfolio";
import { ProjectVisual } from "@/components/ProjectVisual";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const CaseStudy = ({ project }: { project: Project }) => {
  const sections: { title: string; body: React.ReactNode }[] = [
    { title: "Why it exists", body: project.why ? <p>{project.why}</p> : null },
    { title: "What I worked on", body: <p>{project.role}</p> },
    {
      title: "Engineering challenges",
      body: project.challenges?.length ? <ul>{project.challenges.map((item) => <li key={item}>{item}</li>)}</ul> : null,
    },
    { title: "Outcomes", body: project.outcomes?.length ? <ul>{project.outcomes.map((item) => <li key={item}>{item}</li>)}</ul> : null },
    { title: "Tools", body: project.tools.length ? <ul className="plain-list">{project.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul> : null },
  ];
  return (
    <DialogContent className="case-study">
      <p className="eyebrow">{project.workType} <span aria-hidden="true">&middot;</span> {project.category}</p>
      <DialogTitle className="case-study-title">{project.title}</DialogTitle>
      <DialogDescription className="case-study-description">{project.what}</DialogDescription>
      <ProjectVisual project={project} />
      <div className="cs-sections">
        {sections.filter((section) => section.body).map((section) => (
          <section className="cs-section" key={section.title}><h3>{section.title}</h3><div>{section.body}</div></section>
        ))}
      </div>
      <p className="case-study-footnote">Internal names, identifiers and financial data are left out of this overview.</p>
    </DialogContent>
  );
};

/** Case study in a dialog, for the game, where leaving the scene would lose the player's place. */
export const OpenCaseStudy = ({ project, children }: { project: Project; children: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {children}
      {open && <CaseStudy project={project} />}
    </Dialog>
  );
};
