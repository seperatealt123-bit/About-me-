import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { C, Mat, RBox, cached, extrude, trace, type V3 } from "../../three/kit";
import { BLOCK, Impact } from "./Gavel";
import { star } from "./Mayoral";
import { ring } from "./motion";

const WOOD = "#b4561c";
const PANEL = "#d97a2b";
const DARK = "#7c3410";

const Mic: React.FC<{ at: V3; lean: number; wobble: number; color: string }> = ({ at, lean, wobble, color }) => (
  <group position={at} rotation={[-0.42 + wobble, 0, lean]}>
    <RBox size={[0.36, 0.1, 0.36]} r={0.04} color={C.ink} />
    <RBox at={[0, 0.34, 0]} size={[0.1, 0.66, 0.1]} r={0.04} color={C.steel} finish="metal" />
    <group position={[0, 0.64, 0]} rotation={[-0.2 + wobble * 1.5, 0, lean * 0.6]}>
      <RBox at={[0, 0.1, 0]} size={[0.2, 0.28, 0.2]} r={0.06} color={C.ink} />
      <RBox at={[0, 0.25, 0]} size={[0.32, 0.1, 0.32]} r={0.04} color={color} />
      <RBox at={[0, 0.45, 0]} size={[0.36, 0.38, 0.36]} r={0.14} color="#4a4f63" />
      {[0.38, 0.47, 0.56].map((y) => <RBox key={y} at={[0, y, 0]} size={[0.375, 0.025, 0.375]} r={0.015} color={C.ink} />)}
    </group>
  </group>
);

/** A cable that runs over the front lip and down the side of the podium. */
const Cable: React.FC<{ from: V3; side: number; color: string }> = ({ from, side, color }) => {
  const geometry = cached(`mayor cable ${from} ${side}`, () => {
    const [x, y, z] = from;
    const pts: V3[] = [[x, y, z], [x + side * 0.28, 2.38, 2.48], [x + side * 0.44, 2.36, 2.68], [x + side * 0.5, 2.2, 2.77], [x + side * 0.6, 1.66, 2.74], [x + side * 0.45, 1.0, 2.7], [x + side * 0.9, 0.5, 2.78], [x + side * 1.5, 0.08, 3.1]];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 72, 0.045, 8);
  });
  return <mesh geometry={geometry} castShadow><Mat color={color} /></mesh>;
};

const Emblem: React.FC = () => (
  <group position={[0, 1.18, 2.52]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><cylinderGeometry args={[0.72, 0.78, 0.12, 40]} /><Mat color={C.gold} finish="gloss" /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.05]} receiveShadow><cylinderGeometry args={[0.61, 0.61, 0.08, 40]} /><Mat color={C.blue} finish="gloss" /></mesh>
    <mesh geometry={cached("mayor emblem star", () => extrude(trace(new THREE.Shape(), star(0.46, 0.22)), 0.05, 0.04, 4))} position={[0, -0.02, 0.1]} castShadow>
      <Mat color={C.yellow} finish="gloss" />
    </mesh>
  </group>
);

/** Top surface at y = 2.3; the sound block sits on it. Jolts on each slam. */
export const Podium: React.FC = () => {
  const frame = useCurrentFrame();
  const jolt = ring(frame, 0.035, 1.3, 0.35);
  const press = Math.max(0, ring(frame, 0.25, 1, 0.55));
  const buzz = ring(frame, 0.16, 1.6, 0.18);
  return (
    <group>
      <group scale={[1 + jolt * 0.5, 1 - jolt, 1]}>
        <RBox at={[0, 0.16, 1.7]} size={[4.1, 0.34, 1.9]} r={0.1} color={DARK} />
        <RBox at={[0, 0.38, 1.7]} size={[3.86, 0.16, 1.76]} r={0.06} color={C.gold} finish="gloss" />
        <RBox at={[0, 1.15, 1.66]} size={[3.6, 1.7, 1.56]} r={0.1} color={WOOD} />
        {[-1, 1].map((s) => (
          <group key={s}>
            <RBox at={[s * 1.72, 1.15, 2.4]} size={[0.3, 1.6, 0.24]} r={0.08} color={PANEL} />
            <RBox at={[s * 1.22, 1.15, 2.42]} size={[0.58, 1.3, 0.12]} r={0.05} color={DARK} />
            <RBox at={[s * 1.22, 1.15, 2.46]} size={[0.42, 1.12, 0.14]} r={0.06} color={PANEL} />
          </group>
        ))}
        <RBox at={[0, 1.18, 2.42]} size={[1.72, 1.56, 0.14]} r={0.06} color={DARK} />
        <RBox at={[0, 1.18, 2.45]} size={[1.58, 1.42, 0.14]} r={0.07} color={PANEL} />
        <Emblem />
        <RBox at={[0, 2.0, 1.68]} size={[3.9, 0.16, 1.78]} r={0.06} color={C.gold} finish="gloss" />
        <RBox at={[0, 2.18, 1.68]} size={[4.3, 0.26, 2]} r={0.11} color={PANEL} finish="gloss" />
        <Mic at={[-0.62, 2.33, 2.15]} lean={0.2} wobble={buzz} color={C.red} />
        <Mic at={[0.1, 2.33, 2.25]} lean={-0.1} wobble={-buzz * 0.8} color={C.sky} />
        <Cable from={[-0.62, 2.36, 2.2]} side={-1} color={C.ink} />
        <Cable from={[0.1, 2.36, 2.3]} side={0.85} color={C.ink} />
      </group>
      <group position={[BLOCK[0], 2.31, BLOCK[2]]} scale={[1 + press * 0.3, 1 - press, 1 + press * 0.3]}>
        <RBox at={[0, 0.07, 0]} size={[1.16, 0.14, 1.04]} r={0.06} color={C.gold} finish="gloss" />
        <RBox at={[0, 0.2, 0]} size={[0.98, 0.2, 0.88]} r={0.08} color={DARK} finish="gloss" />
      </group>
      <Impact />
    </group>
  );
};
