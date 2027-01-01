import { C, RBox, type V3 } from "../../three/kit";
import { Word3D } from "../../three/Text3D";
import { BLOCK, Impact } from "./Gavel";
import { ring, useStageFrame } from "./motion";

const WOOD = "#8f4318";
const PANEL = "#b9622a";
const DARK = "#5a260d";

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

/** Top surface at y = 2.3; the sound block sits on it. Jolts on each slam. */
export const Podium: React.FC = () => {
  const frame = useStageFrame();
  const jolt = ring(frame, 0.035, 1.3, 0.35);
  const press = Math.max(0, ring(frame, 0.25, 1, 0.55));
  const buzz = ring(frame, 0.16, 1.6, 0.18);
  return (
    <group>
      <group scale={[1 + jolt * 0.5, 1 - jolt, 1]}>
        <RBox at={[0, 0.16, 1.7]} size={[4.1, 0.34, 1.9]} r={0.1} color={DARK} />
        <RBox at={[0, 0.38, 1.7]} size={[3.86, 0.16, 1.76]} r={0.06} color={C.gold} finish="gloss" />
        <RBox at={[0, 1.15, 1.66]} size={[3.6, 1.7, 1.56]} r={0.1} color={WOOD} />
        {[-1, 1].map((s) => <RBox key={s} at={[s * 1.72, 1.15, 2.4]} size={[0.3, 1.6, 0.24]} r={0.08} color={PANEL} />)}
        <RBox at={[0, 1.18, 2.42]} size={[3.02, 1.4, 0.14]} r={0.06} color={DARK} />
        <RBox at={[0, 1.18, 2.46]} size={[2.86, 1.24, 0.14]} r={0.06} color={C.gold} finish="gloss" />
        <RBox at={[0, 1.18, 2.49]} size={[2.7, 1.08, 0.14]} r={0.05} color="#16234f" finish="gloss" />
        <group position={[0, 1.18, 2.66]}><Word3D text="MAYOR" width={2.35} color={C.yellow} /></group>
        <RBox at={[0, 2.0, 1.68]} size={[3.9, 0.16, 1.78]} r={0.06} color={C.gold} finish="gloss" />
        <RBox at={[0, 2.18, 1.68]} size={[4.3, 0.26, 2]} r={0.11} color={PANEL} finish="gloss" />
        <Mic at={[-0.62, 2.33, 2.15]} lean={0.2} wobble={buzz} color={C.red} />
        <Mic at={[0.1, 2.33, 2.25]} lean={-0.1} wobble={-buzz * 0.8} color={C.sky} />
      </group>
      <group position={[BLOCK[0], 2.31, BLOCK[2]]} scale={[1 + press * 0.3, 1 - press, 1 + press * 0.3]}>
        <RBox at={[0, 0.07, 0]} size={[1.16, 0.14, 1.04]} r={0.06} color={C.gold} finish="gloss" />
        <RBox at={[0, 0.2, 0]} size={[0.98, 0.2, 0.88]} r={0.08} color={DARK} finish="gloss" />
      </group>
      <Impact />
    </group>
  );
};
