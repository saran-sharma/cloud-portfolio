import { ArrowUpRight } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { portfolio } from "@/data/portfolio";

export const Certifications = () => (
  <section id="certifications" className="pf-section pf-shell">
    <SectionHeading label="Credentials" title="Certifications and education" />
    <ul className="pf-certs">
      {portfolio.certifications.map((cert) => (
        <li key={cert.name}>
          <span className="pf-muted">{cert.issuer}{cert.date ? `, ${cert.date}` : ""}</span>
          <strong>{cert.name}</strong>
          {cert.url && <a href={cert.url} target="_blank" rel="noreferrer" aria-label={`Verify ${cert.name}`}>Verify <ArrowUpRight size={14} aria-hidden="true" /></a>}
        </li>
      ))}
      <li className="pf-education">
        {portfolio.education.map((item) => (
          <p key={item.degree}><span className="pf-muted">{item.period}{"status" in item && item.status ? ` (${item.status})` : ""}</span> <strong>{item.degree}</strong> <span>{item.school}</span></p>
        ))}
      </li>
    </ul>
  </section>
);
