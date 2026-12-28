import { Link } from "react-router-dom";
import { portfolio } from "@/data/portfolio";

export const Footer = () => (
  <footer className="pf-footer pf-shell">
    <p className="pf-footer-line">{portfolio.profile.role} at {portfolio.experience[0].company}</p>
    <div>
      <p>&copy; {new Date().getFullYear()} {portfolio.profile.name}, {portfolio.profile.location}</p>
      <Link to="/universe">Explore Saran Universe, the game version</Link>
    </div>
  </footer>
);
