/**
 * The services: 26 pieces that rebuild themselves into what each service delivers.
 * A phone screen, a web page, a set of components and a logo mark.
 */
import {
  Color,
  DirectionalLight,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, createStage, DISTANCE, HEIGHT, smooth, trackPointer } from "./stage";

const COUNT = 26;
const ORANGE = "#e0420c";
const WHITE = "#fffaf4";
const DARK = "#2a1b15";

/** x, y, z, width, height, depth, colour */
type Piece = [number, number, number, number, number, number, string];

const phone: Piece[] = [
  [0, 0, 0, 3.5, 6.6, 0.36, DARK],
  [-1.1, 2.72, 0.32, 0.62, 0.2, 0.16, WHITE],
  [1.22, 2.72, 0.32, 0.42, 0.42, 0.2, ORANGE],
  [0, 1.42, 0.5, 2.95, 1.75, 0.34, ORANGE],
  [-0.75, 1.78, 0.78, 1.0, 0.18, 0.14, WHITE],
  [-0.45, 1.42, 0.78, 1.6, 0.34, 0.14, WHITE],
  [-0.85, 0.92, 0.78, 0.8, 0.16, 0.14, WHITE],
  ...[0, 1, 2, 3, 4, 5].map((i): Piece => [-1.2 + i * 0.48, -0.55 + [0.3, 0.5, 0.38, 0.72, 0.56, 0.85][i] / 2 - 0.2, 0.4, 0.3, [0.3, 0.5, 0.38, 0.72, 0.56, 0.85][i], 0.26, i === 5 ? ORANGE : WHITE]),
  ...[0, 1, 2].flatMap((i): Piece[] => [
    [0, -1.2 - i * 0.6, 0.34, 2.95, 0.48, 0.2, "#33261f"],
    [-1.2, -1.2 - i * 0.6, 0.52, 0.28, 0.28, 0.16, ORANGE],
    [-0.2, -1.2 - i * 0.6, 0.52, 1.3 - i * 0.2, 0.13, 0.12, WHITE],
  ]),
  [0, -2.98, 0.42, 1.3, 0.12, 0.14, WHITE],
  [1.2, -1.2, 0.52, 0.26, 0.13, 0.12, WHITE],
  [1.2, -1.8, 0.52, 0.26, 0.13, 0.12, WHITE],
  [1.2, -2.4, 0.52, 0.26, 0.13, 0.12, WHITE],
];

const page: Piece[] = [
  [0, 0, 0, 7.4, 5, 0.3, DARK],
  [0, 2.18, 0.26, 7, 0.36, 0.18, "#33261f"],
  [-3.25, 2.18, 0.42, 0.16, 0.16, 0.14, ORANGE],
  [-2.98, 2.18, 0.42, 0.16, 0.16, 0.14, WHITE],
  [-2.71, 2.18, 0.42, 0.16, 0.16, 0.14, WHITE],
  [0.3, 2.18, 0.42, 2.8, 0.15, 0.12, WHITE],
  [-1.95, 1.35, 0.4, 2.9, 0.36, 0.22, WHITE],
  [-2.25, 0.84, 0.4, 2.3, 0.36, 0.22, WHITE],
  [-2.25, 0.4, 0.34, 2.3, 0.12, 0.14, "#8d7d73"],
  [-2.75, -0.08, 0.46, 1.3, 0.4, 0.26, ORANGE],
  [1.85, 0.75, 0.52, 3.2, 2.15, 0.36, ORANGE],
  [1.2, 0.45, 0.86, 1.1, 1.1, 0.3, WHITE],
  [2.55, 1.15, 0.82, 0.9, 0.5, 0.22, DARK],
  [2.55, 0.35, 0.82, 0.9, 0.8, 0.22, WHITE],
  ...[0, 1, 2].flatMap((i): Piece[] => [
    [-2.35 + i * 2.35, -1.45, 0.34, 2.15, 1.55, 0.24, "#33261f"],
    [-2.35 + i * 2.35, -1.12, 0.54, 1.85, 0.62, 0.2, i === 1 ? ORANGE : WHITE],
    [-2.7 + i * 2.35, -1.68, 0.5, 1.15, 0.14, 0.12, WHITE],
    [-2.85 + i * 2.35, -1.95, 0.5, 0.85, 0.1, 0.12, "#8d7d73"],
  ]),
];

