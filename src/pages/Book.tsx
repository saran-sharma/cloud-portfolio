import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowRight, Download } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { portfolio } from "@/data/portfolio";
import { trackResumeDownload } from "@/lib/analytics";
import coverStill from "@/assets/book/cover.webp";
import metricsStill from "@/assets/book/metrics.webp";
import nameStill from "@/assets/book/name.webp";
import "@/styles/book.css";

const BookStage = lazy(() => import("@/book/BookStage"));

const FONT_CSS = "https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@500,800&display=swap";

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

const metrics = portfolio.projects.find((project) => project.slug === "metrics-platform")!;

const Book = () => {
  const track = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(hasWebGL);
  const [params, setParams] = useSearchParams();
  const city = params.get("city") === "real" ? "real" : "paper";
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const chooseCity = (style: "paper" | "real") => {
    if (style === city) return;
    setStatus("loading");
    setParams(style === "real" ? { city: "real" } : {}, { replace: true, preventScrollReset: true });
  };
  const fail = useCallback(() => setLive(false), []);
  const p = portfolio.profile;

  useEffect(() => {
    if (document.querySelector(`link[href="${FONT_CSS}"]`)) return;
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONT_CSS });
    document.head.append(link);
  }, []);

  const still = (src: string, width: number, height: number) => (live ? null : <img className="bk-still" src={src} alt="" width={width} height={height} />);

  return (
    <div className="bk">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <main id="main-content" tabIndex={-1}>
        <div className={live ? "bk-track is-live" : "bk-track"} ref={track}>
          {live && <StageBoundary onFail={fail}><Suspense fallback={null}><BookStage track={track} city={city} onFail={fail} onCity={setStatus} /></Suspense></StageBoundary>}
          <header className="bk-bar">
            {live && (
              <div className="bk-switch" role="group" aria-label="City style">
                <button type="button" aria-pressed={city === "paper"} onClick={() => chooseCity("paper")}>Paper</button>
                <button type="button" aria-pressed={city === "real"} onClick={() => chooseCity("real")}>Real</button>
                <span role="status">{city === "real" && status !== "ready" ? (status === "loading" ? "Loading..." : "Could not load") : ""}</span>
              </div>
            )}
            <nav aria-label="Main">
              <a href="#all-work">All work</a>
              <a href={p.resumeUrl} download onClick={() => trackResumeDownload("book_header")}>Resume</a>
              <Link to="/#contact">Contact</Link>
            </nav>
          </header>

          <section className="bk-cover" aria-labelledby="book-title">
            <h1 id="book-title">{p.name}</h1>
            {still(coverStill, 925, 879)}
            <div className="bk-intro">
              <p>{p.role} at {portfolio.experience[0].company}. {p.valueStatement}</p>
              <div className="bk-actions">
                <a className="bk-button" href={p.resumeUrl} download onClick={() => trackResumeDownload("book_hero")}><Download size={18} aria-hidden="true" /> Download resume</a>
                <a className="bk-text-link" href="#open">Open the book <ArrowDown size={18} aria-hidden="true" /></a>
              </div>
            </div>
          </section>

          <section id="open" className="bk-name" aria-labelledby="name-title">
            {still(nameStill, 1200, 594)}
            <div className="bk-frame"><div className="bk-note">
              <h2 id="name-title">Every page is something I built or run</h2>
              <p>{portfolio.proof.map((item) => `${item.value} ${item.label}`).slice(0, 2).join(". ")}.</p>
            </div></div>
          </section>

          <section className="bk-metrics" aria-labelledby="metrics-title">
            {still(metricsStill, 1200, 715)}
            <div className="bk-frame"><div className="bk-note">
              <h2 id="metrics-title">{metrics.title}</h2>
              <p>{metrics.summary}</p>
              <Link className="bk-button" to={`/work/${metrics.slug}`}>Read the case study <ArrowRight size={18} aria-hidden="true" /></Link>
            </div></div>
          </section>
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
