/** What the wind carries: leaves, dust, streaks, and the ribbons on the bars. All of it blows toward +x. */
import { useMemo } from "react";
import { random, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { C, cached, extrude, Mat, trace, type Pt, type V3 } from "../../three/kit";
import { blown, gust } from "./gust";
import { box, Swarm } from "./parts";

const rnd = (s: string) => random(`wind${s}`);
const wrap = (v: number, span: number) => ((v % span) + span) % span - span / 2;
/** Roughly how far either side of centre the lens sees at depth z. */
const reach = (z: number) => 5 + 0.19 * -z;

/** Pointed leaf with a stalk, folded along its spine. */
const leafShape = () => {
  const edge: Pt[] = [[-0.42, 0.13], [-0.2, 0.27], [0.08, 0.3], [0.34, 0.2], [0.68, 0]];
  const g = extrude(trace(new THREE.Shape(), [[-0.9, 0.035], [-0.5, 0.04], ...edge, ...edge.slice(0, -1).reverse().map(([x, y]): Pt => [x, -y]), [-0.5, -0.04], [-0.9, -0.035]]), 0.03, 0.035, 2);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.abs(p.getY(i)) * 0.55 + p.getX(i) ** 2 * 0.25);
  g.computeVertexNormals();
  return g.center();
};
const LEAVES = ["#ff8a12", "#ffc814", "#47d64a", "#ff4a22", "#8cec4a"];

const N = 54;
const Leaves: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Swarm geometry={cached("hook leaf", leafShape)} count={N}
      put={(i, o, c) => {
        const z = -24 + rnd(`z${i}`) * 32;
        const span = reach(z) * 2 + 3;
        const x = wrap(rnd(`x${i}`) * span + blown(f) * (0.8 + rnd(`v${i}`) * 0.5), span);
        // Nearer than the plate they keep to the bottom of the frame, so the plate stays clear.
        const y = z > 0 ? -8 + rnd(`y${i}`) * 4.5 : -7.5 + rnd(`y${i}`) * (10 + z * -0.1);
        o.position.set(x, y + Math.sin(f * 0.25 + i * 2) * 0.5, z);
        o.rotation.set(f * 0.19 + i, f * 0.13 * (1 + rnd(`r${i}`)) + i * 2, Math.sin(f * 0.2 + i) * 0.8);
        o.scale.setScalar(0.6 + rnd(`s${i}`) * 0.6);
        c.set(LEAVES[i % LEAVES.length]);
      }} />
  );
};

/** Big ones right by the lens, hand placed: [x at frame 0, y, z, speed, size]. */
const CLOSE: [number, number, number, number, number][] = [
  [-3.1, -3.9, 11, 0.55, 0.62], [2.5, -5.2, 9, 0.5, 0.7], [-8.5, -4.4, 12, 0.62, 0.55], [-13, -3.2, 10, 0.6, 0.7], [-17, -5, 12, 0.62, 0.6],
  [-21, -3.8, 9, 0.6, 0.75], [-26, -4.8, 11, 0.64, 0.6],
];
const CloseLeaves: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Swarm geometry={cached("hook leaf", leafShape)} count={CLOSE.length} cast={false}
      put={(i, o, c) => {
        const [x, y, z, speed, size] = CLOSE[i];
        o.position.set(x + blown(f) * speed, y + Math.sin(f * 0.22 + i) * 0.35, z);
        o.rotation.set(0.5 + f * 0.16 + i * 2, 0.4 + f * 0.11 + i, f * 0.09 + i);
        o.scale.setScalar(size);
        c.set(LEAVES[i % LEAVES.length]);
      }} />
  );
};

const PUFFS = 70;
const Dust: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Swarm geometry={cached("hook dust", () => box([1, 1, 1], undefined, undefined, 0.22))} count={PUFFS} finish="matte" cast={false}
      put={(i, o, c) => {
        const z = -16 + rnd(`dz${i}`) * 23;
        const span = reach(z) * 2 + 4;
        const x = wrap(rnd(`dx${i}`) * span + blown(f) * (0.55 + rnd(`dv${i}`) * 0.5), span);
        const life = Math.cos((x / span) * Math.PI); // small at both ends, so nothing pops in at the wrap
        const hop = Math.abs(Math.sin(f * 0.16 + i * 1.7));
        o.position.set(x, -8 + hop * (0.5 + rnd(`dy${i}`) * 2.2), z);
        o.rotation.set(f * 0.15 + i, f * 0.11 + i, i);
        o.scale.setScalar(life * (0.1 + rnd(`ds${i}`) ** 2 * 0.34) * (0.7 + gust(f) * 0.5));
        c.set(["#f6c184", "#ffd7a3", "#e29a52"][i % 3]);
      }} />
  );
};