const kit: Piece[] = (() => {
  // Column, row, columns wide, rows high. Six by five units, filled without gaps.
  const cells: [number, number, number, number, string][] = [
    [0, 0, 2, 1, ORANGE], [2, 0, 1, 1, WHITE], [3, 0, 1, 1, DARK], [4, 0, 2, 2, ORANGE],
    [0, 1, 1, 1, WHITE], [1, 1, 1, 2, DARK], [2, 1, 2, 1, WHITE],
    [0, 2, 1, 1, ORANGE], [2, 2, 1, 1, ORANGE], [3, 2, 1, 1, WHITE], [4, 2, 1, 1, DARK], [5, 2, 1, 1, WHITE],
    [0, 3, 2, 1, WHITE], [2, 3, 2, 2, DARK], [4, 3, 1, 1, ORANGE], [5, 3, 1, 1, DARK],
    [0, 4, 1, 1, DARK], [1, 4, 1, 1, ORANGE], [4, 4, 2, 1, WHITE],
  ];
  const u = 1.12;
  const tiles = cells.map(([c, r, w, h, color], i): Piece => [(c + w / 2 - 3) * u, (2.5 - r - h / 2) * u, ((i * 7) % 5) * 0.16, w * u - 0.12, h * u - 0.12, 0.5, color]);
  const at = (c: number, r: number) => [(c - 3) * u, (2.5 - r) * u] as const;
  // Details that turn tiles into components: a toggle, a slider, an avatar, a button label.
  const detail = (c: number, r: number, w: number, h: number, color: string): Piece => [...at(c, r), 1.0, w, h, 0.2, color];
  return [...tiles, detail(1, 0.5, 1.1, 0.14, WHITE), detail(5, 1, 0.9, 0.9, WHITE), detail(2.6, 1.5, 0.5, 0.5, ORANGE), detail(3, 4, 1.5, 0.16, ORANGE), detail(3.35, 4, 0.42, 0.42, WHITE), detail(1, 3.5, 1.3, 0.16, DARK), detail(4.7, 4.5, 0.4, 0.4, ORANGE)];
})();

/** Thirteen slats cut into a disc, split by a wave: an S, and the wall this site is built from. */
const mark: Piece[] = Array.from({ length: 13 }, (_, i) => {
  const x = (i - 6) * 0.5;
  const half = Math.sqrt(3.35 ** 2 - x * x);
  const cut = Math.sin((x / 3.35) * Math.PI) * 1.35;
  const top = half - cut - 0.1;
  const bottom = half + cut - 0.1;
  return [
    [x, cut + 0.1 + top / 2, 0.25 * Math.cos(x), 0.38, Math.max(top, 0.1), 0.7, ORANGE],
    [x, cut - 0.1 - bottom / 2, -0.25 * Math.cos(x), 0.38, Math.max(bottom, 0.1), 0.7, WHITE],
  ] as Piece[];
}).flat();

const SHAPES = [phone, page, kit, mark];

export type Objects = { state: { at: number; enter: number }; dispose: () => void };

