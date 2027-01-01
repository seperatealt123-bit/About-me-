/** Town-hall front, stage, bunting, flags. Stage floor at y = 0. */
import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { C, Mat, RBox, cached, extrude, trace, type Pt, type V3 } from "../../three/kit";
import { ring } from "./motion";

const WALL = "#19aebb";
const WALL_DARK = "#0f8b9c";
const STONE = "#fff3dc";
const STONE_DARK = "#f2cf9c";
const ROOF = "#ff4322";
const WALL_Z = -5;

const fluted = () =>
  cached("hall column", () => {
    const pts: Pt[] = Array.from({ length: 96 }, (_, i) => {
      const a = (i / 96) * Math.PI * 2;
      const r = 0.52 - 0.055 * Math.abs(Math.cos(a * 6));
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    return extrude(trace(new THREE.Shape(), pts), 6.3, 0).rotateX(-Math.PI / 2);
  });

const Column: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 0, -3.5]}>
    <RBox at={[0, 0.2, 0]} size={[1.5, 0.42, 1.5]} r={0.08} color={STONE_DARK} />
    <RBox at={[0, 0.5, 0]} size={[1.28, 0.24, 1.28]} r={0.11} color={STONE} />
    <mesh geometry={fluted()} position={[0, 0.6, 0]} castShadow receiveShadow><Mat color={STONE} /></mesh>
    <RBox at={[0, 6.95, 0]} size={[1.24, 0.2, 1.24]} r={0.09} color={C.gold} finish="gloss" />
    <RBox at={[0, 7.18, 0]} size={[1.55, 0.36, 1.55]} r={0.1} color={STONE} />
  </group>
);

const Window: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 3.9, WALL_Z + 0.5]}>
    <RBox size={[1.5, 2.9, 0.24]} r={0.08} color={STONE} />
    <RBox at={[0, 0, 0.08]} size={[1.16, 2.5, 0.2]} r={0.04} color="#ffe27a" finish="gloss" />
    <RBox at={[0, 0.15, 0.17]} size={[0.12, 2.5, 0.1]} r={0.03} color={STONE} />
    <RBox at={[0, 0.3, 0.17]} size={[1.16, 0.12, 0.1]} r={0.03} color={STONE} />
    <RBox at={[0, -1.52, 0.16]} size={[1.8, 0.24, 0.5]} r={0.08} color={STONE_DARK} />
  </group>
);

/** One pleated half-round swag in three colour bands, hanging from its straight top edge. */
const swag = () =>
  cached("hall swag", () => {
    const bands: [number, number, string][] = [[0, 0.36, C.yellow], [0.36, 0.68, C.white], [0.68, 1, C.red]];
    const pos: number[] = [];
    const col: number[] = [];
    const n = 72;
    const at = (r: number, a: number): V3 => [-Math.cos(a) * r, -Math.sin(a) * r * 0.72, 0.1 * r * Math.cos(a * 18) + 0.12 * Math.sin(a) * r];
    bands.forEach(([r0, r1, hex]) => {
      const c = new THREE.Color(hex);
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI];
        pos.push(...at(r0, a), ...at(r1, a), ...at(r1, b), ...at(r0, a), ...at(r1, b), ...at(r0, b));
        for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  });

const Bunting: React.FC<{ at: V3; count: number; width: number }> = ({ at, count, width }) => {
  const frame = useCurrentFrame();
  return (
    <group position={at}>
      {Array.from({ length: count }, (_, i) => {
        const x = (i - (count - 1) / 2) * width;
        const sway = Math.sin(frame * 0.09 + i * 1.3) * 0.07 + ring(frame, 0.1, 0.9, 0.14);
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh geometry={swag()} scale={(width / 2) * 0.99} rotation={[sway, 0, 0]} castShadow receiveShadow>
              <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.75} />
            </mesh>
            <RBox at={[-width / 2, 0, 0.08]} size={[0.3, 0.3, 0.22]} r={0.08} color={C.gold} finish="gloss" />
          </group>
        );
      })}
      <RBox at={[(count * width) / 2, 0, 0.08]} size={[0.3, 0.3, 0.22]} r={0.08} color={C.gold} finish="gloss" />
    </group>
  );
};

/** Plain flag: the ripple grows away from the pole and travels outwards. */
const Flag: React.FC<{ at: V3; side: number; color: string; phase: number }> = ({ at, side, color, phase }) => {
  const frame = useCurrentFrame();
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(2.1, 1.35, 28, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + 1.05) / 2.1;
      const wave = Math.sin(u * 7.5 - frame * 0.3 + phase + p.getY(i) * 0.5);
      p.setXYZ(i, side * u * 1.7, p.getY(i) - u * u * 0.3 + wave * 0.06 * u, wave * 0.36 * u);
    }
    g.computeVertexNormals();
    return g;
  }, [frame, side, phase]);
  return (
    <group position={at}>
      <RBox at={[0, -2.9, 0]} size={[0.16, 7.6, 0.16]} r={0.07} color={C.silver} finish="metal" />
      <RBox at={[0, 1.02, 0]} size={[0.36, 0.36, 0.36]} r={0.12} color={C.gold} finish="gloss" />
      <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.7} /></mesh>
    </group>
  );
};

