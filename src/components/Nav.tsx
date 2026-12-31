import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { portfolio } from "@/data/portfolio";

const links = [
  { id: "projects", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "certifications", label: "Credentials" },
];

export const Nav = () => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    setActive(null);
    if (pathname !== "/" || typeof IntersectionObserver !== "function") return;
    const sections = ["top", ...links.map((link) => link.id), "contact"].map((id) => document.getElementById(id)).filter((section): section is HTMLElement => section !== null);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(entry.target.id);
      }
    }, { rootMargin: "-15% 0px -65% 0px" });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (open) menuRef.current?.querySelector("a")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="pf-header">
      <nav className="pf-nav pf-shell" aria-label="Primary">
        <Link className="pf-wordmark" to="/#top" aria-label={`${portfolio.profile.name} home`} onClick={() => setOpen(false)}>{portfolio.profile.name} <span>{portfolio.profile.role}</span></Link>
        <ul ref={menuRef} id="navigation-links" className={`pf-nav-links ${open ? "is-open" : ""}`}>
          {links.map((link) => (
            <li key={link.id}>
              <Link to={`/#${link.id}`} aria-current={active === link.id ? "location" : undefined} onClick={() => setOpen(false)}>{link.label}</Link>
            </li>
          ))}
        </ul>
        <div className="pf-nav-actions">
          <Link to="/#contact" className="pf-button is-small" onClick={() => setOpen(false)}>Contact</Link>
          <button ref={menuButton} type="button" className="pf-menu-toggle" onClick={() => setOpen(!open)} aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="navigation-links">
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </nav>
    </header>
  );
};
