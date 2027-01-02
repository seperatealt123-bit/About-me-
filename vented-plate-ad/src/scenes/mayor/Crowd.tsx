/** Cube-headed townsfolk and press, seen from behind, in front of the stage. */
import { useContext, type ReactNode } from "react";
import { interpolate } from "remotion";
import { C, RBox, useSubjectArea, type V3 } from "../../three/kit";
import { BANNED, mouthAt, ring, useStageFrame, Won } from "./motion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Who = { at: V3; shirt: string; skin: string; hair: string; top: "hair" | "cap" | "bun" | "beanie"; turn: number; delay: number; prop?: "camera" | "phone" };

const PEOPLE: Who[] = [
  { at: [-3.15, 0, 0.5], shirt: C.red, skin: "#8a4b2a", hair: C.sky, top: "cap", turn: 0.5, delay: 1, prop: "camera" },
  { at: [-1.35, -0.42, 0], shirt: C.green, skin: "#ffc79a", hair: C.yellow, top: "bun", turn: -0.45, delay: 2 },
  { at: [1.3, -0.45, 0], shirt: C.purple, skin: "#c87a48", hair: C.red, top: "cap", turn: 0.5, delay: 3 },
  { at: [3.1, 0, 0.5], shirt: C.orange, skin: "#ffb98a", hair: "#5a2a16", top: "hair", turn: -0.5, delay: 1, prop: "phone" },
  { at: [-4.75, -0.1, -0.4], shirt: C.sky, skin: "#ffc79a", hair: C.pink, top: "beanie", turn: 0.3, delay: 2 },
  { at: [4.75, -0.1, -0.4], shirt: C.pink, skin: "#8a4b2a", hair: C.blue, top: "cap", turn: -0.3, delay: 3 },
];

const HeadTop: React.FC<{ who: Who }> = ({ who: { top, hair } }) => {
  if (top === "cap") return (
    <>
      <RBox at={[0, 0.62, 0]} size={[1.24, 0.5, 1.2]} r={0.18} color={hair} />
      <RBox at={[0, 0.46, -0.8]} size={[1.0, 0.14, 0.7]} r={0.06} color={hair} />
      <RBox at={[0, 0.5, 0.58]} size={[0.5, 0.2, 0.1]} r={0.04} color={C.white} />
      <RBox at={[0, 0.88, 0]} size={[0.2, 0.12, 0.2]} r={0.05} color={C.white} />
    </>
  );
  if (top === "beanie") return (
    <>
      <RBox at={[0, 0.6, 0]} size={[1.22, 0.62, 1.18]} r={0.24} color={hair} />
      <RBox at={[0, 0.36, 0]} size={[1.3, 0.26, 1.26]} r={0.1} color={C.white} />
      <RBox at={[0, 1.02, 0]} size={[0.38, 0.36, 0.38]} r={0.14} color={C.white} />
    </>
  );
  return (
    <>
      <RBox at={[0, 0.28, 0.1]} size={[1.24, 0.98, 1.14]} r={0.2} color={hair} />
      {top === "bun" ? (
        <><RBox at={[0, 0.98, 0.1]} size={[0.6, 0.52, 0.6]} r={0.2} color={hair} /><RBox at={[0, 0.76, 0.1]} size={[0.5, 0.14, 0.5]} r={0.05} color={C.sky} /></>
      ) : (
        <RBox at={[0.1, 0.78, 0.02]} size={[0.9, 0.24, 0.8]} r={0.1} color={hair} rot={[0, 0, 0.1]} />
      )}
    </>
  );
};

/** The back of a camera: body, grip and a live view of the mayor. */
const Camera: React.FC<{ flash: number }> = ({ flash }) => (
  <group>
    <RBox size={[1.16, 0.76, 0.36]} r={0.1} color={C.ink} />
    <RBox at={[-0.08, -0.02, 0.18]} size={[0.74, 0.5, 0.06]} r={0.03} color="#7fe9ee" />
    <RBox at={[-0.08, -0.15, 0.215]} size={[0.3, 0.2, 0.03]} r={0.02} color={C.blue} />
    <RBox at={[-0.08, 0.03, 0.22]} size={[0.24, 0.18, 0.03]} r={0.02} color={C.skin} />
    <RBox at={[-0.08, 0.15, 0.225]} size={[0.28, 0.08, 0.03]} r={0.015} color="#c9ced8" />
    <RBox at={[0.43, 0.1, 0.19]} size={[0.16, 0.16, 0.06]} r={0.04} color={C.red} />
    <RBox at={[0, 0.5, -0.02]} size={[0.5, 0.3, 0.3]} r={0.07} color={C.steel} />
    <RBox at={[0, 0.52, -0.19]} size={[0.56, 0.36, 0.08]} r={0.04} color={C.white} finish={flash > 0.3 ? "glow" : "gloss"} />
    {flash > 0.02 ? [0, 1, 2, 3].map((i) => (
      <RBox key={i} at={[0, 0.56, -0.2]} size={[1.9, 0.09, 0.05]} r={0.02} scale={flash} rot={[0, 0, (i * Math.PI) / 4]} color="#fff6c8" finish="glow" />
    )) : null}
  </group>
);

