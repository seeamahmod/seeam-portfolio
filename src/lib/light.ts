/**
 * The hero and the closing: a dark studio with a louvred wall and a low sun behind it.
 * What stands in front is the portrait with the name behind it (in front of it on small screens), or painted words.
 *
 *  1. The louvres and the sun are drawn in 3D.
 *  2. Light streams out from the sun at a third of the resolution, blocked by the louvres and by what stands in front.
 *  3. Both are put together with the portrait, which gets a rim of the same light.
 */
import {
  BoxGeometry,
  CanvasTexture,
  HalfFloatType,
  Mesh,
  Object3D,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector4,
  WebGLRenderTarget,
} from "three";
import type { Paint } from "./lettering";
import { clamp, createSlats, createStage, DISTANCE, HEIGHT, trackPointer, travel } from "./stage";

/** Depth of the louvres and of the sun behind the person. */
const WALL_Z = -3;
const SUN_Z = -8;
const scaleAt = (z: number) => (DISTANCE - z) / DISTANCE;

const NOISE = `
  float hash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float smoke(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 19.0) * 0.15; }`;

const FULLSCREEN = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export type LightStage = {
  /** open: louvres let the sun in. key: light on the subject. flood: the sun takes over the screen. pan: the sun moves sideways. */
  state: { open: number; key: number; flood: number; pan: number };
  /** The name behind the person. apart: the two words leave to the sides. rise: how far each letter still sits below its line. */
  name: { apart: number; rise: number[] };
  dispose: () => void;
};

type Box = { x: number; y: number; width: number; height: number };
export type Letters = { font: string; front: boolean; first: number; boxes: (Box & { text: string })[] };
type Options = { host: HTMLElement } & ({ image: HTMLImageElement; box: () => Box; letters: () => Letters } | { paint: Paint });
const LETTERS = 10;

