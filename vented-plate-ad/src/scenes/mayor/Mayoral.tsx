/** The mayor himself: hips > chest > neck > head, with arms solved from the moving chest. */
import { useContext } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { C, Mat, RBox, cached, extrude, trace, type Pt, type V3 } from "../../three/kit";
import { Plate } from "../../three/Plate";
import { Gavel, GRIP } from "./Gavel";
import { Head } from "./Head";
import { poseAt, Won, wonPoseAt, type Pose } from "./motion";
import { Arm, Hand, SUIT, SUIT_DARK } from "./rig";

const WAIST: V3 = [0, 1.9, 0];
const shape = (pts: Pt[]) => trace(new THREE.Shape(), pts);
const mirror = (pts: Pt[], s: number): Pt[] => pts.map(([x, y]) => [x * s, y]);

export const star = (outer: number, inner = outer * 0.5): Pt[] =>
  Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });

const rosette = (r: number): Pt[] =>
  Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    const k = r * (1 + 0.07 * Math.cos(a * 12));
    return [Math.cos(a) * k, Math.sin(a) * k];
  });

const LAPEL: Pt[] = [[0.3, 2.06], [0.72, 2.0], [0.98, 1.62], [0.74, 1.5], [0.82, 1.34], [0.06, 0.55], [0.04, 0.62]];
/** Chain of office: links run from each shoulder down to the seal. */
const CHAIN = Array.from({ length: 9 }, (_, i) => {
  const t = i / 8;
  return [1.02 - 0.82 * t ** 1.35, 2.0 - 1.02 * t ** 0.82] as Pt;
});

const Extruded: React.FC<{ id: string; pts: Pt[]; depth: number; bevel?: number; color: string; finish?: "metal" | "gloss"; at?: V3; rot?: V3 }> = ({
  id, pts, depth, bevel = 0.03, color, finish, at, rot,
}) => (
  <mesh geometry={cached(`mayor ${id}`, () => extrude(shape(pts), depth, bevel, 3))} position={at} rotation={rot} castShadow receiveShadow>
    <Mat color={color} finish={finish} />
  </mesh>
);

