/** The mayor's head, sculpted rather than boxed: origin at the base of the neck. An invented man, modelled on nobody. */
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { C, Mat, RBox, cached, extrude, type V3 } from "../../three/kit";
import type { Pose } from "./motion";
import { SKIN, SKIN_DARK } from "./rig";

const HAIR = "#c9ced8";
const BROW = "#aab0bc";
const MID = 1.2; // height of the middle of the head
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bump = (x: number, y: number, cx: number, cy: number, r: number) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));

/** Skull, jaw, cheeks and eye sockets for a direction from the middle of the head. */
const skullAt = (d: THREE.Vector3) => {
  const n = 2.45;
  const r = ((Math.abs(d.x) / 1.04) ** n + (Math.abs(d.y) / 1.26) ** n + (Math.abs(d.z) / 1.04) ** n) ** (-1 / n);
  const p = d.clone().multiplyScalar(r);
  const low = smooth(-0.1, -1.2, p.y);
  p.x *= 1 - 0.2 * low;
  const front = smooth(0.1, 0.7, p.z);
  const ax = Math.abs(p.x);
  p.z += front * (0.1 * bump(ax, p.y, 0, -1.0, 0.36) + 0.09 * bump(ax, p.y, 0.56, -0.24, 0.34)
    - 0.15 * bump(ax, p.y, 0.4, 0.2, 0.3) + 0.07 * bump(ax, p.y, 0.38, 0.52, 0.26));
  p.x += Math.sign(p.x) * 0.05 * bump(p.y, p.z, -0.3, 0.45, 0.5);
  return p;
};

const sculpt = (key: string, at: (d: THREE.Vector3) => THREE.Vector3) => cached(key, () => {
  const g = new THREE.SphereGeometry(1, 180, 130);
  const p = g.getAttribute("position");
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const q = at(v.fromBufferAttribute(p, i).normalize().clone());
    p.setXYZ(i, q.x, q.y, q.z);
  }
  g.computeVertexNormals();
  return g;
});

/** Silver hair, parted on his right and combed across: the skull again, grown outwards wherever hair is. */
const hairAt = (d: THREE.Vector3) => {
  const p = skullAt(d);
  const part = -0.46;
  const ax = Math.abs(p.x);
  // lowest hair at this point: forehead, temples and sideburns, nape
  const line = THREE.MathUtils.lerp(0.8 - 0.1 * smooth(0.3, 0.8, ax) + 0.06 * Math.cos(p.x * 5), -0.16, smooth(0.5, 0.12, p.z))
    - 0.55 * smooth(-0.2, -0.8, p.z);
  const on = smooth(line - 0.03, line + 0.1, p.y);
  const top = smooth(0.5, 1.05, p.y);
  const quiff = 0.17 * bump(p.x, p.z, 0.15, 0.75, 0.6) * top;
  const across = p.z * 9 + Math.sin(p.x * 2.4) * 1.4 + p.y * 1.5; // strands sweep sideways from the parting
  const down = p.z * 13 + p.y * 3;
  const strand = THREE.MathUtils.lerp(Math.sin(down), Math.sin(across) + 0.45 * Math.sin(across * 2.3 + 1), top);
  const groove = 0.1 * Math.exp(-(((p.x - part) / 0.05) ** 2)) * top * smooth(-0.5, 0, p.z);
  const thick = 0.09 + 0.1 * top + quiff + 0.018 * strand - groove;
  return p.addScaledVector(d, on * thick - (1 - on) * 0.06);
};

const Ball: React.FC<{ at: V3; r: V3; color: string; rot?: V3 }> = ({ at, r, color, rot }) => (
  <mesh position={at} scale={r} rotation={rot} castShadow receiveShadow>
    <sphereGeometry args={[1, 40, 30]} />
    <Mat color={color} />
  </mesh>
);

/** Wrap a flat piece round the front of the face. */
const wrap = (g: THREE.BufferGeometry) => {
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.38 * p.getX(i) ** 2);
  g.computeVertexNormals();
  return g;
};

/** Mouth outline: a flat top edge that bows up at the corners with `smile`, and a dropping lower lip. */
const mouthShape = (w: number, h: number, smile: number, grow = 0) => {
  const x = w / 2 + grow;
  const corner = smile * 0.2;
  const s = new THREE.Shape();
  s.moveTo(-x, corner);
  s.quadraticCurveTo(-x * 0.9, corner * 0.45 + grow * 1.4, 0, grow);
  s.quadraticCurveTo(x * 0.9, corner * 0.45 + grow * 1.4, x, corner);
  s.bezierCurveTo(x * 1.02, -h * 1.15 - grow, -x * 1.02, -h * 1.15 - grow, -x, corner);
  return new THREE.Shape(s.getPoints(32));
};

