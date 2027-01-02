/**
 * The ad's beach after sundown, for the end card: a glowing stepped sky and sun up top,
 * and a calm dark sea below the horizon for the text lines to sit on.
 */
import { random } from "remotion";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { C, cached, type V3 } from "../../three/kit";
import { coinGeometry } from "./Burst";
import { Baked, ball, block, box, Many, solid, type Item } from "../stamp/bake";

const SEA = -2.9;
const mix = (a: string, b: string, t: number) =>
  `#${new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHexString()}`;

const BANDS = ["#ff9a2e", "#ff7434", "#ff4f57", "#ef3a86", "#c532ae", "#9430c9", "#6b2ccb", "#4b27b4", "#38209a", "#2b1a82"];
const sky = () => BANDS.map((color, i) =>
  solid(new THREE.CircleGeometry(i === BANDS.length - 1 ? 90 : 7.2 + i * 2.3, 80), color, [0, 0, -i * 0.3], [0, 0, 0]));

const rays = () => cached("dusk rays", () => {
  const spokes = Array.from({ length: 16 }, (_, i) => new THREE.CircleGeometry(60, 2, (i / 16) * Math.PI * 2, Math.PI / 16));
  return mergeGeometries(spokes);
});

const hills = () => [-1, 1].flatMap((side) => Array.from({ length: 10 }, (_, i) => {
  const h = (1 + 2.1 * random(`hill${side}${i}`)) * Math.min(1, 0.35 + i * 0.28);
  return box([side * (6.2 + i * 1.7), h / 2, -(i % 3)], [2, h, 1.6], i % 2 ? "#4a1f96" : "#571f9f", [0, 0, 0], 0.25);
}));

const Sea: React.FC<{ frame: number }> = ({ frame }) => {
  const waves: Item[] = [];
  const glints: Item[] = [];
  let z = 15;
  for (let row = 0; row < 33; row++) {
    const far = row / 32;
    const depth = 0.65 + row * 0.055;
    const w = 1.3 + row * 0.1;
    z -= depth * 0.9;
    for (let i = -9; i <= 9; i++) {
      const x = i * w * 0.97 + (row % 2) * w * 0.5;
      const swell = Math.sin(x * 0.6 + row * 1.2 + frame * 0.07);
      const tone = mix(mix("#1b1684", "#5a2ce0", far * 1.2 - 0.15), mix("#151062", "#3a1cb4", far), 0.5 + 0.5 * swell);
      const path = Math.max(0, 1 - Math.abs(x) / (2 + far * 3)) * Math.max(0, far - 0.5) * 2.6;
      waves.push({ at: [x, SEA - 0.45 + 0.1 * swell, z], scale: [w, 0.9, depth], color: mix(tone, "#ff7a3a", path) });
    }
    // Sun glitter stays near the horizon, clear of the lettering.
    for (let i = 0; i < 5; i++) {
      const on = far < 0.55 ? 0 : Math.max(0, Math.sin(frame * 0.13 + row * 2.1 + i * 1.7));
      glints.push({ at: [(random(`dg${row}-${i}`) - 0.5) * (3 + far * 3), SEA + 0.13, z], scale: [0.01 + on * 1.3, 0.05, 0.14], color: i % 2 ? "#ffd27a" : "#ff9a5a" });
    }
  }
  return (
    <>
      <Many geometry={block([1, 1, 1], 0.16)} items={waves} finish="matte" shadow={false} />
      <Many geometry={block([1, 1, 1], 0.3)} items={glints.map((g) => ((g.scale as V3)[0] < 0.02 ? { ...g, scale: 0.001 } : g))} finish="glow" shadow={false} />
    </>
  );
};

/** Waterline and sand at the very bottom of the tall format, below the last text line. */
const shore = () => [
  box([0, SEA - 0.35, 17.1], [14, 0.9, 6], "#6a2aa8", [0, 0, 0], 0.2),
  ...Array.from({ length: 30 }, (_, i) => {
    const r = 0.05 + 0.06 * random(`grain${i}`);
    return ball([(random(`gx${i}`) - 0.5) * 4.4, SEA + 0.09, 14.8 + random(`gz${i}`) * 2.6], r, i % 2 ? "#9a4fd6" : "#5a2296");
  }),
  ...[0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    return box([-0.95 + Math.cos(a) * 0.1, SEA + 0.15, 15.05 + Math.sin(a) * 0.1], [0.23, 0.08, 0.1], C.pink, [0, -a, 0], 0.035);
  }),
];
const coins: Item[] = [[0.78, 15.1, 0.05], [1.06, 15.25, 0.05], [0.93, 15.18, 0.11], [0.3, 15.5, 0.05]].map(([x, z, y], i) => ({
  at: [x, SEA + 0.1 + y, z], rot: [-Math.PI / 2 + 0.12 * (i % 2), 0, i], scale: 0.4, color: i % 2 ? C.yellow : C.gold,
}));
const Foam: React.FC<{ frame: number }> = ({ frame }) => (
  <Many geometry={block([1, 1, 1], 0.26)} finish="matte" shadow={false} items={Array.from({ length: 25 }, (_, i): Item => ({
    at: [(i - 12) * 0.25, SEA + 0.08, 14.25 + Math.sin(frame * 0.06 + i * 0.55) * 0.08],
    scale: [0.3, 0.1, 0.17 + 0.1 * random(`foam${i}`)], color: i % 3 ? "#d9c4ff" : "#b79bf5",
  }))} />
);

