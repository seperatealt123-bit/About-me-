/** Everything that turns with the bars. Local y runs up the forks; the plate is centred near the origin. */
import { interpolate, useCurrentFrame } from "remotion";
import { C, cached, Mat, RBox, type V3 } from "../../three/kit";
import { Plate } from "../../three/Plate";
import { rattle } from "./gust";
import { box, panel, pipe, ring, rod, Solid } from "./parts";
import { Wheel } from "./Wheel";

/** C.red, pulled down for parts that face straight into the sun, where it would wash out to pink. */
const SUNLIT_RED = "#e01206";

const FX = 1.42;
const FZ = -1;
const AXLE_Y = -5.6;
const LYING: V3 = [0, 0, Math.PI / 2];
const SIDES = [-1, 1] as const;
const both = <T,>(make: (s: 1 | -1) => T[]) => SIDES.flatMap(make);

const Forks: React.FC = () => (
  <group>
    <Solid id="fork tubes" color={C.gold} finish="metal" parts={() => both((s) => [
      rod(0.43, 5, [s * FX, -0.75, FZ], undefined, 32), rod(0.5, 0.4, [s * FX, -3.15, FZ], undefined, 32, 0.1),
    ])} />
    <Solid id="fork sliders" color={C.silver} finish="metal" parts={() => both((s) => [rod(0.29, 2.4, [s * FX, -4.3, FZ])])} />
    <Solid id="fork seals" color="#1c1e27" parts={() => both((s) => [rod(0.46, 0.16, [s * FX, -3.42, FZ]), rod(0.36, 0.14, [s * FX, 1.98, FZ])])} />
    <Solid id="fork caps" color={C.blue} finish="metal" parts={() => both((s) => [rod(0.34, 0.2, [s * FX, 2.1, FZ], undefined, 6, 0.04), rod(0.12, 0.16, [s * FX, 2.25, FZ])])} />
    <Solid id="fork guards" color={C.white} finish="gloss" parts={() => both((s) => [
      box([0.86, 2.3, 0.22], [s * FX, -4.5, FZ + 0.5], undefined, 0.1),
      box([0.22, 2.3, 0.85], [s * (FX + 0.42), -4.5, FZ + 0.14], undefined, 0.1),
    ])} />
    <Solid id="guard stripes" color={SUNLIT_RED} parts={() => both((s) => [0, 1, 2].map((i) =>
      box([0.56 - i * 0.1, 0.2, 0.08], [s * FX, -3.95 - i * 0.36, FZ + 0.61], [0, 0, s * 0.35], 0.03)))} />
    <Solid id="axle lugs" color="#aeb7c6" finish="metal" parts={() => both((s) => [
      box([0.62, 0.95, 0.9], [s * FX, AXLE_Y, FZ + 0.18], undefined, 0.16), rod(0.26, 0.3, [s * (FX + 0.36), AXLE_Y, FZ + 0.25], LYING, 6),
    ])} />
    <Solid id="clamps" color="#4a5164" finish="metal" parts={() => [1.6, -2].flatMap((y) => [
      box([2.2, 0.44, 1], [0, y, FZ - 0.1], undefined, 0.14), ...both((s) => [box([1.15, 0.5, 1.15], [s * FX, y, FZ], undefined, 0.24)]),
    ]).concat([rod(0.4, 3.4, [0, -0.2, FZ - 0.35])])} />
    <Solid id="clamp bolts" color={C.silver} finish="metal" parts={() => [1.6, -2].flatMap((y) => both((s) => [
      rod(0.1, 0.12, [s * (FX - 0.38), y, FZ + 0.58], [Math.PI / 2, 0, 0], 6), rod(0.1, 0.12, [s * (FX + 0.36), y, FZ + 0.58], [Math.PI / 2, 0, 0], 6),
    ]))} />
  </group>
);

