import { interpolate, useCurrentFrame } from "remotion";
import { C, Cam, Stage, useSubjectArea } from "../three/kit";
import { Crowd } from "./mayor/Crowd";
import { Mayoral } from "./mayor/Mayoral";
import { LENGTH, TURN, Won } from "./mayor/motion";
import { Podium } from "./mayor/Podium";
import { TownHall } from "./mayor/TownHall";
import { Confetti } from "./stamp/Beach";

const Shot: React.FC = () => {
  const frame = useCurrentFrame();
  const { portrait } = useSubjectArea();
  const t = interpolate(frame, [0, LENGTH], [0, 1]);
  const pop = frame < TURN ? 0 : Math.exp(-(frame - TURN) / 6);
  return (
    <Cam target={[0.35, portrait ? 4.72 : 4.4, 0.6]} fit={[6.6, portrait ? 7 : 7.9]} fov={32} yaw={0.1 - t * 0.16} pitch={-0.045}
      zoom={1 + t * 0.05 + pop * 0.05} roll={pop * 0.02 * Math.cos(frame)} />
  );
};

/** The same podium a little later: the mayor has come round, and shows off the plate. */
export const Switch: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Won.Provider value>
      <Stage background={C.sky} shadowArea={12}>
        <Shot />
        <directionalLight position={[1.5, 1, 12]} intensity={0.5} color="#fff1de" />
        <TownHall />
        <Mayoral />
        <Podium />
        <Crowd />
        <group position={[0, 4.6, -0.6]}><Confetti frame={frame} burst={TURN} count={120} /></group>
      </Stage>
    </Won.Provider>
  );
};
