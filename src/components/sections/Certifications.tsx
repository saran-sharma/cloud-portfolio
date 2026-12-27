import { ArrowUpRight } from "lucide-react";
import { portfolio } from "@/data/portfolio";

export const Certifications = () => (
  <section id="certifications" className="pf-section pf-shell">
    <h2>Credentials</h2>
    <div className="pf-credentials">
      <div>
        <h3 className="pf-subhead">Certifications</h3>
        <ul className="pf-certs">
          {portfolio.certifications.map((cert) => (
            <li key={cert.name}>
              <span>{cert.name}</span>
              <span className="pf-muted">
                {cert.issuer}{cert.date ? `, ${cert.date}` : ""}
                {cert.url && <a href={cert.url} target="_blank" rel="noreferrer" aria-label={`Verify ${cert.name}`}>Verify <ArrowUpRight size={14} aria-hidden="true" /></a>}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="pf-subhead">Education</h3>
        <ul className="pf-certs">
          {portfolio.education.map((item) => (
            <li key={item.degree}><span>{item.degree}</span><span className="pf-muted">{item.school}, {item.period}{"status" in item && item.status ? ` (${item.status})` : ""}</span></li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);
