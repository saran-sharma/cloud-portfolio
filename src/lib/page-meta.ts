// Relative import: vite.config.ts also loads this file, and the "@" alias does not exist there.
import { portfolio } from "../data/portfolio";

export const SITE_URL = "https://saran-cloud-portfolio.vercel.app";

export type PageMeta = { path: string; title: string; description: string; /** Keep out of search results. */ noindex?: boolean };

const home: PageMeta = {
  path: "/",
  title: "Saran S. | Data Platform Engineer",
  description: "Saran S., data platform engineer at Capgemini in Chennai. Case studies in Azure data engineering, reconciliation, backfills, platform operations and automation.",
};

const universe: PageMeta = {
  path: "/universe",
  title: "Saran Universe | The game version of Saran S.'s portfolio",
  description: "An optional, playable version of the portfolio: a small city map with browser-only engineering missions.",
};

// A design preview that nothing links to yet. If it becomes the home page, delete this entry.
const book: PageMeta = {
  path: "/book",
  title: "Pop-up book preview | Saran S.",
  description: "A preview of Saran S.'s portfolio as a paper pop-up book.",
  noindex: true,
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