const SEG = 44;
const SIDE = 6;
/** Tube through `point(t)` whose radius follows `radius(t)`. */
const taper = (point: (t: number) => THREE.Vector3, radius: (t: number) => number) => {
  const pos: number[] = [];
  const index: number[] = [];
  const up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG;
    const p = point(t);
    const along = point(Math.min(1, t + 0.01)).sub(point(Math.max(0, t - 0.01))).normalize();
    const a = new THREE.Vector3().crossVectors(along, up).normalize();
    for (let k = 0; k < SIDE; k++) {
      const q = (k / SIDE) * Math.PI * 2;
      const r = radius(t);
      pos.push(p.x + a.x * Math.cos(q) * r, p.y + a.y * Math.cos(q) * r, p.z + a.z * Math.cos(q) * r + Math.sin(q) * r);
      if (i < SEG) {
        const [m, n] = [i * SIDE + k, i * SIDE + ((k + 1) % SIDE)];
        index.push(m, n, m + SIDE, n, n + SIDE, m + SIDE);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};

type StreakSpec = { y: number; z: number; start: number; life: number; curl?: number; w?: number };
// The big three ride the whoosh at frame 13; the rest keep the air moving.
const STREAKS: StreakSpec[] = [
  { y: -4.3, z: 5, start: -11, life: 26, curl: 0.95, w: 0.132 }, { y: 1.3, z: -5, start: -15, life: 30, curl: 1.1, w: 0.155 },
  { y: -6.3, z: 5, start: 3, life: 20, w: 0.139 }, { y: -3.2, z: 5, start: 5, life: 21, curl: 0.9, w: 0.155 }, { y: 2.2, z: -5, start: 4, life: 22, w: 0.155 }, { y: -1.2, z: -6, start: 7, life: 22, curl: 1.1, w: 0.155 },
  { y: -5.2, z: 5, start: 27, life: 26, w: 0.109 }, { y: 1, z: -5, start: 30, life: 28, curl: 1, w: 0.139 }, { y: -3.7, z: 5, start: 40, life: 25, curl: 0.85, w: 0.132 },
  { y: 1.8, z: -5, start: 55, life: 28, w: 0.139 }, { y: -4.6, z: 5, start: 64, life: 28, curl: 0.9, w: 0.132 }, { y: 0.6, z: -6, start: 70, life: 30, curl: 1, w: 0.155 },
];

const Streak: React.FC<StreakSpec> = ({ y, z, start, life, curl = 0, w = 0.07 }) => {
  const f = useCurrentFrame();
  const k = (f - start) / life;
  const geometry = useMemo(() => {
    if (k <= 0 || k >= 1) return null;
    const wide = reach(z) + 2;
    // A long gentle wave with one loop-the-loop past the middle.
    const path = (s: number) => {
      const loop = curl ? Math.min(1, Math.max(0, (s - 0.5) / 0.24)) : 0;
      const a = loop * Math.PI * 2;
      const x = -wide + 2 * wide * s;
      return new THREE.Vector3(x - loop * wide * 0.2 + Math.sin(a) * curl, y + Math.sin(s * 5 + y) * 0.4 + (1 - Math.cos(a)) * curl, z + loop * 0.25);
    };
    const head = k * 1.45;
    const tail = head - 0.45;
    return taper((t) => path(Math.min(1, Math.max(0, tail + (head - tail) * t))), (t) => w * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04)) ** 0.7);
  }, [k, y, z, curl, w]);
  if (!geometry) return null;
  return <mesh geometry={geometry}><meshBasicMaterial color="#ffffff" transparent opacity={0.92} /></mesh>;
};

/** Satin ribbon tied to the bars, whipping in the wind. */
export const Ribbon: React.FC<{ at: V3; length: number; color: string; seed: number; lift?: number; back?: number }> = ({ at, length, color, seed, lift = 0, back = 0.25 }) => {
  const f = useCurrentFrame();
  const geometry = useMemo(() => {
    const n = 26;
    const g = new THREE.BoxGeometry(1, 1, 1, n, 1, 1);
    const p = g.getAttribute("position");
    const spine: [number, number, number, number][] = [];
    let [x, y, z] = [0, 0, 0];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const grow = Math.min(1, t * 2.4);
      const a = Math.sin(f * 0.72 - t * 7.5 + seed) * 0.85 * grow + lift;
      spine.push([x, y, z, a]);
      x += (Math.cos(a) * length) / n;
      y += (Math.sin(a) * length) / n;
      z += ((Math.cos(f * 0.5 - t * 6 + seed) * 0.5 * grow - back) * length) / n;
    }
    for (let i = 0; i < p.count; i++) {
      const s = Math.round((p.getX(i) + 0.5) * n);
      const [sx, sy, sz, a] = spine[s];
      const wide = 0.34 * (1 - 0.35 * (s / n));
      const thick = p.getZ(i) * 0.05;
      const across = p.getY(i) * wide;
      p.setXYZ(i, sx - Math.sin(a) * across, sy + Math.cos(a) * across, sz + thick + across * 0.5);
    }
    g.computeVertexNormals();
    return g;
  }, [f, length, seed, lift, back]);
  return <mesh geometry={geometry} position={at} castShadow><Mat color={color} finish="gloss" /></mesh>;
};

export const BarRibbons: React.FC = () => (
  <group>
    <Ribbon at={[2.15, 3.02, -0.85]} length={2.7} color={C.yellow} seed={0} lift={0.2} />
    <Ribbon at={[2.15, 2.98, -0.95]} length={2.2} color={C.pink} seed={2.4} lift={0.02} />
    <Ribbon at={[-2.9, 3.1, -1.15]} length={2.5} color={C.yellow} seed={1} lift={0.22} />
    <Ribbon at={[-2.9, 3.08, -1.2]} length={2} color={C.pink} seed={3.4} lift={0.05} />
  </group>
);

export const Wind: React.FC = () => (
  <group>
    <Leaves />
    <CloseLeaves />
    <Dust />
    {STREAKS.map((s, i) => <Streak key={i} {...s} />)}
  </group>
);
