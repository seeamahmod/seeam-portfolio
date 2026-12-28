# Seeam Ahmod, portfolio

Landing page of my portfolio, set in one dark studio with one orange light. The hero opens like a louvre, the work stands as lit screens on a polished floor, the services are 26 pieces that rebuild themselves into a phone, a web page, a component kit and a logo, the four steps of a project are louvres that turn open, and the last words stand in front of the sun.

## Stack

React, TypeScript, Vite, Three.js, GSAP, Lenis, Tailwind CSS. Pre-rendered to static HTML.

## Run it

```
npm install
npm run dev
npm run build
```

## Where things are

- `src/data` all copy, links and projects
- `src/lib/light.ts` hero and contact: louvres, light rays, the lit subject
- `src/lib/gallery.ts` the work: screens, glow and floor reflections
- `src/lib/objects.ts` the services: one set of pieces, four shapes
- `src/lib/stage.ts` what every 3D scene shares
- `src/sections` one file per section

Without WebGL, or with reduced motion switched on, the page falls back to a static version.

## License

Released under the MIT License. Copyright (c) 2026 Seeam Ahmod. You may reuse this code, but keep the copyright notice and credit the author.
