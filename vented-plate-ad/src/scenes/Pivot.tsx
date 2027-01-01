import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { spec } from "../spec";
import { C, cached, Cam, Stage, type V3 } from "../three/kit";
import { Plate } from "../three/Plate";
import { Many } from "./stamp/bake";
import { Beach, Confetti } from "./stamp/Beach";
import { Glitch, Grooves } from "./stamp/Glitch";
import { StampScene } from "./stamp/StampScene";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const stampScene = spec.scenes.find((s) => s.id === "stamp")!;
const LAST_STAMP_FRAME = stampScene.duration * spec.format.fps - 1;

const WHIP = 14; // the scratched picture starts to fly off
const CUT = 17; // the beach takes over, mid-whip
const ENTER = 18; // the plate starts its slide
const SETTLED = 32;

/** Hand on the record: the same swing the record_scratch sound is synthesised from. */
const scratchSpeed = (sec: number) => (sec >= 0.5 ? 0 : Math.sin(2 * Math.PI * 3.2 * sec ** 0.85) * Math.exp(-2.2 * sec));
const scratchAt = (frame: number) => {
  let x = 0;
  for (let i = 0; i < frame * 20; i++) x += scratchSpeed(i / 600) / 600;
  return x / 0.05; // about -1 to 1
};

const Scratched: React.FC<{ frame: number }> = ({ frame }) => {
  const pos = scratchAt(Math.min(frame, WHIP));
  const force = Math.abs(scratchSpeed(frame / 30));
  const on = interpolate(frame, [0, 1], [0, 1], clamp);
  const whip = Math.max(0, frame - WHIP + 1);
  return (
    <>
      <Glitch seed={String(frame)} turn={pos * 3.2} slip={pos * 0.07 - 0.16 * whip ** 1.8} split={on * (4 + 13 * force)}
        tear={on * 130 * force} blur={whip * 45 + force * 2.5} saturation={interpolate(frame, [0, 5], [1, 0.12], clamp)}>
        <StampScene frame={LAST_STAMP_FRAME} />
      </Glitch>
      <Grooves opacity={interpolate(frame, [0, 2, WHIP, CUT], [0, 0.42, 0.42, 0], clamp)} turn={pos * 3.2} />
    </>
  );
};

/** Four-point sparkles that wink on the plate's edges. */
const sparkle = () => cached("sparkle", () => new THREE.ShapeGeometry(new THREE.Shape(
  Array.from({ length: 8 }, (_, i) => {
    const r = i % 2 ? 0.16 : 1;
    return new THREE.Vector2(Math.sin((i / 8) * Math.PI * 2) * r, Math.cos((i / 8) * Math.PI * 2) * r);
  }))));
const WINKS: [number, number, number, number][] = [[34, -1.72, 1.66, 0.55], [42, 1.95, 0.9, 0.4], [55, 0.5, 0.95, 0.4], [68, 1.72, 1.66, 0.55], [82, -2, -0.4, 0.4], [94, -0.4, -1.55, 0.4], [104, 1.72, 1.66, 0.5]];

const Hero: React.FC<{ frame: number }> = ({ frame }) => {
  const { fps } = useVideoConfig();
  const config = { damping: 12, stiffness: 130, mass: 0.8 };
  const slide = (f: number) => spring({ frame: f - ENTER, fps, config });
  const s = slide(frame);
  const speed = slide(frame + 0.5) - slide(frame - 0.5);
  const calm = interpolate(frame, [SETTLED - 4, SETTLED + 14], [0, 1], clamp);
  const u = frame - SETTLED;
  const at: V3 = [9 * (1 - s), 0.1 * calm * Math.sin(u * 0.085), 0.3];
  return (
    <group position={at} rotation={[0.05 * calm * Math.sin(u * 0.07), -0.2 - speed * 2.4 + calm * 0.38 * Math.sin(u * 0.046), speed * 1.1]}
      scale={[1 + speed * 0.5, 1 - speed * 0.35, 1]}>
      <Plate branded />
      <Many geometry={sparkle()} finish="glow" shadow={false} items={WINKS.map(([start, x, y, size]) => {
        const t = interpolate(frame, [start, start + 5, start + 12], [0, 1, 0], clamp);
        return { at: [x, y, 0.72] as V3, rot: [0, 0, (frame - start) * 0.06] as V3, scale: size * t };
      })} />
    </group>
  );
};

const Arrival: React.FC<{ frame: number }> = ({ frame }) => {
  const land = frame - 25; // the plate crosses the middle here
  const kick = land < 0 ? 0 : Math.exp(-land / 5);
  const glide = interpolate(frame, [CUT, 119], [0, 1], clamp);
  const sweep = interpolate(frame % 60, [0, 60], [-7, 7]);
  const settle = interpolate(frame, [CUT, 21], [1, 0], clamp);
  return (
    <>
      <Glitch slip={0.6 * settle ** 2.2} blur={150 * settle ** 1.6} split={14 * settle}>
        <Stage background={C.purple} shadowArea={10} env={0.46} keyPower={2}>
          <Cam target={[0, -0.05, 0]} fit={[5.5, 4.7]} yaw={-0.1 + 0.16 * glide} pitch={0.07 - 0.03 * glide}
            zoom={1 + 0.05 * glide + 0.05 * kick} roll={0.02 * kick * Math.cos(land)} shake={[22 * kick * Math.sin(land * 1.9), 16 * kick * Math.cos(land * 1.6)]} />
          <Beach frame={frame} lights={interpolate(frame, [22, 24, 25, 27], [0, 1, 0.3, 1], clamp)} />
          <Confetti frame={frame} burst={24} count={110} />
          <Confetti frame={frame} count={40} />
          <pointLight position={[sweep, 0.5, 3]} intensity={6} distance={9} color="#fff1c8" />
          <Hero frame={frame} />
        </Stage>
      </Glitch>
      <AbsoluteFill style={{ backgroundColor: "#fff3c0", opacity: interpolate(frame, [CUT - 1, CUT, CUT + 4], [0, 0.55, 0], clamp) }} />
    </>
  );
};

export const Pivot: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.orange }}>
      {frame < CUT ? <Scratched frame={frame} /> : <Arrival frame={frame} />}
    </AbsoluteFill>
  );
};
