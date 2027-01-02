/** Cheap detail: many coloured blocks merged into one mesh, or instanced and animated. */
import { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cached, type Finish, type V3 } from "../../three/kit";

const place = (g: THREE.BufferGeometry, color: string, at: V3, rot: V3) => {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute("uv");
  out.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1),
  ));
  const c = new THREE.Color(color);
  const n = out.attributes.position.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  out.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return out;
};

export const box = (at: V3, size: V3, color: string, rot: V3 = [0, 0, 0], r = 0.06) =>
  place(new RoundedBoxGeometry(...size, 2, Math.min(r, Math.min(...size) * 0.45)), color, at, rot);
/** Upright cylinder or cone, centred on `at`. */
export const cyl = (at: V3, top: number, bottom: number, h: number, color: string, rot: V3 = [0, 0, 0], sides = 28) =>
  place(new THREE.CylinderGeometry(top, bottom, h, sides), color, at, rot);
export const ball = (at: V3, radius: number, color: string) => place(new THREE.SphereGeometry(radius, 20, 14), color, at, [0, 0, 0]);
export const ring = (at: V3, radius: number, tube: number, color: string, rot: V3 = [Math.PI / 2, 0, 0], arc = Math.PI * 2) =>
  place(new THREE.TorusGeometry(radius, tube, 12, 40, arc), color, at, rot);
/** Turned profile: [radius, y] pairs from bottom to top. */
export const turned = (at: V3, profile: [number, number][], color: string, sides = 40) =>
  place(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), sides), color, at, [0, 0, 0]);
export const solid = place;

/** Move a group of already placed parts together. */
export const shift = (parts: THREE.BufferGeometry[], at: V3, rot: V3 = [0, 0, 0], scale = 1) => {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(scale, scale, scale),
  );
  return parts.map((p) => p.applyMatrix4(m));
};

const ROUGH: Record<Finish, number> = { plastic: 0.5, gloss: 0.28, matte: 0.95, metal: 0.26, glow: 0.5 };

export const Baked: React.FC<{ id: string; parts: () => THREE.BufferGeometry[]; finish?: Finish; shadow?: boolean }> = ({
  id, parts, finish = "plastic", shadow = true,
}) => (
  <mesh geometry={cached(`baked ${id}`, () => mergeGeometries(parts()))} castShadow={shadow} receiveShadow={shadow}>
    {finish === "glow"
      ? <meshBasicMaterial vertexColors />
      : <meshPhysicalMaterial vertexColors roughness={ROUGH[finish]} metalness={finish === "metal" ? 0.9 : 0}
          clearcoat={finish === "gloss" ? 1 : 0} clearcoatRoughness={0.14} />}
  </mesh>
);

export type Item = { at: V3; rot?: V3; scale?: V3 | number; color?: string };
const dummy = new THREE.Object3D();
const tint = new THREE.Color();

/** Instanced copies of one geometry. Written during render, so they are always in step with the frame. */
export const Many: React.FC<{
  geometry: THREE.BufferGeometry; items: Item[]; finish?: Finish; shadow?: boolean; opacity?: number;
}> = ({ geometry, items, finish = "plastic", shadow = true, opacity = 1 }) => {
  const count = items.length;
  const mesh = useMemo(() => {
    const material = finish === "glow"
      ? new THREE.MeshBasicMaterial()
      : new THREE.MeshPhysicalMaterial({
        roughness: ROUGH[finish], metalness: finish === "metal" ? 0.9 : 0, clearcoat: finish === "gloss" ? 1 : 0, clearcoatRoughness: 0.14,
      });
    const m = new THREE.InstancedMesh(geometry, material, count);
    m.castShadow = m.receiveShadow = shadow;
    m.frustumCulled = false;
    return m;
  }, [geometry, count, finish, shadow]);
  const material = mesh.material as THREE.Material;
  material.transparent = opacity < 1;
  material.opacity = opacity;
  items.forEach(({ at, rot = [0, 0, 0], scale = 1, color = "#ffffff" }, i) => {
    dummy.position.set(...at);
    dummy.rotation.set(...rot);
    if (typeof scale === "number") dummy.scale.setScalar(Math.max(1e-4, scale)); else dummy.scale.set(...scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, tint.set(color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return <primitive object={mesh} />;
};

export const block = (size: V3 = [1, 1, 1], r = 0.12) =>
  cached(`block ${size} ${r}`, () => new RoundedBoxGeometry(...size, 2, r));
export const drop = () => cached("drop", () => new THREE.SphereGeometry(1, 18, 12));
