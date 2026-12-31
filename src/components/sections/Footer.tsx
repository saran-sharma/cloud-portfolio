import { Link } from "react-router-dom";
import { portfolio } from "@/data/portfolio";

export const Footer = () => (
  <footer className="pf-footer pf-shell">
    <p>&copy; {new Date().getFullYear()} {portfolio.profile.name}, {portfolio.profile.location}</p>
    <Link to="/universe">Play Pipeline Defense, a game about my work</Link>
  </footer>
);
