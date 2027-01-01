import { interpolate, useCurrentFrame } from "remotion";
import { C, Cam, Stage, useSubjectArea } from "../three/kit";
import { Crowd } from "./mayor/Crowd";
import { Mayoral } from "./mayor/Mayoral";
import { BANNED, LENGTH, ring } from "./mayor/motion";
import { Podium } from "./mayor/Podium";
import { TownHall } from "./mayor/TownHall";

/** Low, slightly heroic push-in that jolts on the two slams and again on "banned". */
const Shot: React.FC = () => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, LENGTH], [0, 1]);
  // Square has less room under the headline, so the hat needs more of it.
  const { portrait } = useSubjectArea();
  const kick = ring(frame, 1, 1.25, 0.28) + ring(frame, 0.45, 1, 0.3, [BANNED]);
  return (
    <Cam
      target={[0, portrait ? 4.72 : 4.85, 0.6]} fit={[6.3, 7]} fov={32}
      yaw={-0.11 + t * 0.16} pitch={-0.045 - t * 0.015} roll={kick * 0.008}
      zoom={1 + t * 0.07 + kick * 0.022} shake={[kick * 4, -kick * 16]}
    />
  );
};

export const Mayor: React.FC = () => (
  <Stage background={C.sky} shadowArea={12}>
    <Shot />
    {/* lifts his face out of the hat brim's shadow */}
    <directionalLight position={[1.5, 1, 12]} intensity={0.5} color="#fff1de" />
    <TownHall />
    <Mayoral />
    <Podium />
    <Crowd />
  </Stage>
);
