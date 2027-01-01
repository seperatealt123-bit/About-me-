/** The motocross park. Camera looks down -z; the ground under the bike is y = GROUND. */
import { useMemo } from "react";
import { random, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { C, cached, RBox, type V3 } from "../../three/kit";
import { gust, sway } from "./gust";
import { box, ring, rod, Solid, Swarm } from "./parts";

export const GROUND = -8.25;
const CELL = 1.5;
const COLS = 64;
const ROWS = 62;
const Z_NEAR = 15;

const rnd = (s: string | number) => random(`hook${s}`);
const pick = <T,>(list: readonly T[], r: number) => list[Math.floor(r * list.length) % list.length];
const half = (v: number) => Math.round(v * 2) / 2;

const trackX = (z: number) => (z > -12 ? 0 : 11 * Math.sin(((z + 12) / -26) ** 1.15));
const TRACK = 5;

/** Ground height above GROUND and whether it is dirt. */
const terrain = (x: number, z: number) => {
  const d = Math.abs(x - trackX(z));
  const lumps = rnd(`${Math.floor(x / 4.5)},${Math.floor(z / 4.5)}`);
  const jump = Math.max(0, 1 - Math.abs(z + 37) / 7) * 3.2 + Math.max(0, 1 - Math.abs(z + 62) / 8) * 4;
  if (d < TRACK) return { h: half(jump), dirt: true };
  if (d < TRACK + 2.2) return { h: half(1 + jump + (lumps > 0.5 ? 0.5 : 0)), dirt: true };
  return { h: half(0.5 + lumps + Math.max(0, d - 13) * 0.16 + jump * 0.3), dirt: false };
};
export const heightAt = (x: number, z: number) => GROUND + terrain(x, z).h;

const DIRT = ["#e89f52", "#e2974a", "#eda65b"];
const BERM = ["#cf7f37", "#d98a40"];
const GRASS = ["#58d53f", "#4fcb39", "#63dd48"];

const Ground: React.FC = () => (
  <Swarm still cast geometry={cached("hook cell", () => new RoundedBoxGeometry(CELL, 8, CELL, 1, 0.1))} count={COLS * ROWS} finish="matte"
    put={(i, o, c) => {
      const x = ((i % COLS) - COLS / 2 + 0.5) * CELL;
      const z = Z_NEAR - Math.floor(i / COLS) * CELL;
      const { h, dirt } = terrain(x, z);
      const r = rnd(`c${i}`);
      o.position.set(x, GROUND + h - 4 + (dirt ? 0 : r * 0.12), z);
      c.set(pick(dirt ? (h > 0.9 && Math.abs(x - trackX(z)) > TRACK ? BERM : DIRT) : GRASS, r));
    }} />
);

/** Tyre ruts and loose clods on the track. */
const Ruts: React.FC = () => (
  <Swarm still cast={false} geometry={cached("hook rut", () => box([0.5, 0.16, 0.2], undefined, undefined, 0.05))} count={190} finish="matte"
    put={(i, o, c) => {
      const lane = pick([-3.1, 1.9, 3.4], rnd(`l${i % 3}`) * 0.33 + (i % 3) / 3);
      const z = 9 - Math.floor(i / 3) * 0.62;
      const x = trackX(z) + lane + Math.sin(z * 0.2 + lane) * 0.5;
      o.position.set(x, heightAt(x, z) + 0.02, z);
      c.set("#c27733");
    }} />
);

const Clods: React.FC = () => (
  <Swarm still geometry={cached("hook clod", () => box([1, 1, 1], undefined, undefined, 0.2))} count={90} finish="matte"
    put={(i, o, c) => {
      const z = 8 - rnd(`cz${i}`) * 46;
      const x = trackX(z) + (rnd(`cx${i}`) - 0.5) * 13;
      const s = 0.14 + rnd(`cs${i}`) ** 3 * 0.5;
      o.position.set(x, heightAt(x, z) + s * 0.3, z);
      o.rotation.set(rnd(`a${i}`) * 3, rnd(`b${i}`) * 3, 0);
      o.scale.setScalar(s);
      c.set(pick(["#b96e2e", "#a9602a", "#d08a48", "#c9c3c9"], rnd(`cc${i}`)));
    }} />
);

const TUFTS = 120;
const BLADES = 5;
const Grass: React.FC = () => {
  const f = useCurrentFrame();
  const spots = useMemo(() => {
    const out: V3[] = [];
    for (let i = 0; out.length < TUFTS; i++) {
      const z = 6 - rnd(`gz${i}`) ** 1.5 * 46;
      const x = trackX(z) + (rnd(`gx${i}`) < 0.5 ? -1 : 1) * (TRACK + 1.9 + rnd(`gd${i}`) * 9);
      out.push([x, heightAt(x, z), z]);
    }
    return out;
  }, []);
  return (
    <Swarm geometry={cached("hook blade", () => box([0.16, 1, 0.16], [0, 0.5, 0], undefined, 0.06))} count={TUFTS * BLADES}
      put={(i, o, c) => {
        const n = Math.floor(i / BLADES);
        const b = (i % BLADES) - 2;
        const [x, y, z] = spots[n];
        const ripple = Math.sin(f * 0.5 - x * 0.6 + b * 0.5) * 0.16;
        o.position.set(x + b * 0.17, y - 0.05, z + (b % 2) * 0.16);
        o.rotation.set((b % 2) * 0.15, 0, -b * 0.13 - 0.55 * gust(f) - ripple);
        o.scale.set(1, 0.85 + rnd(`gh${i}`) * 0.9, 1);
        c.set(pick(["#2fb82f", "#3fce38", "#7be84f"], rnd(`gc${i}`)));
      }} />
  );
};

const LEAF = [["#1faf4b", "#35cf5f", "#6ae86a"], ["#18a35a", "#2cc46c", "#5be084"], ["#ff8a12", "#ffab24", "#ffd03c"]] as const;

/** Cube tree that bends more the higher you go. */
const Tree: React.FC<{ x: number; z: number; s: number; tint: 0 | 1 | 2; seed: number; pine?: boolean }> = ({ x, z, s, tint, seed, pine }) => {
  const f = useCurrentFrame();
  const bend = -0.12 * sway(f, seed);
  const [low, mid, top] = LEAF[tint];
  return (
    <group position={[x, heightAt(x, z) - 0.1, z]} scale={s} rotation={[0, 0, bend * 0.5]}>
      <RBox at={[0, 1.1, 0]} size={[0.8, 2.6, 0.8]} color={C.wood} r={0.12} />
      <group position={[0, 2.2, 0]} rotation={[0, 0, bend]}>
        {pine ? (
          <>
            <RBox at={[0, 0.5, 0]} size={[3.8, 1.3, 3.8]} color={low} r={0.2} />
            <group position={[0, 1.6, 0]} rotation={[0, 0, bend]}>
              <RBox size={[2.9, 1.2, 2.9]} color={mid} r={0.2} />
              <group position={[0, 1.1, 0]} rotation={[0, 0, bend * 1.2]}>
                <RBox size={[2, 1.1, 2]} color={mid} r={0.2} /><RBox at={[0, 1, 0]} size={[1.1, 1.1, 1.1]} color={top} r={0.2} />
              </group>
            </group>
          </>
        ) : (
          <>
            <RBox at={[0, 1, 0]} size={[3.6, 2.2, 3.4]} color={low} r={0.28} />
            <RBox at={[-1.3, 1.9, 0.9]} size={[1.9, 1.7, 1.9]} color={mid} r={0.25} />
            <group position={[0.2, 2.6, 0]} rotation={[0, 0, bend * 1.4]}>
              <RBox size={[2.9, 1.7, 2.8]} color={mid} r={0.28} /><RBox at={[0.3, 1.2, -0.1]} size={[1.9, 1.3, 1.9]} color={top} r={0.25} />
              <RBox at={[1.5, -0.5, 0.9]} size={[1.3, 1.2, 1.3]} color={top} r={0.2} />
            </group>
          </>
        )}
      </group>
    </group>
  );
};

const TREES: React.ComponentProps<typeof Tree>[] = [
  { x: -11.5, z: -20, s: 1.4, tint: 0, seed: 1 }, { x: 9.6, z: -17, s: 1.25, tint: 2, seed: 2 },
  { x: -13.5, z: -25, s: 1.6, tint: 1, seed: 3, pine: true }, { x: 15, z: -27, s: 1.7, tint: 1, seed: 4, pine: true },
  { x: -7.5, z: -34, s: 1.5, tint: 2, seed: 5 }, { x: -19, z: -38, s: 2, tint: 0, seed: 6 },
  { x: -9, z: -52, s: 1.9, tint: 1, seed: 7, pine: true }, { x: 20, z: -46, s: 2, tint: 0, seed: 8 }, { x: 27, z: -62, s: 2.3, tint: 1, seed: 9, pine: true },
];

/** Cloth made of cubes: a travelling wave that grows toward the free end. */
const ClothFlag: React.FC<{ cols?: number; rows?: number; size?: number; seed: number; colours: (c: number, r: number) => string }> = ({
  cols = 10, rows = 7, size = 0.3, seed, colours,
}) => {
  const f = useCurrentFrame();
  const g = gust(f);
  const strip = useMemo(() => Array.from({ length: cols }, (_, i) => i), [cols]);
  let [px, py, pz] = [0, 0, 0];
  const spine = strip.map((i) => {
    const grow = Math.min(1, (i + 1) / 4);
    const swing = Math.cos(f * 0.62 - i * 0.85 + seed) * 0.95 * grow;
    const droop = -0.16 * (1.4 - g) * grow + Math.sin(f * 0.62 - i * 0.7 + seed) * 0.16 * grow;
    px += Math.cos(swing) * size; py += droop * size; pz += Math.sin(swing) * size;
    return { x: px, y: py, z: pz, swing, droop };
  });
  return (
    <Swarm geometry={cached(`hook cloth ${size}`, () => box([size * 1.12, size * 1.04, size * 0.5], undefined, undefined, size * 0.16))} count={cols * rows}
      put={(i, o, c) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const s = spine[col];
        o.position.set(s.x, s.y - row * size, s.z);
        o.rotation.set(0, -s.swing, s.droop);
        c.set(colours(col, row));
      }} />
  );
};

