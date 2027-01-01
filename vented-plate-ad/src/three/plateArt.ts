/**
 * Outlines and decal of the vented number plate, traced from the store's front
 * product photo. Coordinates are photo pixels (1500 px wide, y down).
 */
import * as THREE from "three";
import { spec } from "../spec";
import { LOGO_PATH } from "./logoPath";

export type Px = [number, number];
const CX = 750;
const CY = 1010;
const PER_UNIT = 333;
export const toUnit = ([x, y]: Px): Px => [(x - CX) / PER_UNIT, (CY - y) / PER_UNIT];

/** Round every corner of a closed outline by repeated corner cutting. */
export const soften = (pts: Px[], times: number): Px[] => {
  let out = pts;
  for (let n = 0; n < times; n++) {
    out = out.flatMap((a, i): Px[] => {
      const b = out[(i + 1) % out.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const t = Math.min(0.25, 12 / len); // never cut more than 12 px off a corner
      return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t]];
    });
  }
  return out;
};

const half: Px[] = [
  [70, 506], [140, 498], [210, 485], [280, 468], [345, 451], [405, 439], [465, 434], [515, 438], [541, 449], [555, 475], [567, 530], [580, 590], [597, 655], [615, 715], [629, 775],
  [636, 830], [630, 930], [608, 1050], [594, 1180], [592, 1385], [465, 1522], [440, 1530], [421, 1516], [413, 1478],
  [396, 1448], [368, 1436], [312, 1440],
];
export const OUTLINE: Px[] = [
  [CX, 508], ...half.map(([x, y]): Px => [CX + x, y]), [CX, 1612], ...half.map(([x, y]): Px => [CX - x, y]).reverse(),
];
export const VENT_R: Px[] = [[930, 895], [1278, 895], [1298, 912], [1305, 940], [1305, 1055], [1292, 1088], [1162, 1262], [1146, 1271], [824, 1271]];
export const VENT_L: Px[] = [[622, 895], [500, 1271], [348, 1271], [332, 1262], [204, 1088], [193, 1055], [193, 940], [200, 912], [222, 895]];
export const BOLTS: Px[] = [[515, 838], [983, 838], [158, 878], [1342, 872], [390, 1312], [1108, 1312]];

const PANEL_HALF: Px[] = [[250, 500], [380, 466], [465, 455], [520, 470], [548, 640], [575, 830], [566, 1060], [476, 1310], [452, 1396], [420, 1414], [392, 1390], [340, 1386]];
const ONE =
  "M1000 745L735 745C660 752 606 800 580 868L640 870Q668 872 656 908L538 1262Q520 1340 572 1340L835 1340Q792 1312 806 1252L921 882Q942 800 1000 745Z";

/** Photo area covered by the textures. */
const AREA = { x: 90, y: 410, w: 1320, h: 1220 };
const RES = 1.7;
export const toUv = (x: number, y: number): Px => [
  (x * PER_UNIT + CX - AREA.x) / AREA.w,
  1 - (CY - y * PER_UNIT - AREA.y) / AREA.h,
];

const sheet = () => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(AREA.w * RES);
  canvas.height = Math.round(AREA.h * RES);
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  g.setTransform(RES, 0, 0, RES, -AREA.x * RES, -AREA.y * RES);
  return { canvas, g };
};

const texture = (canvas: HTMLCanvasElement, srgb = false) => {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const noise = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Silver vinyl shapes, painted in whatever fill is set. */
const paintVinyl = (g: CanvasRenderingContext2D, branded: boolean) => {
  g.fill(new Path2D(ONE));
  g.lineWidth = 4;
  g.stroke(new Path2D("M160 708Q215 660 300 657L1200 657Q1290 660 1342 710"));
  if (!branded) return;
  // Logo left, store name beside it, where the real plate carries its maker's marks.
  g.save();
  g.translate(290, 486);
  g.scale(0.21, 0.21);
  g.fill(new Path2D(LOGO_PATH));
  g.restore();
  g.font = "italic 900 74px 'Liberation Sans', Arial, sans-serif";
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.fillText(spec.brand.name.toUpperCase(), 505, 592, 700);
};

/** Colour, roughness/metalness and flake normals for the decal and shell. */
export const makeMaps = (branded: boolean) => {
  const panel = new Path2D();
  const pts: Px[] = [[CX, 530], ...PANEL_HALF.map(([x, y]): Px => [CX + x, y]), [CX, 1540], ...PANEL_HALF.map(([x, y]): Px => [CX - x, y]).reverse()];
  pts.forEach(([x, y], i) => (i ? panel.lineTo(x, y) : panel.moveTo(x, y)));
  panel.closePath();

  const color = sheet();
  color.g.fillStyle = "#07080b";
  color.g.fillRect(0, 0, 1500, 2000);
  color.g.fillStyle = "#101116";
  color.g.fill(panel);
  color.g.strokeStyle = "#000";
  color.g.lineWidth = 2;
  color.g.stroke(panel);

  const mask = sheet();
  mask.g.fillStyle = "#f00";
  mask.g.fill(panel);
  mask.g.fillStyle = mask.g.strokeStyle = "#0f0";
  paintVinyl(mask.g, branded);

  const { width, height } = mask.canvas;
  const m = mask.g.getImageData(0, 0, width, height).data;
  const col = color.g.getImageData(0, 0, width, height);
  const orm = sheet();
  const ormPx = orm.g.createImageData(width, height);
  const normal = sheet();
  const nPx = normal.g.createImageData(width, height);
  const rnd = noise(11);
  const cells = Math.ceil(width / 2) + 1;
  const flake = Array.from({ length: cells * (Math.ceil(height / 2) + 1) }, () => [rnd(), rnd(), rnd()]);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const vinyl = m[i + 1] / 255;
      const inPanel = m[i] > 127 && vinyl < 0.5;
      const [a, b, c] = flake[(y >> 1) * cells + (x >> 1)];
      const glint = inPanel && c > 0.93;
      if (glint) {
        const v = 70 + a * 150;
        col.data[i] = v; col.data[i + 1] = v * (0.94 + b * 0.06); col.data[i + 2] = v;
      }
      // fine engine-turned swirl in the silver vinyl
      const swirl = Math.sin(x * 0.45 + 4 * Math.sin(y * 0.13)) * Math.sin(y * 0.5 + 4 * Math.sin(x * 0.117));
      for (const [k, v] of [[0, 232], [1, 235], [2, 241]]) {
        col.data[i + k] += (v + swirl * 7 + (a - 0.5) * 10 - col.data[i + k]) * vinyl;
      }
      ormPx.data[i + 1] = vinyl > 0.5 ? 100 + swirl * 12 : glint ? 70 : inPanel ? 105 : 70;
      ormPx.data[i + 2] = vinyl > 0.5 ? 110 : glint ? 255 : inPanel ? 90 : 0;
      ormPx.data[i + 3] = 255;
      const tilt = glint ? 110 : inPanel ? 16 : vinyl > 0.5 ? 9 : 0;
      nPx.data[i] = 128 + (a - 0.5) * tilt;
      nPx.data[i + 1] = 128 + (b - 0.5) * tilt;
      nPx.data[i + 2] = 255;
      nPx.data[i + 3] = 255;
    }
  }
  color.g.putImageData(col, 0, 0);
  orm.g.putImageData(ormPx, 0, 0);
  normal.g.putImageData(nPx, 0, 0);
  return { map: texture(color.canvas, true), orm: texture(orm.canvas), normal: texture(normal.canvas) };
};
