/**
 * Shared 3D kit. Every scene is built from these so the ad reads as one world:
 * bevelled toy blocks, saturated colour, one studio lighting rig.
 */
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useLayoutEffect, useMemo, type ReactNode } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type V3 = [number, number, number];

/** The ad's palette. Use these, not one-off hexes, for anything prominent. */
export const C = {
  ink: "#14131f", black: "#15171e", steel: "#c4ccd8", silver: "#eef2f8", white: "#ffffff",
  red: "#ff2d1f", orange: "#ff8a12", yellow: "#ffc814", green: "#2fc95b", grass: "#57d63f",
  sky: "#2fb4ff", blue: "#1f5bff", navy: "#1b2c8f", purple: "#7a3cff", pink: "#ff4fa0",
  skin: "#ffb27a", wood: "#a9561f", woodLight: "#d98a3f", dirt: "#d9924a", gold: "#ffb300",
} as const;

export type Finish = "plastic" | "gloss" | "matte" | "metal" | "glow";

export const Mat: React.FC<{ color: string; finish?: Finish; glow?: number }> = ({ color, finish = "plastic", glow = 1.5 }) => {
  switch (finish) {
    case "gloss": return <meshPhysicalMaterial color={color} roughness={0.28} clearcoat={1} clearcoatRoughness={0.12} />;
    case "matte": return <meshStandardMaterial color={color} roughness={0.95} />;
    case "metal": return <meshStandardMaterial color={color} roughness={0.26} metalness={0.9} />;
    case "glow": return <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} />;
    default: return <meshPhysicalMaterial color={color} roughness={0.5} clearcoat={0.15} clearcoatRoughness={0.5} />;
  }
};

const cache = new Map<string, THREE.BufferGeometry>();
export const cached = <T extends THREE.BufferGeometry>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
};

/** Bevelled block: the basic unit of this world. `r` is the bevel radius in units. */
export const RBox: React.FC<{
  at?: V3; size: V3; color: string; rot?: V3; r?: number; finish?: Finish; scale?: V3 | number; children?: ReactNode;
}> = ({ at = [0, 0, 0], size, color, rot = [0, 0, 0], r, finish, scale = 1, children }) => {
  const bevel = Math.min(r ?? 0.09, Math.min(...size) * 0.49);
  const geometry = cached(`rbox ${size} ${bevel}`, () => new RoundedBoxGeometry(...size, 4, bevel));
  return (
    <mesh position={at} rotation={rot} scale={scale} geometry={geometry} castShadow receiveShadow>
      <Mat color={color} finish={finish} />
      {children}
    </mesh>
  );
};

export type Pt = [number, number];
export const trace = <T extends THREE.Path>(path: T, pts: Pt[]): T => {
  pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
};

/** Extruded shape with a rounded bevel. Front face sits at z = depth + bevel. */
export const extrude = (shape: THREE.Shape | THREE.Shape[], depth: number, bevel = 0.05, segments = 4) =>
  new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSegments: segments, bevelSize: bevel, bevelThickness: bevel, curveSegments: 10,
  });

const Env: React.FC<{ intensity: number }> = ({ intensity }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(new RoomEnvironment(), 0.03);
    scene.environment = target.texture;
    scene.environmentIntensity = intensity;
    return () => { scene.environment = null; target.dispose(); pmrem.dispose(); };
  }, [gl, scene, intensity]);
  return null;
};

/**
 * Camera that keeps a subject framed in both 9:16 and 1:1.
 * `fit` is the width and height, in world units, that must stay visible around
 * `target`. They are fitted into the part of the frame below the headline.
 */