const Pole: React.FC<{ x: number; z: number; h: number; children: React.ReactNode; top?: string }> = ({ x, z, h, children, top = C.red }) => {
  const f = useCurrentFrame();
  return (
    <group position={[x, heightAt(x, z), z]} rotation={[0, 0, -0.035 * sway(f, x)]}>
      <RBox at={[0, h / 2, 0]} size={[0.24, h, 0.24]} color={C.white} r={0.08} finish="gloss" />
      <RBox at={[0, h + 0.15, 0]} size={[0.46, 0.46, 0.46]} color={top} r={0.14} finish="gloss" />
      <RBox at={[0, 0.2, 0]} size={[0.9, 0.5, 0.9]} color={C.ink} r={0.12} />
      <group position={[0.16, h - 0.3, 0]}>{children}</group>
    </group>
  );
};

const Windsock: React.FC = () => {
  const f = useCurrentFrame();
  const segments = 6;
  const build = (i: number): React.ReactNode => {
    if (i === segments) return null;
    const w = 1.15 - i * 0.12;
    return (
      <group rotation={[0, Math.sin(f * 0.5 - i * 0.8) * 0.16, -0.2 * (1.5 - gust(f)) + Math.sin(f * 0.57 - i * 0.9) * 0.15]}>
        <RBox at={[0.36, 0, 0]} size={[0.74, w, w]} color={i % 2 ? C.white : "#ff5a1a"} r={0.16} />
        <group position={[0.68, 0, 0]}>{build(i + 1)}</group>
      </group>
    );
  };
  return <group position={[0.1, 0, 0]}>{build(0)}</group>;
};

