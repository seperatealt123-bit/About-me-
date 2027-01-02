/** The whole "banned" shot for a given frame, Stage included, so the pivot scene can hold its last frame. */
import { interpolate, random, useVideoConfig } from "remotion";
import * as THREE from "three";
import { C, cached, Cam, extrude, Stage, type V3 } from "../../three/kit";
import { Plate } from "../../three/Plate";
import { block, drop, Many, type Item } from "./bake";
import { Desk, Sheet } from "./Desk";
import { Mark, MARK_TILT } from "./Mark";
import { StampTool } from "./StampTool";

export const HIT = 5;
const PLATE_Y = 0.78; // the plate's back brackets rest on the mat
const FACE_Y = PLATE_Y + 0.52;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ring = (t: number, decay: number, speed: number) => (t < 0 ? 0 : Math.exp(-t / decay) * Math.sin(t * speed));

/** Cracks running out across the mat from under the plate. */
const cracks = () => cached("desk cracks", () => {
  const shapes: THREE.Shape[] = [];
  const crack = (x: number, z: number, angle: number, len: number, w: number, seed: string, branch: boolean) => {
    const left: THREE.Vector2[] = [];
    const right: THREE.Vector2[] = [];
    const n = 6;
    let [px, pz, a] = [x, z, angle];
    for (let i = 0; i <= n; i++) {
      const half = (w * (1 - i / n)) / 2 + 0.008;
      left.push(new THREE.Vector2(px - Math.sin(a) * half, pz + Math.cos(a) * half));
      right.unshift(new THREE.Vector2(px + Math.sin(a) * half, pz - Math.cos(a) * half));
      if (branch && (i === 2 || i === 4)) crack(px, pz, a + (i === 2 ? 0.75 : -0.7), len * 0.34, w * 0.6, `${seed}b${i}`, false);
      a = angle + (i % 2 ? 1 : -1) * (0.3 + 0.35 * random(`${seed}${i}`));
      px += (Math.cos(a) * len) / n;
      pz += (Math.sin(a) * len) / n;
    }
    shapes.push(new THREE.Shape([...left, ...right]));
  };
  [0.3, 0.95, 1.55, 2.2, 2.85, 3.5, 4.15, 4.72, 5.3, 5.95].forEach((a, i) =>
    crack(Math.cos(a) * 1.5, Math.sin(a) * 1.25, a, 2 + random(`cr${i}`) * 0.9, 0.17, `cr${i}`, true));
  return extrude(shapes, 0.012, 0).rotateX(-Math.PI / 2);
});

const star = () => cached("impact star", () => {
  const pts = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const r = i % 2 ? 2.9 : 3.9 + random(`st${i}`) * 1.1;
    return new THREE.Vector2(Math.cos(a) * r * 1.15, Math.sin(a) * r);
  });
  return new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(-Math.PI / 2);
});

/** Where the giant stamp is: falls, squashes on the plate, hops to the back of the desk. */
const toolPose = (frame: number) => {
  const lift = interpolate(frame, [7.5, 19], [0, 1], clamp);
  const travel = 1 - (1 - lift) ** 2.2;
  const fall = interpolate(frame, [0, 1, 2, 3, 4, HIT], [5.4, 5.1, 4.3, 3, 1.3, 0], clamp);
  const arc = 5.6 * Math.sin(Math.PI * Math.min(1, lift) ** 0.8);
  const land = frame - 19;
  const squash = frame < HIT ? 1 + interpolate(frame, [1, 4], [0, 0.16], clamp)
    : land < 0 ? interpolate(frame, [HIT, 6, 7.5, 9, 13], [0.62, 0.72, 0.92, 1.18, 1], clamp)
    : 1 - 0.2 * Math.exp(-land / 3.5) * Math.cos(land * 0.95);
  return {
    at: [0.45 * travel, (FACE_Y + 0.02) * (1 - travel) + fall + arc, -5.15 * travel] as V3,
    rot: [
      frame < HIT ? interpolate(frame, [0, 4], [-0.22, 0], clamp) : -0.5 * Math.sin(Math.PI * lift) + ring(land, 5, 1) * 0.06,
      MARK_TILT - 0.34 * travel, frame < HIT ? interpolate(frame, [0, 4], [0.14, 0], clamp) : 0,
    ] as V3,
    scale: [1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash)] as V3,
  };
};

