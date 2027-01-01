import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { spec } from "../../spec";
import fontData from "../../three/font.json";
import { C, cached, extrude, Mat, type Pt } from "../../three/kit";
import { Word3D } from "../../three/Text3D";
import { Sheen } from "./Sheen";

const font = new FontLoader().parse(fontData as never);

/** Body size, units. The origin is the eyelet, so the tag swings from it. */
export const TAG = { w: 5, top: 0.62, bottom: -3.3 };
/** Centre of the lettering. */
export const TAG_MIDDLE: Pt = [-0.06, -2.06];
const ONLY = spec.scenes.find((s) => s.id === "price")!.onScreenText[0];
const SHOULDER = -0.72;

const roundedPolygon = <T extends THREE.Path>(path: T, pts: Pt[], radius: number): T => {
  const at = pts.map(([x, y]) => new THREE.Vector2(x, y));
  at.forEach((p, i) => {
    const before = at[(i + at.length - 1) % at.length];
    const after = at[(i + 1) % at.length];
    const a = p.clone().add(before.clone().sub(p).setLength(radius));
    const b = p.clone().add(after.clone().sub(p).setLength(radius));
    if (i) path.lineTo(a.x, a.y); else path.moveTo(a.x, a.y);
    path.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  path.closePath();
  return path;
};

const outline = (inset: number): Pt[] => {
  const x = TAG.w / 2 - inset;
  const neck = 0.95 - inset * 0.55;
  const [top, shoulder, bottom] = [TAG.top - inset, SHOULDER - inset * 0.55, TAG.bottom + inset];
  return [[-neck, top], [-x, shoulder], [-x, bottom], [x, bottom], [x, shoulder], [neck, top]];
};

const layer = (inset: number, depth: number, bevel: number, hole: number) => cached(`tag ${inset} ${depth}`, () => {
  const shape = roundedPolygon(new THREE.Shape(), outline(inset + bevel), 0.34);
  const cut = new THREE.Path();
  cut.absarc(0, 0, hole + bevel, 0, Math.PI * 2, true);
  shape.holes.push(cut);
  return extrude(shape, depth, bevel, 6);
});

const pinstripe = () => cached("tag pinstripe", () => {
  const shape = roundedPolygon(new THREE.Shape(), outline(0.42), 0.26);
  shape.holes.push(roundedPolygon(new THREE.Path(), outline(0.48), 0.24));
  return extrude(shape, 0.03, 0.01, 2);
});

/** "$19.99" set like a shelf price: big whole number, smaller currency sign and cents. */
const lettering = (() => {
  const [, sign, whole, cents] = /^(\D*)(\d+)(.*)$/.exec(spec.brand.price) ?? ["", "", spec.brand.price, ""];
  const parts = [{ text: sign, em: 1.38 }, { text: whole, em: 2.5 }, { text: cents, em: 1.38 }].filter((p) => p.text);
  const sized = parts.map(({ text, em }) => {
    const shapes = font.generateShapes(text, em);
    const geometry = new THREE.ShapeGeometry(shapes);
    geometry.computeBoundingBox();
    return { shapes, box: geometry.boundingBox! };
  });
  const gap = 0.14;
  const total = sized.reduce((sum, { box }) => sum + box.max.x - box.min.x, gap * (sized.length - 1));
  const tall = Math.max(...sized.map(({ box }) => box.max.y - box.min.y));
  let x = -total / 2;
  return sized.map(({ shapes, box }) => {
    const at: Pt = [x - box.min.x, tall / 2 - box.max.y];
    x += box.max.x - box.min.x + gap;
    return { shapes, at };
  });
})();
const LETTER_WIDTH = 4.1;
const letterScale = (() => {
  const xs = lettering.flatMap(({ shapes, at }) => shapes.flatMap((s) => s.getPoints().map((p) => p.x + at[0])));
  return LETTER_WIDTH / (Math.max(...xs) - Math.min(...xs));
})();

const Lettering: React.FC = () => (
  <group scale={[letterScale, letterScale * 1.12, 1]}>
    {lettering.map(({ shapes, at }, i) => (
      <group key={i} position={[at[0], at[1], 0]}>
        <mesh geometry={cached(`price back ${i}`, () => extrude(shapes, 0.16, 0.13, 5))} castShadow receiveShadow>
          <Mat color={C.ink} finish="gloss" />
        </mesh>
        <mesh geometry={cached(`price face ${i}`, () => extrude(shapes, 0.22, 0.035, 4))} position={[0, 0, 0.2]} castShadow>
          <meshPhysicalMaterial color={C.yellow} emissive={C.yellow} emissiveIntensity={0.22} roughness={0.28} clearcoat={1} clearcoatRoughness={0.12} />
        </mesh>
      </group>
    ))}
  </group>
);

/** Chunky swing tag, hanging from its eyelet at the origin, face toward +z. `sheen` runs -4 to 4. */
export const PriceTag: React.FC<{ sheen: number }> = ({ sheen }) => (
  <group>
    <Sheen at={sheen} width={0.5} power={0.55}>
      <mesh geometry={layer(0, 0.34, 0.14, 0.2)} castShadow receiveShadow><Mat color={C.white} finish="gloss" /></mesh>
      <mesh geometry={layer(0.24, 0.1, 0.06, 0.3)} position={[0, 0, 0.5]} castShadow receiveShadow><Mat color={C.red} finish="gloss" /></mesh>
      <mesh geometry={pinstripe()} position={[0, 0, 0.64]}><Mat color={C.yellow} finish="gloss" /></mesh>
    </Sheen>
    <mesh position={[0, 0, 0.64]} castShadow><torusGeometry args={[0.3, 0.1, 16, 40]} /><Mat color={C.gold} finish="metal" /></mesh>
    <group position={[...TAG_MIDDLE, 0.66]}><Lettering /></group>
    <group position={[0, -0.78, 0.9]}><Word3D text={ONLY} height={0.42} /></group>
  </group>
);
