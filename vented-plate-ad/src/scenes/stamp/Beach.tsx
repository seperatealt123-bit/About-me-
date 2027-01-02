/**
 * Blocky West Coast sunset. Mount inside a <Stage> after <Cam>.
 * Made for a plate at the origin and a Cam with fit about [5.4, 4.6], pitch 0 to 0.1, |yaw| < 0.3.
 * The podium's top is at y = PODIUM_TOP; the sand is at y = GROUND; the sky above the plate stays calm for headlines.
 */
import { useThree } from "@react-three/fiber";
import { random, useVideoConfig } from "remotion";
import * as THREE from "three";
import { C, cached, extrude, type V3 } from "../../three/kit";
import { Baked, ball, block, box, cyl, Many, ring, shift, solid, type Item } from "./bake";

export const PODIUM_TOP = -2.25;
export const GROUND = -3.45;
const SHORE = -9;

const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

// ---------------------------------------------------------------- sky

const skyBands = ["#ffd23a", "#ffb32b", "#ff9130", "#ff6f45", "#ff5276", "#f0459c", "#c83fc4", "#9a3fe6", "#6f3cf5", "#4f38e8", "#3a2fd0"];

const sky = () => {
  // Stepped arcs around the sun, so the sky is blocky too.
  const shapes = skyBands.map((color, i) => {
    const g = new THREE.CircleGeometry(10.6 + i * 1.75 + (i > 9 ? 120 : 0), 72);
    return solid(g, color, [0, 0, -i * 0.4], [0, 0, 0]);
  });
  return shapes;
};

const Sky: React.FC<{ frame: number; k: number }> = ({ frame, k }) => {
  const { camera } = useThree();
  // Follow most of the camera's yaw: the sun must stay behind the plate.
  const dir = camera.getWorldDirection(new THREE.Vector3());
  const yaw = Math.atan2(-dir.x, -dir.z) * 0.9;
  const rays = cached("beach rays", () => {
    const g = new THREE.BufferGeometry();
    const pos: number[] = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const b = a + Math.PI / 18;
      pos.push(0, 0, 0, Math.cos(a) * 120, Math.sin(a) * 120, 0, Math.cos(b) * 120, Math.sin(b) * 120, 0);
    }
    return g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  });
  return (
    <group rotation={[0, yaw, 0]}>
      <group position={[0, 1.2, -66]} scale={k}>
        <group position={[0, 0, -2]}><Baked id="beach sky" parts={sky} finish="glow" shadow={false} /></group>
        <mesh geometry={rays} rotation={[0, 0, frame * 0.0025]} position={[0, 0, -1.6]}>
          <meshBasicMaterial color="#fff0a0" transparent opacity={0.16} depthWrite={false} />
        </mesh>
        {[[9, "#ffe14d"], [7.6, "#ffec7e"]].map(([r, color], i) => (
          <mesh key={i} position={[0, 0, i * 0.3]} scale={1 + 0.012 * Math.sin(frame * 0.12 + i)}>
            <circleGeometry args={[r as number, 72]} /><meshBasicMaterial color={color as string} />
          </mesh>
        ))}
        <Baked id="beach islands" finish="matte" shadow={false} parts={islands} />
      </group>
    </group>
  );
};

const islands = () => {
  const out: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const h = 5 + (2.2 + 3.4 * random(`isle-h${side}${i}`)) * (1 - i * 0.02) * (i === 0 ? 0.35 : i === 1 ? 0.7 : 1);
      out.push(box([side * (10.5 + i * 2.6), -8 + h / 2, 2 - (i % 3)], [3, h, 2.4], i % 2 ? "#a238b8" : "#8a2fb0", [0, 0, 0], 0.35));
      out.push(box([side * (10.5 + i * 2.6), -8 + h, 2 - (i % 3)], [2.9, 0.5, 2.4], "#d84fb4", [0, 0, 0], 0.2));
    }
  }
  return out;
};