/** Origin at the waist, 2.1 tall, front of the jacket at z = 0.72. */
const Torso: React.FC<{ pose: Pose }> = ({ pose }) => (
  <group>
    <RBox at={[0, 1.05, 0]} size={[2.6, 2.12, 1.44]} r={0.5} color={SUIT} />
    <RBox at={[0, 0.25, 0.04]} size={[2.56, 1.2, 1.5]} r={0.34} color={SUIT} />
    <Extruded id="shirt" pts={[[-0.5, 2.08], [0.5, 2.08], [0.04, 0.5], [-0.04, 0.5]]} depth={0.04} color={C.white} at={[0, 0, 0.7]} />
    {[1, -1].map((s) => <Extruded key={s} id={`lapel ${s}`} pts={mirror(LAPEL, s)} depth={0.07} bevel={0.035} color={SUIT_DARK} at={[0, 0, 0.74]} />)}
    {[0.34, 0].map((y) => <RBox key={y} at={[0.0, y, 0.84]} size={[0.18, 0.18, 0.1]} r={0.05} color={C.gold} finish="gloss" />)}
    {/* tie swings from its knot */}
    <group position={[0, 1.98, 0.84]} rotation={[-0.06 - pose.tie * 0.5, 0, pose.ribbon * 0.8]}>
      <RBox size={[0.34, 0.28, 0.24]} r={0.08} color={C.red} />
      <Extruded id="tie" pts={[[-0.1, -0.1], [0.1, -0.1], [0.23, -1.05], [0, -1.32], [-0.23, -1.05]]} depth={0.05} color={C.red} at={[0, 0, -0.03]} />
      {[-0.42, -0.72].map((y) => <RBox key={y} at={[0, y, 0.05]} size={[0.26, 0.08, 0.06]} r={0.02} color={C.yellow} rot={[0, 0, 0.5]} />)}
    </group>
    {[1, -1].map((s) => <RBox key={s} at={[s * 0.33, 2.08, 0.66]} size={[0.5, 0.26, 0.34]} r={0.07} color={C.white} rot={[0.15, s * -0.25, s * -0.42]} />)}
    <RBox at={[0, 2.1, 0]} size={[1.2, 0.22, 1.15]} r={0.08} color={C.white} />
    <group position={[0, 0, 0.94]}>
      {[1, -1].flatMap((s) => CHAIN.map(([x, y], i) => {
        const [nx, ny] = CHAIN[Math.min(i + 1, 8)];
        const [px, py] = CHAIN[Math.max(i - 1, 0)];
        return (
          <group key={`${s} ${i}`} position={[s * x, y, 0]} rotation={[0, 0, s * Math.atan2(ny - py, nx - px)]}>
            {i % 2 ? <RBox size={[0.2, 0.2, 0.1]} r={0.04} color={C.red} finish="gloss" /> : null}
            <mesh castShadow><torusGeometry args={[i % 2 ? 0.14 : 0.1, 0.04, 12, 28]} /><meshStandardMaterial color="#ffc23a" metalness={0.75} roughness={0.25} emissive="#8a5200" emissiveIntensity={0.25} /></mesh>
          </group>
        );
      }))}
      <group position={[0, 0.72, 0.06]}>
        <Extruded id="seal rim" pts={rosette(0.4)} depth={0.07} bevel={0.035} color={C.gold} finish="gloss" />
        <mesh position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.29, 0.29, 0.05, 48]} /><Mat color={C.blue} finish="gloss" /></mesh>
        <Extruded id="seal star" pts={star(0.22, 0.1)} depth={0.03} bevel={0.02} color={C.yellow} finish="gloss" at={[0, 0, 0.15]} />
      </group>
    </group>
    <RBox at={[0.84, 1.28, 0.78]} size={[0.36, 0.2, 0.08]} r={0.03} color={C.white} rot={[0, 0, 0.12]} />
  </group>
);

const mix = (a: V3, b: V3, k: number): V3 => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k) as V3;
const quat = (e: V3, order: THREE.EulerOrder = "XYZ") => new THREE.Quaternion().setFromEuler(new THREE.Euler(...e, order));
const lerp4 = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * k) as [number, number, number, number];

/** The free hand blends from resting on the podium through each gesture in turn. */
const freeHand = (p: Pose, thumbUp: number) => {
  let wrist: V3 = [-1.72, 2.66, 1.2];
  let q = quat([1.25, 0.15, 0.1]);
  let curl: [number, number, number, number] = [0.25, 0.22, 0.25, 0.3];
  let thumb = 0.1;
  const go = (k: number, w: V3, rot: THREE.Quaternion, c: number[], t: number) => {
    wrist = mix(wrist, w, k);
    q = q.clone().slerp(rot, Math.min(1, Math.max(0, k)));
    curl = lerp4(curl, c, Math.min(1, Math.max(0, k)));
    thumb += (t - thumb) * k;
  };
  const beat = p.open * 0.12;
  go(p.present, [-2.25, 3.3 + beat, 1.45], quat([-0.5, 0.35, 0.75]), [0.12, 0.1, 0.16, 0.24], 0);
  go(p.wagging, [-2.2 - p.wag * 0.15, 3.95 + p.jab * 0.1, 1.3 + p.jab * 0.45], quat([p.jab * 0.28, 0.2, 0.2 + p.wag * 0.85], "ZXY"), [0, 1, 1, 1], 0.95);
  // ends with a hand on his lapel
  go(p.preen, [-1.0, 3.1, 1.25], quat([0.25, 0.5, -0.75]), [0.9, 0.95, 1, 1], 0.1);
  go(thumbUp, [-1.75, 3.55, 1.75], quat([0, -0.15, 1.3]), [1, 1, 1, 1], -0.25);
  return { wrist, q, curl, thumb };
};