const Mouth: React.FC<{ pose: Pose }> = ({ pose }) => {
  const { open, mouthWide, smirk } = pose;
  const geo = useMemo(() => {
    const w = (0.72 - open * 0.05) * mouthWide + smirk * 0.14;
    const h = 0.06 + open * 0.42;
    const smile = smirk * 1.05 - 0.1;
    const inner = mouthShape(w, h, smile);
    const lip = mouthShape(w, h, smile, 0.035);
    lip.holes.push(inner);
    // upper teeth follow the lip, so a grin shows a full row
    const teeth = new THREE.Shape();
    const t = Math.min(0.17, h * 0.55);
    const edge = (x: number) => smile * 0.2 * (x / (w / 2)) ** 2 * 0.72;
    const xs = Array.from({ length: 17 }, (_, i) => (i / 8 - 1) * w * 0.43);
    xs.forEach((x, i) => (i ? teeth.lineTo(x, edge(x) + 0.01) : teeth.moveTo(x, edge(x) + 0.01)));
    xs.reverse().forEach((x) => teeth.lineTo(x * 0.96, edge(x) - t * (1 - 0.45 * (x / (w * 0.43)) ** 2)));
    teeth.closePath();
    return {
      lip: wrap(extrude(lip, 0.03, 0.035, 5)), cavity: wrap(new THREE.ShapeGeometry(inner, 24)),
      teeth: wrap(extrude(teeth, 0.015, 0.012, 2)), h,
    };
  }, [open, mouthWide, smirk]);
  useLayoutEffect(() => () => [geo.lip, geo.cavity, geo.teeth].forEach((g) => g.dispose()), [geo]);
  return (
    <group position={[0, 0.58, 1.0]}>
      <mesh geometry={geo.lip} castShadow receiveShadow><Mat color="#dd8c72" /></mesh>
      <mesh geometry={geo.cavity} position={[0, 0, 0.02]}><Mat color="#5a0f1c" finish="matte" /></mesh>
      {open > 0.1 ? (
        <>
          <mesh geometry={geo.teeth} position={[0, 0, 0.026]}><Mat color="#fbfaf4" finish="gloss" /></mesh>
          <Ball at={[0, -geo.h * 0.72, 0.0]} r={[0.2, 0.1 * open + 0.01, 0.06]} color="#e8657a" />
        </>
      ) : null}
    </group>
  );
};

const EYE = 0.235;
const Eye: React.FC<{ side: 1 | -1; pose: Pose }> = ({ side, pose }) => {
  const { lid, lookX, lookY, smirk } = pose;
  const closed = Math.min(1, lid);
  const gaze: V3 = [-lookY * 3, lookX * 3.4 - side * 0.05, 0];
  const cap = (r: number, angle: number) => <sphereGeometry args={[r, 40, 20, 0, Math.PI * 2, 0, angle]} />;
  return (
    <group position={[side * 0.4, 1.42, 0.79]} scale={[1.12, 1, 1]}>
      <mesh castShadow><sphereGeometry args={[EYE, 40, 30]} /><Mat color="#fdfdfb" finish="gloss" /></mesh>
      <group rotation={gaze}>
        <group rotation={[Math.PI / 2, 0, 0]}>
          <mesh>{cap(EYE * 1.012, 0.5)}<Mat color="#2c6fa8" finish="gloss" /></mesh>
          <mesh>{cap(EYE * 1.022, 0.27)}<Mat color="#0b0c12" finish="gloss" /></mesh>
        </group>
        <mesh position={[-0.05, 0.065, EYE * 1.0]}><sphereGeometry args={[0.027, 16, 12]} /><meshBasicMaterial color={C.white} /></mesh>
      </group>
      {/* lids are half shells that roll over the eyeball */}
      <mesh rotation={[-0.62 + closed * 1.25, 0, side * -0.06]} castShadow>{cap(EYE * 1.13, Math.PI / 2)}<meshPhysicalMaterial color={SKIN_DARK} roughness={0.5} side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[Math.PI + 0.62 - smirk * 0.24, 0, 0]}>{cap(EYE * 1.11, Math.PI / 2)}<meshPhysicalMaterial color={SKIN_DARK} roughness={0.5} side={THREE.DoubleSide} /></mesh>
    </group>
  );
};

