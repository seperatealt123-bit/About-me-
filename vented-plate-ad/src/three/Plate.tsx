/** The vented number plate: the product, so modelled from its photos rather than in toy blocks. */
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cached, extrude, trace } from "./kit";
import { BOLTS, makeMaps, OUTLINE, soften, toUnit, toUv, VENT_L, VENT_R, type Px } from "./plateArt";

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How far the shell sits forward or back at a point: sides wrap back, brow stands proud of the vents. */
const relief = (x: number, y: number) => {
  const side = Math.max(0, Math.abs(x) - 1.2);
  const wrap = 0.95 * (Math.sqrt(side * side + 0.03) - Math.sqrt(0.03)) + 0.35 * side * side;
  const brow = 0.1 * smooth(0.15, 0.6, y);
  const chin = 0.1 * smooth(-1.1, -1.8, y);
  return brow - wrap - chin - 0.02 * x * x;
};

/** Push a geometry onto the curved shell, tilting its normals to match. */
const bend = (g: THREE.BufferGeometry) => {
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const e = 0.004;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    const dx = (relief(x + e, y) - relief(x - e, y)) / (2 * e);
    const dy = (relief(x, y + e) - relief(x, y - e)) / (2 * e);
    v.set(n.getX(i) - dx * n.getZ(i), n.getY(i) - dy * n.getZ(i), n.getZ(i)).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    p.setZ(i, p.getZ(i) + relief(x, y));
  }
  return g;
};

/**
 * Split long edges until none exceeds `max`. Each edge is judged on its own ends,
 * so neighbouring triangles always agree and the curved surface has no cracks.
 */
const subdivide = (g: THREE.BufferGeometry, max: number) => {
  type V = number[]; // position, normal
  const [p, n] = [g.getAttribute("position"), g.getAttribute("normal")];
  const at = (i: number): V => [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)];
  const long = (a: V, b: V) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 > max * max;
  const mid = (a: V, b: V): V => a.map((v, i) => (v + b[i]) / 2);
  const out: number[] = [];
  const todo: [V, V, V][] = [];
  for (let i = 0; i < p.count; i += 3) todo.push([at(i), at(i + 1), at(i + 2)]);
  while (todo.length) {
    const [a, b, c] = todo.pop()!;
    const [ab, bc, ca] = [long(a, b), long(b, c), long(c, a)];
    const count = Number(ab) + Number(bc) + Number(ca);
    if (count === 0) out.push(...a, ...b, ...c);
    else if (count === 3) {
      const [x, y, z] = [mid(a, b), mid(b, c), mid(c, a)];
      todo.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
    } else if (ab && !ca) { const x = mid(a, b); todo.push([a, x, c], [x, b, c]); }
    else if (bc && !ab) { const x = mid(b, c); todo.push([b, x, a], [x, c, a]); }
    else { const x = mid(c, a); todo.push([c, x, b], [x, a, b]); }
  }
  const buffer = new THREE.InterleavedBuffer(new Float32Array(out), 6);
  const r = new THREE.BufferGeometry();
  const pull = (offset: number) => {
    const src = new THREE.InterleavedBufferAttribute(buffer, 3, offset);
    const dst = new THREE.BufferAttribute(new Float32Array(src.count * 3), 3);
    for (let i = 0; i < src.count; i++) dst.setXYZ(i, src.getX(i), src.getY(i), src.getZ(i));
    return dst;
  };
  r.setAttribute("position", pull(0));
  r.setAttribute("normal", pull(3));
  return r;
};

const FRONT = 0.3;

const shellGeometry = () => {
  const shape = trace(new THREE.Shape(), soften(OUTLINE, 2).map(toUnit));
  shape.holes.push(trace(new THREE.Path(), soften(VENT_R, 1).map(toUnit)), trace(new THREE.Path(), soften(VENT_L, 1).map(toUnit)));
  const bevel = 0.035;
  const raw = extrude(shape, 0.15, bevel, 4);
  raw.translate(0, 0, FRONT - 0.15 - bevel);
  const g = subdivide(toCreasedNormals(raw, 0.7), 0.045);
  const p = g.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set(toUv(p.getX(i), p.getY(i)), i * 2);
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return bend(g);
};

const inside = (poly: Px[], x: number, y: number) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

/** Expanded-metal mesh: wide diamonds, strands weaving over each other, tucked in behind the shell. */
const meshGeometry = () => {
  const [w, h] = [0.205, 0.165];
  const tubes: THREE.BufferGeometry[] = [];
  for (const vent of [VENT_L, VENT_R]) {
    const poly = vent.map(toUnit);
    const cx = poly.reduce((s, q) => s + q[0], 0) / poly.length;
    const cy = poly.reduce((s, q) => s + q[1], 0) / poly.length;
    const edge = poly.map(([x, y]): Px => [cx + (x - cx) * 1.07, cy + (y - cy) * 1.07]);
    for (const dir of [1, -1]) {
      for (let k = -24; k <= 24; k++) {
        let run: THREE.Vector3[] = [];
        const flush = () => {
          if (run.length > 1) tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run), run.length * 2, 0.0125, 6));
          run = [];
        };
        for (let s = -10; s <= 10; s += 0.25) {
          const x = cx + s * w + k * w;
          const y = cy + dir * s * h;
          if (!inside(edge, x, y)) { flush(); continue; }
          const weave = 0.012 * dir * Math.cos(s * 2 * Math.PI);
          run.push(new THREE.Vector3(x, y, FRONT - 0.13 + relief(x, y) + weave));
        }
        flush();
      }
    }
  }
  return mergeGeometries(tubes);
};