const cloud = (id: string, color: string, under: string) => () => Array.from({ length: 7 }, (_, i) => {
  const s = 1 - Math.abs(i - 3) * 0.2;
  const h = 1.1 + s * 1.5 * (0.7 + 0.6 * random(`${id}${i}`));
  return [
    box([(i - 3) * 1.35, h / 2, random(`${id}z${i}`) * 0.8], [1.7, h, 1.7], color, [0, 0, 0], 0.42),
    box([(i - 3) * 1.35, 0.05, 0.1 + random(`${id}z${i}`) * 0.8], [1.6, 0.6, 1.7], under, [0, 0, 0], 0.28),
  ];
}).flat();

const Clouds: React.FC<{ frame: number; k: number }> = ({ frame, k }) => (
  <>
    {([[-11.2, 6.2, -46, 1], [11.6, 5, -50, 0.95], [-13, 2.2, -54, 0.8]] as const).map(([x, y, z, s], i) => (
      <group key={i} position={[(x + frame * 0.006 * (i % 2 ? -1 : 1)) * k, y * k, z]} scale={s * k}>
        <Baked id={`beach cloud${i}`} shadow={false} finish="matte" parts={cloud(`c${i}`, "#ffe3ee", "#ff8fc0")} />
      </group>
    ))}
  </>
);

// ---------------------------------------------------------------- sea

const Ocean: React.FC<{ frame: number }> = ({ frame }) => {
  const waves: Item[] = [];
  const glints: Item[] = [];
  let z = SHORE - 0.2;
  for (let row = 0; row < 24; row++) {
    const d = row / 23;
    const depth = 0.9 + row * 0.14;
    z -= depth * 0.86;
    const w = 2.1 + row * 0.16;
    for (let i = -11; i <= 11; i++) {
      const x = i * w * 0.97 + (row % 2) * w * 0.5;
      const y = GROUND - 0.42 + 0.2 * Math.sin(x * 0.55 + row * 1.3 + frame * 0.09) + 0.09 * Math.sin(i * 2.1 + frame * 0.13);
      const near = mix(i % 2 ? "#12d8dc" : "#1fe6d8", i % 2 ? "#1a6dff" : "#2a86ff", Math.min(1, d * 1.5));
      // sunlight on the water: whole tiles turn gold, denser toward the horizon
      const sun = Math.max(0, 1 - Math.abs(x) / (2.5 + row * 0.42)) * (0.25 + d) > random(`sun${row}-${i}`);
      waves.push({ at: [x, y, z], scale: [w, 0.9, depth], color: sun ? (i % 2 ? "#ffc21f" : "#ffab2e") : near });
    }
    for (let i = 0; i < 4; i++) {
      const on = Math.sin(frame * 0.16 + row * 2.1 + i * 1.7);
      if (row < 2 || on < 0) continue;
      const x = (random(`gl${row}-${i}`) - 0.5) * (4 + row * 0.35);
      glints.push({ at: [x, GROUND + 0.2, z + depth * 0.45], scale: [on * (0.7 + row * 0.06), 0.07, 0.12], color: i % 2 ? "#fff6b8" : "#ffd84a" });
    }
  }
  while (glints.length < 96) glints.push({ at: [0, -50, 0], scale: 0.001 });
  const foam: Item[] = Array.from({ length: 34 }, (_, i) => {
    const wash = Math.sin(frame * 0.07 + i * 0.5) * 0.28;
    return {
      at: [(i - 16.5) * 0.82, GROUND - 0.02 + 0.05 * Math.sin(i * 1.9 + frame * 0.1), SHORE + 0.25 + wash + random(`fo${i}`) * 0.3],
      scale: [0.95, 0.26, 0.55 + 0.25 * random(`fs${i}`)], color: i % 3 ? "#ffffff" : "#d8fbff",
    };
  });
  return (
    <>
      <Many geometry={block([1, 1, 1], 0.16)} items={waves} finish="plastic" shadow={false} />
      <Many geometry={block([1, 1, 1], 0.3)} items={glints} finish="glow" shadow={false} />
      <Many geometry={block([1, 1, 1], 0.26)} items={foam} finish="matte" />
    </>
  );
};

