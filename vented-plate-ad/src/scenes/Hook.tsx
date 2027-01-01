import { Easing, interpolate, useCurrentFrame } from "remotion";
import { framesOf } from "../spec";
import { Cam, Stage, useSubjectArea } from "../three/kit";
import { Bike } from "./hook/Bike";
import { kick, rattle } from "./hook/gust";
import { BarRibbons, Wind } from "./hook/Wind";
import { World } from "./hook/World";

/** The park is turned to face the lens, so the track runs away behind a three-quarter bike. */
const WORLD_YAW = 0.3;

const Shot: React.FC = () => {
  const f = useCurrentFrame();
  const { portrait } = useSubjectArea();
  const push = interpolate(f, [0, framesOf("hook") - 1], [0, 1], { easing: Easing.inOut(Easing.sin), extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const mix = (a: number, b: number) => a + (b - a) * push;
  const k = kick(f);
  // The square lens is longer so the camera stands further back and the sky stays inside Cam's far plane.
  return (
    <Cam fov={portrait ? 34 : 25} yaw={mix(0.42, 0.24) - k * 0.02} pitch={mix(0.1, 0.06)} roll={k * 0.022}
      target={portrait ? [0, mix(-1.1, -0.35), 0] : [0, mix(0.1, 0.25), 0]}
      fit={portrait ? [mix(8.6, 6.7), 5] : [5, mix(6.1, 5)]}
      zoom={1 + k * 0.035} shake={[rattle(f, 11) * 1.6, rattle(f, 12) * 1.6 - k * 10]} />
  );
};

export const Hook: React.FC = () => (
  <Stage background="#a9e6ff" shadowArea={20} keyAt={[-13, 24, 21]} env={0.42} keyPower={2.5} fog={[60, 300]}>
    <Shot />
    <group rotation={[0, WORLD_YAW, 0]}><World /><Wind /></group>
    <Bike />
    <group rotation={[-0.33, 0, 0]}><BarRibbons /></group>
  </Stage>
);