const HayBale: React.FC<{ at: V3; yaw: number }> = ({ at, yaw }) => (
  <group position={at} rotation={[0, yaw, 0]}>
    <Solid id="hay" color="#ffc93a" finish="matte" parts={() => [
      box([2.6, 1.4, 1.5], [0, 0.7, 0], undefined, 0.16),
      ...Array.from({ length: 16 }, (_, i) => box([0.34 + rnd(`hw${i}`) * 0.4, 0.09, 0.07], [(rnd(`hx${i}`) - 0.5) * 2, 0.2 + rnd(`hy${i}`) * 1, 0.76], [0, 0, (rnd(`hr${i}`) - 0.5) * 0.9], 0.03)),
    ]} />
    <Solid id="hay straps" color={C.red} parts={() => [-0.7, 0.7].map((x) => box([0.16, 1.46, 1.56], [x, 0.7, 0], undefined, 0.07))} />
  </group>
);

const TyreStack: React.FC<{ at: V3; n: number; flip?: number }> = ({ at, n, flip = 0 }) => (
  <group position={at}>
    {Array.from({ length: n }, (_, i) => (
      <group key={i} position={[rnd(`t${i}${n}`) * 0.16 - 0.08, 0.34 + i * 0.64, 0]}>
        <Solid id={`tyre ${(i + flip) % 3}`} color={["#2b2e39", C.red, C.white][(i + flip) % 3]} finish={(i + flip) % 3 ? "plastic" : "matte"} parts={() => [
          ring(0.72, 0.34, undefined, [Math.PI / 2, 0, 0]),
          ...Array.from({ length: 14 }, (_, k) => box([0.16, 0.5, 0.26], [Math.cos((k / 14) * Math.PI * 2) * 1.04, 0, Math.sin((k / 14) * Math.PI * 2) * 1.04], [0, (-k / 14) * Math.PI * 2, 0], 0.05)),
        ]} />
      </group>
    ))}
  </group>
);