export function createLightStage(canvas: HTMLCanvasElement, { host, ...subject }: Options): LightStage {
  const stage = createStage(canvas, 1.75);
  const { renderer, scene, camera } = stage;
  const pointer = trackPointer(host);
  const state = { open: 0, key: 0, flood: 0, pan: 0 };
  const words = "paint" in subject;
  const sheet = document.createElement("canvas");
  const nameSheet = document.createElement("canvas");
  const nameTexture = new CanvasTexture(nameSheet);
  const name = { apart: 0, rise: Array<number>(LETTERS).fill(1) };
  let first = 0;

  const portrait = words ? new CanvasTexture(sheet) : new Texture(subject.image);
  portrait.colorSpace = SRGBColorSpace;
  portrait.needsUpdate = true;

  const sun = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      uniforms: { uCenter: { value: new Vector2() }, uPower: { value: 0 }, uSpread: { value: 1 } },
      vertexShader: `varying vec2 vAt; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        varying vec2 vAt; uniform vec2 uCenter; uniform float uPower, uSpread;
        void main() {
          float d = length((vAt - uCenter) * vec2(0.82, 1.0)) / uSpread;
          vec3 c = vec3(1.0, 0.42, 0.13) * 2.6 * exp(-d * d * 0.16) + vec3(0.9, 0.12, 0.012) * 1.5 * exp(-d * 0.42);
          gl_FragColor = vec4(c * uPower, 1.0);
        }`,
    }),
  );
  sun.position.z = SUN_Z;
  scene.add(sun);
  const sunUniforms = (sun.material as ShaderMaterial).uniforms;

  const louvre = new ShaderMaterial({
    uniforms: { uCenter: sunUniforms.uCenter, uPower: sunUniforms.uPower },
    vertexShader: `
      attribute float aTone; varying float vTone; varying vec3 vN, vWorld;
      void main() {
        vTone = aTone; vN = normalize(mat3(instanceMatrix) * normal);
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      varying float vTone; varying vec3 vN, vWorld; uniform vec2 uCenter; uniform float uPower;
      void main() {
        vec3 toSun = vec3(uCenter, ${SUN_Z.toFixed(1)}) - vWorld;
        float far = length(toSun.xy * vec2(1.0, 0.75));
        float graze = pow(1.0 - abs(vN.z), 1.5);
        float bounce = graze * exp(-far * 0.36) * smoothstep(${(WALL_Z + 0.9).toFixed(1)}, ${(WALL_Z - 0.9).toFixed(1)}, vWorld.z);
        vec3 metal = vec3(0.012, 0.0095, 0.009) * (0.7 + vTone * 0.6);
        gl_FragColor = vec4(metal + vec3(1.0, 0.2, 0.035) * bounce * 1.5 * uPower, 1.0);
      }`,
  });

  const view = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
  const rays = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const shared = {
    uView: { value: view.texture },
    uPortrait: { value: portrait },
    /** Portrait box in screen units: left, bottom, width, height. */
    uBox: { value: new Vector4(0, 0, 1, 1) },
    uTime: { value: 0 },
    uAspect: { value: 1 },
  };
  const pass = (material: ShaderMaterial) => {
    const s = new Scene();
    s.add(new Mesh(new PlaneGeometry(2, 2), material));
    return s;
  };

  const streaks = new ShaderMaterial({
    depthTest: false,
    uniforms: { ...shared, uSun: { value: new Vector2(0.5, 0.6) } },
    vertexShader: FULLSCREEN,
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D uView, uPortrait; uniform vec4 uBox; uniform vec2 uSun; uniform float uTime, uAspect;
      ${NOISE}
      const int STEPS = 44;
      void main() {
        vec2 stride = (uSun - vUv) * 0.92 / float(STEPS);
        vec2 at = vUv + stride * hash(gl_FragCoord.xy);
        vec3 sum = vec3(0.0); float fade = 1.0;
        for (int i = 0; i < STEPS; i++) {
          vec2 q = (at - uBox.xy) / uBox.zw;
          float inside = step(0.0, q.x) * step(q.x, 1.0) * step(q.y, 1.0);
          float body = textureLod(uPortrait, clamp(q, vec2(0.0, 0.03), vec2(1.0)), 0.0).a * inside;
          sum += textureLod(uView, at, 0.0).rgb * (1.0 - body) * fade;
          fade *= 0.972; at += stride;
        }
        float haze = 0.55 + 0.9 * smoke(vec2(vUv.x * uAspect * 2.2 - uTime * 0.035, vUv.y * 2.2 + uTime * 0.02));
        gl_FragColor = vec4(sum / float(STEPS) * haze, 1.0);
      }`,
  });

  const finish = new ShaderMaterial({
    depthTest: false,
    uniforms: { ...shared, uRays: { value: rays.texture }, uWords: { value: words ? 1 : 0 }, uKey: { value: 0 }, uFlood: { value: 0 },
      uName: { value: nameTexture }, uFront: { value: 0 }, uLetter: { value: Array.from({ length: LETTERS }, () => new Vector4()) }, uMove: { value: Array.from({ length: LETTERS }, () => new Vector2()) },
    },
    vertexShader: FULLSCREEN,
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D uView, uRays, uPortrait; uniform vec4 uBox; uniform float uTime, uAspect, uKey, uFlood, uWords;
      uniform sampler2D uName; uniform vec4 uLetter[10]; uniform vec2 uMove[10]; uniform float uFront;
      ${NOISE}
      // One lamp, one colour: brightness runs from black through ember and brand orange to a hot core.
      vec3 glow(float light) {
        float t = 1.0 - exp(-light * 1.15);
        vec3 c = mix(vec3(0.028, 0.02, 0.018), vec3(0.32, 0.066, 0.012), smoothstep(0.0, 0.3, t));
        c = mix(c, vec3(0.867, 0.29, 0.086), smoothstep(0.2, 0.62, t));
        return mix(c, vec3(1.0, 0.69, 0.4), smoothstep(0.66, 1.0, t));
      }
      vec3 screen(vec3 x) { return mix(x * 12.92, 1.055 * pow(max(x, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, x)); }
      float body(vec2 q) { return textureLod(uPortrait, clamp(q, vec2(0.0, 0.03), vec2(1.0)), 0.0).a; }
      // Each letter shows through its own window: it slides up into it, and the window moves with the word.
      float lettering(vec2 at) {
        float ink = 0.0;
        for (int i = 0; i < 10; i++) {
          vec4 w = uLetter[i];
          vec2 p = at - vec2(uMove[i].x, 0.0);
          vec2 s = p + vec2(0.0, uMove[i].y * (w.w - w.y));
          if (p.x > w.x && p.x < w.z && p.y > w.y && s.y < w.w) ink = max(ink, textureLod(uName, s, 0.0).a);
        }
        return ink;
      }
      void main() {
        float beam = texture2D(uRays, vUv).r;
        float lift = 1.0 + uFlood * 0.8;
        vec3 color = glow((texture2D(uView, vUv).r * 0.7 + beam * beam * 1.5 + beam * 0.4) * lift);

        // The room falls into the dark towards the floor. The name does not, it has to stay readable.
        float dusk = mix(1.0, smoothstep(-0.25, 0.42, vUv.y), 0.75 * (1.0 - uFlood));
        color *= dusk;

        vec2 q = (vUv - uBox.xy) / uBox.zw;
        float ink = uWords < 0.5 ? lettering(vUv) : 0.0;
        vec3 paint = vec3(1.0, 0.985, 0.97);
        if (ink > 0.0 && uFront < 0.5) {
          // He stands close to the letters, so they darken softly right around him.
          float near = 0.0;
          for (int i = 0; i < 24; i++) {
            float a = float(i) * 2.4;
            vec2 o = q + vec2(cos(a) - 0.3, (sin(a) + 0.3) * uBox.z * uAspect / uBox.w) * 0.006 * sqrt(float(i) + 0.5);
            near += body(o) * step(0.0, o.x) * step(o.x, 1.0) * step(o.y, 1.0);
          }
          color = mix(color, paint * (1.0 - near * 0.012), ink);
        }
        // Below the photo the shirt simply continues into the dark.
        if (q.x > 0.0 && q.x < 1.0 && q.y < 1.0) {
          vec4 photo = textureLod(uPortrait, clamp(q, vec2(0.0, 0.03), vec2(1.0)), 0.0);
          // Studio grade: a soft key from the left, falling into the dark towards the chest.
          vec3 skin = photo.rgb;
          skin = mix(vec3(dot(skin, vec3(0.2126, 0.7152, 0.0722))), skin, 0.9);
          float key = mix(1.2, 0.34, smoothstep(0.38, 0.72, q.x)) * smoothstep(0.02, 0.62, q.y);
          skin = mix(screen(skin * key * uKey * 1.05), vec3(1.0, 0.985, 0.97) * uKey, uWords);
          // The sun wraps around the outline: strongest where the body ends.
          float open = 0.0;
          for (int i = 0; i < 10; i++) {
            float a = float(i) * 0.6283;
            vec2 o = vec2(cos(a), sin(a) * uBox.z * uAspect / uBox.w);
            open += (2.0 - body(q + o * 0.007) - body(q + o * 0.022)) * (0.65 + 0.35 * sin(a));
          }
          open = pow(clamp(open / 13.0, 0.0, 1.0), 1.4) * mix(smoothstep(0.2, 0.62, q.y), 1.0, uWords);
          vec3 rim = vec3(1.0, 0.42, 0.16) * clamp(open * beam * 1.7 * lift, 0.0, 1.0);
          skin = 1.0 - (1.0 - skin) * (1.0 - rim);
          color = mix(color, skin * dusk, photo.a);
          // Haze between the person and the lens.
          color = 1.0 - (1.0 - color) * (1.0 - vec3(0.867, 0.29, 0.086) * beam * 0.1 * lift * photo.a);
        }
        if (uFront > 0.5) color = mix(color, paint, ink);
        color += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.035;
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
  const streakScene = pass(streaks);
  const finishScene = pass(finish);

  let slats: ReturnType<typeof createSlats> | null = null;
  let half = 1;
  let pitch = 1;
  let rest = new Vector4();
  const dummy = new Object3D();

  const layout = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const width = (HEIGHT * w) / h;
    const grow = scaleAt(WALL_Z);
    half = (width / 2) * grow;
    pitch = (clamp(w / 15, 44, 128) / h) * HEIGHT * grow;
    if (slats) {
      scene.remove(slats.mesh);
      slats.mesh.geometry.dispose();
      slats.mesh.dispose();
    }
    slats = createSlats(new BoxGeometry(pitch * 1.01, HEIGHT * grow * 1.2, pitch * 0.05), louvre, Math.ceil((half * 2) / pitch) + 5, pitch);
    slats.mesh.position.z = WALL_Z;
    scene.add(slats.mesh);
    sun.scale.set(width * scaleAt(SUN_Z) * 1.4, HEIGHT * scaleAt(SUN_Z) * 1.4, 1);

    if (words) {
      const density = Math.min(2, 3072 / w);
      sheet.width = Math.round(w * density);
      sheet.height = Math.round(h * density);
      const ctx = sheet.getContext("2d")!;
      ctx.scale(density, density);
      ctx.fillStyle = "#fff";
      subject.paint(ctx, w, h);
      // The sheet may have changed size, which a texture cannot do in place.
      portrait.dispose();
      portrait.needsUpdate = true;
    }
    const b = words ? { x: 0, y: 0, width: w, height: h } : subject.box();
    rest = new Vector4(b.x / w, 1 - (b.y + b.height) / h, b.width / w, b.height / h);
    if (!words) {
      const { font, front, first: count, boxes } = subject.letters();
      finish.uniforms.uFront.value = front ? 1 : 0;
      first = count;
      const density = Math.min(2, 3840 / w);
      nameSheet.width = Math.round(w * density);
      nameSheet.height = Math.round(h * density);
      const ctx = nameSheet.getContext("2d")!;
      ctx.scale(density, density);
      ctx.font = font;
      ctx.fillStyle = "#fff";
      boxes.forEach((l, i) => {
        ctx.fillText(l.text, l.x, l.y + l.height);
        // Round letters reach a little past the line, so the window gets a margin.
        const spare = l.height * 0.03;
        finish.uniforms.uLetter.value[i].set(l.x / w, 1 - (l.y + l.height + spare) / h, (l.x + l.width) / w, 1 - (l.y - spare) / h);
      });
      nameTexture.dispose();
      nameTexture.needsUpdate = true;
    }
    shared.uAspect.value = w / h;
    const size = renderer.getDrawingBufferSize(new Vector2());
    view.setSize(size.x, size.y);
    rays.setSize(Math.ceil(size.x / 3), Math.ceil(size.y / 3));
  };

  const frame = (time: number, delta: number) => {
    if (!slats) return;
    pointer.update(delta);
    const x = pointer.p.x * pointer.p.on;
    const y = pointer.p.y * pointer.p.on;
    const { mesh, slots } = slats;
    const { open, key, flood } = state;

    // The sun hangs behind the head and leans towards the pointer.
    const head = (rest.x + rest.z * 0.5 - 0.5) * half * 2;
    const height = (rest.y + rest.w * (words ? 0.62 : 0.74) - 0.5) * HEIGHT;
    const sway = Math.sin(time * 0.22) * 0.5;
    const sx = head + sway + x * half * 0.32 + state.pan * half;
    const sy = height + y * 0.9;
    sunUniforms.uCenter.value.set(sx * scaleAt(SUN_Z), sy * scaleAt(SUN_Z));
    sunUniforms.uPower.value = clamp(open * 1.6) * (1 + flood * 1.6);
    sunUniforms.uSpread.value = 1 + flood * 3;
    streaks.uniforms.uSun.value.set(0.5 + sx / ((half * 2) / scaleAt(WALL_Z)), 0.5 + sy / HEIGHT);

    for (let i = 0; i < slots.length; i++) {
      const out = Math.min(1, Math.abs(slots[i] - head) / half);
      const near = Math.exp(-(((slots[i] - x * half) / (pitch * 1.6)) ** 2)) * pointer.p.on;
      const angle = 1.22 - out * 0.62 + near * 0.3 + Math.sin(time * 0.5 + i * 0.7) * 0.05;
      const side = slots[i] < head ? 1 : -1;
      dummy.rotation.y = side * Math.min(Math.PI / 2, angle * travel(open, out, 0.9) + flood * 0.8);
      dummy.position.x = slots[i];
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    // The person is closest to the lens, so they shift the most.
    camera.position.set(x * 0.5, y * 0.25, DISTANCE);
    camera.lookAt(0, 0, WALL_Z);
    const zoom = 1 + (1 - open) * 0.05 + flood * 0.16;
    shared.uBox.value.set(rest.x + (rest.z * (1 - zoom)) / 2 - x * 0.008, rest.y + rest.w * 0.5 * (1 - zoom) - y * 0.006 - flood * 0.05, rest.z * zoom, rest.w * zoom);
    shared.uTime.value = time;
    name.rise.forEach((rise, i) => finish.uniforms.uMove.value[i].set((i < first ? -0.55 : 0.55) * name.apart - x * 0.003, rise));
    finish.uniforms.uKey.value = key;
    finish.uniforms.uFlood.value = flood;
  };

  const draw = () => {
    renderer.setRenderTarget(view);
    renderer.render(scene, camera);
    renderer.setRenderTarget(rays);
    renderer.render(streakScene, flat);
    renderer.setRenderTarget(null);
    renderer.render(finishScene, flat);
  };

  stage.start(layout, frame, draw);

  return {
    state,
    name,
    dispose() {
      nameTexture.dispose();
      pointer.dispose();
      portrait.dispose();
      view.dispose();
      rays.dispose();
      for (const s of [streakScene, finishScene]) (s.children[0] as Mesh).geometry.dispose();
      streaks.dispose();
      finish.dispose();
      stage.dispose();
    },
  };
}
