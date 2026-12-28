import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "../components/icons";
import { projects } from "../data/projects";
import { links } from "../data/site";
import { gsap, useLenis } from "../lib/motion";
import { runScene } from "../lib/scene";

/** Scroll distance of the opening, counted in projects. */
const INTRO = 1.1;
const LAST = projects.length - 1;
/** Every project stands still for a while before the next one moves in. */
const HOLD = 0.45;

/** Eight lit screens gliding through the studio. Without motion it is a plain grid. */
export function Work() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(-1);
  const lenis = useLenis();

  useEffect(() => {
    const root = section.current!;
    const progress = { at: 0, enter: 0 };
    return runScene(root, {
      timeline: (sync) => {
        const steps = gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: true },
            onUpdate: () => {
              sync();
              const index = Math.round(progress.at);
              setActive(progress.enter < 0.75 ? -1 : index);
              root.classList.toggle("is-moving", Math.abs(progress.at - index) > 0.12);
            },
          })
          .to(".work-title span:first-child", { x: "-105vw", ease: "power2.in", duration: INTRO * 0.8 }, INTRO * 0.1)
          .to(".work-title span:last-child", { x: "105vw", ease: "power2.in", duration: INTRO * 0.8 }, INTRO * 0.1)
          .to(progress, { enter: 1, duration: INTRO * 0.9 }, 0)
          .to({}, { duration: HOLD }, INTRO + LAST);
        for (let i = 1; i <= LAST; i++) steps.to(progress, { at: i, ease: "power1.inOut", duration: 1 - HOLD }, INTRO + i - 1 + HOLD);
        gsap.from(".work-title b", { yPercent: 112, stagger: 0.04, duration: 1.4, scrollTrigger: { trigger: root, start: "top 45%", once: true } });
      },
      load: async () => {
        const images = Array.from(root.querySelectorAll<HTMLImageElement>(".project img"));
        images.forEach((img) => (img.loading = "eager"));
        const [{ createGallery }] = await Promise.all([import("../lib/gallery"), images[0].decode()]);
        return createGallery(canvas.current!, root, images);
      },
      sync: (gallery) => Object.assign(gallery.state, progress),
    });
  }, []);

  const show = (index: number) => {
    const root = section.current!;
    const top = root.getBoundingClientRect().top + window.scrollY;
    lenis?.scrollTo(top + ((root.offsetHeight - window.innerHeight) * (INTRO + index + HOLD / 2)) / (INTRO + LAST + HOLD), { duration: 1.4 });
  };

  return (
    <section ref={section} id="work" className="work" data-nav="wall" data-section="02">
      <div className="work-stage">
        <canvas ref={canvas} className="scene" aria-hidden="true" />
        <h2 className="work-title giant" aria-label="Selected work">
          {["Selected", "work"].map((word) => (
            <span key={word} aria-hidden="true">
              {[...word].map((letter, i) => (
                <b key={i}>{letter}</b>
              ))}
            </span>
          ))}
        </h2>
        <ul className="projects">
          {projects.map((project, i) => (
            <li key={project.title} className={`project ${i === active ? "is-active" : i < active ? "is-past" : ""}`}>
              {/* A bigger target for the mouse. The button below is the link for keyboards and screen readers. */}
              <a className="project-screen" href={project.link.href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
                <img src={project.image} width={1760} height={1320} loading="lazy" decoding="async" alt={`Screens of the ${project.title} design`} />
              </a>
              <h3 className="giant">
                <span>{project.title}</span>
              </h3>
              <div className="project-side">
                <div>
                  <p className="project-kind">
                    {project.kind}, {project.year}
                  </p>
                  <p>{project.body}</p>
                </div>
                <a className="button" href={project.link.href} target="_blank" rel="noopener noreferrer" onFocus={() => i !== active && show(i)}>
                  {project.link.label} <ArrowUpRight />
                </a>
              </div>
            </li>
          ))}
        </ul>
        <div className={`work-index ${active < 0 ? "" : "is-on"}`} aria-label="Choose a project" role="group">
          {projects.map((project, i) => (
            <button key={project.title} type="button" onClick={() => show(i)} aria-label={project.title} aria-current={i === active}>
              <span />
            </button>
          ))}
        </div>
        <a className="text-link work-more" href={links.dribbble} target="_blank" rel="noopener noreferrer">
          More on Dribbble <ArrowUpRight />
        </a>
      </div>
    </section>
  );
}