const ink = (frame: number): Item[] => Array.from({ length: 74 }, (_, i) => {
  const r = (k: string) => random(`ink${k}${i}`);
  const t = frame - HIT;
  if (t < 0) return { at: [0, -40, 0], scale: 0.001 };
  const a = (i / 74) * Math.PI * 2 + r("a") * 0.3;
  const size = 0.05 + r("s") ** 2 * 0.17;
  if (i % 5 === 0) {
    // a few hang in the air and drift for the rest of the shot, clear of the word
    const reach = 1 - Math.exp(-t / 4);
    const side = i % 10 ? 1 : -1;
    return {
      at: [(r("x") - 0.5) * 6.4 * reach + Math.sin(t * 0.045 + i) * 0.14, 1 + (side < 0 ? 1.5 : 0.4) * r("y") * reach + Math.sin(t * 0.06 + i * 2) * 0.16, side * (2.4 + (side < 0 ? 0.2 : 1.6) * reach + r("z") * 2.2 * reach)],
      scale: size * (1 + 0.1 * Math.sin(t * 0.25 + i)), color: "#f20d06",
    };
  }
  const land = 9 + r("t") * 9;
  const u = Math.min(1, t / land);
  const R = 3.1 + r("d") * 3;
  const from = 0.72; // starts at the rim of the mark and only flies outward, so the word stays clear
  const go = from + (1 - from) * u;
  const low = Math.sin(a) > 0.1 ? 0.35 : 1;
  const y = 0.1 + 4 * (0.8 + r("h") * 1.6) * low * u * (1 - u) + 0.7 * (1 - u);
  const flat = interpolate(t, [land, land + 2, land + 4], [0, 1.25, 1], clamp);
  return {
    at: [Math.cos(a) * R * go * 1.1, Math.max(y, 0.13), Math.sin(a) * R * go],
    scale: [size * (1 + flat * 0.7), size * (1 - flat * 0.72), size * (1 + flat * 0.7)], color: i % 4 ? "#f20d06" : "#c90d07",
  };
});

const debris = (frame: number): Item[] => Array.from({ length: 44 }, (_, i) => {
  const r = (k: string) => random(`deb${k}${i}`);
  const t = frame - HIT;
  if (t < 0) return { at: [0, -40, 0], scale: 0.001 };
  const a = r("a") * Math.PI * 2;
  const low = Math.sin(a) > 0.1 ? 0.3 : 1;
  const life = 12 + r("t") * 8;
  const u = Math.min(1, t / life);
  const size = 0.1 + r("s") * 0.17;
  const bounce = t > life ? 0.25 * Math.abs(Math.sin((t - life) * 0.5)) * Math.exp(-(t - life) / 4) : 0;
  const spin = Math.min(t, life + 5);
  return {
    at: [Math.cos(a) * (2.7 + (0.5 + r("d") * 2) * u), size / 2 + 0.1 + 4 * (1 + r("h") * 2) * low * u * (1 - u) + bounce, Math.sin(a) * (2.2 + (0.6 + r("d") * 3) * u)],
    rot: [spin * 0.35 * (1 - u) * 3, a + spin * 0.1, spin * 0.3 * (1 - u) * 3],
    scale: size, color: ["#35c3ff", "#1457c9", "#8fe2ff", "#f59a3c"][i % 4],
  };
});

const dust = (frame: number): Item[] => Array.from({ length: 34 }, (_, i) => {
  const r = (k: string) => random(`dust${k}${i}`);
  const t = frame - HIT;
  const size = t < 0 ? 0 : interpolate(t, [0, 3, 8, 15 + r("l") * 6], [0.3, 1, 0.8, 0], clamp) * (0.42 + r("s") * 0.4);
  const a = (i / 34) * Math.PI * 2;
  const reach = 2.4 + (1.7 + r("d") * 1.1) * (1 - Math.exp(-Math.max(0, t) / 4));
  return { at: [Math.cos(a) * reach * 1.12, 0.35 + Math.max(0, t) * 0.03 + r("y") * 0.3, Math.sin(a) * reach], rot: [a, t * 0.06 + i, i], scale: size, color: i % 3 ? "#ffffff" : "#d4f2ff" };
});

/** Forms thrown up by the slam, still floating down when the shot ends. Kept to the edges, off the word. */
const SHEETS: [number, number, number][] = [[-2.9, -2.9, 2.2], [3.1, 2.9, 1.9], [-2.9, 3, 1.4], [3.35, -2.5, 2.1], [-1.2, -7.2, 1.7], [0.9, 6.3, 2.1], [-3.4, 6.5, 2.4]];