const fender = () => panel(0.16, (u, v) => {
  const nose = Math.max(0, (v - 0.3) / 0.7);
  const half = 1.02 + 0.22 * Math.sin((v + 1) * 1.3) - 0.72 * nose ** 2.6;
  const ridge = Math.max(0, 1 - Math.abs(u) * 2.2) ** 0.6 * 0.16 * (1 - nose * 0.6);
  return [u * half, ridge - 0.34 * Math.abs(u) ** 2.4 - 0.2 * v * v, v * 2.35];
}, 20, 28);

const fenderStripe = (s: number) => panel(0.07, (u, v) => {
  const w = 0.17 * (1 - 0.5 * v);
  const x = s * (0.72 + u * w - v * 0.08);
  return [x, 0.1 - 0.34 * Math.abs(x) ** 2.4 * 0.72 - 0.2 * (v * 0.62 + 0.05) ** 2, v * 1.35 + 0.1];
}, 4, 14);

const Fender: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group position={[0, -2.5, 0.35]} rotation={[0.3 + rattle(f, 4) * 0.012, 0, 0]}>
      <mesh geometry={cached("hook fender", fender)} castShadow receiveShadow><Mat color={SUNLIT_RED} /></mesh>
      <Solid id="fender stripes" color={C.white} finish="gloss" parts={() => SIDES.map((s) => fenderStripe(s).toNonIndexed())} />
    </group>
  );
};

const Brake: React.FC = () => (
  <group>
    <Solid id="caliper" color={C.red} finish="gloss" parts={() => [box([0.42, 1.05, 0.62], [0.92, AXLE_Y + 0.45, FZ - 0.78], [0.4, 0, 0], 0.14)]} />
    <Solid id="caliper pistons" color={C.silver} finish="metal" parts={() => [0.25, -0.25].map((d) => rod(0.15, 0.5, [0.95, AXLE_Y + 0.45 + d, FZ - 0.78 - d * 0.4], LYING))} />
    <Solid id="brake hose" color="#1c1e27" parts={() => [
      pipe([[2.5, 2.6, -0.9], [2.25, 2.1, -0.15], [2.3, 0.6, -0.9], [2.05, -2, -1.1], [2.0, -3.6, -1.1], [1.7, -4.6, -1.7], [1, -5, -1.8]], 0.075),
    ]} />
  </group>
);

const BAR: V3[] = [[-4.55, 2.86, -1.5], [-3, 2.92, -1.15], [-2, 2.78, -0.9], [-1.15, 2.42, -0.8], [0, 2.38, -0.8], [1.15, 2.42, -0.8], [2, 2.78, -0.9], [3, 2.92, -1.15], [4.55, 2.86, -1.5]];

/** Right-hand control cluster; mirrored for the left. */
const Grip: React.FC<{ side: 1 | -1 }> = ({ side }) => (
  <group scale={[side, 1, 1]}>
    <group position={[3.85, 2.89, -1.34]} rotation={[0, 0.22, 0.02]}>
      <Solid id="grip" color="#20222c" parts={() => [
        rod(0.23, 1.5, undefined, LYING), ...Array.from({ length: 9 }, (_, i) => ring(0.235, 0.05, [-0.56 + i * 0.14, 0, 0], [0, Math.PI / 2, 0], 20)),
      ]} />
      <Solid id="grip flange" color={C.red} finish="gloss" parts={() => [rod(0.4, 0.14, [-0.76, 0, 0], LYING), rod(0.32, 0.16, [0.76, 0, 0], LYING)]} />
    </group>
    <Solid id="perch" color="#343947" finish="metal" parts={() => [
      box([0.5, 0.5, 0.52], [2.68, 2.9, -1.02], [0, 0.2, 0], 0.1), box([0.72, 0.42, 0.46], [2.72, 3.02, -0.62], [0, 0.25, 0.05], 0.12), rod(0.07, 0.4, [2.95, 2.86, -0.5]),
    ]} />
    <Solid id="lever" color={C.silver} finish="metal" parts={() => [
      pipe([[2.85, 2.84, -0.55], [3.3, 2.8, -0.5], [3.9, 2.78, -0.72], [4.5, 2.78, -0.82]], 0.085), rod(0.13, 0.13, [4.5, 2.78, -0.82]),
    ]} />
    <Solid id="guard arm" color="#343947" finish="metal" parts={() => [pipe([[2.3, 2.84, -0.95], [2.5, 2.5, -0.65], [2.85, 2.5, -0.42]], 0.1)]} />
  </group>
);

