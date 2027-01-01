import { useMemo } from "react";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { spec } from "../../spec";
import fontData from "../../three/font.json";
import { extrude, Mat } from "../../three/kit";

const TEXT = spec.scenes.find((s) => s.id === "stamp")!.onScreenText[0].toUpperCase();
const font = new FontLoader().parse(fontData as never);

/** Deeper than C.red: these faces point at the key light, which lifts them. */
const RED = "#f20d06";

/** Overall size of the stamped mark before its tilt, in units. */
export const MARK: [number, number] = [5.3, 2.2];
export const MARK_TILT = (10 * Math.PI) / 180;

const rounded = (w: number, h: number, r: number, path: THREE.Path = new THREE.Shape()) => {
  const [x, y] = [-w / 2, -h / 2];
  path.moveTo(x + r, y).lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  return path as THREE.Shape;
};
const frame = (w: number, h: number, t: number, r: number) => {
  const s = rounded(w, h, r);
  s.holes.push(rounded(w - t * 2, h - t * 2, Math.max(0.05, r - t), new THREE.Path()));
  return s;
};

/** Raised "BANNED." mark in the XY plane, front toward +z, back at z = 0. Red on a white keyline so it reads on black and silver. */
export const Mark: React.FC = () => {
  const g = useMemo(() => {
    const [w, h] = MARK;
    const letters = font.generateShapes(TEXT, 1);
    const probe = new THREE.ShapeGeometry(letters);
    probe.computeBoundingBox();
    const { min, max } = probe.boundingBox!;
    const k = Math.min((w - 0.66) / (max.x - min.x), (h - 0.72) / (max.y - min.y));
    // Stretch the height a little: the desk is seen at an angle, which squashes it.
    const ky = Math.min(k * 1.5, (h - 0.64) / (max.y - min.y));
    const fit = (geo: THREE.BufferGeometry, z: number) =>
      geo.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, 0).scale(k, ky, 1).translate(0, 0, z);
    return {
      under: fit(extrude(letters, 0.1, 0.055, 3), 0.055),
      // Bevelled inward, so the counters of B, A and D stay open.
      face: fit(new THREE.ExtrudeGeometry(letters, {
        depth: 0.13, bevelSize: 0.034, bevelThickness: 0.034, bevelOffset: -0.04, bevelSegments: 5, curveSegments: 10,
      }), 0.175),
      rimUnder: extrude(frame(w - 0.06, h - 0.06, 0.17, 0.3), 0.08, 0.05, 3),
      rim: extrude(frame(w - 0.1, h - 0.1, 0.12, 0.28), 0.16, 0.045, 5),
    };
  }, []);
  return (
    <group>
      <mesh geometry={g.rimUnder} position={[0, 0, 0.06]} castShadow receiveShadow><Mat color="#ffffff" /></mesh>
      <mesh geometry={g.rim} position={[0, 0, 0.15]} castShadow receiveShadow><Mat color={RED} finish="gloss" /></mesh>
      <mesh geometry={g.under} castShadow receiveShadow><Mat color="#ffffff" /></mesh>
      <mesh geometry={g.face} castShadow receiveShadow><Mat color={RED} finish="gloss" /></mesh>
    </group>
  );
};
