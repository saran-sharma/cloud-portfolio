import { ArrowUpRight } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { portfolio } from "@/data/portfolio";

export const Certifications = () => (
  <section id="certifications" className="pf-section pf-shell">
    <SectionHeading title="Certifications" />
    <ul className="pf-credentials">
      {portfolio.certifications.map((cert) => (
        <li key={cert.name}>
          <strong>{cert.name}</strong>
          <span className="pf-muted">{cert.issuer}{cert.date ? `, ${cert.date}` : ""}</span>
          {cert.url && <a className="pf-link" href={cert.url} target="_blank" rel="noreferrer" aria-label={`Verify ${cert.name}`}>Verify <ArrowUpRight size={14} aria-hidden="true" /></a>}
        </li>
      ))}
    </ul>
  </section>
);