// ---------------------------------------------------------------- shore

const sand = () => {
  const out = [
    box([0, GROUND - 1, -2], [40, 2, 13.6], "#ffcf6b", [0, 0, 0], 0.3),
    box([0, GROUND - 0.85, SHORE + 0.5], [40, 1.5, 1.8], "#f0ae4c", [0, 0, 0], 0.25),
  ];
  for (let i = 0; i < 46; i++) {
    const x = (random(`sx${i}`) - 0.5) * 18;
    const z = -8 + random(`sz${i}`) * 9;
    const s = 0.25 + random(`ss${i}`) * 0.5;
    out.push(box([x, GROUND, z], [s * 1.7, 0.1 + s * 0.16, s], i % 3 ? "#ffdc86" : "#ffc052", [0, random(`sr${i}`) * 3, 0], 0.06));
  }
  // dunes either side, to close the frame
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    out.push(box([side * (4.6 + i * 1.5), GROUND + 0.05 + i * 0.16, -4.2 - i * 0.9], [2.6, 0.6 + i * 0.3, 2.6], i % 2 ? "#ffd67a" : "#ffc862", [0, side * 0.2 * i, 0], 0.24));
  }
  return out;
};

const TRUNK = 9;
/** Trunk curve, so the crown can sit on its end. */
const trunkAt = (t: number, lean: number, h: number): V3 => [lean * t * t, h * t, 0];

const trunk = (lean: number, h: number) => () => Array.from({ length: TRUNK }, (_, i) => {
  const [x, y] = trunkAt((i + 0.5) / TRUNK, lean, h);
  const w = 0.5 - 0.022 * i + (i === 0 ? 0.16 : 0);
  const tilt = -Math.atan((2 * lean * ((i + 0.5) / TRUNK)) / h);
  return [
    box([x, y, 0], [w, h / TRUNK + 0.06, w], i % 2 ? "#b8632a" : "#a3521f", [0, i * 0.4, tilt], 0.08),
    box([x, y + h / TRUNK / 2, 0], [w + 0.12, 0.13, w + 0.12], "#d98a3f", [0, i * 0.4, tilt], 0.05),
  ];
}).flat();

/** One arching, saw-toothed frond, like the palm in the logo. Grows along +x. */
const frond = (dark: boolean) => () => {
  const out: THREE.BufferGeometry[] = [];
  const [a, b] = dark ? ["#0f9f52", "#16b85a"] : ["#1fc95f", "#6be84a"];
  let x = 0, y = 0;
  for (let i = 0; i < 7; i++) {
    const ang = 0.55 - i * 0.24;
    const len = 0.4;
    const cx = x + (Math.cos(ang) * len) / 2;
    const cy = y + (Math.sin(ang) * len) / 2;
    const reach = [0.34, 0.5, 0.58, 0.56, 0.48, 0.36, 0.2][i];
    out.push(box([cx, cy, 0], [len + 0.06, 0.11, 0.12], "#c9f25a", [0, 0, ang], 0.04));
    for (const s of [-1, 1]) {
      out.push(box([cx + 0.1, cy - 0.06, s * reach * 0.48], [0.3, 0.09, reach * 1.1], i % 2 ? a : b, [s * 0.42, -s * 0.55, ang], 0.04));
    }
    x += Math.cos(ang) * len;
    y += Math.sin(ang) * len;
  }
  out.push(box([x + 0.1, y - 0.05, 0], [0.4, 0.09, 0.16], a, [0, 0, -1.1], 0.04));
  return out;
};

