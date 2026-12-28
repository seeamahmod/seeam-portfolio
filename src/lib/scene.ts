import { gsap, motionOn } from "./motion";

type Scene = { dispose: () => void };

/**
 * Runs a 3D scene inside a section. Loading starts one screen early.
 * `timeline` runs at once, `load` returns the scene, `sync` copies progress into it.
 * The section gets .has-scene when it is drawn, or .no-scene when WebGL is missing.
 */
export function runScene<T extends Scene>(root: HTMLElement, { timeline, load, sync }: { timeline: (sync: () => void) => void; load: () => Promise<T>; sync: (scene: T) => void }) {
  if (!motionOn()) return;
  let scene: T | undefined;
  let cancelled = false;
  const update = () => {
    if (scene) sync(scene);
  };
  const context = gsap.context(() => timeline(update), root);
  const near = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      load()
        .then((made) => {
          if (cancelled) return made.dispose();
          scene = made;
          update();
          root.classList.add("has-scene");
        })
        .catch(() => root.classList.add("no-scene"));
    },
    { rootMargin: "100% 0px" },
  );
  near.observe(root);
  return () => {
    cancelled = true;
    near.disconnect();
    context.revert();
    scene?.dispose();
    root.classList.remove("has-scene", "no-scene");
  };
}