/** Course marker arrows/boards along the bends. */
const Barriers: React.FC = () => (
  <Swarm still geometry={cached("hook barrier", () => box([1.9, 0.9, 0.4], [0, 0.5, 0], undefined, 0.14))} count={22} finish="gloss"
    put={(i, o, c) => {
      const side = i % 2 ? 1 : -1;
      const z = -17 - Math.floor(i / 2) * 2.3;
      const x = trackX(z) + side * (TRACK + 1);
      o.position.set(x, heightAt(x, z), z);
      o.rotation.y = Math.atan2(trackX(z - 1) - trackX(z + 1), 2) + Math.PI / 2;
      c.set(Math.floor(i / 2) % 2 ? C.white : C.red);
    }} />
);

type Peak = [x: number, height: number, width: number];
/** Distant ranges, near to far: [z, block size, grass shades, peaks]. */
const RANGES: [number, number, string[], Peak[]][] = [
  [-66, 3, ["#46cf46", "#3fc344", "#55d94e"], [[-38, 17, 19], [-15, 15, 12], [9, 14, 13], [34, 19, 18]]],
  [-88, 4, ["#2fb573", "#2aa96c", "#38c17d"], [[-44, 23, 20], [-25, 19, 15], [-2, 17, 14], [22, 21, 17], [56, 23, 20]]],
  [-112, 5, ["#5cb4e0", "#54abd8", "#68bee8"], [[-62, 26, 20], [-14, 22, 17], [14, 23, 15], [48, 28, 22]]],
];

const Range: React.FC<{ n: number }> = ({ n }) => {
  const [z, size, shades, peaks] = RANGES[n];
  const cols = Math.ceil(170 / size);
  const deep = 4;
  return (
    <Swarm still cast={false} finish="matte" geometry={cached(`hook hill ${size}`, () => new RoundedBoxGeometry(size, 40, size, 1, size * 0.09))} count={cols * deep}
      put={(i, o, c) => {
        const x = ((i % cols) - cols / 2) * size;
        const row = Math.floor(i / cols);
        const rise = Math.max(...peaks.map(([px, h, w]) => h * Math.max(0, 1 - ((x - px) / w) ** 2) ** 1.1));
        const step = size * 0.5;
        const top = Math.max(1, Math.round((rise * (1 - row * 0.22) + rnd(`hl${n}${i}`) * size * 0.5) / step)) * step;
        o.position.set(x, GROUND + top - 20, z + row * size);
        c.set(pick(shades, rnd(`hc${n}${i}`)));
      }} />
  );
};

