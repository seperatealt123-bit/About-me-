/** The official's desk: everything around the plate that is being banned. Top of the desk is y = 0. */
import { random } from "remotion";
import * as THREE from "three";
import { C, extrude, type V3 } from "../../three/kit";
import { Baked, ball, box, cyl, ring, shift, solid, turned } from "./bake";

const MAT: [number, number] = [6.5, 5.7];

const top = () => {
  const out: THREE.BufferGeometry[] = [];
  const tones = ["#f08a2c", "#e67c20", "#f59a3c", "#ea8426"];
  for (let i = -6; i <= 6; i++) {
    for (let j = -2; j <= 2; j++) {
      const z = j * 6.4 + (i % 2 ? 3.1 : 0);
      out.push(box([i * 1.5, -0.3, z], [1.485, 0.6, 6.37], tones[(i * 3 + j * 5 + 60) % 4], [0, 0, 0], 0.035));
    }
  }
  return out;
};

const mat = () => {
  const [w, d] = MAT;
  const out = [
    box([0, 0.02, 0], [w + 0.36, 0.14, d + 0.36], "#1457c9", [0, 0, 0], 0.07),
    box([0, 0.06, 0], [w, 0.14, d], "#35c3ff", [0, 0, 0], 0.06),
  ];
  for (let x = -3; x <= 3; x++) out.push(box([x * 0.9, 0.128, 0], [0.035, 0.02, d - 0.5], "#8fe2ff", [0, 0, 0], 0.005));
  for (let z = -2; z <= 2; z++) out.push(box([0, 0.128, z * 1.1], [w - 0.5, 0.02, 0.035], "#8fe2ff", [0, 0, 0], 0.005));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const tri = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.05, 0), new THREE.Vector2(0, 1.05)]);
    const g = extrude(tri, 0.06, 0.05, 3);
    // flat in the corner, right angle outward
    g.rotateX(-Math.PI / 2).rotateY(sz > 0 ? (sx < 0 ? 0 : Math.PI / 2) : sx < 0 ? -Math.PI / 2 : Math.PI);
    out.push(solid(g, C.gold, [sx * (w / 2 + 0.14), 0.12, sz * (d / 2 + 0.14)], [0, 0, 0]));
  }
  return out;
};

const sheetParts = (seed: string, accent: string) => [
  box([0, 0, 0], [1.5, 0.035, 2], "#ffffff", [0, 0, 0], 0.015),
  box([-0.2, 0.02, -0.72], [0.8, 0.025, 0.16], accent, [0, 0, 0], 0.01),
  ...Array.from({ length: 6 }, (_, i) => {
    const w = 0.7 + 0.5 * random(`${seed}l${i}`);
    return box([-0.62 + w / 2, 0.02, -0.38 + i * 0.2], [w, 0.022, 0.07], "#b9c4dd", [0, 0, 0], 0.01);
  }),
  cyl([0.45, 0.025, 0.72], 0.16, 0.16, 0.03, accent, [0, 0, 0], 20),
];

/** One loose form, blank but for bars. */
export const Sheet: React.FC<{ tone: 0 | 1 | 2 }> = ({ tone }) => (
  <Baked id={`sheet${tone}`} finish="matte" parts={() => sheetParts(`s${tone}`, [C.red, C.blue, C.green][tone])} />
);

const stack = (seed: string, n: number, folder: string) => () => {
  const out: THREE.BufferGeometry[] = [box([0, 0.05, 0], [1.75, 0.08, 2.25], folder, [0, 0, 0], 0.03)];
  for (let i = 0; i < n; i++) {
    const y = 0.13 + i * 0.1;
    const jog = (k: string) => (random(`${seed}${k}${i}`) - 0.5) * 0.16;
    const band = i % 5 === 3;
    out.push(box([jog("x"), y, jog("z")], band ? [1.72, 0.09, 2.2] : [1.52, 0.09, 2.02],
      band ? [C.red, C.yellow, C.green][i % 3] : i % 2 ? "#ffffff" : "#e8ecf6", [0, jog("r") * 0.9, 0], 0.025));
  }
  out.push(...shift(sheetParts(seed, C.red), [0.05, 0.13 + n * 0.1, 0], [0, random(seed) * 0.2, 0]));
  return out;
};

const inkPad = () => [
  box([0, 0.16, 0], [2.3, 0.32, 1.5], "#2a3040", [0, 0, 0], 0.1),
  box([0, 0.3, 0], [2.08, 0.1, 1.28], "#566079", [0, 0, 0], 0.04),
  box([0, 0.34, 0], [1.9, 0.16, 1.1], "#f20d06", [0, 0, 0], 0.07),
  ...shift([
    box([0, 0.75, 0], [2.3, 1.5, 0.2], "#2a3040", [0, 0, 0], 0.09),
    box([0, 0.75, 0.1], [1.9, 1.1, 0.06], "#ffffff", [0, 0, 0], 0.03),
    box([0, 0.75, -0.11], [1.5, 0.7, 0.05], C.red, [0, 0, 0], 0.02),
  ], [0, 0.2, -0.78], [-0.55, 0, 0]),
  ...[-0.75, 0.75].map((x) => cyl([x, 0.3, -0.78], 0.09, 0.09, 0.4, C.gold, [0, 0, Math.PI / 2], 16)),
];