const Palm: React.FC<{ id: string; at: V3; h: number; lean: number; frame: number; scale?: number }> = ({ id, at, h, lean, frame, scale = 1 }) => {
  const sway = Math.sin(frame * 0.055 + at[0]) * 0.018;
  return (
    <group position={at} scale={scale} rotation={[0, 0, sway]}>
      <Baked id={`trunk ${id}`} parts={trunk(lean, h)} />
      <group position={trunkAt(1, lean, h)}>
        {Array.from({ length: 9 }, (_, i) => (
          <group key={i} rotation={[0, (i / 9) * Math.PI * 2 + 0.25, 0.05 + 0.24 * (i % 2) + 0.05 * Math.sin(frame * 0.1 + i * 1.9)]}>
            <Baked id={`frond ${i % 2}`} parts={frond(i % 2 === 0)} />
          </group>
        ))}
        <Baked id="coconuts" finish="gloss" parts={() => [[0.2, 0.16], [-0.18, 0.2], [0.02, -0.24]].map(([x, z]) => ball([x, -0.14, z], 0.19, "#8a3f16"))} />
      </group>
    </group>
  );
};

const podium = () => {
  const y = PODIUM_TOP;
  const tier = (r: number, top: number, h: number, color: string, trim: string) => [
    cyl([0, top - h / 2, 0], r, r + 0.06, h, color, [0, 0, 0], 48),
    ring([0, top - 0.05, 0], r, 0.075, trim),
    ring([0, top - h + 0.05, 0], r + 0.05, 0.05, trim),
  ];
  return [
    ...tier(1.75, y, 0.42, "#ffffff", C.gold),
    cyl([0, y + 0.02, 0], 1.45, 1.45, 0.06, "#f20d06", [0, 0, 0], 48),
    ...tier(2.3, y - 0.42, 0.4, "#ff3b2a", "#ffffff"),
    ...tier(2.85, y - 0.82, 0.44, "#1f6bff", C.gold),
    ...Array.from({ length: 20 }, (_, i) => {
      const a = (i / 20) * Math.PI * 2;
      return ball([Math.sin(a) * 2.9, y - 1.03, Math.cos(a) * 2.9], 0.085, "#fff2a0");
    }),
  ];
};

const board = (color: string, stripe: string) => () => {
  const shape = (k: number) => new THREE.Shape().setFromPoints(
    Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      const y = Math.sin(a);
      return new THREE.Vector2(Math.cos(a) * 0.5 * k * (1 - 0.16 * y), y * 1.75 * k);
    }));
  return [
    solid(extrude(shape(1), 0.08, 0.05, 3), color, [0, 0, 0], [0, 0, 0]),
    solid(extrude(shape(0.8), 0.03, 0.015, 2), "#ffffff", [0, 0, 0.12], [0, 0, 0]),
    solid(extrude(shape(0.64), 0.03, 0.015, 2), stripe, [0, 0, 0.15], [0, 0, 0]),
    box([0, 0, 0.19], [0.07, 2.2, 0.04], "#ffffff", [0, 0, 0], 0.02),
  ];
};

const tower = () => {
  const wall = "#ff4a33";
  const out = [
    ...[[-0.8, -0.7], [0.8, -0.7], [-0.8, 0.7], [0.8, 0.7]].map(([x, z]) => box([x, 0.9, z], [0.18, 1.9, 0.18], "#ffffff")),
    box([0, 0.8, 0.72], [1.9, 0.12, 0.1], "#ffffff", [0, 0, 0.7]), box([0, 0.8, 0.74], [1.9, 0.12, 0.1], "#ffffff", [0, 0, -0.7]),
    box([0, 1.9, 0.15], [2.5, 0.18, 2.5], "#ffe3b0"),
    box([0, 2.65, -0.15], [1.8, 1.4, 1.6], wall),
    ...[2.25, 2.6, 2.95].map((y) => box([0, y, 0.655], [1.82, 0.05, 0.04], "#ff7a5e", [0, 0, 0], 0.01)),
    box([0, 2.75, 0.68], [1.16, 0.74, 0.08], "#ffffff"), box([0, 2.75, 0.71], [0.96, 0.54, 0.08], "#2fd0ff"),
    box([0, 3.45, 0], [2.4, 0.16, 2.3], "#ffffff", [0.1, 0, 0]), box([0, 3.58, -0.02], [2.1, 0.14, 2], "#1f6bff", [0.1, 0, 0]),
    ...[-1.18, -0.6, 0, 0.6, 1.18].map((x) => box([x, 2.22, 1.34], [0.09, 0.6, 0.09], "#ffffff")),
    box([0, 2.5, 1.34], [2.5, 0.09, 0.11], "#ffffff"),
    box([0.9, 4.2, -0.5], [0.07, 1.3, 0.07], "#ffffff"),
    ring([-0.55, 2.3, 1.42], 0.2, 0.075, "#ff8a12", [0, 0, 0]),
  ];
  return out;
};

