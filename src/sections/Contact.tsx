import { useEffect, useRef } from "react";
import { ArrowUpRight, Behance, Dribbble, Github, Linkedin } from "../components/icons";
import { links } from "../data/site";
import { loadLettering, paintTalk } from "../lib/lettering";
import { gsap } from "../lib/motion";
import { runScene } from "../lib/scene";

const social = [
  { label: "LinkedIn", href: links.linkedin, Icon: Linkedin },
  { label: "Dribbble", href: links.dribbble, Icon: Dribbble },
  { label: "Behance", href: links.behance, Icon: Behance },
  { label: "GitHub", href: links.github, Icon: Github },
];

/** The words stand in front of the sun. Scrolling opens the louvres and moves the light across them. */
export function Contact() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = section.current!;
    const progress = { open: 0, key: 0, pan: -0.75 };
    return runScene(root, {
      timeline: (sync) => {
        gsap
          .timeline({ defaults: { ease: "none" }, onUpdate: sync, scrollTrigger: { trigger: root, start: "top 95%", end: "bottom bottom", scrub: 0.5 } })
          .to(progress, { open: 1, ease: "power1.out", duration: 0.6 }, 0)
          .to(progress, { key: 1, duration: 0.45 }, 0.45)
          .to(progress, { pan: 0, duration: 1 }, 0);
      },
      load: async () => {
        const [{ createLightStage }] = await Promise.all([import("../lib/light"), loadLettering()]);
        return createLightStage(canvas.current!, { host: root, paint: paintTalk });
      },
      sync: (light) => Object.assign(light.state, progress),
    });
  }, []);

  return (
    <section ref={section} id="contact" className="contact" data-nav="wall" data-section="09">
      <div className="contact-stage">
        <div className="studio" aria-hidden="true" />
        <canvas ref={canvas} className="scene" aria-hidden="true" />
        <h2 className="contact-title">
          <span>Let’s</span> <span>talk</span>
        </h2>
        <div className="contact-foot">
          <div className="contact-ask">
            <p>Tell me what you are building. A first call is free.</p>
            <div className="contact-actions">
              <a className="button" href={links.call} target="_blank" rel="noopener noreferrer">
                Book a call <ArrowUpRight />
              </a>
              <a className="contact-mail" href={links.email}>
                {links.emailLabel}
              </a>
            </div>
          </div>
          <footer className="contact-end">
            <p>© 2026 Seeam Ahmod, Dhaka, Bangladesh</p>
            <ul>
              {social.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                    <Icon />
                  </a>
                </li>
              ))}
            </ul>
          </footer>
        </div>
      </div>
    </section>
  );
}
