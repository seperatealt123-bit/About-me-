import { useMemo } from "react";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { extrude, Mat, type Finish } from "./kit";
import { LOGO_PATH } from "./logoPath";

const shapes = () => {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${LOGO_PATH}"/></svg>`);
  return paths.flatMap((p) => SVGLoader.createShapes(p));
};

/** The real West Coast Moto logo, extruded. Centred on the origin, `width` units wide, front toward +z. */
export const Logo3D: React.FC<{ width: number; depth?: number; color: string; finish?: Finish; grow?: number }> = ({
  width, depth = 0.2, color, finish = "gloss", grow = 0,
}) => {
  const geometry = useMemo(() => {
    const k = 900 / width; // SVG px per unit
    const g = extrude(shapes(), depth * k, Math.max(2.5, grow * k), 2);
    g.rotateX(Math.PI); // SVG y points down
    g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -g.boundingBox!.min.z);
    g.scale(1 / k, 1 / k, 1 / k);
    return g;
  }, [width, depth, grow]);
  return <mesh geometry={geometry} castShadow receiveShadow><Mat color={color} finish={finish} /></mesh>;
};
