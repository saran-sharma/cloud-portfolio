import { ArrowUpRight } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { portfolio } from "@/data/portfolio";

export const Certifications = () => (
  <section id="certifications" className="pf-section pf-shell">
    <SectionHeading title="Certifications and education" />
    <div className="pf-credentials">
      <ul>
        {portfolio.certifications.map((cert) => (
          <li key={cert.name}>
            <p><strong>{cert.name}</strong> <span className="pf-muted">{cert.issuer}{cert.date ? `, ${cert.date}` : ""}</span></p>
            {cert.url && <a className="pf-link" href={cert.url} target="_blank" rel="noreferrer" aria-label={`Verify ${cert.name}`}>Verify <ArrowUpRight size={14} aria-hidden="true" /></a>}
          </li>
        ))}
      </ul>
      <ul>
        {portfolio.education.map((item) => (
          <li key={item.degree}>
            <p><strong>{item.degree}</strong> <span>{item.school}</span> <span className="pf-muted">{item.period}{"status" in item && item.status ? ` (${item.status})` : ""}</span></p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