/** A tapering, slightly arched tuft: eyebrows and each half of the moustache. */
const tuft = (key: string, pts: V3[], radii: number[]) => cached(`mayor ${key}`, () => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, 60, 1, 28, false);
  const p = g.getAttribute("position");
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / 29) / 60;
    const k = t * (radii.length - 1);
    const a = Math.min(radii.length - 2, Math.floor(k));
    const r = THREE.MathUtils.lerp(radii[a], radii[a + 1], smooth(0, 1, k - a)) * (1 + 0.07 * Math.sin((i % 29) * 2.1 + t * 22));
    curve.getPointAt(t, c);
    v.fromBufferAttribute(p, i).sub(c).multiplyScalar(r).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
});

const Brow: React.FC<{ side: 1 | -1; pose: Pose }> = ({ side, pose }) => {
  const up = Math.min(pose.browUp + side * pose.browCock, 0.24);
  return (
    <group position={[side * 0.42, 1.76 + up * 0.8, 1.0]} rotation={[0, 0, side * (pose.browAngry + side * pose.browCock * 0.6)]} scale={[side, 1, 1]}>
      <mesh geometry={tuft("brow", [[-0.27, -0.03, 0.02], [0, 0.05, 0.03], [0.2, 0.03, -0.06], [0.33, -0.05, -0.18]], [0.03, 0.095, 0.085, 0.015])} castShadow>
        <Mat color={BROW} finish="matte" />
      </mesh>
    </group>
  );
};

const Moustache: React.FC<{ pose: Pose }> = ({ pose }) => (
  <group position={[0, 0.79 + pose.open * 0.03 + pose.smirk * 0.03, 1.08]}>
    {[1, -1].map((s) => (
      <group key={s} scale={[s, 1, 1]} rotation={[0, 0, s * (pose.smirk * 0.16 + pose.tache * 0.5)]}>
        <mesh geometry={tuft("tache", [[-0.02, 0.03, 0.04], [0.14, 0.02, 0.05], [0.32, -0.05, -0.01], [0.45, -0.12, -0.1]], [0.07, 0.115, 0.08, 0.012])} castShadow>
          <Mat color={HAIR} finish="matte" />
        </mesh>
      </group>
    ))}
  </group>
);

export const Head: React.FC<{ pose: Pose }> = ({ pose }) => (
  <group scale={0.94}>
    <mesh position={[0, 0, -0.06]} castShadow receiveShadow><cylinderGeometry args={[0.5, 0.58, 0.8, 48]} /><Mat color={SKIN_DARK} /></mesh>
    <group scale={[1 - pose.open * 0.012, 1 + pose.open * 0.02, 1]}>
      <mesh geometry={sculpt("mayor skull", skullAt)} position={[0, MID, 0]} castShadow receiveShadow><Mat color={SKIN} /></mesh>
      <mesh geometry={sculpt("mayor hair", hairAt)} position={[0, MID, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={HAIR} roughness={0.5} sheen={0.5} sheenColor="#ffffff" clearcoat={0.15} clearcoatRoughness={0.5} />
      </mesh>
      {[1, -1].map((s) => (
        <group key={s} position={[s * 1.05, 1.24, -0.02]} rotation={[0, s * 0.35, s * -0.08]}>
          <Ball at={[0, 0, 0]} r={[0.11, 0.3, 0.2]} color={SKIN} />
          <Ball at={[s * 0.065, 0.01, 0.04]} r={[0.07, 0.19, 0.11]} color={SKIN_DARK} />
        </group>
      ))}
      <Eye side={1} pose={pose} />
      <Eye side={-1} pose={pose} />
      <Brow side={1} pose={pose} />
      <Brow side={-1} pose={pose} />
      <Ball at={[0, 1.28, 1.0]} r={[0.115, 0.3, 0.15]} color={SKIN} rot={[-0.28, 0, 0]} />
      <Ball at={[0, 1.05, 1.13]} r={[0.17, 0.15, 0.18]} color={SKIN} />
      {[1, -1].map((s) => <Ball key={s} at={[s * 0.14, 1.01, 1.05]} r={[0.1, 0.095, 0.13]} color={SKIN} />)}
      <Mouth pose={pose} />
      <Moustache pose={pose} />
    </group>
  </group>
);