const PALM = { trunk: ["#3b1a78", "#4a2290"], leaf: ["#2c1a7a", "#40259c", "#5a30bd"] };
const H = 6.4;
const lean = (t: number) => 1.3 * t * t;
const trunk = () => Array.from({ length: 13 }, (_, i) => {
  const t = (i + 0.5) / 13;
  const tilt = -Math.atan((2.6 * t) / H);
  return [
    box([lean(t), H * t, 0], [0.56 - 0.018 * i, H / 13 + 0.06, 0.56 - 0.018 * i], PALM.trunk[i % 2], [0, 0, tilt], 0.08),
    box([lean(t), H * t + H / 26, 0], [0.68 - 0.018 * i, 0.13, 0.68 - 0.018 * i], "#6a2fae", [0, 0, tilt], 0.05),
  ];
}).flat();
/** Arching frond along +x with saw-tooth leaflets, like the palm in the logo. */
const frond = () => {
  const out: THREE.BufferGeometry[] = [];
  let [x, y] = [0, 0];
  for (let i = 0; i < 8; i++) {
    const a = 0.6 - i * 0.24;
    const reach = [0.4, 0.62, 0.74, 0.74, 0.66, 0.52, 0.36, 0.2][i];
    const [cx, cy] = [x + Math.cos(a) * 0.23, y + Math.sin(a) * 0.23];
    out.push(box([cx, cy, 0], [0.52, 0.12, 0.13], "#7a3cd6", [0, 0, a], 0.04));
    for (const s of [-1, 1]) out.push(box([cx + 0.12, cy - 0.08, s * reach * 0.48], [0.36, 0.1, reach * 1.1], PALM.leaf[i % 3], [s * 0.45, -s * 0.55, a], 0.04));
    x += Math.cos(a) * 0.46;
    y += Math.sin(a) * 0.46;
  }
  return out;
};

const Palm: React.FC<{ at: V3; mirror?: boolean; scale: number; frame: number }> = ({ at, mirror, scale, frame }) => (
  <group position={at} rotation={[0, mirror ? Math.PI : 0, Math.sin(frame * 0.05 + at[0]) * 0.012]} scale={scale}>
    <Baked id="dusk trunk" parts={trunk} />
    <group position={[lean(1), H, 0]}>
      {Array.from({ length: 10 }, (_, i) => (
        <group key={i} rotation={[0, (i / 10) * Math.PI * 2 + 0.2, 0.05 + 0.26 * (i % 2) + 0.045 * Math.sin(frame * 0.09 + i * 1.9)]}>
          <Baked id="dusk frond" parts={frond} />
        </group>
      ))}
      <Baked id="dusk coconuts" parts={() => [[0.2, 0.16], [-0.18, 0.2], [0, -0.24]].map(([x, z]) => ball([x, -0.16, z], 0.2, "#7a2f86"))} />
    </group>
  </group>
);

export const DuskBay: React.FC<{ frame: number; palmX: number }> = ({ frame, palmX }) => (
  <group>
    <group position={[0, 0.2, -30]}>
      <group position={[0, 0, -2]}><Baked id="dusk sky" parts={sky} finish="glow" shadow={false} /></group>
      <mesh geometry={rays()} position={[0, 0, -1.8]} rotation={[0, 0, 0.1 + frame * 0.003]}>
        <meshBasicMaterial color="#fff0a0" transparent opacity={0.1} depthWrite={false} />
      </mesh>
      {[[5.9, "#ffb02e"], [5.2, "#ffd24a"]].map(([r, color], i) => (
        <mesh key={r} position={[0, 0, i * 0.2 - 1]}><circleGeometry args={[r as number, 80]} /><meshBasicMaterial color={color as string} /></mesh>
      ))}
    </group>
    <group position={[0, SEA - 0.2, -24]}><Baked id="dusk hills" parts={hills} finish="matte" shadow={false} /></group>
    <Sea frame={frame} />
    <Baked id="dusk shore" parts={shore} finish="matte" />
    <Foam frame={frame} />
    <Many geometry={coinGeometry()} items={coins} finish="gloss" />
    <Palm at={[-palmX, SEA - 0.4, -4]} scale={1} frame={frame} />
    <Palm at={[palmX, SEA - 0.4, -5]} mirror scale={0.9} frame={frame + 50} />
    <Many geometry={block([1, 1, 1], 0.14)} items={Array.from({ length: 34 }, (_, i): Item => {
      const r = (k: string) => random(`dusk${k}${i}`);
      const size = 0.12 + r("s") * 0.1;
      // Falls behind the sign and fades out of existence before it reaches the text.
      const y = 7 - ((r("y") * 9 + frame * (0.02 + r("v") * 0.015)) % 9);
      const s = size * Math.min(1, Math.max(0.001, (y + 2) / 1.2), Math.max(0.001, 7 - y));
      return {
        at: [(r("x") - 0.5) * 13, y, -3 + r("z") * 2], scale: [s, s, s * 0.45],
        rot: [frame * 0.06 + i, frame * 0.04 * (r("b") - 0.5) + i, i], color: [C.yellow, C.pink, C.sky, C.white, C.orange][i % 5],
      };
    })} />
  </group>
);
