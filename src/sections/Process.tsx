import { useEffect, useRef } from "react";
import { steps } from "../data/site";
import { gsap, motionOn } from "../lib/motion";

/** Four louvres, one per step. Scrolling turns them open one after another, and each lets in more light. */
export function Process() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!motionOn()) return;
    const media = gsap.matchMedia(section);
    media.add("(min-width: 900px)", () => {
      const line = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: section.current, start: "top 55%", end: "bottom bottom", scrub: 0.4 } });
      gsap.utils.toArray<HTMLElement>(".step").forEach((step, i) => {
        line
          .fromTo(step, { rotateY: 86, transformPerspective: 1500 }, { rotateY: 0, ease: "power2.out", duration: 1 }, i * 0.75)
          .fromTo(step.querySelector(".step-text"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, i * 0.75 + 0.55);
      });
      line.to({}, { duration: 0.5 });
    });
    media.add("(max-width: 899px)", () => {
      gsap.utils.toArray<HTMLElement>(".step").forEach((step) => {
        gsap.fromTo(step, { rotateX: -70, transformPerspective: 1000 }, { rotateX: 0, ease: "power2.out", scrollTrigger: { trigger: step, start: "top bottom", end: "top 60%", scrub: 0.4 } });
      });
    });
    return () => media.revert();
  }, []);

  return (
    <section ref={section} id="process" className="process" data-nav="wall" data-section="04">
      <div className="process-stage">
        <div className="process-head">
          <h2 data-split>How we work</h2>
          <p>A focused MVP takes 7 to 14 days.</p>
        </div>
        <ol className="steps">
          {steps.map((step, i) => (
            <li key={step.title} className="step">
              <span className="step-number" aria-hidden="true">
                {i + 1}
              </span>
              <div className="step-text">
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