/** Where the gavel hand is: on the block at lift 0, cocked by the shoulder at 1. */
const gavelHand = (p: Pose) => {
  const swing = -p.lift * 1.78;
  const q = new THREE.Quaternion()
    .setFromAxisAngle(new THREE.Vector3(0, 0, 1), swing)
    .multiply(quat([1.35 - p.lift * 0.95, 0, 0]));
  const grip = new THREE.Vector3(...mix([2.42, 3.0, 1.72], [2.38, 4.05, 1.5], p.lift));
  grip.x += Math.sin(p.lift * Math.PI) * 0.12;
  return { q, wrist: grip.sub(new THREE.Vector3(...GRIP).applyQuaternion(q)) };
};

export const Mayoral: React.FC = () => {
  const frame = useCurrentFrame();
  const won = useContext(Won);
  const { up, thumb, ...p } = won ? wonPoseAt(frame) : { ...poseAt(frame), up: 0, thumb: 0 };
  const wide = 1 - p.squash * 0.55;
  const hips = new THREE.Matrix4().compose(
    new THREE.Vector3(WAIST[0] + p.sway * 0.8, WAIST[1] + p.squash * 0.6, WAIST[2]), quat([p.lean * 0.3, p.twist * 0.3, p.sway * 0.5]), new THREE.Vector3(1, 1, 1),
  );
  const chestQ = quat([p.lean * 0.7, p.twist * 0.7, -p.sway]);
  const chest = hips.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(), chestQ, new THREE.Vector3(1, 1, 1)));
  const squash: V3 = [wide, 1 + p.squash, wide];
  const on = (x: number, y: number, z: number) => new THREE.Vector3(x * wide, y * (1 + p.squash), z).applyMatrix4(chest);
  const [pos, rot] = [new THREE.Vector3(), new THREE.Quaternion()];
  chest.decompose(pos, rot, new THREE.Vector3());
  const neck = on(0, 2.27, 0);
  const headQ = rot.clone().slerp(new THREE.Quaternion(), 0.45).multiply(quat([p.nod, p.turn, p.tilt]));
  const free = freeHand(p, thumb);
  const gavel = gavelHand(p);
  return (
    <group>
      <group position={pos} quaternion={rot}>
        <RBox at={[0, -0.9, 0]} size={[2.2, 1.9, 1.3]} r={0.2} color={SUIT_DARK} />
        <group scale={squash}><Torso pose={p} /></group>
      </group>
      <group position={neck} quaternion={headQ} scale={[1 - p.squash * 0.35, 1 + p.squash * 0.7, 1 - p.squash * 0.35]}><Head pose={p} /></group>
      <Arm shoulder={on(-1.4, 1.72, 0)} wrist={new THREE.Vector3(...free.wrist)} pole={[-0.9, -1, -0.5]} hand={free.q}>
        <Hand thumb={1} curl={free.curl} thumbCurl={free.thumb} />
      </Arm>
      {won ? (
        <Arm shoulder={on(1.4, 1.72, 0)} wrist={new THREE.Vector3(...mix([2.15, 2.35, 1.75], [2.5, 3.05, 1.7], up))} pole={[0.9, -1, -0.5]} hand={quat([0.05, -0.1, -0.06 * up])}>
          <Hand thumb={-1} curl={[0.8, 0.8, 0.82, 0.85]} thumbCurl={0.5} />
          <group position={[-0.5, 1.38, 0.34]} rotation={[0, -0.12 + (1 - up) * 0.5, Math.sin(frame * 0.2) * 0.04 * up]} scale={0.6}><Plate /></group>
        </Arm>
      ) : (
        <Arm shoulder={on(1.4, 1.72, 0)} wrist={gavel.wrist} pole={[0.8, -1, -0.5]} hand={gavel.q}>
          <Hand thumb={-1} curl={[0.98, 1, 1, 1]} thumbCurl={0.9} />
          <Gavel twirl={p.twirl} />
        </Arm>
      )}
    </group>
  );
};
