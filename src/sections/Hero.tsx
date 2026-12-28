import { useEffect, useRef } from "react";
import cut from "../assets/portrait-cut.webp";
import { ArrowUpRight } from "../components/icons";
import { links, statement } from "../data/site";
import type { Letters, LightStage } from "../lib/light";
import { gsap, motionOn } from "../lib/motion";

/** Everything the stage needs to paint the name where the heading stands, ignoring any animation on it. */
function readLetters(root: HTMLElement): Letters {
  const all = [...root.querySelectorAll<HTMLElement>(".hero-name b")];
  const place = (el: HTMLElement) => {
    let x = 0;
    let y = 0;
    for (let at: HTMLElement | null = el; at && !at.classList.contains("hero-stage"); at = at.offsetParent as HTMLElement | null) {
      x += at.offsetLeft;
      y += at.offsetTop;
    }
    return { x, y, width: el.offsetWidth, height: el.offsetHeight };
  };
  const { fontSize, fontFamily } = getComputedStyle(all[0]);
  const front = getComputedStyle(root.querySelector(".hero-name")!).zIndex !== "auto";
  return { font: `400 ${fontSize} ${fontFamily}`, front, first: root.querySelectorAll(".hero-name span:first-child b").length, boxes: all.map((b) => ({ ...place(b), text: b.textContent!.toUpperCase() })) };
}

/** A dark studio with the name on the wall behind him, or in front of him on small screens. The louvres open, the sun comes in behind him, then scrolling lets it flood the screen. */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const portrait = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = section.current!;
    const image = portrait.current!;
    if (!motionOn()) return;
    let light: LightStage | undefined;
    let cancelled = false;
    // Opening and scrolling both dim the face, so each has its own value and the stage gets the product.
    const intro = { open: 0, key: 0 };
    const scroll = { flood: 0, apart: 0 };
    const sync = () => {
      if (!light) return;
      light.name.apart = scroll.apart;
      Object.assign(light.state, { open: intro.open, key: intro.key * (1 - Math.min(1, scroll.flood * 1.5)), flood: scroll.flood });
    };

    const context = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: true }, onUpdate: sync })
        .to(".hero-side", { autoAlpha: 0, duration: 0.1 }, 0.02)
        .to(".hero-name span:first-child", { xPercent: -115, ease: "power1.in", duration: 0.34 }, 0.04)
        .to(".hero-name span:last-child", { xPercent: 115, ease: "power1.in", duration: 0.34 }, 0.04)
        .to(scroll, { apart: 1, ease: "power1.in", duration: 0.34 }, 0.04)
        .to(scroll, { flood: 1, ease: "power1.in", duration: 0.42 }, 0.04)
        .fromTo(".hero-flood", { opacity: 0 }, { opacity: 1, duration: 0.16 }, 0.3)
        .fromTo(".statement-text", { y: 80 }, { y: 0, ease: "power2.out", duration: 0.3 }, 0.4)
        .fromTo(".statement-word", { opacity: 0 }, { opacity: 1, stagger: 0.012, duration: 0.06 }, 0.44)
        .to({}, { duration: 0.12 });
    }, root);

    // The name waits for its typeface, so the letters never jump.
    const font = document.fonts.load('100px "League Gothic Variable"');
    font.finally(() => {
      if (cancelled) return;
      root.classList.add("is-named");
      context.add(() => {
        gsap.from(".hero-side > *", { opacity: 0, y: 24, stagger: 0.12, delay: 0.9 });
      });
    });

    Promise.all([import("../lib/light"), image.decode(), font])
      .then(([{ createLightStage }]) => {
        if (cancelled) return;
        light = createLightStage(canvas.current!, {
          host: root,
          image,
          box: () => ({ x: image.offsetLeft - image.offsetWidth / 2, y: image.offsetTop, width: image.offsetWidth, height: image.offsetHeight }),
          letters: () => readLetters(root),
        });
        root.classList.add("has-scene");
        const { rise } = light.name;
        context.add(() => {
          rise.forEach((_, i) => gsap.to(rise, { [i]: 0, duration: 1.5, delay: 0.2 + i * 0.045 }));
          gsap.to(intro, { open: 1, duration: 3, ease: "power2.inOut", onUpdate: sync });
          gsap.to(intro, { key: 1, duration: 2.2, delay: 0.9, ease: "power2.inOut", onUpdate: sync });
        });
      })
      // No WebGL: the painted backdrop and the photo stay in place.
      .catch(() => root.classList.add("no-scene"));

    return () => {
      cancelled = true;
      context.revert();
      light?.dispose();
      root.classList.remove("has-scene", "no-scene", "is-named");
    };
  }, []);

  return (
    <section ref={section} id="top" className="hero" data-nav="wall" data-section="01">
      <div className="hero-stage">
        <div className="studio" aria-hidden="true" />
        <h1 className="hero-name giant" aria-label="Seeam Ahmod">
          {["Seeam", "Ahmod"].map((word) => (
            <span key={word} aria-hidden="true">
              {[...word].map((letter, i) => (
                <b key={i}>{letter}</b>
              ))}
            </span>
          ))}
        </h1>
        <img ref={portrait} className="hero-portrait" src={cut} width={1121} height={1280} alt="Seeam Ahmod with arms crossed, in glasses and a black T-shirt" fetchPriority="high" />
        <canvas ref={canvas} className="scene" aria-hidden="true" />
        <div className="hero-side">
          <p>Product designer and design engineer</p>
          <a className="button" href={links.call} target="_blank" rel="noopener noreferrer">
            Book a call <ArrowUpRight />
          </a>
        </div>
        <div className="hero-flood" aria-hidden="true" />
      </div>
      <div className="statement">
        <p className="statement-text">
          {statement.split(" ").map((word, i) => (
            <span key={i}>
              <span className="statement-word">{word}</span>{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
