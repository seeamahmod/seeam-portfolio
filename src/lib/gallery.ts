/** The work: screens standing in the dark studio. Each one lights the air behind it and the polished floor below. */
import { AdditiveBlending, DoubleSide, LinearMipmapLinearFilter, Mesh, PlaneGeometry, ShaderMaterial, Texture, Vector2 } from "three";
import { clamp, createStage, DISTANCE, HEIGHT, smooth, trackPointer } from "./stage";

export type Gallery = {
  /** at: which project is in front, 1.5 is halfway to the third. enter: 0 far away, 1 in place. */
  state: { at: number; enter: number };
  dispose: () => void;
};

const RATIO = 4 / 3;

const vertex = `
  uniform float uBend; varying vec2 vUv;
  void main() {
    vUv = uv; vec3 p = position;
    p.z += cos((uv.x - 0.5) * 3.1416) * uBend;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;

const rounded = `
  float corner(vec2 uv, vec2 size, float r) {
    vec2 d = abs(uv - 0.5) * size - size * 0.5 + r;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
  }`;

export function createGallery(canvas: HTMLCanvasElement, host: HTMLElement, images: HTMLImageElement[]): Gallery {
  const stage = createStage(canvas, 1.75);
  const { renderer, scene, camera } = stage;
  // Opaque, so the light can be added on top of the dark.
  renderer.setClearColor("#080605", 1);
  const pointer = trackPointer(host);
  const state = { at: 0, enter: 0 };
  let at = 0;
  let enter = 0;
  let speed = 0;

  const plane = new PlaneGeometry(1, 1, 24, 1);
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const size = { value: new Vector2(1, 1) };
  const bend = { value: 0 };

  const screens = images.map((image) => {
    const texture = new Texture(image);
    texture.minFilter = LinearMipmapLinearFilter;
    texture.anisotropy = anisotropy;
    const uniforms = { uImage: { value: texture }, uLight: { value: 0 }, uShine: { value: 0 }, uSize: size, uBend: bend };
    const make = (fragmentShader: string, options: object) =>
      new Mesh(plane, new ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader, transparent: true, depthWrite: false, ...options }));

    // The images are written straight to the screen, so their colours stay exact.
    const panel = make(
      `uniform sampler2D uImage; uniform float uLight, uShine; uniform vec2 uSize; varying vec2 vUv; ${rounded}
      void main() {
        float d = corner(vUv, uSize, 0.09), soft = fwidth(d);
        vec3 c = texture2D(uImage, vUv).rgb * uLight;
        float band = vUv.x + vUv.y * 0.35 - uShine;
        c += vec3(1.0, 0.75, 0.55) * exp(-band * band * 40.0) * 0.16;
        c += vec3(1.0, 0.5, 0.25) * smoothstep(-0.035, 0.0, d) * 0.35 * (0.25 + uLight * 0.5);
        gl_FragColor = vec4(c, 1.0 - smoothstep(-soft, soft, d));
      }`,
      {},
    );
    // The floor is polished, not a mirror: the reflection blurs and fades with distance.
    const mirror = make(
      `uniform sampler2D uImage; uniform float uLight; uniform vec2 uSize; varying vec2 vUv; ${rounded}
      void main() {
        float away = vUv.y, blur = 1.0 + away * 9.0;
        vec3 c = vec3(0.0);
        for (int i = -2; i <= 2; i++) c += textureLod(uImage, clamp(vUv + vec2(float(i) * 0.006 * blur, 0.0), 0.0, 1.0), 2.0 + away * 5.0).rgb;
        float d = corner(vUv, uSize, 0.09);
        gl_FragColor = vec4(c / 5.0 * uLight, (1.0 - smoothstep(-0.05 - away * 0.3, 0.02, d)) * 0.42 * pow(1.0 - away, 2.2));
      }`,
      { side: DoubleSide },
    );
    const glow = make(
      `uniform sampler2D uImage; uniform float uLight; varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        vec3 c = vec3(0.0);
        for (int i = 0; i < 9; i++) c += textureLod(uImage, clamp(vUv + (vec2(mod(float(i), 3.0), floor(float(i) / 3.0)) - 1.0) * 0.14, 0.05, 0.95), 8.0).rgb;
        c = mix(c / 9.0, vec3(0.95, 0.32, 0.08), 0.35);
        float fall = smoothstep(1.0, 0.0, length(p));
        gl_FragColor = vec4(c * fall * fall * 0.75 * uLight * uLight, 1.0);
      }`,
      { blending: AdditiveBlending },
    );
    scene.add(glow, mirror, panel);
    const screen = { texture, uniforms, panel, mirror, glow, ready: false };
    image.decode().then(
      () => {
        texture.needsUpdate = true;
        renderer.initTexture(texture);
        screen.ready = true;
      },
      () => {},
    );
    return screen;
  });

  let width = 1;
  let height = 1;
  let lift = 0;
  const layout = () => {
    const view = (HEIGHT * canvas.clientWidth) / canvas.clientHeight;
    const tall = view < HEIGHT * 1.4;
    height = Math.min(tall ? 4.6 : 6.1, (view * 0.86) / RATIO);
    width = height * RATIO;
    lift = tall ? 1.55 : 0.55;
    size.value.set(width, height);
  };

  stage.start(layout, (time, delta) => {
    pointer.update(delta);
    const before = at;
    at += (state.at - at) * (1 - Math.exp(-delta * 8));
    enter += (state.enter - enter) * (1 - Math.exp(-delta * 8));
    speed += ((at - before) / Math.max(delta, 0.001) - speed) * 0.12;
    bend.value = clamp(Math.abs(speed) * 0.28, 0, 0.9);
    const come = smooth(clamp(enter));
    const x = pointer.p.x * pointer.p.on;
    const y = pointer.p.y * pointer.p.on;

    screens.forEach(({ uniforms, panel, mirror, glow, ready }, i) => {
      const d = i - at;
      const side = Math.sign(d);
      const near = clamp(Math.abs(d));
      const far = Math.max(0, Math.abs(d) - 1);
      const visible = ready && Math.abs(d) < 4.2;
      panel.visible = mirror.visible = glow.visible = visible;
      if (!visible) return;

      const ease = smooth(near);
      const px = side * (ease * width * 0.94 + far * width * 0.42) * (1 + (1 - come) * 0.5);
      const pz = -ease * 3.4 - far * 1.6 - (1 - come) * 16;
      const float = Math.sin(time * 0.6 + i) * 0.05;
      const py = lift + float;
      const turn = -side * ease * 0.92 + x * 0.09 * (1 - near) + (1 - come) * 0.5;
      const floor = lift - height / 2 - 0.16;

      panel.position.set(px, py, pz);
      panel.rotation.set(-y * 0.05 * (1 - near), turn, 0);
      panel.scale.set(width, height, 1);
      mirror.position.set(px, 2 * floor - py, pz);
      mirror.rotation.set(0, turn, 0);
      mirror.scale.set(width, -height, 1);
      glow.position.set(px, py - height * 0.12, pz - 1.4);
      glow.scale.set(width * 2.3, height * 2.3, 1);
      const order = 100 - Math.round(Math.abs(d) * 10) * 3;
      glow.renderOrder = order - 400;
      mirror.renderOrder = order;
      panel.renderOrder = order + 1;

      uniforms.uLight.value = (1 - 0.8 * ease - far * 0.06) * (0.12 + 0.88 * come);
      uniforms.uShine.value = 0.6 + d * 1.6 + x * 0.35 + Math.sin(time * 0.3) * 0.1;
    });

    camera.position.set(x * 0.9, y * 0.35 + 0.15, DISTANCE);
    camera.lookAt(0, 0, 0);
  });

  return {
    state,
    dispose() {
      pointer.dispose();
      screens.forEach((s) => s.texture.dispose());
      stage.dispose();
    },
  };
}
