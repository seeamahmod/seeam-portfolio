import { createContext, useContext, useEffect, useState, type ReactNode, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger, SplitText);
gsap.defaults({ ease: "expo.out", duration: 1.2 });

export { gsap, ScrollTrigger };

/** boot.js adds .fx before first paint, unless the visitor prefers reduced motion. */
export const motionOn = () => document.documentElement.classList.contains("fx");

/* Smooth scroll: Lenis driven by the GSAP ticker so both always agree on the scroll position. */

const LenisContext = createContext<Lenis | null>(null);
export const useLenis = () => useContext(LenisContext);

export function SmoothScroll({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (!motionOn()) return;
    document.documentElement.classList.add("fx-ready");
    const instance = new Lenis({ duration: 1.15, smoothWheel: true, anchors: true });
    instance.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    setLenis(instance);
    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      setLenis(null);
    };
  }, []);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}

/**
 * Shared scroll effects, set with data attributes:
 *  data-split          heading lines rise from behind a mask
 *  data-ink            words light up one by one as they are read
 *  data-rise           rises into place while it scrolls in
 *  data-count          a number counts up once
 */
export function useScrollFx(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!motionOn() || !root.current) return;
    let context: gsap.Context | undefined;
    let cancelled = false;

    document.fonts.ready.then(() => {
      if (cancelled) return;
      context = gsap.context((self) => {
        const each = (selector: string, run: (el: HTMLElement) => void) => (self.selector!(selector) as HTMLElement[]).forEach(run);

        each("[data-split]", (el) => {
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            linesClass: "split-line",
            autoSplit: true,
            onSplit(split) {
              gsap.set(el, { visibility: "visible" });
              return gsap.from(split.lines, { yPercent: 110, stagger: 0.09, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
            },
          });
        });
        each("[data-ink]", (el) => {
          const words = SplitText.create(el, { type: "words" }).words;
          gsap.fromTo(words, { opacity: 0.18 }, { opacity: 1, stagger: 0.1, duration: 0.3, ease: "none", scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 55%", scrub: true } });
        });
        each("[data-rise]", (el) => {
          gsap.from(el, { yPercent: 60, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "top 60%", scrub: true } });
        });
        each("[data-count]", (el) => {
          const text = el.textContent ?? "";
          const value = { now: 0 };
          const end = parseInt(text, 10);
          gsap.to(value, {
            now: end,
            duration: 1.8,
            ease: "power3.out",
            onUpdate: () => {
              el.textContent = text.replace(String(end), String(Math.round(value.now)));
            },
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
          });
        });
      }, root.current!);
      ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      context?.revert();
    };
  }, [root]);
}
