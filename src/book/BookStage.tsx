import { useEffect, useRef, type RefObject } from "react";
import { FONT } from "./paper";
import { createBookScene, type BookScene, type CityStyle } from "./scene";
import { stateAt, stillAt } from "./timeline";

type Props = {
  track: RefObject<HTMLElement>;
  city: CityStyle;
  onFail: () => void;
  /** Called when the chosen city is on screen, or could not be downloaded. */
  onCity: (result: "ready" | "failed") => void;
};

/** The sticky canvas. It draws only while something changes, so an idle page costs nothing. */
const BookStage = ({ track, city, onFail, onCity }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wantedCity = useRef(city);
  const applyCity = useRef<() => void>(() => undefined);

  useEffect(() => {
    const canvas = canvasRef.current;
    const trackElement = track.current;
    if (!canvas || !trackElement) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
    const pointer = { x: 0, y: 0 };
    const aim = { x: 0, y: 0 };
    let scene: BookScene | undefined;
    let shown = -1;
    let frame = 0;
    let cancelled = false;

    const scrollPosition = () => -trackElement.getBoundingClientRect().top / Math.max(1, canvas.clientHeight);
    const tick = () => {
      frame = 0;
      if (!scene) return;
      const wanted = Math.max(0, scrollPosition());
      if (still.matches) { scene.draw(stillAt(wanted), { x: 0, y: 0 }); return; }
      // Ease towards the scroll position so mouse-wheel steps do not look jerky.
      shown = shown < 0 || Math.abs(wanted - shown) > 2 ? wanted : shown + (wanted - shown) * 0.16;
      if (Math.abs(wanted - shown) < 0.0008) shown = wanted;
      pointer.x += (aim.x - pointer.x) * 0.08; pointer.y += (aim.y - pointer.y) * 0.08;
      scene.draw(stateAt(shown), pointer);
      if (shown !== wanted || Math.abs(aim.x - pointer.x) + Math.abs(aim.y - pointer.y) > 0.004) request();
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const onScroll = () => { if (trackElement.getBoundingClientRect().bottom > 0) request(); };
    const onPointer = (event: PointerEvent) => {
      if (!mouse.matches || still.matches) return;
      aim.x = event.clientX / window.innerWidth - 0.5; aim.y = event.clientY / window.innerHeight - 0.5;
      onScroll();
    };
    const onLost = (event: Event) => { event.preventDefault(); onFail(); };
    const observer = new ResizeObserver(() => { scene?.resize(); request(); });

    const start = async () => {
      // The printed pages are drawn once, so the typeface has to be ready first. Fall back after three seconds.
      const fonts = Promise.all([document.fonts.load(`800 40px ${FONT}`), document.fonts.load(`500 40px ${FONT}`)]);
      await Promise.race([fonts.catch(() => undefined), new Promise((resolve) => setTimeout(resolve, 3000))]);
      if (cancelled) return;
      scene = createBookScene(canvas);
      applyCity.current = () => {
        const style = wantedCity.current;
        scene?.setCity(style).then(() => "ready" as const, () => "failed" as const).then((result) => {
          if (cancelled || wantedCity.current !== style) return;
          canvas.dataset.city = result === "ready" ? style : "paper";
          onCity(result);
          request();
        });
      };
      applyCity.current();
      tick();
      canvas.dataset.ready = "true";
    };
    start().catch(() => { if (!cancelled) onFail(); });

    observer.observe(canvas);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    canvas.addEventListener("webglcontextlost", onLost);
    still.addEventListener("change", request);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("webglcontextlost", onLost);
      still.removeEventListener("change", request);
      scene?.dispose();
    };
  }, [track, onFail, onCity]);

  useEffect(() => { wantedCity.current = city; applyCity.current(); }, [city]);

  return <canvas ref={canvasRef} className="bk-canvas" aria-hidden="true" />;
};

export default BookStage;
