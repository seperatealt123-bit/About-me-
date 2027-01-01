/** The mayor's head: origin at the base of the neck. */
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { C, Mat, RBox, cached, extrude } from "../../three/kit";
import type { Pose } from "./motion";
import { SKIN, SKIN_DARK } from "./rig";

const HAIR = "#6b2a14";
const HAT = "#2a1f63";
const FACE = 1.0; // z of the front of the face

/** Mouth outline: a flat top edge that bows up at the corners with `smile`, and a dropping lower lip. */
const mouthShape = (w: number, h: number, smile: number, grow = 0) => {
  const x = w / 2 + grow;
  const corner = smile * 0.2;
  const s = new THREE.Shape();
  s.moveTo(-x, corner * 0.7);
  s.quadraticCurveTo(-x * 0.9, corner * 0.3 + grow * 1.4, 0, grow);
  s.quadraticCurveTo(x * 0.9, corner * 0.6 + grow * 1.4, x, corner * 1.3);
  s.bezierCurveTo(x * 1.02, -h * 1.15 - grow, -x * 1.02, -h * 1.15 - grow, -x, corner * 0.7);
  // the kit's extrude only takes 10 steps a curve, which shows on a lip this close up
  return new THREE.Shape(s.getPoints(32));
};

const Mouth: React.FC<{ pose: Pose }> = ({ pose }) => {
  const { open, mouthWide, smirk } = pose;
  const geo = useMemo(() => {
    const w = (0.86 - open * 0.06) * mouthWide + smirk * 0.1;
    const h = 0.07 + open * 0.56;
    const inner = mouthShape(w, h, 0.25 + smirk * 0.75);
    const lip = mouthShape(w, h, 0.25 + smirk * 0.75, 0.085);
    lip.holes.push(inner);
    const teeth = new THREE.Shape();
    const t = Math.min(0.16, h * 0.42);
    teeth.moveTo(-w * 0.4, 0).lineTo(w * 0.4, 0.02).lineTo(w * 0.36, -t).lineTo(-w * 0.36, -t).closePath();
    return { lip: extrude(lip, 0.05, 0.03, 3), cavity: new THREE.ShapeGeometry(inner), teeth: extrude(teeth, 0.02, 0.015, 2), w, h };
  }, [open, mouthWide, smirk]);
  useLayoutEffect(() => () => [geo.lip, geo.cavity, geo.teeth].forEach((g) => g.dispose()), [geo]);
  return (
    <group position={[0, 0.64 - pose.smirk * 0.13, FACE - 0.01]}>
      <mesh geometry={geo.lip} castShadow receiveShadow><Mat color={SKIN_DARK} /></mesh>
      <mesh geometry={geo.cavity} position={[0, 0, 0.022]}><Mat color="#6a0f1f" finish="matte" /></mesh>
      {open > 0.12 ? (
        <>
          <mesh geometry={geo.teeth} position={[0, 0.005, 0.03]}><Mat color={C.white} finish="gloss" /></mesh>
          {[-0.5, 0, 0.5].map((x) => (
            <mesh key={x} position={[x * geo.w * 0.36, -0.07, 0.071]}><planeGeometry args={[0.014, Math.min(0.15, geo.h * 0.38)]} /><meshBasicMaterial color="#b9c0d4" /></mesh>
          ))}
          <RBox at={[0, -geo.h * 0.66, 0.03]} size={[0.42, 0.2, 0.1]} r={0.05} scale={[mouthWide, open * 0.95, 1]} color="#ff5d7d" finish="gloss" />
        </>
      ) : null}
    </group>
  );
};

const Eye: React.FC<{ side: 1 | -1; pose: Pose }> = ({ side, pose }) => {
  const { lid, lookX, lookY, smirk } = pose;
  const closed = Math.min(1, lid);
  return (
    <group position={[side * 0.47, 1.42, FACE]}>
      <RBox size={[0.7, 0.76, 0.14]} r={0.07} color={SKIN_DARK} />
      <RBox at={[0, 0, 0.05]} size={[0.6, 0.66, 0.16]} r={0.08} color={C.white} finish="gloss" />
      <group position={[lookX * 1.5 - side * 0.05, lookY, 0.125]}>
        <RBox size={[0.34, 0.4, 0.05]} r={0.02} color="#12a150" />
        <RBox at={[0, 0, 0.02]} size={[0.22, 0.28, 0.05]} r={0.02} color={C.ink} />
        <mesh position={[-0.07, 0.1, 0.05]}><boxGeometry args={[0.1, 0.1, 0.02]} /><meshBasicMaterial color={C.white} /></mesh>
        <mesh position={[0.07, -0.09, 0.05]}><boxGeometry args={[0.05, 0.05, 0.02]} /><meshBasicMaterial color={C.white} /></mesh>
      </group>
      {/* lids hang from the top and push up from the bottom */}
      <RBox at={[0, 0.37 - closed * 0.34, 0.1]} size={[0.7, 0.7, 0.24]} r={0.07} scale={[1, Math.max(0.12, closed), 1]} color={SKIN_DARK} />
      <RBox at={[0, -0.37 + smirk * 0.03, 0.08]} size={[0.68, 0.14, 0.2]} r={0.06} color={SKIN_DARK} />
    </group>
  );
};

const Brow: React.FC<{ side: 1 | -1; pose: Pose }> = ({ side, pose }) => {
  const up = pose.browUp + side * pose.browCock;
  return (
    <group position={[side * 0.5, 1.88 + Math.min(up, 0.2), FACE + 0.14]} rotation={[0, 0, side * (pose.browAngry + side * pose.browCock * 0.6)]}>
      <RBox size={[0.76, 0.26, 0.3]} r={0.09} color={HAIR} />
      <RBox at={[side * 0.3, 0.05, 0]} size={[0.3, 0.2, 0.24]} r={0.08} color={HAIR} rot={[0, 0, side * 0.45]} />
    </group>
  );
};

