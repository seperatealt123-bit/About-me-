import { useLayoutEffect, useRef } from "react";
import { interpolate, random } from "remotion";
import * as THREE from "three";
import { C, cached, extrude, Mat, trace, type Finish, type Pt, type V3 } from "../../three/kit";
import { GROUND, PODIUM_TOP } from "../stamp/Beach";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GRAVITY = 0.0125; // units per frame squared

type Piece = { at: V3; rot: V3; scale: number };
const dummy = new THREE.Object3D();

/** Many copies of one bevelled shape, placed afresh every frame. */
const Swarm: React.FC<{ pieces: Piece[]; geometry: THREE.BufferGeometry; colors: string[]; finish?: Finish }> = ({
  pieces, geometry, colors, finish = "gloss",
}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    pieces.forEach((p, i) => {
      dummy.position.set(...p.at);
      dummy.rotation.set(...p.rot);
      dummy.scale.setScalar(Math.max(1e-4, p.scale));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, pieces.length]} castShadow frustumCulled={false}>
      <Mat color={C.white} finish={finish} />
    </instancedMesh>
  );
};

const star = (points: number, inner: number): Pt[] => Array.from({ length: points * 2 }, (_, i) => {
  const a = (i / points) * Math.PI + Math.PI / 2;
  const r = i % 2 ? inner : 1;
  return [Math.cos(a) * r, Math.sin(a) * r];
});

export const coinGeometry = () => cached("coin", () => {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.36, 0, Math.PI * 2, false);
  shape.holes.push(trace(new THREE.Path(), star(5, 0.48).map(([x, y]): Pt => [x * 0.2, y * 0.2])));
  return extrude(shape, 0.07, 0.035, 3).translate(0, 0, -0.035);
});
const cubeGeometry = () => cached("burst cube", () => {
  const s = 0.12;
  return extrude(trace(new THREE.Shape(), [[-s, -s], [s, -s], [s, s], [-s, s]]), s * 2, 0.035, 3).translate(0, 0, -s);
});
const shardGeometry = () => cached("burst shard", () =>
  extrude(trace(new THREE.Shape(), [[-0.13, 0], [0, -0.32], [0.13, 0], [0, 0.62]]), 0.08, 0.03, 2));

/** Podium tiers, then sand: inner radius and height of each step. */
const STEPS: [number, number][] = [[0, PODIUM_TOP], [1.75, PODIUM_TOP - 0.42], [2.3, PODIUM_TOP - 0.82], [2.9, GROUND]];
const stepAt = (x: number, z: number) => STEPS.filter(([r]) => Math.hypot(x, z) >= r).pop()!;

const flight = (seed: string, i: number, n: number, t: number, origin: V3): Piece => {
  const r = (k: string) => random(`${seed}${k}${i}`);
  const angle = ((i + r("a") * 0.8) / n) * Math.PI * 2;
  const speed = 0.16 + r("v") * 0.17;
  // Anything thrown upwards goes behind the plate; only low pieces may come forward.
  const forward = Math.sin(angle) > -0.15 ? -0.05 - r("z") * 0.06 : 0.02 + r("z") * 0.07;
  const at = (time: number): [number, number] => [origin[0] + Math.cos(angle) * speed * (forward > 0 ? 0.5 : 1) * time, origin[2] + forward * time];

  let lift = Math.sin(angle) * speed + 0.12;
  const [riser, top] = stepAt(...at(26));
  const floor = top + 0.1;
  const fallTime = (v: number, drop: number) => (v + Math.sqrt(v * v + 2 * GRAVITY * Math.max(0, drop))) / GRAVITY;
  const landing = fallTime(lift, origin[1] - floor);
  let y = origin[1] + lift * t - (GRAVITY * t * t) / 2;
  let rest = 0;
  if (t > landing) {
    let clock = t - landing;
    lift = (lift - GRAVITY * landing) * -0.34;
    for (let hop = 0; hop < 3 && clock > (2 * lift) / GRAVITY; hop++) {
      clock -= (2 * lift) / GRAVITY;
      lift *= 0.34;
    }
    y = floor + Math.max(0, lift * clock - (GRAVITY * clock * clock) / 2);
    rest = Math.min(1, (t - landing) / 14);
  }
  // Slides to a stop after the first bounce.
  let [x, z] = at(Math.min(t, landing) + rest * (2 - rest) * 4);
  const r0 = Math.hypot(x, z);
  const clear = riser && r0 < riser + 0.42 ? 1 + ((riser + 0.42) / r0 - 1) * rest : 1; // not inside the step above
  [x, z] = [x * clear, z * clear];
  const spin = Math.min(t, landing) + rest * (2 - rest) * 5;
  const settle = (free: number, flat: number) => free + (flat - free) * rest * rest;
  return {
    at: [x, y, z],
    rot: [settle(r("x") * 6 + spin * (r("p") - 0.5) * 0.5, -Math.PI / 2 + (r("t") - 0.5) * 0.3), settle(r("y") * 6 + spin * (0.1 + r("q") * 0.2), 0), r("w") * 6],
    scale: interpolate(t, [0, 3], [0, 0.8 + r("s") * 0.5], clamp),
  };
};
const volley = (seed: string, n: number, t: number, origin: V3) =>
  Array.from({ length: n }, (_, i) => flight(seed, i, n, Math.max(0, t), origin));

/** Everything thrown out from behind the tag as it lands. `t` is frames since the pop. */
export const Burst: React.FC<{ t: number; at: V3 }> = ({ t, at }) => {
  if (t <= 0) return null;
  const shards: Piece[] = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const d = interpolate(t, [0, 4, 14], [0.5, 3.1, 5.2], clamp);
    return {
      at: [at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d, at[2] - 1.9],
      rot: [0, 0, a - Math.PI / 2],
      scale: interpolate(t, [0, 3, 7, 14], [0, 1.7, 1.3, 0], clamp) * (i % 2 ? 0.7 : 1),
    };
  });
  return (
    <>
      <Swarm pieces={volley("coin", 36, t, at)} geometry={coinGeometry()} colors={[C.gold, C.yellow]} />
      <Swarm pieces={volley("cube", 46, t, at)} geometry={cubeGeometry()} colors={[C.red, C.blue, C.white, C.green, C.pink, C.sky]} />
      {t < 14 ? <Swarm pieces={shards} geometry={shardGeometry()} colors={[C.white, C.yellow]} finish="plastic" /> : null}
    </>
  );
};

/** Four-point glint that flashes open and shut over `life` frames. */
export const Sparkle: React.FC<{ t: number; at: V3; size: number; life?: number; color?: string }> = ({ t, at, size, life = 9, color = "#fff6cf" }) => {
  if (t < 0 || t >= life) return null;
  const s = size * interpolate(t, [0, 1, 2.5, life], [0.45, 1.1, 0.9, 0], clamp);
  return (
    <group position={at} rotation={[0, 0, t * 0.07]} scale={s}>
      {[[0, 1], [Math.PI / 4, 0.5]].map(([turn, k]) => (
        <mesh key={turn} rotation={[0, 0, turn]} scale={k}
          geometry={cached("sparkle", () => extrude(trace(new THREE.Shape(), star(4, 0.17)), 0.04, 0.02, 2))}>
          <Mat color={color} finish="glow" glow={1.8} />
        </mesh>
      ))}
    </group>
  );
};
