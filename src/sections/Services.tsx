import { useEffect, useRef, useState } from "react";
import { services } from "../data/site";
import { gsap, useLenis } from "../lib/motion";
import { runScene } from "../lib/scene";

const LAST = services.length - 1;
/** Every service holds still for a while; the pieces only move in between. */
const HOLD = 0.6;

/** One set of pieces that rebuilds itself into what each service delivers. */
export function Services() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const lenis = useLenis();

  useEffect(() => {
    const root = section.current!;
    const progress = { at: 0, enter: 0 };
    return runScene(root, {
      timeline: (sync) => {
        gsap.to(progress, { enter: 1, ease: "none", onUpdate: sync, scrollTrigger: { trigger: root, start: "top 80%", end: "top top", scrub: true } });
        const steps = gsap.timeline({
          defaults: { ease: "none", duration: 1 - HOLD },
          scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: true },
          onUpdate: () => {
            sync();
            setActive(Math.round(progress.at));
          },
        });
        for (let i = 1; i <= LAST; i++) steps.to(progress, { at: i }, i - 1 + HOLD);
        steps.to({}, { duration: HOLD });
      },
      load: async () => (await import("../lib/objects")).createObjects(canvas.current!, root, () => {
          const top = canvas.current!.getBoundingClientRect().top;
          return { top: root.querySelector("h2")!.getBoundingClientRect().bottom - top, bottom: root.querySelector("h3")!.getBoundingClientRect().top - top };
        }),
      sync: (objects) => Object.assign(objects.state, progress),
    });
  }, []);

  const show = (index: number) => {
    const root = section.current!;
    const top = root.getBoundingClientRect().top + window.scrollY;
    lenis?.scrollTo(top + ((root.offsetHeight - window.innerHeight) * (index + HOLD / 2)) / (LAST + HOLD), { duration: 1.2 });
  };

  return (
    <section ref={section} id="services" className="services" data-nav="wall" data-section="03">
      <div className="services-stage">
        <canvas ref={canvas} className="scene" aria-hidden="true" />
        <h2>What I can do for you</h2>
        <ul className="services-list">
          {services.map((service, i) => (
            <li key={service.title} className={i === active ? "is-active" : ""}>
              <h3>
                <button type="button" onClick={() => show(i)} aria-current={i === active}>
                  {service.title}
                </button>
              </h3>
              <div className="service-text">
                <p>{service.body}</p>
                <p className="service-items">{service.items.join(", ")}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
