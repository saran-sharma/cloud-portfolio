import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import picture from "@/assets/book/metrics.webp";

/** The way into /book from the home page. Only a small picture loads here; the 3D scenes load on the book page. */
export const BookTeaser = () => (
  <section id="book" className="pf-shell" aria-labelledby="book-teaser-title">
    <div className="pf-book">
      <div className="pf-book-text">
        <h2 id="book-teaser-title">My main projects, in a pop-up book</h2>
        <p>Open the cover, turn the pages, and a railway city, a container port and a guarded campus rise from them. Each one shows how a project works.</p>
        <Link className="pf-button" to="/book">Open the book <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
      <img src={picture} alt="An open hardcover book on a walnut desk, with a model city, a viaduct and a freight train standing on its pages" width={1200} height={750} loading="lazy" decoding="async" />
    </div>
  </section>
);
