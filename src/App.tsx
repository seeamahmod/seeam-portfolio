import { useRef } from "react";
import { Header } from "./components/Header";
import { SmoothScroll, useScrollFx } from "./lib/motion";
import { About } from "./sections/About";
import { Contact } from "./sections/Contact";
import { Experience } from "./sections/Experience";
import { Hero } from "./sections/Hero";
import { Process } from "./sections/Process";
import { Reviews } from "./sections/Reviews";
import { Services } from "./sections/Services";
import { SideProjects } from "./sections/SideProjects";
import { Work } from "./sections/Work";

function Home() {
  const main = useRef<HTMLElement>(null);
  useScrollFx(main);
  return (
    <SmoothScroll>
      <a href="#work" className="skip-link">
        Skip to work
      </a>
      <Header />
      <main ref={main}>
        <Hero />
        <Work />
        <Services />
        <Process />
        <About />
        <Experience />
        <SideProjects />
        <Reviews />
        <Contact />
      </main>
    </SmoothScroll>
  );
}

function NotFound() {
  return (
    <main className="not-found">
      <h1>Nothing behind this slat</h1>
      <p>This page does not exist or has moved.</p>
      <a className="button" href="/">
        Go to the home page
      </a>
    </main>
  );
}

export const App = ({ path }: { path: string }) => (path === "/" || path === "/index.html" ? <Home /> : <NotFound />);
