import { Suspense, lazy, type ReactNode } from "react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/sections/Footer";
import "@/styles/site.css";

const SaranAI = lazy(() => import("@/components/SaranAI").then((module) => ({ default: module.SaranAI })));

/** Header, main landmark and footer shared by the professional page and the case studies. */
export const SiteLayout = ({ children }: { children: ReactNode }) => (
  <div className="pf-page">
    <a href="#main-content" className="skip-link">Skip to content</a>
    <Nav />
    <main id="main-content" tabIndex={-1}>{children}</main>
    <Footer />
    <Suspense fallback={null}><SaranAI /></Suspense>
  </div>
);