const toys = () => [
  // crate and sandcastle
  ...shift([
    box([0, 0.32, 0], [0.64, 0.64, 0.64], "#d98a3f"),
    ...[-0.26, 0.26].flatMap((v) => [box([v, 0.32, 0.01], [0.13, 0.7, 0.7], "#f2b061"), box([0, 0.32 + v, 0.01], [0.7, 0.13, 0.7], "#f2b061")]),
  ], [-2.9, GROUND, 1.1], [0, 0.4, 0], 0.85),
  ...shift([
    box([0, 0.2, 0], [1.1, 0.4, 0.8], "#ffb640"), box([0, 0.55, 0], [0.5, 0.5, 0.5], "#ffc45a"),
    ...[-0.45, 0.45].map((x) => cyl([x, 0.5, 0.1], 0.17, 0.2, 0.5, "#ffc45a")),
    ...[-0.45, 0.45].map((x) => cyl([x, 0.87, 0.1], 0, 0.24, 0.28, C.red)),
    ...[-0.17, 0, 0.17].map((x) => box([x, 0.85, 0.16], [0.11, 0.14, 0.11], "#ffd67a")),
  ], [2.75, GROUND, 0.5], [0, -0.35, 0], 0.8),
  // starfish leaning on the podium
  ...shift([0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    return box([Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0], [0.4, 0.2, 0.15], C.pink, [0, 0, a], 0.07);
  }), [-1.75, GROUND + 0.3, 2.9], [-0.7, 0, 0.2]),
];

const beachBall = () => Array.from({ length: 6 }, (_, i) =>
  solid(new THREE.SphereGeometry(0.42, 10, 20, (i / 6) * Math.PI * 2, Math.PI / 3), i % 2 ? "#ffffff" : [C.red, C.sky, C.yellow][i / 2], [0, 0, 0], [0, 0, 0]));

const lamp = () => [
  box([0, 0.1, 0], [0.7, 0.2, 0.6], "#20232e"),
  ...[-0.33, 0.33].map((x) => box([x, 0.42, 0], [0.1, 0.6, 0.16], "#3a4052")),
];
const lampHead = () => [
  cyl([0, 0, 0], 0.34, 0.26, 0.6, "#20232e", [0, 0, 0], 24), ring([0, 0.3, 0], 0.33, 0.06, C.gold),
  cyl([0, -0.36, 0], 0.2, 0.14, 0.16, "#3a4052", [0, 0, 0], 24),
];

/** Cone of light that fades to nothing at the top (additive, so black is invisible). */
const beam = () => cached("beach beam", () => {
  const g = new THREE.CylinderGeometry(1.7, 0.28, 10, 32, 1, true);
  const y = g.attributes.position;
  return g.setAttribute("color", new THREE.Float32BufferAttribute(
    Array.from({ length: y.count }, (_, i) => Array(3).fill(y.getY(i) > 0 ? 0 : 1)).flat(), 3));
});

