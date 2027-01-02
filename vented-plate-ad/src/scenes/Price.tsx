import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { framesOf } from "../spec";
import { C, Cam, Mat, Stage, useSubjectArea, type V3 } from "../three/kit";
import { Plate } from "../three/Plate";
import { Burst, Sparkle } from "./price/Burst";
import { PriceTag, TAG_MIDDLE } from "./price/PriceTag";
import { Beach, Confetti } from "./stamp/Beach";

const POP = 2;
/** Carry on where the pivot scene left the waves and clouds. */
const BEACH_START = framesOf("pivot");
const DINGS = [6, 9];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Layout = { fit: [number, number]; target: V3; plate: V3; tag: V3; tagScale: number };

/** Stretch up, squash wide, settle: a few frames each so it snaps. */
const popScale = (f: number): V3 => {
  const beats = [POP, 3, 4, 6, 9, 12, 15];
  return [
    interpolate(f, beats, [0.12, 0.38, 0.8, 1.04, 0.96, 1.01, 1], clamp),
    interpolate(f, beats, [0.2, 0.66, 1.22, 0.8, 1.08, 0.98, 1], clamp),
    interpolate(f, beats, [0.15, 0.4, 0.9, 1.2, 0.95, 1, 1], clamp),
  ];
};
/** Damped wobble after the pop, 1 at its peak. */
const ring = (f: number, period: number, decay: number) =>
  f < POP ? 0 : Math.exp(-(f - POP) / decay) * Math.sin(((f - POP) / period) * Math.PI * 2);

/** Cord through the eyelet, in through both vents and round the back of the "1". */
const Cord: React.FC<{ eyelet: V3; anchors: [V3, V3]; slack: number }> = ({ eyelet: [x, y, z], anchors: [l, r], slack }) => {
  const mid = (a: V3, k: number): V3 => [a[0] + (x - a[0]) * k, a[1] + (y - a[1]) * k - slack, a[2] + (z - a[2]) * k + 0.25];
  const curve = new THREE.CatmullRomCurve3([
    [l[0], l[1] + 0.05, -0.5] as V3, l, mid(l, 0.55), [x - 0.1, y + 0.28, z + 0.28] as V3, [x, y - 0.02, z + 0.02] as V3,
    [x + 0.1, y + 0.28, z + 0.28] as V3, mid(r, 0.55), r, [r[0], r[1] + 0.05, -0.5] as V3,
  ].map((p) => new THREE.Vector3(...(p as V3))));
  return (
    <mesh castShadow>
      <tubeGeometry args={[curve, 80, 0.075, 10]} />
      <Mat color={C.sky} finish="gloss" />
    </mesh>
  );
};

export const Price: React.FC = () => {
  const frame = useCurrentFrame();
  const { portrait } = useSubjectArea(true);
  const layout: Layout = portrait
    ? { fit: [5.4, 8.6], target: [0, 1.15, 0], plate: [0, 3.82, 0], tag: [-0.13, 1.5, 1], tagScale: 0.98 }
    : { fit: [5.5, 5.5], target: [0, 0.45, 0], plate: [0, 1.25, 0], tag: [0, 0.72, 1.1], tagScale: 0.86 };

  const kick = ring(frame, 9, 7);
  const swing = ring(frame, 22, 16) * 0.1 + Math.sin(frame / 15) * 0.035 - 0.05;
  const s = popScale(frame).map((v) => Math.max(1e-3, v * layout.tagScale)) as V3;
  const [tx, ty, tz] = layout.tag;
  const sweep = interpolate(frame, [DINGS[0], 20, 48, 64], [-4, 4, -4, 4], clamp);
  const middle: V3 = [tx, ty + TAG_MIDDLE[1] * layout.tagScale, tz - 0.6];

  return (
    <Stage background={C.purple} shadowArea={9}>
      <Cam centred fit={layout.fit} target={layout.target} yaw={-0.24 + frame * 0.0013} pitch={0.07}
        zoom={1 + kick * 0.045 + frame * 0.0003} shake={[kick * 8, -kick * 34]} roll={kick * 0.02} />
      <Beach frame={BEACH_START + frame} lights={0.4} />
      <group position={[0, 1, -2.6]} scale={[1, 1, 0.35]}><Confetti frame={BEACH_START + frame} /></group>
      <group position={layout.plate} rotation={[-kick * 0.16, Math.sin(frame / 24) * 0.05, kick * 0.03]} scale={1.06}>
        <Plate />
      </group>
      <Burst t={frame - POP - 1} at={middle} />
      {frame >= POP ? (
        <>
          <Cord eyelet={[tx, ty, tz + 0.4 * s[2]]} slack={0.05 + kick * 0.1}
            anchors={[[-0.72, layout.plate[1] - 0.45, 0.45], [0.72, layout.plate[1] - 0.45, 0.45]]} />
          <group position={layout.tag} rotation={[0.03 - kick * 0.1, Math.sin(frame / 19) * 0.07, swing]} scale={s}>
            <PriceTag sheen={sweep} />
            <Sparkle t={frame - DINGS[0]} at={[-1.5, 0.02, 1]} size={0.9} />
            <Sparkle t={frame - DINGS[1]} at={[2.2, -3, 1]} size={1} />
            <Sparkle t={frame - 56} at={[1.75, -0.62, 1]} size={0.7} life={14} />
          </group>
        </>
      ) : null}
    </Stage>
  );
};
