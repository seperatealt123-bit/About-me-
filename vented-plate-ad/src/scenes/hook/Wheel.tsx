import * as THREE from "three";
import { C, cached, Mat, trace, type Pt } from "../../three/kit";
import { box, place, ring, rod, Solid, Swarm } from "./parts";

export const TYRE_R = 2.72;
const ROWS = [-0.66, -0.24, 0.24, 0.66];
const AROUND = 26;
const HALF_PI = Math.PI / 2;

const carcass = () => {
  const p: Pt[] = [[1.72, -0.42], [1.9, -0.66], [2.2, -0.76], [2.42, -0.64], [2.53, -0.34], [2.56, 0], [2.53, 0.34], [2.42, 0.64], [2.2, 0.76], [1.9, 0.66], [1.72, 0.42]];
  return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 48).rotateZ(HALF_PI);
};

const disc = () => {
  const s = new THREE.Shape();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const r = 1.18 + Math.sin(a * 12) * 0.05;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.holes.push(new THREE.Path().absarc(0, 0, 0.72, 0, Math.PI * 2, true));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = i % 2 ? 0.88 : 1.02;
    s.holes.push(new THREE.Path().absarc(Math.cos(a) * r, Math.sin(a) * r, 0.05, 0, Math.PI * 2, true));
  }
  const spider = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    const at = (r: number, d: number): Pt => [Math.cos(a + d) * r, Math.sin(a + d) * r];
    return trace(new THREE.Shape(), [at(0.3, -0.2), at(0.78, 0.12), at(0.78, 0.3), at(0.3, 0.3)]);
  });
  return new THREE.ExtrudeGeometry([s, ...spider], { depth: 0.06, bevelEnabled: false, curveSegments: 8 }).rotateY(HALF_PI);
};

/** Knobby on a blue rim. Axle runs along x. `brake` puts the disc on the +x side. */
export const Wheel: React.FC<{ brake?: boolean }> = ({ brake }) => (
  <group>
    <mesh geometry={cached("hook carcass", carcass)} castShadow receiveShadow><Mat color="#23252e" finish="matte" /></mesh>
    <Swarm still count={AROUND * ROWS.length} geometry={cached("hook knob", () => box([0.36, 0.3, 0.36], undefined, undefined, 0.05))}
      put={(i, o, c) => {
        const row = i % ROWS.length;
        const a = ((Math.floor(i / ROWS.length) + (row % 3 ? 0.5 : 0)) / AROUND) * Math.PI * 2;
        const outer = Math.abs(ROWS[row]) > 0.5;
        const r = outer ? 2.5 : 2.62;
        o.position.set(ROWS[row], Math.cos(a) * r, Math.sin(a) * r);
        o.rotation.set(a, 0, outer ? -Math.sign(ROWS[row]) * 0.45 : 0, "XYZ");
        c.set(outer ? "#2f323d" : "#383b47");
      }} />
    <Solid id="rim" color={C.blue} finish="metal" parts={() => [
      place(new THREE.LatheGeometry(([[1.55, -0.34], [1.78, -0.48], [1.84, -0.4], [1.68, -0.2], [1.68, 0.2], [1.84, 0.4], [1.78, 0.48], [1.55, 0.34], [1.5, 0], [1.55, -0.34]] as Pt[]).map(([x, y]) => new THREE.Vector2(x, y)), 48), undefined, [0, 0, HALF_PI]),
    ]} />
    <Solid id="spokes" color={C.silver} finish="metal" parts={() => Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      const side = i % 2 ? 1 : -1;
      const from = new THREE.Vector3(side * 0.34, Math.cos(a + 0.5) * 0.36, Math.sin(a + 0.5) * 0.36);
      const to = new THREE.Vector3(side * 0.06, Math.cos(a) * 1.56, Math.sin(a) * 1.56);
      return place(new THREE.TubeGeometry(new THREE.LineCurve3(from, to), 1, 0.035, 6));
    })} />
    <Solid id="hub" color={C.gold} finish="metal" parts={() => [
      rod(0.3, 0.8, undefined, [0, 0, HALF_PI]), ring(0.38, 0.08, [0.36, 0, 0], [0, HALF_PI, 0]), ring(0.38, 0.08, [-0.36, 0, 0], [0, HALF_PI, 0]),
    ]} />
    {brake ? (
      <mesh geometry={cached("hook disc", disc)} position={[0.84, 0, 0]} castShadow receiveShadow><Mat color="#dfe5ee" finish="metal" /></mesh>
    ) : null}
  </group>
);