/** Three blocks a side, each hinged on the last, so the wobble travels out to the tip. */
const Moustache: React.FC<{ pose: Pose }> = ({ pose }) => {
  const puff = pose.open * 0.1;
  const flap = pose.tache * 1.3;
  return (
    <group position={[0, 0.88 + puff * 0.5 + pose.smirk * 0.04, FACE + 0.16]}>
      {([1, -1] as const).map((side) => {
        const r = side * (-0.16 + flap + puff + pose.smirk * (side > 0 ? 0.1 : 0.16) + (side < 0 ? pose.fiddle * 0.09 : 0));
        return (
          <group key={side} rotation={[0, 0, r]}>
            <RBox at={[side * 0.27, 0, 0]} size={[0.58, 0.4, 0.38]} r={0.14} color={HAIR} />
            <group position={[side * 0.5, 0.01, 0]} rotation={[0, 0, r * 0.8 + side * 0.3]}>
              <RBox at={[side * 0.18, 0, -0.01]} size={[0.44, 0.32, 0.32]} r={0.12} color={HAIR} />
              <group position={[side * 0.34, 0.03, 0]} rotation={[0, 0, r * 1.1 + side * 0.75]}>
                <RBox at={[side * 0.14, 0, -0.02]} size={[0.36, 0.22, 0.25]} r={0.1} color={HAIR} />
              </group>
            </group>
          </group>
        );
      })}
    </group>
  );
};

/** Crown that flares towards the top, so the hat has a silhouette. */
const crown = () =>
  cached("mayor crown", () => {
    const g = new RoundedBoxGeometry(1.72, 1.3, 1.62, 5, 0.14);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + 0.13 * (p.getY(i) / 0.65);
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  });

const Hat: React.FC<{ pose: Pose }> = ({ pose }) => (
  // tips back freely, but hardly forward: the brim must not cut through his brows
  <group position={[0, 2.3 + pose.hatHop, 0]} rotation={[pose.hat * (pose.hat > 0 ? 0.25 : 0.9) - 0.04, 0, -0.07 + pose.hat * 0.35 + pose.hatHop * 0.25]}
    scale={[1 - pose.hatHop * 0.15, 1 + pose.hatHop * 0.35, 1]}>
    <RBox at={[0, 0.08, 0]} size={[2.95, 0.2, 2.7]} r={0.1} color={HAT} />
    {([1, -1] as const).map((s) => <RBox key={s} at={[s * 1.38, 0.15, 0]} size={[0.34, 0.24, 2.6]} r={0.11} color={HAT} rot={[0, 0, s * 0.5]} />)}
    <mesh geometry={crown()} position={[0, 0.82, 0]} castShadow receiveShadow><Mat color={HAT} /></mesh>
    <RBox at={[0, 0.34, 0]} size={[1.72, 0.36, 1.62]} r={0.06} color={C.red} />
    <RBox at={[0, 0.34, 0.82]} size={[0.46, 0.46, 0.1]} r={0.05} color={C.gold} finish="gloss" />
    <RBox at={[0, 0.34, 0.86]} size={[0.24, 0.24, 0.08]} r={0.04} color={C.red} />
  </group>
);

export const Head: React.FC<{ pose: Pose }> = ({ pose }) => {
  const jaw = pose.open * 0.16;
  return (
    <group>
      <RBox at={[0, -0.04, 0]} size={[0.95, 0.6, 0.85]} r={0.14} color={SKIN_DARK} />
      <group scale={[1 - pose.open * 0.015, 1 + pose.open * 0.025, 1]}>
        <RBox at={[0, 1.2, 0]} size={[2.35, 2.26, 2]} r={0.3} color={SKIN} />
        <RBox at={[0, 0.24 - jaw, 0.06]} size={[1.84, 0.56, 1.96]} r={0.24} color={SKIN} />
        {([1, -1] as const).map((s) => (
          <group key={s}>
            <RBox at={[s * 1.24, 1.2, -0.05]} size={[0.3, 0.6, 0.48]} r={0.13} color={SKIN} />
            <RBox at={[s * 1.37, 1.2, 0]} size={[0.1, 0.34, 0.26]} r={0.05} color={SKIN_DARK} />
            <RBox at={[s * 1.13, 1.7, -0.1]} size={[0.2, 0.85, 1.5]} r={0.09} color={HAIR} />
            <RBox at={[s * 1.15, 1.24, 0.44]} size={[0.18, 0.6, 0.4]} r={0.08} color={HAIR} />
            <RBox at={[s * 0.86, 0.96, FACE - 0.03]} size={[0.4, 0.26, 0.1]} r={0.05} color="#ff7f63" />
          </group>
        ))}
        <RBox at={[0, 1.5, -0.55]} size={[2.28, 1.1, 1.1]} r={0.2} color={HAIR} scale={[1.04, 1, 1.04]} />
        <Mouth pose={pose} />
        <Eye side={1} pose={pose} />
        <Eye side={-1} pose={pose} />
        <Brow side={1} pose={pose} />
        <Brow side={-1} pose={pose} />
        <RBox at={[0, 1.14, FACE + 0.22]} size={[0.5, 0.48, 0.5]} r={0.17} color="#ff8f5c" scale={[1 + pose.open * 0.05, 1 - pose.open * 0.04, 1]} />
        <Moustache pose={pose} />
      </group>
      <Hat pose={pose} />
    </group>
  );
};
