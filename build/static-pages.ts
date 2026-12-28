import type { Plugin } from "vite";
import { SITE_URL, pages, type PageMeta } from "../src/lib/page-meta";

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const replaceOnce = (html: string, pattern: RegExp, value: string) => {
  if (!pattern.test(html)) throw new Error(`static-pages: index.html no longer matches ${pattern}`);
  return html.replace(pattern, (_, before: string, after: string) => `${before}${value}${after}`);
};

export const renderPage = (html: string, page: PageMeta) => {
  const title = escape(page.title);
  const description = escape(page.description);
  const url = `${SITE_URL}${page.path}`;
  let out = replaceOnce(html, /(<title>)[^<]*(<\/title>)/, title);
  out = replaceOnce(out, /(<link rel="canonical" href=")[^"]*(")/, url);
  out = replaceOnce(out, /(<meta property="og:url" content=")[^"]*(")/, url);
  out = replaceOnce(out, /(<meta name="description" content=")[^"]*(")/, description);
  for (const [attr, prefix] of [["property", "og"], ["name", "twitter"]]) {
    out = replaceOnce(out, new RegExp(`(<meta ${attr}="${prefix}:title" content=")[^"]*(")`), title);
    out = replaceOnce(out, new RegExp(`(<meta ${attr}="${prefix}:description" content=")[^"]*(")`), description);
  }
  if (page.noindex) out = out.replace("</title>", "</title>\n    <meta name=\"robots\" content=\"noindex\" />");
  return out;
};

/**
 * Writes one HTML file per public URL (dist/work/<slug>/index.html, dist/universe/index.html). A static host can
 * then serve deep links directly, link previews show the right title, and unknown URLs still get a real 404.
 */
export const staticPages = (): Plugin => ({
  name: "static-pages",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const index = bundle["index.html"];
    if (!index || index.type !== "asset") throw new Error("static-pages: index.html is missing from the bundle");
    const html = String(index.source);
    for (const page of pages) {
      if (page.path === "/") index.source = renderPage(html, page);
      else this.emitFile({ type: "asset", fileName: `${page.path.slice(1)}/index.html`, source: renderPage(html, page) });
    }
    this.emitFile({
      type: "asset",
      fileName: "404.html",
      source: html
        .replace(/<title>[^<]*<\/title>/, "<title>Page not found | Saran S.</title>\n    <meta name=\"robots\" content=\"noindex\" />")
        .replace(/\s*<link rel="canonical"[^>]*>/, ""),
    });
  },
});