const handGuard = () => panel(0.15, (u, v) => {
  const lift = 0.5 * (v + 1);
  const x = u * (1.02 - 0.16 * lift) + 0.14 * lift;
  return [x, -0.34 * u * u - 0.16 * v * v, -v * (0.5 + 0.1 * u)];
}).rotateX(Math.PI / 2);

const HandGuard: React.FC<{ side: 1 | -1 }> = ({ side }) => {
  const f = useCurrentFrame();
  return (
    <group scale={[side, 1, 1]}>
      <group position={[3.62, 2.72, 0.12]} rotation={[-0.12 + rattle(f, side * 2) * 0.02, 0.26, -0.04]}>
        <mesh geometry={cached("hook handguard", handGuard)} castShadow receiveShadow><Mat color={C.red} /></mesh>
        <RBox at={[-0.02, 0.06, 0.12]} size={[1.1, 0.24, 0.08]} rot={[0, 0, 0.1]} r={0.04} color={C.white} finish="gloss" />
        <RBox at={[0.1, -0.2, 0.1]} size={[0.7, 0.1, 0.08]} rot={[0, 0, 0.1]} r={0.04} color={C.yellow} finish="gloss" />
      </group>
    </group>
  );
};

const Bars: React.FC = () => (
  <group>
    <Solid id="bar" color="#d3dae6" finish="metal" parts={() => [pipe(BAR, 0.17)]} />
    <Solid id="bar mounts" color="#4a5164" finish="metal" parts={() => both((s) => [box([0.5, 0.75, 0.62], [s * 0.95, 2.16, -0.85], undefined, 0.12)])} />
    <Solid id="bar pad" color="#0d3ae0" finish="gloss" parts={() => [box([2.05, 0.74, 0.8], [0, 2.52, -0.72], undefined, 0.24)]} />
    <Solid id="bar pad bands" color={C.yellow} finish="gloss" parts={() => both((s) => [box([0.17, 0.78, 0.84], [s * 0.72, 2.52, -0.72], undefined, 0.07)])} />
    <Grip side={1} />
    <Grip side={-1} />
    <HandGuard side={1} />
    <HandGuard side={-1} />
    <Solid id="cables" color="#1c1e27" parts={() => [
      pipe([[-2.5, 2.7, -0.6], [-1.9, 2.95, 0.15], [-1, 2.55, 0], [-0.7, 1.4, -0.5], [-0.5, -0.5, -1.6]], 0.07),
      pipe([[2.9, 2.85, -1], [2.1, 3.15, -0.1], [1.2, 2.6, 0.02], [0.8, 1.4, -0.5], [0.6, -0.5, -1.6]], 0.07),
      pipe([[-2.6, 2.6, -0.8], [-2.25, 2.1, -0.2], [-1.95, 1.2, -0.4], [-1.9, -0.5, -1.6]], 0.07),
    ]} />
  </group>
);

const MountedPlate: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group position={[0, 0.1 + rattle(f, 1) * 0.012, 0.3]} scale={1.14}
      rotation={[0.29 + rattle(f, 3) * 0.02, rattle(f, 7) * 0.022, rattle(f) * 0.013]}>
      <Plate />
      {/* a lamp drifting past so the gloss catches a travelling glint */}
      <pointLight position={[interpolate(f, [0, 89], [-5, 5]), 3.4, 4.5]} intensity={45} distance={9} />
    </group>
  );
};

export const FrontEnd: React.FC = () => (
  <group>
    <Forks />
    <Brake />
    <group position={[0, AXLE_Y, FZ + 0.25]}><Wheel brake /></group>
    <Fender />
    <Bars />
    <MountedPlate />
  </group>
);