const pencil = (color: string): THREE.BufferGeometry[] => [
  cyl([0, 0, 0], 0.1, 0.1, 1.7, color, [0, 0, 0], 6), cyl([0, 1, 0], 0.02, 0.1, 0.3, "#ffdca3", [0, 0, 0], 6),
  cyl([0, 1.12, 0], 0, 0.045, 0.12, "#22242f", [0, 0, 0], 6), cyl([0, -0.9, 0], 0.105, 0.105, 0.14, "#dfe5ef", [0, 0, 0], 16),
  cyl([0, -1.04, 0], 0.1, 0.1, 0.18, C.pink, [0, 0, 0], 16),
];

const penCup = () => [
  turned([0, 0, 0], [[0, 0], [0.5, 0], [0.56, 0.08], [0.56, 1.1], [0.5, 1.16], [0.44, 1.08], [0.44, 0.12], [0, 0.12]], "#2fc95b"),
  ring([0, 0.35, 0], 0.56, 0.05, "#ffffff"), ring([0, 0.85, 0], 0.56, 0.05, "#ffffff"),
  ...[[0.2, 0.1, 0.22, C.yellow], [-0.2, 0.16, -0.2, C.red], [0.02, -0.2, 0.05, C.blue], [-0.05, 0.2, 0.1, "#ffffff"]].map(([x, z, tilt, color]) =>
    shift(pencil(color as string), [x as number, 1.2, z as number], [(z as number) * 0.9, 0, -(tilt as number)])).flat(),
];

const mug = () => [
  turned([0, 0, 0], [[0, 0], [0.52, 0], [0.6, 0.1], [0.6, 1.02], [0.55, 1.08], [0.5, 1.02], [0.5, 0.86], [0, 0.86]], C.yellow),
  cyl([0, 0.88, 0], 0.5, 0.5, 0.04, "#6b3413"), cyl([0.12, 0.905, 0.08], 0.17, 0.2, 0.02, "#a8622c"),
  ring([0.66, 0.54, 0], 0.3, 0.095, C.yellow, [0, 0, 0]),
  cyl([0, 0.03, 0], 0.86, 0.8, 0.06, "#ffffff"),
];

const lamp = () => [
  turned([0, 0, 0], [[0, 0], [1, 0], [1.05, 0.12], [0.92, 0.26], [0.3, 0.36], [0, 0.36]], C.yellow),
  ring([0, 0.2, 0], 0.97, 0.05, "#ffffff"),
  cyl([0, 1.5, 0], 0.1, 0.1, 2.4, "#eef2f8"), ball([0, 2.75, 0], 0.24, C.gold),
  cyl([0.66, 3.35, 0.5], 0.09, 0.09, 1.95, "#eef2f8", [0.7, 0, -0.84]),
];
const lampShade = () => [
  turned([0, 0, 0], [[1.05, 0], [1.12, 0.03], [1.1, 0.12], [0.55, 0.95], [0.34, 1.06], [0.3, 1.3], [0, 1.34]], C.yellow),
  turned([0, 0, 0], [[0.5, 0.88], [1.04, 0.02]], "#fff3c0"),
  ring([0, 0.06, 0], 1.08, 0.07, "#ffffff"),
];

const gavel = () => [
  cyl([0, 0, 0], 0.36, 0.36, 1.1, "#9c4a1a", [0, 0, Math.PI / 2]),
  ...[-0.5, 0.5].map((x) => cyl([x, 0, 0], 0.44, 0.44, 0.26, "#b8632a", [0, 0, Math.PI / 2])),
  ...[-0.3, 0.3].map((x) => cyl([x, 0, 0], 0.39, 0.39, 0.1, C.gold, [0, 0, Math.PI / 2])),
  cyl([0, 0, 1.35], 0.1, 0.13, 2.1, "#b8632a", [Math.PI / 2, 0, 0]), cyl([0, 0, 2.4], 0.17, 0.15, 0.3, "#9c4a1a", [Math.PI / 2, 0, 0]),
];

