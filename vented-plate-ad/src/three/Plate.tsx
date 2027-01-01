import { useMemo } from "react";
import * as THREE from "three";
import { extrude, Mat, RBox, trace, type Pt as P } from "./kit";
import { Logo3D } from "./logo";


// Blocky take on the vented number plate sold in the store: black shell, mesh
// vents either side of a big silver 1, blue bolts, pointed bottom.
const half: P[] = [[0.9, 1.56], [1.78, 1.74], [2.12, 0.1], [2.02, -0.95], [1.55, -1.0], [1.3, -1.3], [0, -1.8]];
const mirror = (pts: P[]): P[] => pts.map(([x, y]) => [-x, y]);
const outline: P[] = [...half, ...mirror(half.slice(0, -1)).reverse()];
const ventR: P[] = [[0.36, 0.42], [1.74, 0.42], [1.8, -0.1], [1.2, -0.86], [0.36, -0.86]];
const one: P[] = [[-0.5, 0.5], [-0.12, 0.96], [0.56, 0.96], [0.3, -1.12], [-0.5, -1.12], [-0.26, 0.42]];



/** Diagonal mesh bars clipped to the strip behind both vents. */
const bars = (() => {
  const [x0, x1, y0, y1] = [-1.85, 1.85, -0.9, 0.46];
  const out: { at: P; len: number; dir: 1 | -1 }[] = [];
  for (const dir of [1, -1] as const) {
    for (let c = x0 - (y1 - y0); c < x1 + (y1 - y0); c += 0.34) {
      const ends = [y0, y1].map((y) => ({ x: c + dir * (y - y0), y }));
      const clipped = ends.map(({ x }) => {
        const cx = Math.min(x1, Math.max(x0, x));
        return { x: cx, y: y0 + dir * (cx - c) };
      });
      const [a, b] = clipped;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len > 0.08 && a.y >= y0 - 0.01 && b.y <= y1 + 0.01) {
        out.push({ at: [(a.x + b.x) / 2, (a.y + b.y) / 2], len, dir });
      }
    }
  }
  return out;
})();

const bolts: P[] = [[-0.95, 0.68], [0.95, 0.68], [-1.72, 0.72], [1.72, 0.72], [-1.0, -1.16], [1.0, -1.16]];

/** About 4.3 wide, 3.5 tall, centred on the origin, front toward +z. `branded` adds the WCM logo. */
export const Plate: React.FC<{ branded?: boolean }> = ({ branded = false }) => {
  const shell = useMemo(() => {
    const shape = trace(new THREE.Shape(), outline);
    shape.holes.push(trace(new THREE.Path(), ventR), trace(new THREE.Path(), mirror(ventR)));
    return extrude(shape, 0.26, 0.08, 5);
  }, []);
  const digit = useMemo(() => extrude(trace(new THREE.Shape(), one), 0.12, 0.04, 4), []);
  return (
    <group>
      <mesh geometry={shell} castShadow receiveShadow><Mat color="#15171e" finish="gloss" /></mesh>
      {bars.map(({ at, len, dir }, i) => (
        <RBox key={i} at={[at[0], at[1], dir > 0 ? 0.08 : 0.12]} size={[len, 0.06, 0.06]} r={0.02}
          rot={[0, 0, (dir * Math.PI) / 4]} color="#3a3f4b" finish="metal" />
      ))}
      {/* the branded 1 is a little shorter, to leave the logo room */}
      <mesh geometry={digit} position={[0, branded ? -0.134 : 0, 0.36]} scale={[1, branded ? 0.88 : 1, 1]} castShadow receiveShadow><Mat color="#f1f4fa" finish="gloss" /></mesh>
      {branded ? <group position={[0, 1.14, 0.34]}><Logo3D width={0.9} depth={0.05} color="#ffffff" /></group> : null}
      {bolts.map(([x, y], i) => (
        <group key={i} position={[x, y, 0.36]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.1, 0.13, 0.12, 24]} /><Mat color="#1463ff" finish="metal" /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.05]}><cylinderGeometry args={[0.05, 0.05, 0.05, 6]} /><Mat color="#ffb300" finish="metal" /></mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          <RBox at={[s * 2.12, -0.95, -0.22]} size={[0.3, 0.34, 0.8]} r={0.06} color="#15171e" finish="gloss" />
          <RBox at={[s * 2.12, -0.95, -0.5]} size={[0.36, 0.1, 0.3]} r={0.03} color="#2c303b" />
        </group>
      ))}
    </group>
  );
};
