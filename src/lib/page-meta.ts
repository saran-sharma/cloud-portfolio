// Relative import: vite.config.ts also loads this file, and the "@" alias does not exist there.
import { portfolio } from "../data/portfolio";

export const SITE_URL = "https://saran-cloud-portfolio.vercel.app";

export type PageMeta = { path: string; title: string; description: string };

const home: PageMeta = {
  path: "/",
  title: "Saran S. | Data Platform Engineer",
  description: "Saran S., data platform engineer at Capgemini in Chennai. Case studies in Azure data engineering, reconciliation, backfills, platform operations and automation.",
};

const universe: PageMeta = {
  path: "/universe",
  title: "Games | Pipeline Defense and City Drive by Saran S.",
  description: "Two free browser games by Saran S. Stop bad data before it reaches the dashboard, or drive through a 3D city whose buildings hold short demos of real projects.",
};

const book: PageMeta = {
  path: "/book",
  title: "The pop-up book | Saran S.",
  description: "Nine data, cloud and AI case studies by Saran S. in one book. Three of them rise from the pages as model cities.",
};

/** Every public URL, in one place: the router uses it for titles and the build writes one HTML file for each. */
export const pages: PageMeta[] = [
  home,
  universe,
  book,
  ...portfolio.projects.map((project) => ({
    path: `/work/${project.slug}`,
    title: `${project.title} | Case study by Saran S.`,
    description: project.summary,
  })),
];

export const normalizePath = (pathname: string) => pathname.replace(/\/+$/, "") || "/";

export const findPage = (pathname: string) => pages.find((page) => page.path === normalizePath(pathname));
