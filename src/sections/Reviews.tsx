import { useEffect, useRef } from "react";
import { ArrowUpRight } from "../components/icons";
import { links, reviews } from "../data/site";
import { gsap, motionOn } from "../lib/motion";

const columns = [0, 1, 2].map((c) => reviews.filter((_, i) => i % 3 === c));

/** A wall of reviews. The columns pass each other while you scroll. On small screens it is a row to swipe. */
export function Reviews() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!motionOn()) return;
    const media = gsap.matchMedia(section);
    media.add("(min-width: 1200px)", () => {
      gsap.utils.toArray<HTMLElement>(".review-column").forEach((column, i) => {
        const shift = [60, 260, 140][i];
        gsap.fromTo(column, { y: shift }, { y: -shift * 0.4, ease: "none", scrollTrigger: { trigger: ".review-wall", start: "top bottom", end: "bottom top", scrub: 0.5 } });
      });
    });
    return () => media.revert();
  }, []);

  return (
    <section ref={section} id="reviews" className="reviews" data-nav="light" data-section="08">
      <div className="reviews-head">
        <h2 data-split>Reviews</h2>
        <div>
          <p>From the people who managed me and worked beside me.</p>
          <a className="text-link" href={links.recommendations} target="_blank" rel="noopener noreferrer">
            See them on LinkedIn <ArrowUpRight />
          </a>
        </div>
      </div>
      <div className="review-wall">
        {columns.map((column, c) => (
          <div key={c} className="review-column">
            {column.map((r) => (
              <figure key={r.name} className={`review ${r.tone}`}>
                <blockquote>{r.text}</blockquote>
                <figcaption>
                  <strong>{r.name}</strong>
                  <span>{r.role}</span>
                  <span>{r.how}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
