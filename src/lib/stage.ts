/** Shared by every 3D scene: one renderer per canvas, drawn only while it is on screen. */
import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, PerspectiveCamera, Scene, WebGLRenderer, type BufferGeometry, type Material, type Mesh } from "three";

/** World height of the visible wall. Everything else is derived from it. */
export const HEIGHT = 10;
const FOV = 30;
export const DISTANCE = HEIGHT / 2 / Math.tan((FOV * Math.PI) / 360);

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (v: number) => v * v * (3 - 2 * v);
/** Progress of one slat when the turn travels across the wall. `at` is its place in the queue, 0 to 1. */
export const travel = (progress: number, at: number, spread: number) => smooth(clamp(progress * (1 + spread) - at * spread));

type Frame = (time: number, delta: number) => void;

/** Renderer plus a loop that only runs while the canvas is on screen. */
export function createStage(canvas: HTMLCanvasElement, maxRatio: number) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  const camera = new PerspectiveCamera(FOV, 1, 1, 60);
  camera.position.z = DISTANCE;
  const scene = new Scene();
  let ratio = Math.min(window.devicePixelRatio, maxRatio);
  let raf = 0;
  let last = 0;
  let slow = 0;
  let frame: Frame = () => {};
  let layout: () => void = () => {};
  let draw = () => renderer.render(scene, camera);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    layout();
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    // The first frame can carry a timestamp from just before the start.
    const delta = Math.min(Math.max(now - last, 0) / 1000, 0.05);
    // A steady run of slow frames means the screen is too dense for this GPU: draw fewer pixels.
    slow = now - last > 26 ? slow + 1 : Math.max(0, slow - 1);
    last = now;
    if (slow > 45 && ratio > 1) {
      ratio = 1;
      slow = 0;
      resize();
    }
    frame(now / 1000, delta);
    draw();
  };
  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    if (entry.isIntersecting) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  });
  const sized = new ResizeObserver(resize);

  return {
    renderer,
    camera,
    scene,
    resize,
    start(onLayout: () => void, onFrame: Frame, onDraw = draw) {
      draw = onDraw;
      layout = onLayout;
      frame = onFrame;
      resize();
      sized.observe(canvas);
      seen.observe(canvas);
    },
    dispose() {
      cancelAnimationFrame(raf);
      seen.disconnect();
      sized.disconnect();
      scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        (m.material as Material | undefined)?.dispose();
      });
      renderer.dispose();
    },
  };
}

/** Pointer position over an element, -1 to 1 on both axes, with `on` easing in and out. */
export function trackPointer(host: HTMLElement) {
  const p = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const r = host.getBoundingClientRect();
    p.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    p.ty = 1 - ((e.clientY - r.top) / r.height) * 2;
    p.ton = 1;
  };
  const leave = () => {
    p.ton = 0;
  };
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  return {
    p,
    update(delta: number) {
      const k = 1 - Math.exp(-delta * 7);
      p.x += (p.tx - p.x) * k;
      p.y += (p.ty - p.y) * k;
      p.on += (p.ton - p.on) * k;
    },
    dispose() {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    },
  };
}

/** One instance per slat. `aSlot` is the resting x position, so lettering and photos stay aligned while slats move. */
export function createSlats(geometry: BufferGeometry, material: Material, count: number, pitch: number) {
  const mesh = new InstancedMesh(geometry, material, count);
  const slots = Float32Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * pitch);
  const tones = Float32Array.from({ length: count }, (_, i) => {
    const s = Math.sin(i * 127.1) * 43758.5453;
    return s - Math.floor(s);
  });
  geometry.setAttribute("aSlot", new InstancedBufferAttribute(slots, 1));
  geometry.setAttribute("aTone", new InstancedBufferAttribute(tones, 1));
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  return { mesh, slots };
}
