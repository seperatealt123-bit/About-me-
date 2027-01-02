import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { C, cached, extrude, Mat, trace, type Pt, type V3 } from "../../three/kit";
import { FrontEnd } from "./FrontEnd";
import { kick, rattle } from "./gust";
import { box, panel, pipe, place, rod, Solid } from "./parts";
import { Wheel } from "./Wheel";

const LYING: V3 = [0, 0, Math.PI / 2];
const SIDES = [-1, 1] as const;

// Side profiles: x runs toward the rear of the bike, y up.
const SHROUD: Pt[] = [[0, 0.7], [0.5, 1.5], [3, 1.75], [4.4, 1.3], [2.5, -0.1], [1.5, -2], [0.55, -1.75], [-0.25, -0.2]];
const DECAL: Pt[] = [[0.35, 0.45], [0.7, 1.1], [2.8, 1.35], [1.9, 0.15], [1.25, -1.35], [0.75, -1.25], [0.15, -0.2]];
const SLASH: Pt[] = [[0.95, -0.95], [1.25, -0.95], [2.15, 1.1], [1.75, 1.05]];

const Shroud: React.FC = () => (
  <group position={[2.55, -0.7, -1.5]} rotation={[0, Math.PI / 2 + 0.42, 0.1]}>
    <mesh geometry={cached("hook shroud", () => extrude(trace(new THREE.Shape(), SHROUD), 0.16, 0.1))} castShadow receiveShadow><Mat color={C.red} /></mesh>
    <mesh geometry={cached("hook decal", () => extrude(trace(new THREE.Shape(), DECAL), 0.04, 0.03))} position={[0, 0, 0.24]} receiveShadow><Mat color={C.white} finish="gloss" /></mesh>
    <mesh geometry={cached("hook slash", () => extrude(trace(new THREE.Shape(), SLASH), 0.04, 0.03))} position={[0, 0, 0.29]} receiveShadow><Mat color={C.blue} finish="gloss" /></mesh>
  </group>
);

const Body: React.FC = () => (
  <group>
    {SIDES.map((s) => <group key={s} scale={[s, 1, 1]}><Shroud /></group>)}
    <Solid id="radiators" color="#8496b8" parts={() => SIDES.map((s) => box([1.05, 2.7, 0.5], [s * 1.5, -0.95, -2.5], undefined, 0.1))} />
    <Solid id="louvres" color={C.silver} finish="metal" parts={() => SIDES.flatMap((s) => Array.from({ length: 9 }, (_, i) => box([0.86, 0.1, 0.24], [s * 1.5, -2.05 + i * 0.28, -2.22], [0.5, 0, 0], 0.03)))} />
    <Solid id="tank" color={C.red} parts={() => [box([2, 1.5, 3], [0, 0.55, -4], [0.06, 0, 0], 0.4)]} />
    <Solid id="tank cap" color="#1c1e27" parts={() => [rod(0.45, 0.3, [0, 1.4, -3.4])]} />
    <mesh geometry={cached("hook seat", () => panel(0.9, (u, v) => [u * (0.95 - 0.15 * v), 1.25 - 0.18 * u * u + 0.3 * v * v, -7.6 + v * 2.9]))} castShadow><Mat color="#122074" /></mesh>
    <mesh geometry={cached("hook tail", () => panel(0.16, (u, v) => [u * (0.85 + 0.15 * v), 2 - 0.3 * u * u - v * 0.35, -11.6 + v * 2]))} castShadow><Mat color={C.red} /></mesh>
    <Solid id="side panels" color={C.white} finish="gloss" parts={() => SIDES.map((s) => box([0.2, 2, 3], [s * 1.2, 0, -7.4], [0.15, 0, 0], 0.1))} />
    <Solid id="frame" color="#c9d2e0" finish="metal" parts={() => [
      ...SIDES.flatMap((s) => [
        pipe([[s * 0.3, 0.6, -1.9], [s * 1, -0.2, -3.6], [s * 1.15, -2, -6.4], [s * 0.9, -5, -7]], 0.24),
        pipe([[s * 0.3, -1.4, -1.7], [s * 0.75, -3.4, -2.6], [s * 0.85, -5.6, -3.4], [s * 0.85, -5.9, -6.8]], 0.22),
      ]),
    ]} />
    <Solid id="engine" color="#596072" finish="metal" parts={() => [
      box([1.9, 1.9, 2.8], [0, -4.5, -4.8], undefined, 0.3), rod(0.95, 0.5, [1.1, -4.5, -5], LYING, 32, 0.12), rod(0.7, 0.5, [-1.1, -4.5, -5], LYING, 32, 0.12),
    ]} />
    <Solid id="cylinder" color="#a4adbd" finish="metal" parts={() => Array.from({ length: 6 }, (_, i) => box([1.7, 0.16, 1.6], [0, -3.4 + i * 0.28, -4], [0.12, 0, 0], 0.05))} />
    <Solid id="header" color="#b9c2d0" finish="metal" parts={() => [pipe([[0.2, -2.6, -3.2], [0.35, -3, -2.3], [0.9, -4, -2.3], [1.35, -4.6, -3.2], [1.4, -4, -5], [1.35, -1.9, -7], [1.5, -0.7, -9]], 0.25)]} />
    <Solid id="silencer" color="#e6ebf3" finish="metal" parts={() => [box([0.9, 1, 3.4], [1.65, -0.1, -10.2], [0.16, 0, 0], 0.3)]} />
    <Solid id="skid" color="#2b2f3c" parts={() => [box([1.9, 1.1, 0.25], [0, -5.3, -3.1], [-0.6, 0, 0], 0.1), box([1.9, 0.2, 3.4], [0, -5.75, -5], undefined, 0.08)]} />
    <Solid id="stand" color={C.yellow} finish="gloss" parts={() => [
      box([2.8, 0.3, 2.6], [0, -6.05, -5.2], undefined, 0.1), ...SIDES.flatMap((s) => [-1, 1].map((e) => box([0.3, 2.4, 0.3], [s * 1.35, -7.1, -5.2 + e * 1.1], [e * -0.12, 0, s * 0.12], 0.08))),
      box([3, 0.24, 0.24], [0, -7.3, -4], undefined, 0.07),
    ]} />
    <Solid id="swingarm" color="#c9d2e0" finish="metal" parts={() => SIDES.map((s) => place(box([0.34, 0.7, 4.4]), [s * 1.05, -5.2, -8.6], [-0.05, 0, 0]))} />
    <group position={[0, -5.5, -10.6]}><Wheel /></group>
  </group>
);

/** A dirt bike facing +z on a yellow stand, plate at the origin, tyres touching y = -8.25. */
export const Bike: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group position={[0, -8.25, 0]} rotation={[0, 0, -kick(f) * 0.03 + rattle(f, 9) * 0.0022]}>
      <group position={[0, 8.25, 0]}>
        <Body />
        {/* rake, then a little steering lock that the wind shoves about */}
        <group rotation={[-0.33, 0, 0]}>
          <group rotation={[0, 0.06 - kick(f) * 0.07 + rattle(f, 5) * 0.006, 0]}><FrontEnd /></group>
        </group>
      </group>
    </group>
  );
};