/** Strap clamp that grips the fork tube: an open ring with two ribs. */
const clampGeometry = () => {
  const ring = (r: number, t: number, height: number) => {
    const s = new THREE.Shape();
    const arc = (radius: number, k: number) => { const a = -2.1 + (k / 40) * 4.2; return [Math.cos(a) * radius, Math.sin(a) * radius] as Px; };
    const steps = Array.from({ length: 41 }, (_, k) => k);
    trace(s, [...steps.map((k) => arc(r + t, k)), ...steps.reverse().map((k) => arc(r, k))]);
    const g = extrude(s, height, 0.008, 2);
    g.translate(0, 0, -height / 2);
    return toCreasedNormals(g.rotateX(Math.PI / 2), 0.6);
  };
  return mergeGeometries([ring(0.2, 0.035, 0.3), ring(0.2, 0.055, 0.05).translate(0, 0.1, 0), ring(0.2, 0.055, 0.05).translate(0, -0.1, 0)]);
};

const boltGeometry = () => {
  const dome = [[0.103, 0], [0.103, 0.016], [0.097, 0.038], [0.082, 0.058], [0.064, 0.068], [0.053, 0.064], [0.047, 0.03]];
  return new THREE.LatheGeometry(dome.map(([x, y]) => new THREE.Vector2(x, y)), 40).rotateX(Math.PI / 2);
};

/** Photo-studio softboxes. Kept well to the sides: nearer the lens they glare across the flat face as it turns. */
const studios = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
const studio = (gl: THREE.WebGLRenderer) => {
  const known = studios.get(gl);
  if (known) return known;
  const room = new THREE.Scene();
  room.background = new THREE.Color("#39404f");
  const panel = (at: [number, number, number], size: [number, number], power: number, tint = "#ffffff") => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...size),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel([-8.5, 2, 1.6], [2.6, 9], 8, "#fff1dc");
  panel([8.5, 2, 1.6], [2.6, 9], 7, "#dcecff");
  panel([0, 9, 3], [9, 2.4], 6);
  panel([0, -8, 2], [40, 6], 0.7, "#dfe6f5");
  const pmrem = new THREE.PMREMGenerator(gl);
  const tex = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  studios.set(gl, tex);
  return tex;
};

/** About 4.3 wide with its clamps, 3.5 tall, centred on the origin, front toward +z. `branded` adds the WCM logo and store name. */
export const Plate: React.FC<{ branded?: boolean }> = ({ branded = false }) => {
  const gl = useThree((s) => s.gl);
  const shell = cached("plate shell", shellGeometry);
  const mesh = cached("plate mesh", meshGeometry);
  const clamp = cached("plate clamp", clampGeometry);
  const bolt = cached("plate bolt", boltGeometry);

  const mats = useMemo(() => {
    const { map, orm, normal } = makeMaps(branded);
    return {
      shell: new THREE.MeshPhysicalMaterial({
        map, roughnessMap: orm, metalnessMap: orm, normalMap: normal, roughness: 1, metalness: 1,
        clearcoat: 1, clearcoatRoughness: 0.05,
      }),
      mesh: new THREE.MeshPhysicalMaterial({ color: "#0c0d11", roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
      plastic: new THREE.MeshPhysicalMaterial({ color: "#090a0d", roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15, side: THREE.DoubleSide }),
      bolt: new THREE.MeshStandardMaterial({ color: "#2a5cff", roughness: 0.22, metalness: 1 }),
      socket: new THREE.MeshStandardMaterial({ color: "#c98a2e", roughness: 0.35, metalness: 1 }),
    };
  }, [branded]);
  useLayoutEffect(() => {
    const env = studio(gl);
    for (const m of Object.values(mats)) { m.envMap = env; m.needsUpdate = true; }
  }, [gl, mats]);

  return (
    <group>
      <mesh geometry={shell} material={mats.shell} castShadow receiveShadow />
      <mesh geometry={mesh} material={mats.mesh} castShadow receiveShadow />
      {BOLTS.map((px) => {
        const [x, y] = toUnit(px);
        const slope = (relief(x + 0.01, y) - relief(x - 0.01, y)) / 0.02;
        return (
          <group key={px.join()} position={[x, y, FRONT + relief(x, y) - 0.004]} rotation={[0, -Math.atan(slope), 0]}>
            <mesh geometry={bolt} material={mats.bolt} castShadow />
            <mesh material={mats.socket} position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.046, 0.046, 0.02, 6]} /></mesh>
          </group>
        );
      })}
      {[-1, 1].map((s) => (
        <group key={s} scale={[s, 1, 1]}>
          <mesh geometry={clamp} material={mats.plastic} position={[1.9, -0.93, -0.42]} castShadow />
          <mesh material={mats.plastic} position={[1.74, -0.93, -0.36]} castShadow><boxGeometry args={[0.3, 0.27, 0.1]} /></mesh>
          <mesh geometry={clamp} material={mats.plastic} position={[1.78, 0.55, -0.5]} scale={0.75} castShadow />
        </group>
      ))}
    </group>
  );
};