/** Show light on the sand, aimed at the plate. `on` runs 0 to 1. */
const Spot: React.FC<{ x: number; z: number; frame: number; on: number; color: string }> = ({ x, z, frame, on, color }) => {
  const swing = Math.sin(frame * 0.05 + x) * 0.07;
  return (
    <group position={[x, GROUND, z]}>
      <Baked id="spot base" parts={lamp} />
      <group position={[0, 0.62, 0]} rotation={[-0.18, 0, Math.sign(x) * 0.3 + swing]}>
        <Baked id="spot head" parts={lampHead} finish="gloss" />
        <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.28, 24]} /><meshBasicMaterial color={on > 0.5 ? "#fffbe0" : "#8a7a50"} /></mesh>
        {[1, 0.6].map((w) => (
          <mesh key={w} position={[0, 5.3, 0]} scale={[w * on, 1, w * on]} geometry={beam()}>
            <meshBasicMaterial vertexColors color={color} transparent opacity={0.14 * on} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const gull = () => [box([0, 0, 0], [0.16, 0.14, 0.5], "#ffffff"), box([0, 0.02, 0.3], [0.08, 0.07, 0.14], C.orange)];

const Gulls: React.FC<{ frame: number; k: number }> = ({ frame, k }) => (
  <>
    {[[-4.2, 3.3, -16, 0.9], [-5.3, 4.1, -19, 0.8], [5.4, 3.7, -20, 1]].map(([x, y, z, s], i) => {
      const flap = Math.sin(frame * 0.32 + i * 2) * 0.5;
      return (
        <group key={i} position={[(x + frame * 0.008) * k, y * k + Math.sin(frame * 0.07 + i) * 0.15, z]} scale={s} rotation={[0, 0.5, 0]}>
          <Baked id="gull" parts={gull} />
          {[-1, 1].map((side) => (
            <group key={side} rotation={[0, 0, side * (0.25 + flap)]}>
              <mesh position={[side * 0.42, 0, 0]} geometry={block([0.75, 0.07, 0.26], 0.03)}><meshStandardMaterial color="#ffffff" /></mesh>
              <mesh position={[side * 0.84, -0.02, 0]} geometry={block([0.22, 0.07, 0.2], 0.03)}><meshStandardMaterial color="#3a4052" /></mesh>
            </group>
          ))}
        </group>
      );
    })}
  </>
);

const boat = () => [
  box([0, 0.2, 0], [2.2, 0.5, 0.8], "#ffffff", [0, 0, 0], 0.16), box([0, 0.02, 0], [1.9, 0.3, 0.7], C.red, [0, 0, 0], 0.12),
  box([0, 1.7, 0], [0.1, 2.8, 0.1], "#a9561f"),
  ...[0, 1, 2, 3, 4].map((i) => box([0.12 + (1.3 - i * 0.26) / 2, 0.8 + i * 0.48, 0], [1.3 - i * 0.26, 0.45, 0.1], i % 2 ? C.orange : "#ffffff", [0, 0, 0], 0.04)),
];

/** `lights` 0 to 1 switches the two show lights on. */
export const Beach: React.FC<{ frame: number; lights?: number }> = ({ frame, lights = 1 }) => {
  const { width, height } = useVideoConfig();
  const tall = height > width * 1.2;
  const k = tall ? 1 : 1.35; // the square frame sees a wider, shorter slice
  return (
    <group>
      <directionalLight position={[0, 4, -14]} intensity={0.9} color="#ff8a3a" />
      <Sky frame={frame} k={tall ? 1 : 1.5} />
      <Clouds frame={frame} k={k} />
      <Ocean frame={frame} />
      <Baked id="sand" parts={sand} finish="matte" />
      <Baked id="podium" parts={podium} finish="gloss" />
      <Baked id="toys" parts={toys} />
      <Palm id="a" at={[-3.5 * k, GROUND, -3.6]} h={6.1} lean={0.5} frame={frame} scale={1.02} />
      <Palm id="b" at={[3.9 * k, GROUND, -5.8]} h={5.6} lean={-0.4} frame={frame + 40} />
      <Palm id="c" at={[-5.2 * k, GROUND, -7.6]} h={5} lean={-0.6} frame={frame + 90} scale={0.9} />
      <group position={[2.9 * k, GROUND + 0.1, -7.2]} rotation={[0, -0.4, 0]} scale={0.95}>
        <Baked id="tower" parts={tower} />
        <group position={[0.95, 4.55, -0.5]}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0.12 + i * 0.22, 0, Math.sin(frame * 0.22 - i * 0.9) * 0.05 * (i + 1)]} geometry={block([0.24, 0.5, 0.05], 0.02)} castShadow>
              <meshStandardMaterial color={i % 2 ? "#ffffff" : C.yellow} />
            </mesh>
          ))}
        </group>
      </group>
      <group position={[-2.95, GROUND + 1.5, -0.9]} rotation={[-0.12, 0.25, 0.14]}><Baked id="board a" finish="gloss" parts={board(C.yellow, C.red)} /></group>
      <group position={[3.05, GROUND + 1.4, -1]} rotation={[-0.12, -0.3, -0.16]}><Baked id="board b" finish="gloss" parts={board("#18c8e8", C.orange)} /></group>
      <group position={[1.9, GROUND + 0.42, 2.9]} rotation={[0.5, frame * 0.01, 0.35]}><Baked id="ball" finish="gloss" parts={beachBall} /></group>
      <group position={[-7.5 * k, GROUND + 0.05 + 0.12 * Math.sin(frame * 0.08), -27]} rotation={[0, 0.3, 0.04 * Math.sin(frame * 0.07)]}><Baked id="boat" parts={boat} /></group>
      <Spot x={-2.5} z={-1.9} frame={frame} on={lights} color="#fff0b0" />
      <Spot x={2.5} z={-1.9} frame={frame} on={lights} color="#ffe0f0" />
      <Gulls frame={frame} k={k} />
    </group>
  );
};