export function createObjects(canvas: HTMLCanvasElement, host: HTMLElement, slot: () => { top: number; bottom: number }): Objects {
  const stage = createStage(canvas, 1.75);
  const { renderer, scene, camera } = stage;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const pointer = trackPointer(host);
  const state = { at: 0, enter: 0 };

  // Studio lights as a reflection map: a warm wall behind, a white softbox above left, thin strips for edges.
  const room = new Scene();
  const lamp = (color: string, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.background = new Color("#0a0605");
  lamp("#ffffff", 5, 7, 4, -6, 7, 6);
  lamp("#ff4a0c", 5, 5, 12, 9, 1, -5);
  lamp("#ff4a0c", 4, 4, 12, -10, 0, -4);
  lamp("#ffffff", 7, 0.7, 10, 7, 1, 7);
  lamp("#ff7a3c", 2, 12, 5, 0, -8, 2);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.03);
  scene.environment = env.texture;
  room.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  pmrem.dispose();

  // Corners keep the same radius whatever the size of the piece.
  const radius = 0.055;
  const geometry = new RoundedBoxGeometry(1, 1, 1, 3, radius);
  const sizes = new InstancedBufferAttribute(new Float32Array(COUNT * 3), 3);
  geometry.setAttribute("aBox", sizes);
  const material = new MeshPhysicalMaterial({ roughness: 0.34, metalness: 0.08, clearcoat: 0.7, clearcoatRoughness: 0.18 });
  const resize = (shader: { vertexShader: string }) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aBox;")
      .replace(
        "#include <begin_vertex>",
        `vec3 inner = clamp(position, -${(0.5 - radius).toFixed(4)}, ${(0.5 - radius).toFixed(4)});
        vec3 transformed = inner / ${(0.5 - radius).toFixed(4)} * max(aBox * 0.5 - ${radius}, 0.0) + (position - inner);`,
      );
  };
  material.onBeforeCompile = resize;
  const mesh = new InstancedMesh(geometry, material, COUNT);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const group = new Group();
  group.add(mesh);
  scene.add(group);

  const key = new DirectionalLight("#fff4ea", 2.6);
  key.position.set(-6, 9, 11);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
  key.shadow.bias = -0.004;
  key.shadow.intensity = 0.6;
  key.shadow.radius = 4;
  key.shadow.normalBias = 0.07;
  const back = new PointLight("#ff4d10", 230, 40);
  back.position.set(8, 3, -5);
  scene.add(key, key.target, back);

  const colors = SHAPES.map((shape) => shape.map((p) => new Color(p[6])));
  const dummy = new Object3D();
  const tint = new Color();
  let scale = 1;
  let restX = 0;
  let restY = 0;
  let at = 0;
  let enter = 0;

  const layout = () => {
    const view = (HEIGHT * canvas.clientWidth) / canvas.clientHeight;
    const tall = view < HEIGHT;
    scale = Math.min(1, (view * 0.44) / 7.4);
    restX = tall ? 0 : view * 0.235;
    restY = 0;
    if (tall) {
      // Tall screens: the object lives between the heading and the list.
      const { top, bottom } = slot();
      const unit = HEIGHT / canvas.clientHeight;
      scale = Math.min((view * 0.78) / 7.4, ((bottom - top) * unit) / 7.6);
      restY = HEIGHT / 2 - ((top + bottom) / 2) * unit;
    }
  };

  stage.start(layout, (time, delta) => {
    pointer.update(delta);
    at += (state.at - at) * (1 - Math.exp(-delta * 6));
    enter += (state.enter - enter) * (1 - Math.exp(-delta * 5));
    const from = Math.min(Math.floor(at), SHAPES.length - 2);
    const move = at - from;
    const x = pointer.p.x * pointer.p.on;
    const y = pointer.p.y * pointer.p.on;

    for (let i = 0; i < COUNT; i++) {
      const a = SHAPES[from][i];
      const b = SHAPES[from + 1][i];
      const wait = ((i * 11) % COUNT) / COUNT;
      const t = smooth(clamp(move * 1.6 - wait * 0.6));
      const lerp = (k: 0 | 1 | 2 | 3 | 4 | 5) => a[k] + (b[k] - a[k]) * t;
      const arc = Math.sin(t * Math.PI);
      const spin = i % 2 ? 1 : -1;
      const gone = 1 - smooth(clamp(enter * 1.5 - wait * 0.5));
      dummy.position.set(lerp(0) * (1 + arc * 0.35 + gone * 1.6), lerp(1) * (1 + arc * 0.25 + gone * 1.4), lerp(2) + arc * (1.4 + wait * 2.2) + gone * (wait * 9 - 3) + Math.sin(time * 0.9 + i) * 0.03);
      dummy.rotation.set(arc * spin * 0.7 + gone * 2 * spin, t * Math.PI * spin + gone * 2.4, arc * 0.4 * spin);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      sizes.setXYZ(i, lerp(3), lerp(4), lerp(5));
      mesh.setColorAt(i, tint.copy(colors[from][i]).lerp(colors[from + 1][i], t));
    }
    mesh.instanceMatrix.needsUpdate = true;
    sizes.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    group.scale.setScalar(scale);
    group.position.set(restX, restY + Math.sin(time * 0.7) * 0.08, 0);
    group.rotation.set(0.16 - y * 0.18, -0.5 + x * 0.35 + Math.sin(time * 0.35) * 0.1, 0.03);
    camera.position.set(0, 0, DISTANCE);
  });

  return {
    state,
    dispose() {
      pointer.dispose();
      env.dispose();
      mesh.dispose();
      stage.dispose();
    },
  };
}