const Cloud: React.FC<{ at: V3; scale?: number }> = ({ at, scale = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <group position={[at[0] + frame * 0.006, at[1], at[2]]} scale={scale}>
      <RBox size={[4, 1, 1.4]} r={0.45} color={C.white} finish="matte" />
      <RBox at={[-0.5, 0.7, 0]} size={[1.9, 1.3, 1.5]} r={0.5} color={C.white} finish="matte" />
      <RBox at={[0.9, 0.5, 0.1]} size={[1.4, 1, 1.3]} r={0.4} color={C.white} finish="matte" />
    </group>
  );
};

const Tree: React.FC<{ at: V3; s?: number }> = ({ at, s = 1 }) => (
  <group position={at} scale={s}>
    <RBox at={[0, 0.9, 0]} size={[0.5, 2, 0.5]} color={C.wood} />
    <RBox at={[0, 2.9, 0]} size={[2.6, 2.4, 2.4]} r={0.5} color={C.green} />
    <RBox at={[0.2, 4.4, 0.1]} size={[1.8, 1.5, 1.7]} r={0.4} color={C.grass} />
  </group>
);

const Pediment: React.FC = () => (
  <group position={[0, 7.4, 0]}>
    <RBox at={[0, 0.55, -4]} size={[12.6, 1.15, 2.6]} r={0.12} color={STONE} />
    <RBox at={[0, 0.5, -2.68]} size={[12, 0.5, 0.12]} r={0.05} color={STONE_DARK} />
    <RBox at={[0, 1.26, -3.9]} size={[13.4, 0.34, 3.1]} r={0.1} color={C.gold} finish="gloss" />
    <mesh geometry={cached("hall gable", () => extrude(trace(new THREE.Shape(), [[-6.1, 0], [6.1, 0], [0, 3.6]]), 1.6, 0.06))} position={[0, 1.4, -4.9]} receiveShadow><Mat color={ROOF} /></mesh>
    <mesh geometry={cached("hall gable inset", () => extrude(trace(new THREE.Shape(), [[-4.3, 0], [4.3, 0], [0, 2.5]]), 0.06, 0.05))} position={[0, 1.75, -3.24]} receiveShadow><Mat color="#e5300f" /></mesh>
    {[-1, 1].map((s) => <RBox key={s} at={[s * 3.2, 3.4, -3.9]} size={[7.7, 0.5, 2.8]} r={0.14} color={STONE} rot={[0, 0, -s * 0.532]} />)}
  </group>
);

export const TownHall: React.FC = () => (
  <group>
    <Cloud at={[-8, 11.5, -16]} />
    <Cloud at={[9.5, 8.5, -18]} scale={1.2} />
    <Tree at={[-10, -1, -7]} s={1.5} />
    <Tree at={[10.4, -1, -7]} s={1.35} />
    {/* building */}
    <RBox at={[0, 3.6, WALL_Z - 0.5]} size={[12, 7.8, 1.6]} r={0.06} color={WALL} />
    <RBox at={[0, 1, WALL_Z + 0.35]} size={[12, 0.3, 0.3]} r={0.06} color={STONE_DARK} />
    <RBox at={[0, 0.4, WALL_Z + 0.33]} size={[12, 1, 0.2]} r={0.04} color={WALL_DARK} />
    <RBox at={[0, 2.9, WALL_Z + 0.4]} size={[3.9, 6, 0.3]} r={0.1} color={STONE} />
    <RBox at={[0, 2.8, WALL_Z + 0.5]} size={[3.3, 5.7, 0.3]} r={0.08} color={WALL_DARK} />
    <Window x={-3.35} />
    <Window x={3.35} />
    {[-5.1, -2.0, 2.0, 5.1].map((x) => <Column key={x} x={x} />)}
    <Pediment />
    <Bunting at={[0, 7.75, -2.5]} count={4} width={3.1} />
    <Flag at={[-3.45, 5.9, -1.4]} side={1} color={C.blue} phase={0} />
    <Flag at={[3.45, 5.9, -1.4]} side={-1} color={C.yellow} phase={1.7} />
    {/* stage and steps */}
    <RBox at={[0, -0.6, -1]} size={[16, 1.2, 8.8]} r={0.1} color="#ffb95e" />
    {Array.from({ length: 9 }, (_, i) => <RBox key={i} at={[0, 0.005, -4.8 + i * 0.93]} size={[16, 0.03, 0.05]} r={0.01} color="#d98a3a" />)}
    <RBox at={[0, 0.02, -0.6]} size={[5.2, 0.06, 8.1]} r={0.02} color={C.red} />
    <RBox at={[0, 0.02, 3.44]} size={[16.1, 0.14, 0.2]} r={0.05} color={C.gold} finish="gloss" />
    <Bunting at={[0, -0.12, 3.52]} count={7} width={2.1} />
    {[0, 1, 2].map((i) => <RBox key={i} at={[0, -0.5 - i * 0.34, 3.9 + i * 0.6]} size={[5.4, 0.36, 0.9]} r={0.07} color={i % 2 ? STONE : STONE_DARK} />)}
    <RBox at={[0, -1.6, 6]} size={[60, 0.4, 40]} r={0.1} color={C.grass} finish="matte" />
  </group>
);
