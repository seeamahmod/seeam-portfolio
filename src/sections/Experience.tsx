import { useEffect, useRef } from "react";
import { ArrowUpRight } from "../components/icons";
import { jobs, links, studies } from "../data/site";
import { gsap, motionOn } from "../lib/motion";

/** Every job is a line of giant type. The light follows the one you are reading. */
export function Experience() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!motionOn()) return;
    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".job").forEach((job) => {
        gsap
          .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: job, start: "top 92%", end: "top 45%", scrub: 0.3 } })
          .fromTo(job.querySelector(".job-light"), { scaleX: 0 }, { scaleX: 1 }, 0)
          .fromTo(job.querySelector("h3"), { x: -90, opacity: 0.2 }, { x: 0, opacity: 1 }, 0);
        gsap.to(job.querySelector(".job-light"), { opacity: 0, ease: "none", scrollTrigger: { trigger: job, start: "top 32%", end: "top 8%", scrub: true } });
      });
    }, section);
    return () => context.revert();
  }, []);

  return (
    <section ref={section} id="experience" className="experience" data-nav="light" data-section="06">
      <h2 data-split>Where I have worked</h2>
      <ul className="jobs">
        {jobs.map((job) => (
          <li key={job.place} className="job">
            <span className="job-light" aria-hidden="true" />
            <h3>{job.place}</h3>
            <div>
              <strong>{job.role}</strong>
              <span>{job.when}</span>
            </div>
            <p>{job.body}</p>
          </li>
        ))}
      </ul>
      <div className="studies">
        <h3>Studies and certificates</h3>
        <ul>
          {studies.map((s) => (
            <li key={s.title}>
              <strong>{s.title}</strong>
              <span>{s.place}</span>
              <span>{s.when}</span>
            </li>
          ))}
        </ul>
        <a className="text-link" href={links.linkedin} target="_blank" rel="noopener noreferrer">
          Full history on LinkedIn <ArrowUpRight />
        </a>
      </div>
    </section>
  );
}
