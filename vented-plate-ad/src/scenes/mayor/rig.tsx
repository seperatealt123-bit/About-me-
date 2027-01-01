/** Arms and hands: two-bone IK, so a hand can be placed exactly and the elbow follows. */
import type { ReactNode } from "react";
import * as THREE from "three";
import { C, RBox, type V3 } from "../../three/kit";

export const SUIT = "#22356f";
export const SUIT_DARK = "#16234f";
export const SKIN = "#f6b48c";
export const SKIN_DARK = "#e59a72";

/** hands are drawn oversized: they have to read on a phone */
export const HAND = 1.22;

const UPPER = 1.06;
const FORE = 1.0;
const v = (p: V3) => new THREE.Vector3(...p);

/** Orientation whose -Y runs along `dir`, with its X kept on the elbow hinge so the boxes never twist. */
const along = (dir: THREE.Vector3, hinge: THREE.Vector3) => {
  const y = dir.clone().negate();
  const x = hinge.clone().addScaledVector(y, -hinge.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
};

export const Arm: React.FC<{
  shoulder: THREE.Vector3; wrist: THREE.Vector3; pole: V3; hand: THREE.Quaternion; children: ReactNode;
}> = ({ shoulder, wrist, pole, hand, children }) => {
  const reach = wrist.clone().sub(shoulder);
  const d = Math.min(reach.length(), UPPER + FORE - 0.01);
  const dir = reach.normalize();
  const end = shoulder.clone().addScaledVector(dir, d);
  const bend = v(pole).addScaledVector(dir, -v(pole).dot(dir)).normalize();
  const a = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d);
  const elbow = shoulder.clone().addScaledVector(dir, a).addScaledVector(bend, Math.sqrt(Math.max(0, UPPER * UPPER - a * a)));
  const hinge = dir.clone().cross(bend).normalize();
  return (
    <>
      <group position={shoulder} quaternion={along(elbow.clone().sub(shoulder).normalize(), hinge)}>
        <RBox size={[0.8, 0.8, 0.84]} r={0.26} color={SUIT} />
        <RBox at={[0, -0.56, 0]} size={[0.68, 1.15, 0.7]} r={0.18} color={SUIT} />
      </group>
      <group position={elbow} quaternion={along(end.clone().sub(elbow).normalize(), hinge)}>
        <RBox size={[0.7, 0.7, 0.72]} r={0.24} color={SUIT} />
        <RBox at={[0, -0.42, 0]} size={[0.68, 0.84, 0.7]} r={0.16} color={SUIT} />
        <RBox at={[0, -0.76, 0]} size={[0.78, 0.22, 0.8]} r={0.07} color={SUIT_DARK} />
        <RBox at={[0, -0.92, 0]} size={[0.62, 0.2, 0.64]} r={0.07} color={C.white} />
        {[-0.14, 0.14].map((x) => <RBox key={x} at={[x, -0.76, 0.41]} size={[0.13, 0.13, 0.08]} r={0.04} color={C.gold} finish="gloss" />)}
      </group>
      <group position={end} quaternion={hand}>{children}</group>
    </>
  );
};

/**
 * Wrist at the origin, fingers along +Y, palm facing +Z. `thumb` is the side it is on.
 * `curl` runs from the finger next to the thumb outwards: 0 straight, 1 fist.
 */
export const Hand: React.FC<{ thumb: 1 | -1; curl: [number, number, number, number]; thumbCurl: number }> = ({ thumb, curl, thumbCurl }) => (
  <group scale={HAND}>
    <RBox at={[0, 0.3, 0]} size={[0.72, 0.58, 0.38]} r={0.13} color={SKIN} />
    {curl.map((c, i) => (
      <group key={i} position={[thumb * (0.262 - i * 0.175), 0.54, 0.02]} rotation={[c * 1.55, 0, thumb * (1 - c) * (i - 1.5) * 0.09]}>
        <RBox at={[0, 0.15, 0]} size={[0.18, 0.36, 0.23]} r={0.065} color={SKIN} />
        <group position={[0, 0.3, 0]} rotation={[c * 1.6, 0, 0]}>
          <RBox at={[0, 0.13, 0]} size={[0.172, 0.34, 0.22]} r={0.065} color={SKIN} />
        </group>
      </group>
    ))}
    <group position={[thumb * 0.31, 0.2, 0.08]} rotation={[thumbCurl * 0.9, 0, thumb * (-0.85 + thumbCurl * 1.25)]}>
      <RBox at={[0, 0.15, 0]} size={[0.2, 0.4, 0.23]} r={0.075} color={SKIN} />
      <group position={[0, 0.31, 0]} rotation={[thumbCurl * 0.3, 0, thumb * thumbCurl * 0.7]}>
        <RBox at={[0, 0.11, 0]} size={[0.19, 0.28, 0.22]} r={0.075} color={SKIN} />
      </group>
    </group>
  </group>
);