/** Confetti cubes drifting down around the plate. `burst` is the frame they are thrown, or omit for a steady fall. */
export const Confetti: React.FC<{ frame: number; burst?: number; count?: number }> = ({ frame, burst, count = 90 }) => {
  const palette = [C.red, C.yellow, C.sky, C.green, C.pink, "#ffffff"];
  const items: Item[] = Array.from({ length: count }, (_, i) => {
    const r = (s: string) => random(`conf${s}${i}`);
    const x = (r("x") - 0.5) * 11;
    // pieces nearer than the plate stay out at the sides, off the logo
    const z = Math.abs(x) > 3 ? -4 + r("z") * 7 : -5 + r("z") * 4;
    const fall = (((r("y") * 11 - frame * (0.035 + r("v") * 0.03)) % 11) + 11) % 11;
    const spin: V3 = [frame * (0.05 + r("a") * 0.12) + i, frame * 0.08 * (r("b") - 0.5) + i, i];
    let at: V3 = [x + Math.sin(frame * 0.06 + i) * 0.3, fall - 4.5, z];
    let size = 0.1 + r("s") * 0.1;
    if (burst !== undefined) {
      const t = frame - burst;
      if (t < 0) return { at: [0, -60, 0], scale: 0.001 };
      const a = r("x") * Math.PI * 2;
      const reach = 1 - Math.exp(-t * 0.13);
      at = [Math.cos(a) * (2 + r("z") * 3) * reach, -1.6 + (1.5 + r("y") * 5.2) * reach - 0.0007 * t * t - t * 0.012, -1.8 + (r("v") - 0.4) * 3 * reach];
      size *= Math.min(1, t / 3);
    }
    return { at, rot: spin, scale: [size, size, size * 0.45], color: palette[i % palette.length] };
  });
  return <Many geometry={block([1, 1, 1], 0.14)} items={items} />;
};
