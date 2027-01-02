/** Chunky outlined 3D lettering, laid out in video pixels and fitted to the safe margins. */
import { ThreeCanvas } from "@remotion/three";
import { useMemo, type ReactNode } from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { SAFE } from "../spec";
import fontData from "./font.json";
import { C, extrude } from "./kit";

const font = new FontLoader().parse(fontData as never);

const OUTLINE = 0.085; // of cap size
const OVERSHOOT = 1.05;

/** Face and outline geometry for one row, 1 unit = 1 em, centred on the origin. */
const build = (text: string) => {
  const shapes = font.generateShapes(text, 1);
  const back = extrude(shapes, 0.16, OUTLINE, 5);
  const face = extrude(shapes, 0.1, 0.012, 2);
  back.computeBoundingBox();
  const { min, max } = back.boundingBox!.clone(); // translate() below rewrites the live box
  // Back of the outline at z=0 minus its thickness, so its front face is at 0.
  back.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, -max.z);
  face.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, -0.08);
  return { back, face, w: max.x - min.x, h: max.y - min.y };
};
const memo = new Map<string, ReturnType<typeof build>>();
const row = (text: string) => memo.get(text) ?? memo.set(text, build(text)).get(text)!;

/** The same lettering as an object inside a scene. `height` is the cap height in world units; front face at z = 0. */
export const Word3D: React.FC<{ text: string; height?: number; width?: number; color?: string; outline?: string }> = ({
  text, height, width, color = C.white, outline = C.ink,
}) => {
  const b = useMemo(() => row(text.toUpperCase()), [text]);
  const em = Math.min(height ? height / b.h : Infinity, width ? width / b.w : Infinity);
  return (
    <group scale={em}>
      <mesh geometry={b.back} castShadow receiveShadow><meshStandardMaterial color={outline} roughness={0.5} /></mesh>
      <mesh geometry={b.face} position={[0, 0, 0.02]} castShadow><meshStandardMaterial color={color} roughness={0.45} /></mesh>
    </group>
  );
};

/** Split into n rows of roughly equal length on word boundaries. */
export const splitRows = (text: string, n: number): string[] => {
  const words = text.split(" ");
  if (n < 2 || words.length < 2) return [text];
  const longest = (r: string[]) => Math.max(...r.map((s) => s.length));
  return words.slice(1)
    .map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")])
    .sort((a, b) => longest(a) - longest(b))[0];
};

/** Full-frame transparent layer where 1 unit = 1 px and (0,0) is the top left. */
export const Hud: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { width, height } = useVideoConfig();
  const fov = 20;
  const dist = height / 2 / Math.tan((fov * Math.PI) / 360);
  return (
    <ThreeCanvas width={width} height={height} style={{ position: "absolute", inset: 0 }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, toneMapping: THREE.NoToneMapping }}
      camera={{ position: [0, 0, dist], fov, near: dist / 4, far: dist * 2 }}>
      <ambientLight intensity={2.1} />
      <directionalLight position={[-0.4, 1, 1.2]} intensity={1.5} />
      <group position={[-width / 2, height / 2, 0]} scale={[1, -1, 1]}>{children}</group>
    </ThreeCanvas>
  );
};

/**
 * One on-screen line. `top` is the px of its top edge. Returns rows stacked down.
 * The size is the largest that fits both `max` (px em) and the 80px side margins,
 * including the entrance overshoot.
 */
export const Line3D: React.FC<{
  text: string; top: number; max: number; rows?: number; color?: string; outline?: string; delay?: number; still?: boolean;
}> = ({ text, top, max, rows = 1, color = C.white, outline = C.ink, delay = 0, still }) => {
  const frame = useCurrentFrame();
  const { width, fps } = useVideoConfig();
  const built = useMemo(() => splitRows(text.toUpperCase(), rows).map(row), [text, rows]);
  const em = Math.min(max, ...built.map((b) => (width - SAFE * 2) / OVERSHOOT / b.w));
  const gap = em * 0.02;
  let y = top;
  if (!still && frame < delay) return null;
  return (
    <>
      {built.map((b, i) => {
        const h = b.h * em;
        const cy = y + h / 2;
        y += h + gap;
        const s = still ? 1 : spring({ frame: frame - delay - i * 2, fps, config: { damping: 10, stiffness: 190, mass: 0.6 } });
        const sy = Math.min(OVERSHOOT, s);
        const sx = Math.min(OVERSHOOT, 2 - Math.min(1, s)) * Math.min(1, s * 1.4);
        return (
          <group key={i} position={[width / 2, cy, 0]} scale={[em * sx, -em * sy, em]}
            rotation={[still ? 0 : (1 - Math.min(1, s)) * 0.9, 0, 0]}>
            <mesh geometry={b.back}><meshLambertMaterial color={outline} /></mesh>
            <mesh geometry={b.face} position={[0, 0, 0.02]}><meshLambertMaterial color={color} /></mesh>
          </group>
        );
      })}
    </>
  );
};
