import { C } from "../../three/kit";
import { Baked, ball, box, cyl, ring, turned } from "./bake";
import { MARK } from "./Mark";

const [W, D] = [MARK[0] + 0.25, MARK[1] + 0.35];

const base = () => [
  box([0, 0.16, 0], [W, 0.32, D], "#c8130c", [0, 0, 0], 0.07),
  box([0, 0.66, 0], [W + 0.34, 0.8, D + 0.34], C.red, [0, 0, 0], 0.2),
  box([0, 0.66, 0], [W + 0.4, 0.16, D + 0.4], "#ffffff", [0, 0, 0], 0.07),
  box([0, 1.16, 0], [W * 0.62, 0.34, D * 0.8], C.red, [0, 0, 0], 0.14),
];
const collar = () => [
  turned([0, 1.3, 0], [[0, 0], [0.95, 0], [1, 0.06], [1, 0.2], [0.8, 0.3], [0.72, 0.62], [0.78, 0.68], [0.78, 0.8], [0.66, 0.86], [0, 0.86]], "#ffd04a"),
  ...Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return ball([Math.cos(a) * 0.88, 1.56, Math.sin(a) * 0.88], 0.075, "#ffffff");
  }),
];
const handle = () => [
  turned([0, 2.1, 0], [
    [0, 0], [0.56, 0], [0.62, 0.1], [0.5, 0.36], [0.42, 0.66], [0.5, 1], [0.6, 1.14], [0.5, 1.28],
    [0.68, 1.5], [0.92, 1.86], [0.98, 2.2], [0.88, 2.56], [0.6, 2.84], [0.3, 2.94], [0, 2.96],
  ], "#c96a24", 48),
  ring([0, 3.24, 0], 0.58, 0.07, "#ffd7a0"), ring([0, 4.3, 0], 0.97, 0.045, "#8f4214"), ring([0, 4.18, 0], 0.955, 0.03, "#8f4214"),
  cyl([0, 5.05, 0], 0.16, 0.2, 0.06, "#8f4214"),
];

/** Giant rubber stamp, upright, 5 units tall. The rubber face is at y = 0. */
export const StampTool: React.FC = () => (
  <group>
    <Baked id="stamp base" finish="gloss" parts={base} />
    <Baked id="stamp collar" finish="metal" parts={collar} />
    <Baked id="stamp handle" finish="gloss" parts={handle} />
  </group>
);