const Sheets: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {SHEETS.map(([x, z, lift], i) => {
      const t = Math.max(0, frame - HIT);
      const up = 1 - Math.exp(-t / 5);
      const y = 0.14 + lift * up * (1 - t / 190);
      const sway = Math.sin(t * 0.07 + i * 1.6) * up;
      return (
        <group key={i} position={[x + sway * 0.16, y, z + Math.cos(t * 0.06 + i) * 0.1 * up]} scale={0.8}
          rotation={[up * (0.28 * Math.sin(i * 2.3 + t * 0.05)), i * 0.9 + up * 0.5 + t * 0.003, up * 0.3 * sway]}>
          <Sheet tone={(i % 3) as 0 | 1 | 2} />
        </group>
      );
    })}
  </>
);

export const StampScene: React.FC<{ frame: number }> = ({ frame }) => {
  const { width, height } = useVideoConfig();
  const tall = height > width * 1.2;
  const t = frame - HIT;
  const tool = toolPose(frame);
  const press = frame < HIT ? 1 : interpolate(frame, [HIT, 7, 8.5, 10.5, 13, 16], [0.5, 0.62, 1.3, 0.9, 1.05, 1], clamp);
  const hop = t < 3 ? 0 : 0.5 * Math.abs(Math.sin((t - 3) * 0.42)) * Math.exp(-(t - 3) / 5);
  const kick = t < 0 ? 0 : Math.exp(-t / 4.5);
  const wave = interpolate(t, [0, 11], [0, 1], clamp);
  const out = 1 - (1 - wave) ** 2;
  const pop = t < 0 ? 0 : 1 + 0.14 * Math.exp(-Math.max(0, t - 3) / 3) * Math.cos(Math.max(0, t - 3) * 0.9);
  const crack = interpolate(t, [0, 3], [0.3, 1], clamp);
  return (
    <Stage background="#e67c20" shadowArea={11} keyAt={[-7, 13, 6]} keyPower={1.75} ao={0.9} env={0.34}>
      <Cam centred target={[0, 0.7, tall ? -0.2 : 0.05]} fit={[5.9, 5]}
        pitch={1.0 - frame * 0.0006} yaw={-0.05 + frame * 0.0009} roll={0.03 * kick * Math.cos(t * 1.4)}
        zoom={0.975 + frame * 0.0003 + 0.07 * kick}
        shake={[46 * kick * Math.sin(t * 2.3), 70 * kick * Math.cos(t * 1.9)]} />
      <Desk jolt={(i) => {
        const u = t - 1 - (i % 3) * 0.5;
        return u < 0 ? 0 : (0.55 - (i % 4) * 0.08) * Math.abs(Math.sin(u * 0.36)) * Math.exp(-u / 5);
      }} />
      {t >= 0 ? (
        <mesh geometry={cracks()} position={[0, 0.142, 0]} scale={[crack, 1, crack]} receiveShadow><meshStandardMaterial color="#0c2a6e" roughness={1} /></mesh>
      ) : null}
      {t >= 0 && t < 9 ? (
        <mesh geometry={star()} position={[0, 0.2, 0]} scale={interpolate(t, [0, 2, 8], [0.75, 1.12, 0.2], clamp)} rotation={[0, t * 0.03, 0]}>
          <meshBasicMaterial color="#ffe14d" />
        </mesh>
      ) : null}
      {t >= 0 && wave < 1 ? [0, 1].map((i) => (
        <mesh key={i} position={[0, 0.25 + i * 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} scale={(2.2 + 4.6 * out) * (1 - i * 0.16)}>
          <torusGeometry args={[1, 0.05 * (1 - wave) + 0.006, 12, 72]} />
          <meshBasicMaterial color={i ? C.yellow : "#ffffff"} transparent opacity={1 - wave * wave} />
        </mesh>
      )) : null}
      <group position={[0, PLATE_Y * (press < 1 ? press : 1) + hop, 0]}
        rotation={[ring(t - 3, 9, 0.8) * 0.1, ring(t - 2, 11, 1.25) * 0.11, ring(t - 3, 10, 0.95) * 0.08]}
        scale={[1 / Math.sqrt(press), press, 1 / Math.sqrt(press)]}>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <Plate />
          {t >= 0 ? <group position={[0, 0, 0.5]} rotation={[0, 0, MARK_TILT]} scale={pop}><Mark /></group> : null}
        </group>
      </group>
      <group position={tool.at} rotation={tool.rot} scale={tool.scale}><StampTool /></group>
      <Many geometry={drop()} items={ink(frame)} finish="gloss" />
      <Many geometry={block()} items={debris(frame)} />
      <Many geometry={block([1, 1, 1], 0.3)} items={dust(frame)} finish="matte" />
      <Sheets frame={frame} />
      <pointLight position={[-2.6, 3, -5.4]} intensity={7} distance={7} color="#ffd27a" />
    </Stage>
  );
};