const Hills: React.FC = () => <group>{RANGES.map((_, n) => <Range key={n} n={n} />)}</group>;

const Cloud: React.FC<{ at: V3; s: number; speed: number }> = ({ at, s, speed }) => {
  const f = useCurrentFrame();
  return (
    <group position={[at[0] + f * speed, at[1], at[2]]} scale={s}>
      <mesh geometry={cached("hook cloud", () => mergeGeometries([
        box([7, 1.9, 2.6], undefined, undefined, 0.5), box([3.4, 2.4, 2.6], [-0.9, 1.3, 0.1], undefined, 0.6), box([2.4, 1.6, 2.4], [1.7, 1, 0.3], undefined, 0.5), box([2, 1.2, 2], [-3.6, 0.5, 0.4], undefined, 0.4),
      ]))}>
        <meshStandardMaterial color="#ffffff" emissive="#bfe2ff" emissiveIntensity={0.5} roughness={1} fog={false} />
      </mesh>
    </group>
  );
};

const Sky: React.FC = () => {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(420, 260, 1, 24);
    const p = g.getAttribute("position");
    const [low, mid, top] = ["#c9f3ff", "#4cc3ff", "#1379f2"].map((c) => new THREE.Color(c));
    const colours: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const t = THREE.MathUtils.clamp((p.getY(i) + 8) / 62, 0, 1);
      const c = t < 0.45 ? low.clone().lerp(mid, t / 0.45) : mid.clone().lerp(top, (t - 0.45) / 0.55);
      colours.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
    return g;
  }, []);
  return <mesh geometry={geometry} position={[0, 0, -150]}><meshBasicMaterial vertexColors fog={false} /></mesh>;
};

const check = (c: number, r: number) => ((Math.floor(c / 2) + Math.floor(r / 2)) % 2 ? "#1b1c26" : "#ffffff");

export const World: React.FC = () => (
  <group>
    <Sky />
    <Hills />
    <Cloud at={[-35, 18, -138]} s={2.3} speed={0.06} />
    <Cloud at={[24, 20, -140]} s={2.6} speed={0.07} />
    <Cloud at={[-7, 15, -142]} s={1.3} speed={0.05} />
    <Ground />
    <Ruts />
    <Clods />
    <Grass />
    <Barriers />
    {TREES.map((t) => <Tree key={t.seed} {...t} />)}
    <Pole x={-6.4} z={-8} h={9.6}><ClothFlag seed={0} cols={12} rows={8} colours={check} /></Pole>
    <group position={[-2.2, 1, -27]} scale={1.7}><Pole x={0} z={0} h={11} top={C.blue}><Windsock /></Pole></group>
    <Pole x={8.5} z={-30} h={8} top={C.red}><ClothFlag seed={4} cols={9} size={0.4} colours={(_, r) => (r < 3 ? C.red : C.white)} /></Pole>
    <HayBale at={[-5.9, heightAt(-5.9, -3.2), -3.2]} yaw={0.35} />
    <HayBale at={[-6.4, heightAt(-5.9, -3.2) + 1.4, -3.5]} yaw={0.1} />
    <HayBale at={[-7, heightAt(-7, -7), -6.4]} yaw={-0.2} />
    <TyreStack at={[5.9, heightAt(5.9, -3), -3]} n={4} />
    <TyreStack at={[7.6, heightAt(7.6, -5), -4.8]} n={3} flip={1} />
    <TyreStack at={[5.9, heightAt(5.9, 0.6), 0.2]} n={2} flip={1} />
  </group>
);
