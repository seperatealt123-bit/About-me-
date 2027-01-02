import { interpolate, useCurrentFrame } from "remotion";
import { Cam, Stage, useSubjectArea } from "../three/kit";
import { DuskBay } from "./price/DuskBay";
import { LogoSign } from "./price/LogoSign";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const Endcard: React.FC = () => {
  const frame = useCurrentFrame();
  const { portrait } = useSubjectArea(true);
  return (
    <Stage background="#3a1f8f" shadowArea={7}>
      <Cam centred fit={portrait ? [5.9, 5] : [5.9, 8.3]} shake={[0, portrait ? 310 : 205]} pitch={0.04} />
      <DuskBay frame={frame} palmX={portrait ? 4.7 : 6.6} />
      <group position={[0, Math.sin(frame / 16) * 0.05, 0]}
        rotation={[0.03 * Math.sin(frame / 21), -0.16 + 0.32 * (frame / 90), 0.012 * Math.sin(frame / 18)]}>
        <LogoSign sheen={interpolate(frame, [12, 40], [-4.5, 4.5], clamp)} />
      </group>
    </Stage>
  );
};
