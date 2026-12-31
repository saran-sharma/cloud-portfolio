import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { SITE_URL, findPage, normalizePath } from "@/lib/page-meta";

const setAttribute = (selector: string, name: string, value: string) => document.querySelector(selector)?.setAttribute(name, value);

/** Per-route side effects: portfolio or game theme, page title and description, and scroll position. */
export const RouteEffects = () => {
  const { pathname, hash, key } = useLocation();
  const navigation = useNavigationType();
  const positions = useRef(new Map<string, number>());
  const current = useRef({ key, pathname: null as string | null });

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("site", normalizePath(pathname) !== "/universe");
    const page = findPage(pathname);
    document.title = page?.title ?? "Page not found | Saran S.";
    if (!page) return;
    setAttribute('meta[name="description"]', "content", page.description);
    setAttribute('link[rel="canonical"]', "href", `${SITE_URL}${page.path}`);
  }, [pathname]);

  // The browser restores scroll before React has rendered the previous page, so it is done here instead.
  // Handing it back on pagehide keeps the native behaviour for reloads.
  useEffect(() => {
    const record = () => positions.current.set(current.current.key, window.scrollY);
    const release = () => { window.history.scrollRestoration = "auto"; };
    const take = () => { window.history.scrollRestoration = "manual"; };
    take();
    window.addEventListener("scroll", record, { passive: true });
    window.addEventListener("pagehide", release);
    window.addEventListener("pageshow", take);
    return () => {
      window.removeEventListener("scroll", record);
      window.removeEventListener("pagehide", release);
      window.removeEventListener("pageshow", take);
      release();
    };
  }, []);

  useLayoutEffect(() => {
    const previous = current.current.pathname;
    current.current = { key, pathname };
    const isFirst = previous === null;
    const changedPage = !isFirst && previous !== pathname;
    const behavior = changedPage || isFirst ? "instant" : "auto";
    const saved = navigation === "POP" && !isFirst ? positions.current.get(key) : undefined;
    const target = hash ? document.getElementById(hash.slice(1)) : null;

    if (saved !== undefined) window.scrollTo({ top: saved, behavior: "instant" });
    else if (target) target.scrollIntoView?.({ behavior });
    else if (changedPage) window.scrollTo({ top: 0, behavior: "instant" });

    if (changedPage && !target) document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [key, pathname, hash, navigation]);

  return null;
};
