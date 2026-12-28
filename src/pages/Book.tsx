import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowRight, Download } from "lucide-react";
import { Link } from "react-router-dom";
import { LEADS } from "@/book/timeline";
import { portfolio } from "@/data/portfolio";
import { trackResumeDownload } from "@/lib/analytics";
import accessStill from "@/assets/book/access.webp";
import cableStill from "@/assets/book/cable.webp";
import coverStill from "@/assets/book/cover.webp";
import gymStill from "@/assets/book/gym.webp";
import healthStill from "@/assets/book/health.webp";
import incidentStill from "@/assets/book/incident.webp";
import lakeStill from "@/assets/book/lake.webp";
import metricsStill from "@/assets/book/metrics.webp";
import portStill from "@/assets/book/port.webp";
import storageStill from "@/assets/book/storage.webp";
import titleStill from "@/assets/book/title.webp";
import "@/styles/book.css";

const BookStage = lazy(() => import("@/book/BookStage"));

/** The italic of the serif the site already uses, for the pages of the book. */
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@1,6..72,400&display=swap";

const hasWebGL = () => {
  try { return Boolean(document.createElement("canvas").getContext("webgl2")); } catch { return false; }
};

/** If the 3D code cannot be downloaded, the page falls back to pictures instead of an empty screen. */
class StageBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const project = (slug: string) => portfolio.projects.find((item) => item.slug === slug)!;
/** In the order of SCENES in src/book/timeline.ts. */
const chapters = [
  { project: project("metrics-platform"), picture: metricsStill },
  { project: project("dataset-onboarding"), picture: portStill },
  { project: project("pim-access-review"), picture: accessStill },
  { project: project("operational-health-cost"), picture: healthStill },
  { project: project("incident-intelligence"), picture: incidentStill },
  { project: project("storage-modernization"), picture: storageStill },
  { project: project("azure-data-platform"), picture: lakeStill },
  { project: project("copilot-mcp-integration"), picture: cableStill },
  { project: project("gymflow-ai"), picture: gymStill },
];

const Book = () => {
  const track = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(hasWebGL);
  const [ready, setReady] = useState(false);
  const markReady = useCallback(() => setReady(true), []);
  const fail = useCallback(() => setLive(false), []);
  const p = portfolio.profile;

  useEffect(() => {
    if (document.querySelector(`link[href="${FONT_CSS}"]`)) return;
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONT_CSS });
    document.head.append(link);
  }, []);

  const still = (src: string) => (live ? null : <img className="bk-still" src={src} alt="" width={1200} height={750} />);

  return (
    <div className="bk">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <main id="main-content" tabIndex={-1}>
        <div className={live ? "bk-track is-live" : "bk-track"} ref={track}>
          {live && <StageBoundary onFail={fail}><Suspense fallback={null}><BookStage track={track} onFail={fail} onReady={markReady} /></Suspense></StageBoundary>}
          <header className="bk-bar">
            {live && <p className="bk-loading" role="status">{ready ? "" : "Loading the buildings..."}</p>}
            <nav aria-label="Main">
              <Link to="/">Home</Link>
              <a href="#all-work">All work</a>
              <a href={p.resumeUrl} download onClick={() => trackResumeDownload("book_header")}>Resume</a>
              <Link to="/#contact">Contact</Link>
            </nav>
          </header>

          <section className="bk-cover" aria-labelledby="book-title">
            <h1 id="book-title">{p.name}</h1>
            {still(coverStill)}
            <div className="bk-intro">
              <p>{p.role} at {portfolio.experience[0].company}. {p.valueStatement}</p>
              <div className="bk-actions">
                <a className="bk-button" href={p.resumeUrl} download onClick={() => trackResumeDownload("book_hero")}><Download size={18} aria-hidden="true" /> Download resume</a>
                <a className="bk-text-link" href="#open">Open the book <ArrowDown size={18} aria-hidden="true" /></a>
              </div>
            </div>
          </section>

          <section id="open" className="bk-title" aria-labelledby="name-title">
            {still(titleStill)}
            <div className="bk-frame"><div className="bk-note">
              <h2 id="name-title">Every page is something I built or run</h2>
              <p>{portfolio.proof.map((item) => `${item.value} ${item.label}`).slice(0, 2).join(". ")}.</p>
            </div></div>
          </section>

          {chapters.map(({ project, picture }, i) => (
            <section key={project.slug} className={i < LEADS ? "bk-scene" : "bk-scene is-short"} aria-labelledby={`${project.slug}-title`}>
              {still(picture)}
              <div className="bk-frame"><div className="bk-note">
                <h2 id={`${project.slug}-title`}>{project.title}</h2>
                <p>{project.summary}</p>
                <Link className="bk-button" to={`/work/${project.slug}`} aria-label={`Read the case study: ${project.title}`}>Read the case study <ArrowRight size={18} aria-hidden="true" /></Link>
              </div></div>
            </section>
          ))}
        </div>

        <section id="all-work" className="bk-index" aria-labelledby="index-title">
          <h2 id="index-title">All nine case studies</h2>
          <ol>
            {portfolio.projects.map((project) => (
              <li key={project.slug}><Link to={`/work/${project.slug}`}><strong>{project.title}</strong><span>{project.category}</span></Link></li>
            ))}
          </ol>
          <div className="bk-actions">
            <Link className="bk-button" to="/#contact">Contact me</Link>
            <a className="bk-text-link" href={p.resumeUrl} download onClick={() => trackResumeDownload("book_footer")}>Download resume <Download size={18} aria-hidden="true" /></a>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Book;