const Phone: React.FC = () => (
  <group>
    <RBox size={[0.56, 0.96, 0.12]} r={0.08} color={C.white} />
    <RBox at={[0, 0, 0.05]} size={[0.46, 0.82, 0.05]} r={0.03} color="#7fe9ee" />
    <RBox at={[0, -0.16, 0.08]} size={[0.34, 0.3, 0.03]} r={0.02} color={C.blue} />
    <RBox at={[0, 0.08, 0.085]} size={[0.26, 0.2, 0.03]} r={0.02} color={C.skin} />
    <RBox at={[0, 0.22, 0.09]} size={[0.3, 0.09, 0.03]} r={0.015} color="#c9ced8" />
  </group>
);

const Raised: React.FC<{ who: Who; children: ReactNode }> = ({ who, children }) => (
  <group position={[0, 1.42, -0.9]}>
    {[-1, 1].map((s) => (
      <group key={s}>
        <RBox at={[s * 0.72, -0.72, 0.32]} size={[0.38, 1.3, 0.4]} r={0.13} color={who.shirt} rot={[-0.35, 0, s * 0.16]} />
        <RBox at={[s * 0.6, -0.08, 0.06]} size={[0.3, 0.36, 0.34]} r={0.11} color={who.skin} />
      </group>
    ))}
    {children}
  </group>
);

const Person: React.FC<{ who: Who; spread: number }> = ({ who, spread }) => {
  const frame = useStageFrame();
  const f = frame - who.delay;
  const won = useContext(Won);
  // Jump at the slams, then idle; turn to a neighbour when the ban lands.
  const jump = [2, 9].reduce((y, t) => y + Math.max(0, Math.sin(interpolate(f, [t, t + 6], [0, Math.PI], clamp))) * 0.26, 0);
  const land = ring(f, 0.07, 1.1, 0.25, [8, 15]);
  const gasp = interpolate(f, [BANNED, BANNED + 4, BANNED + 18, BANNED + 28], [0, 1, 1, 0], clamp);
  const cheer = won ? Math.abs(Math.sin(f * 0.19 + who.at[0])) * 0.34 * interpolate(f, [1010, 1020], [0, 1], clamp) : 0;
  const arms = won && !who.prop ? interpolate(f, [1012, 1020], [0, 1], clamp) : 0;
  const idle = Math.sin(frame * 0.1 + who.at[0] * 2) * 0.03;
  const turn = who.prop ? 0 : who.turn * gasp;
  const flash = who.prop === "camera" ? [22, 57, 92].reduce((a, t) => a + interpolate(frame, [t - 1, t, t + 2, t + 5], [0, 1, 0.5, 0], clamp), 0) : 0;
  return (
    <group position={[who.at[0] * spread, who.at[1] + jump + cheer + idle + gasp * 0.07, who.at[2]]} scale={[1 + land * 0.6, 1 - land, 1]}>
      <RBox at={[0, -1.1, 0]} size={[1.7, 1.7, 0.95]} r={0.28} color={who.shirt} />
      <RBox at={[0, -0.28, 0.05]} size={[0.9, 0.22, 0.8]} r={0.09} color={C.white} />
      {[-1, 1].map((s) => who.prop ? null : (
        <group key={s} position={[s * 0.82, -0.5, 0]} rotation={[0, 0, s * (0.12 + gasp * 0.15 + arms * (2.5 + Math.sin(f * 0.38) * 0.14))]}>
          <RBox at={[0, -0.55, 0]} size={[0.42, 1.4, 0.6]} r={0.16} color={who.shirt} />
          <RBox at={[0, -1.3, 0]} size={[0.36, 0.36, 0.4]} r={0.12} color={who.skin} />
        </group>
      ))}
      <group position={[0, 0.3, 0]} rotation={[-0.06 - gasp * 0.05 + mouthAt(frame) * 0.02, turn, idle * 1.5 + who.turn * 0.1 * gasp]}>
        <RBox size={[1.12, 1.02, 1.04]} r={0.18} color={who.skin} />
        {[-1, 1].map((s) => <RBox key={s} at={[s * 0.6, -0.08, -0.05]} size={[0.16, 0.3, 0.24]} r={0.07} color={who.skin} />)}
        <HeadTop who={who} />
      </group>
      {who.prop ? <Raised who={who}>{who.prop === "camera" ? <Camera flash={flash} /> : <Phone />}</Raised> : null}
    </group>
  );
};

export const Crowd: React.FC = () => {
  const { portrait } = useSubjectArea();
  return (
    <group position={portrait ? [0, 0.25, 6.6] : [0, 0.55, 6.6]} scale={portrait ? [0.84, 0.84, 0.84] : 0.9}>
      {PEOPLE.map((who) => <Person key={who.at[0]} who={who} spread={portrait ? 0.86 : 1} />)}
    </group>
  );
};