const clip = (): THREE.BufferGeometry[] => {
  const t = 0.045;
  return [
    ring([0, 0, -0.3], 0.16, t, "#c4ccd8", [Math.PI / 2, 0, Math.PI], Math.PI), ring([0.04, 0, 0.3], 0.12, t, "#c4ccd8", [Math.PI / 2, 0, 0], Math.PI),
    ...[-0.16, 0.16].map((x) => cyl([x, 0, 0], t, t, 0.6, "#c4ccd8", [Math.PI / 2, 0, 0], 10)),
    cyl([-0.08, 0, 0.1], t, t, 0.4, "#c4ccd8", [Math.PI / 2, 0, 0], 10),
  ];
};

const stapler = () => [
  box([0, 0.1, 0], [0.6, 0.18, 2.1], "#22283a", [0, 0, 0], 0.08),
  box([0, 0.5, 0.05], [0.56, 0.36, 1.9], C.purple, [-0.12, 0, 0], 0.16),
  box([0, 0.3, 0.1], [0.4, 0.14, 1.8], "#dfe5ef", [-0.06, 0, 0], 0.04),
];

const plant = () => [
  turned([0, 0, 0], [[0, 0], [0.5, 0], [0.66, 0.8], [0.74, 0.84], [0.74, 1.02], [0.6, 1.02], [0.58, 0.9], [0, 0.9]], "#ff6a2a"),
  box([0, 1.5, 0], [0.62, 1.4, 0.62], "#2fc95b", [0, 0.4, 0], 0.28),
  box([0.46, 1.6, 0], [0.6, 0.28, 0.28], "#2fc95b", [0, 0, 0], 0.13), box([0.66, 1.85, 0], [0.28, 0.66, 0.28], "#2fc95b", [0, 0, 0], 0.13),
  box([0, 2.28, 0], [0.34, 0.2, 0.34], C.pink, [0, 0.4, 0], 0.09),
];

/** Props hop when the stamp lands; `jolt(i)` is the hop height of prop i. */
export const Desk: React.FC<{ jolt: (i: number) => number }> = ({ jolt }) => {
  const Hop: React.FC<{ i: number; at: V3; rot?: V3; scale?: number; children: React.ReactNode }> = ({ i, at, rot = [0, 0, 0], scale, children }) => {
    const h = jolt(i);
    return (
      <group position={[at[0], at[1] + h, at[2]]} rotation={[rot[0] + h * 0.15 * (i % 2 ? 1 : -1), rot[1] + h * 0.1, rot[2] + h * 0.12]} scale={scale}>
        {children}
      </group>
    );
  };
  return (
    <group>
      <Baked id="desk top" parts={top} />
      <Baked id="desk mat" parts={mat} />
      <Hop i={0} at={[3.1, 0, -8]} rot={[0, -0.25, 0]}><Baked id="stack a" finish="matte" parts={stack("a", 13, C.blue)} /></Hop>
      <Hop i={1} at={[-3.3, 0, 4.9]} rot={[0, 0.3, 0]}><Baked id="stack b" finish="matte" parts={stack("b", 8, C.green)} /></Hop>
      <Hop i={2} at={[-3.9, 0, -6.6]}>
        <Baked id="lamp" finish="gloss" parts={lamp} />
        <group position={[1.32, 3.75, 1.05]} rotation={[0.5, 0, 0.5]}>
          <Baked id="lamp shade" finish="gloss" parts={lampShade} />
          <mesh position={[0, 0.35, 0]}><sphereGeometry args={[0.36, 20, 14]} /><meshBasicMaterial color={[2.2, 1.9, 1.1]} /></mesh>
        </group>
      </Hop>
      <Hop i={3} at={[0.1, 0, 4.9]} rot={[0, 0.12, 0]}><Baked id="ink pad" finish="gloss" parts={inkPad} /></Hop>
      <Hop i={4} at={[2.95, 0, 4.2]}><Baked id="pen cup" finish="gloss" parts={penCup} /></Hop>
      <Hop i={5} at={[-3.35, 0, 7.5]}><Baked id="mug" finish="gloss" parts={mug} /></Hop>
      <Hop i={6} at={[1.9, 0.44, 6.6]} rot={[0, 0.9, 0]}><Baked id="gavel" finish="gloss" parts={gavel} /></Hop>
      <Hop i={7} at={[-1.1, 0, 7.4]} rot={[0, 1.25, 0]}><Baked id="stapler" finish="gloss" parts={stapler} /></Hop>
      <Hop i={8} at={[-3.5, 0, -3.5]} scale={0.8}><Baked id="plant" parts={plant} /></Hop>
      {([[-1.9, 3.5, 0.6], [-2.5, 3.35, 2], [1.75, 3.45, 2.6], [3.45, 2.3, 0.3], [-3.5, -2.3, 1.2], [3.5, -2.7, 2.2]] as const).map(([x, z, r], i) => (
        <Hop key={i} i={9 + i} at={[x, Math.abs(x) < 3 ? 0.1 : 0.06, z]} rot={[0, r, 0]}><Baked id="clip" finish="metal" parts={clip} /></Hop>
      ))}
    </group>
  );
};
