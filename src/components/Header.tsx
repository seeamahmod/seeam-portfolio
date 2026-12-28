import { useEffect, useRef, useState } from "react";
import { links, nav } from "../data/site";
import { useLenis } from "../lib/motion";
import { MenuBars, Xmark } from "./icons";

/** Local time in Dhaka. Empty on the server, so the pre-rendered page never shows a stale time. */
function useDhakaTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const format = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
    const update = () => setTime(format.format(new Date()));
    update();
    const id = setInterval(update, 10_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

type Tone = "wall" | "light" | "dark";

/** What the section under the header asks for: light or dark text, or "wall" for light text with no bar behind it. */
function useTone() {
  const [tone, setTone] = useState<Tone>("wall");
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("[data-nav]");
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setTone((e.target as HTMLElement).dataset.nav as Tone)),
      { rootMargin: "-36px 0px -100% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);
  return tone;
}

/** The header steps aside while reading down and comes back on the way up. */
function useHidden() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > window.innerHeight * 0.3);
      last = y;
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return hidden;
}

export function Header() {
  const time = useDhakaTime();
  const tone = useTone();
  const hidden = useHidden();
  const lenis = useLenis();
  const menu = useRef<HTMLDialogElement>(null);

  const open = () => {
    menu.current?.showModal();
    lenis?.stop();
  };
  const close = () => menu.current?.close();

  return (
    <header className={`header ${tone === "dark" ? "" : "is-light"} ${tone === "wall" ? "" : "is-solid"} ${hidden ? "is-hidden" : ""}`}>
      <a href="#top" className="header-name">
        Seeam Ahmod
      </a>
      <p className="header-time">Dhaka{time && `, ${time}`}</p>
      <nav className="header-nav" aria-label="Main">
        {nav.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
          </a>
        ))}
      </nav>
      <button type="button" className="header-toggle" onClick={open} aria-label="Open menu">
        <MenuBars />
      </button>
      <dialog ref={menu} className="menu" aria-label="Menu" onClose={() => lenis?.start()}>
        <button type="button" className="header-toggle" onClick={close} aria-label="Close menu">
          <Xmark />
        </button>
        <nav aria-label="Mobile">
          {nav.map((item) => (
            <a key={item.href} href={item.href} onClick={close}>
              {item.label}
            </a>
          ))}
        </nav>
        <a className="button" href={links.call} target="_blank" rel="noopener noreferrer">
          Book a call
        </a>
      </dialog>
    </header>
  );
}
