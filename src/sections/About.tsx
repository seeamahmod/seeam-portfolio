import { useEffect, useRef } from "react";
import portrait from "../assets/portrait-desk.webp";
import { facts } from "../data/site";
import { gsap, motionOn } from "../lib/motion";

const SLATS = 9;

/** The photo is cut into slats that swing shut, one after another, until the picture is whole. */
function useSlats(frame: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!motionOn()) return;
    const root = frame.current!;
    const slats = Array.from({ length: SLATS }, (_, i) => {
      const slat = document.createElement("i");
      slat.style.left = `${(i * 100) / SLATS}%`;
      slat.style.backgroundImage = `url("${portrait}")`;
      slat.style.backgroundPosition = `${(i * 100) / (SLATS - 1)}% 0`;
      root.append(slat);
      return slat;
    });
    root.classList.add("is-cut");
    const context = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: root, start: "top 92%", end: "top 12%", scrub: 0.5 }, onUpdate() { root.classList.toggle("is-whole", this.progress() === 1); } })
        .fromTo(slats, { rotateY: (i) => (i % 2 ? 100 : -100), yPercent: (i) => (i % 2 ? 26 : -14), transformPerspective: 1100 }, { rotateY: 0, yPercent: 0, stagger: 0.09, duration: 1, ease: "power2.out" });
    }, root);
    return () => {
      context.revert();
      slats.forEach((s) => s.remove());
      root.classList.remove("is-cut");
    };
  }, [frame]);
}

export function About() {
  const photo = useRef<HTMLDivElement>(null);
  useSlats(photo);
  return (
    <section id="about" className="about" data-nav="light" data-section="05">
      <div className="about-grid">
        <div className="about-text">
          <h2 data-split>I work on both sides of the handoff</h2>
          <p data-ink>
            Most designs lose something between the mockup and the browser. I research the problem, draw the interface and build the front end, so nothing gets lost on the way.
          </p>
          <p className="about-more">
            Most of my clients are SaaS and startup founders with a product that works but is hard to understand. I make it clear: MVPs, dashboards, audits and redesigns, and landing pages that explain it in one read.
          </p>
          <p className="about-more">
            I studied computer science, so code was never someone else's job. When a tool I need does not exist, I build it. You will find six of them further down.
          </p>
        </div>
        <div ref={photo} className="about-photo">
          <img src={portrait} width={779} height={889} loading="lazy" decoding="async" alt="Seeam at a white desk in glasses and a black sweater, hands folded under the chin" />
        </div>
      </div>
      <dl className="facts">
        {facts.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd data-count data-rise>
              {f.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
