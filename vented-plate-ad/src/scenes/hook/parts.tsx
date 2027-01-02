/** Geometry helpers: merge many small blocks into one mesh per colour, and instance the rest. */
import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cached, Mat, type Finish, type V3 } from "../../three/kit";

const dummy = new THREE.Object3D();

const placed = (g: THREE.BufferGeometry, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) => {
  const out = g.index ? g.toNonIndexed() : g.clone();
  Object.keys(out.attributes).forEach((k) => k !== "position" && k !== "normal" && out.deleteAttribute(k));
  out.clearGroups();
  dummy.position.set(...at);
  dummy.rotation.set(...rot);
  dummy.scale.setScalar(1);
  dummy.updateMatrix();
  return out.applyMatrix4(dummy.matrix);
};

export const box = (size: V3, at?: V3, rot?: V3, r = 0.08) =>
  placed(new RoundedBoxGeometry(...size, 3, Math.min(r, Math.min(...size) * 0.48)), at, rot);

/** Cylinder with softened rims. Runs along y unless rotated. */
export const rod = (radius: number, length: number, at?: V3, rot?: V3, seg = 24, b = 0.05) => {
  const e = Math.min(b, radius * 0.4, length * 0.3);
  const h = length / 2;
  const profile = [[0, -h], [radius - e, -h], [radius, -h + e], [radius, h - e], [radius - e, h], [0, h]];
  return placed(toCreased(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg)), at, rot);
};
const toCreased = (g: THREE.BufferGeometry) => {
  const flat = g.toNonIndexed();
  const smooth = g.getAttribute("normal");
  const index = g.index!;
  flat.computeVertexNormals();
  const n = flat.getAttribute("normal");
  const a = new THREE.Vector3();
  const s = new THREE.Vector3();
  // Keep hard edges between rings but smooth shading around the barrel.
  for (let i = 0; i < n.count; i++) {
    a.fromBufferAttribute(n, i);
    s.fromBufferAttribute(smooth, index.getX(i));
    const radial = Math.hypot(s.x, s.z);
    const want = Math.hypot(a.x, a.z);
    if (radial > 1e-4 && want > 1e-4) n.setXYZ(i, (s.x / radial) * want, a.y, (s.z / radial) * want);
  }
  return flat;
};

export const ring = (radius: number, tube: number, at?: V3, rot?: V3, seg = 32) =>
  placed(new THREE.TorusGeometry(radius, tube, 10, seg), at, rot);

export const pipe = (pts: V3[], radius: number, at?: V3, rot?: V3) =>
  placed(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), pts.length * 8, radius, 12), at, rot);

export const place = placed;

/** Curved plastic panel: a box whose points are pushed through `fn(u, v)`, u across and v along, both -1..1. */
export const panel = (thickness: number, fn: (u: number, v: number) => V3, nu = 16, nv = 20) => {
  const g = new THREE.BoxGeometry(2, 2, 2, nu, 2, nv);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const [u, side, v] = [p.getX(i), p.getY(i), p.getZ(i)];
    const edge = Math.max(Math.abs(u), Math.abs(v));
    const t = thickness * (edge > 0.99 ? 0.3 : edge > 0.86 ? 0.8 : 1);
    const [x, y, z] = fn(u, v);
    p.setXYZ(i, x, y + (side * t) / 2, z);
  }
  g.computeVertexNormals();
  return g;
};

/** One mesh made of many parts in one colour. `id` must be unique: geometry is built once. */
export const Solid: React.FC<{ id: string; color: string; finish?: Finish; parts: () => THREE.BufferGeometry[]; shadow?: boolean }> = ({
  id, color, finish, parts, shadow = true,
}) => (
  <mesh geometry={cached(`hook ${id}`, () => mergeGeometries(parts())!)} castShadow={shadow} receiveShadow>
    <Mat color={color} finish={finish} />
  </mesh>
);

export type Place = (i: number, o: THREE.Object3D, c: THREE.Color) => void;

/** Instanced copies. With `still`, they are placed once and never touched again. */
export const Swarm: React.FC<{
  geometry: THREE.BufferGeometry; count: number; put: Place; finish?: Finish; still?: boolean; cast?: boolean;
}> = ({ geometry, count, put, finish, still, cast = true }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const done = useRef(false);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || (still && done.current)) return;
    done.current = true;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1);
      put(i, o, c);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]} frustumCulled={false} castShadow={cast} receiveShadow>
      <Mat color="#ffffff" finish={finish} />
    </instancedMesh>
  );
};
