import { useEffect, useRef } from "react";
import bee from "../assets/bluffy-bee.webp";
import game from "../assets/dalal-dhoro.webp";
import dayitto from "../assets/dayitto.webp";
import moonbar from "../assets/moonbar.webp";
import pdfly from "../assets/pdfly.webp";
import shrink from "../assets/shrink-window.webp";
import { ArrowUpRight } from "../components/icons";
import { gsap, motionOn } from "../lib/motion";

type Item = { title: string; body: string; image: string; alt: string; link?: { label: string; href: string } };

const items: Item[] = [
  {
    title: "Bluffy Bee",
    body: "A free Chrome extension for designers. Hover anything on a website and read its size, spacing, type and colour like a design file.",
    image: bee,
    alt: "Bluffy Bee measuring a product card on a ceramics shop",
    link: { label: "Add to Chrome", href: "https://chromewebstore.google.com/detail/bluffy-bee/pipjoanokclikggajljdgmkmcaggaaak" },
  },
  {
    title: "Shrink Window",
    body: "A free Chrome extension that shows any page at exact desktop, tablet, phone and foldable sizes, in real device frames.",
    image: shrink,
    alt: "The same web page shown on two tablets and three phones",
    link: { label: "Add to Chrome", href: "https://chromewebstore.google.com/detail/shrink-window/bjkiaddacbmekgmdhkhmkcofcageepcp" },
  },
  {
    title: "Dayitto",
    body: "An Android app for Bangladesh. Report a pothole, a broken street light or uncollected garbage, and follow it until it is fixed.",
    image: dayitto,
    alt: "Three Dayitto screens: notifications, the report feed and a new report",
    link: { label: "Get it on GitHub", href: "https://github.com/seeamahmod/Dayitto" },
  },
  {
    title: "PDFly",
    body: "A PDF reader and editor for Android. It finds every PDF on the phone, works offline, and lets you highlight, draw and retype text.",
    image: pdfly,
    alt: "The PDFly app icon, a sheet of paper with a curled corner",
  },
  {
    title: "Moonbar",
    body: "A themed taskbar for Windows 11: 14 themes in one small exe, with a Dock that grows under the pointer.",
    image: moonbar,
    alt: "A dark Windows desktop with the floating Moonbar taskbar and weather panel",
    link: { label: "Get it on GitHub", href: "https://github.com/seeamahmod/moonbar" },
  },
  {
    title: "Dalal Dhoro",
    body: "A first-person 3D browser game about getting your paperwork done in Bangladesh without paying a bribe.",
    image: game,
    alt: "First-person view of a government office compound in the game Dalal Dhoro",
    link: { label: "Play it", href: "https://dalal-dhoro.vercel.app" },
  },
];

/** Full-screen scenes. Each one slides over the last, which steps back into the dark. */
export function SideProjects() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!motionOn()) return;
    const context = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".side-card");
      cards.forEach((card, i) => {
        const arrive = { trigger: card, start: "top bottom", end: "top top", scrub: true };
        if (i) gsap.to(cards[i - 1].firstElementChild, { scale: 0.88, opacity: 0.25, ease: "none", scrollTrigger: arrive });
        gsap.fromTo(card.querySelector(".side-blur"), { scale: 1.5 }, { scale: 1.15, ease: "none", scrollTrigger: arrive });
        gsap.fromTo(card.querySelector(".side-screen"), { rotateX: 38, scale: 0.8, y: 120, transformPerspective: 1400 }, { rotateX: 0, scale: 1, y: 0, ease: "power1.out", scrollTrigger: arrive });
        gsap.from(card.querySelectorAll("h3 span"), { yPercent: 112, scrollTrigger: { trigger: card, start: "top 35%", once: true } });
      });
    }, section);
    return () => context.revert();
  }, []);

  return (
    <section ref={section} className="side" data-nav="wall" data-section="07">
      <h2 data-split>Made on the side</h2>
      {items.map((item) => (
        <article key={item.title} className="side-card">
          <div className="side-scene">
            <img className="side-blur" src={item.image} width={1920} height={1080} loading="lazy" decoding="async" alt="" />
            <img className="side-screen" src={item.image} width={1920} height={1080} loading="lazy" decoding="async" alt={item.alt} />
            <h3 className="giant">
              <span>{item.title}</span>
            </h3>
            <div className="project-side">
              <p>{item.body}</p>
              {item.link && (
                <a className="button" href={item.link.href} target="_blank" rel="noopener noreferrer">
                  {item.link.label} <ArrowUpRight />
                </a>
              )}
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