export const Cam: React.FC<{
  target?: V3; fit: [number, number];
  /** orbit in radians: yaw (+ = camera to the right), pitch (+ = camera above) */
  yaw?: number; pitch?: number; roll?: number; fov?: number;
  /** extra zoom, 1 = none, 1.1 = 10% closer */
  zoom?: number;
  /** pixel offset for camera shake */
  shake?: [number, number];
  /** set true when the scene has no headline, to centre on the whole frame */
  centred?: boolean;
}> = ({ target = [0, 0, 0], fit, yaw = 0, pitch = 0, roll = 0, fov = 26, zoom = 1, shake = [0, 0], centred }) => {
  const { camera } = useThree();
  const { width, height } = useVideoConfig();
  const area = useSubjectArea(centred);
  const cam = camera as THREE.PerspectiveCamera;
  const pxPerUnit = Math.min(area.w / fit[0], area.h / fit[1]) * zoom;
  const dist = height / pxPerUnit / (2 * Math.tan((fov * Math.PI) / 360));
  cam.fov = fov;
  cam.near = Math.max(0.1, dist * 0.05);
  cam.far = dist * 12;
  cam.position.set(
    target[0] + dist * Math.sin(yaw) * Math.cos(pitch),
    target[1] + dist * Math.sin(pitch),
    target[2] + dist * Math.cos(yaw) * Math.cos(pitch),
  );
  cam.up.set(Math.sin(roll), Math.cos(roll), 0);
  cam.lookAt(...target);
  // Shift the lens, not the camera, so the subject lands in its area undistorted.
  cam.setViewOffset(width, height, width / 2 - area.cx + shake[0], height / 2 - area.cy + shake[1], width, height);
  cam.updateProjectionMatrix();
  return null;
};

/** Where the subject goes, in px: below the headline in both formats. */
export const useSubjectArea = (centred = false) => {
  const { width, height } = useVideoConfig();
  const portrait = height > width * 1.2;
  if (centred) return { cx: width / 2, cy: height / 2, w: width - 160, h: height - 160, portrait };
  const top = portrait ? 620 : 350;
  const bottom = portrait ? height - 260 : height - 70;
  return { cx: width / 2, cy: (top + bottom) / 2, w: width - 120, h: bottom - top, portrait };
};

/** The one lighting rig and lens every scene is shot with. */
export const Stage: React.FC<{
  children: ReactNode; background: string;
  /** half-size of the shadowed area around the origin, in units */
  shadowArea?: number; env?: number; keyAt?: V3; keyPower?: number; ao?: number; bloom?: number; fog?: [number, number];
}> = ({ children, background, shadowArea = 9, env = 0.38, keyAt = [-6, 11, 10], keyPower = 2.1, ao = 1.1, bloom = 0.35, fog }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width} height={height} shadows="percentage"
      gl={{ antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0, 20], fov: 26 }}
    >
      <color attach="background" args={[background]} />
      {fog ? <fog attach="fog" args={[background, ...fog]} /> : null}
      <Env intensity={env} />
      <directionalLight
        position={keyAt} intensity={keyPower} color="#fff3df" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={5}
        shadow-camera-left={-shadowArea} shadow-camera-right={shadowArea}
        shadow-camera-top={shadowArea} shadow-camera-bottom={-shadowArea}
        shadow-camera-near={0.1} shadow-camera-far={60}
      />
      <directionalLight position={[9, 3, 6]} intensity={0.5} color="#a9d8ff" />
      <directionalLight position={[3, 6, -10]} intensity={1.6} color="#ffffff" />
      {children}
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <N8AO aoRadius={ao} distanceFalloff={1} intensity={2.6} quality="medium" color="#1a1030" />
        <Bloom intensity={bloom} luminanceThreshold={1} luminanceSmoothing={0.2} mipmapBlur />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <SMAA />
      </EffectComposer>
    </ThreeCanvas>
  );
};

/** Two-tone sunburst wall, slowly turning. Always square to the lens, so mount it after <Cam>. */
export const Sunburst: React.FC<{ a: string; b: string; z?: number; y?: number; rays?: number; speed?: number; radius?: number }> = ({
  a, b, z = -8, y = 0, rays = 14, speed = 0.004, radius = 60,
}) => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const back = new THREE.Vector3(0, 0, z).applyQuaternion(camera.quaternion);
  const geometry = useMemo(() => {
    const pos: number[] = [];
    for (let i = 0; i < rays; i++) {
      const s = (i / rays) * Math.PI * 2;
      const e = s + Math.PI / rays;
      pos.push(0, 0, 0, Math.cos(s) * radius, Math.sin(s) * radius, 0, Math.cos(e) * radius, Math.sin(e) * radius, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }, [rays, radius]);
  return (
    <group position={[back.x, back.y + y, back.z]} quaternion={camera.quaternion.clone()}>
      <mesh position={[0, 0, -0.05]}><circleGeometry args={[radius, 64]} /><meshBasicMaterial color={a} /></mesh>
      <mesh rotation={[0, 0, frame * speed]} geometry={geometry}><meshBasicMaterial color={b} /></mesh>
    </group>
  );
};
