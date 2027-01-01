/** Gavel, sound block and what flies off when they meet. */
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, RBox, type V3 } from "../../three/kit";
import { SLAMS, ring } from "./motion";

/** Centre of the fist in hand space: the handle runs through it along X. */
export const GRIP: V3 = [0, 0.51, 0.36];
/** Top centre of the sound block, in scene units: where the gavel lands. */
export const BLOCK: V3 = [1.02, 2.62, 1.72];

const WOOD = "#d4621e";
const WOOD_DARK = "#a8430f";

export const Gavel: React.FC<{ twirl: number }> = ({ twirl }) => {
  const frame = useCurrentFrame();
  const hit = Math.max(0, ring(frame, 0.2, 0.9, 0.5));
  return (
    <group position={GRIP} rotation={[0, twirl * Math.PI * 2, 0]}>
          <RBox at={[-0.5, 0, 0]} size={[2, 0.2, 0.2]} r={0.08} color={C.woodLight} />
          <RBox at={[0.5, 0, 0]} size={[0.22, 0.3, 0.3]} r={0.09} color={C.gold} finish="gloss" />
          {/* head: its long axis is the strike direction, local Z */}
          <group position={[-1.4, 0, 0]} scale={[1 + hit * 0.6, 1 + hit * 0.6, 1 - hit]}>
            <RBox size={[0.72, 0.72, 0.62]} r={0.16} color={WOOD} finish="gloss" />
            {[-1, 1].map((s) => (
              <group key={s}>
                <RBox at={[0, 0, s * 0.34]} size={[0.82, 0.82, 0.14]} r={0.06} color={C.gold} finish="gloss" />
                <RBox at={[0, 0, s * 0.46]} size={[0.76, 0.76, 0.16]} r={0.07} color={WOOD_DARK} />
              </group>
            ))}
          </group>
    </group>
  );
};

const CHIPS = [C.yellow, C.woodLight, C.red, C.white, C.orange, C.yellow];

/** Chunky cubes and a short burst of spikes, thrown out by each slam. */
export const Impact: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <group position={BLOCK}>
      {SLAMS.map((t, n) => {
        const age = frame - t;
        if (age < 0 || age > 14) return null;
        const spike = interpolate(age, [0, 1, 5], [0.5, 1, 0], { extrapolateRight: "clamp" });
        return (
          <group key={t}>
            {Array.from({ length: 12 }, (_, i) => {
              const r = (k: string) => random(`chip ${n} ${i} ${k}`);
              const a = (i / 12) * Math.PI * 2 + r("a") * 0.4;
              const speed = 0.13 + r("s") * 0.13;
              const s = (0.14 + r("size") * 0.17) * interpolate(age, [0, 8, 14], [1, 1, 0]);
              if (s <= 0.005) return null;
              const at: V3 = [
                Math.cos(a) * (0.45 + age * speed),
                0.05 + age * (0.2 + r("up") * 0.2) - 0.0165 * age * age,
                Math.sin(a) * (0.4 + age * speed * 0.7) + 0.25,
              ];
              return <RBox key={i} at={at} size={[1, 1, 1]} r={0.16} scale={s} color={CHIPS[i % 6]} rot={[age * 0.4 * r("x"), age * 0.5 * r("y"), age * 0.3]} />;
            })}
            {spike > 0 ? Array.from({ length: 9 }, (_, i) => {
              const a = -0.15 + (i / 8) * (Math.PI + 0.3);
              const d = 1.05 + age * 0.22;
              return (
                <mesh key={`s${i}`} position={[Math.cos(a) * d, Math.sin(a) * d * 0.85 + 0.1, 0.55]} rotation={[0, 0, a - Math.PI / 2]} scale={spike}>
                  <coneGeometry args={[0.13, 0.75, 4]} />
                  <meshBasicMaterial color={i % 2 ? C.white : C.yellow} />
                </mesh>
              );
            }) : null}
          </group>
        );
      })}
    </group>
  );
};
