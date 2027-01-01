/** The mayor's performance: every animated channel, one value per frame of the 120-frame scene. */
import { Easing, interpolate } from "remotion";

export const LENGTH = 120;
export const SLAMS = [2, 9];
/** "banned" in vo_mayor.wav */
export const BANNED = 54;

/**
 * Mouth openness per frame, from public/audio/vo_mayor.wav (python3: wave + numpy):
 * RMS of each 1/30 s window / its 95th percentile, minus a 0.06 noise floor, ^0.8,
 * release limited to x0.55 per frame, then smoothed [0.2, 0.6, 0.2] and normalised.
 */
const MOUTH = [
  0.23, 0.48, 0.43, 0.25, 0.33, 0.83, 0.86, 0.56, 0.33, 0.37, 0.66, 0.51, 0.32, 0.36, 0.42, 0.36, 0.55, 0.9, 0.99, 0.92,
  0.91, 0.81, 0.67, 0.6, 0.54, 0.45, 0.28, 0.15, 0.08, 0.05, 0.06, 0.17, 0.39, 0.81, 1, 0.81, 0.58, 0.41, 0.42, 0.33,
  0.19, 0.11, 0.12, 0.38, 0.73, 0.77, 0.73, 0.65, 0.42, 0.28, 0.31, 0.3, 0.51, 0.71, 0.62, 0.38, 0.36, 0.7, 0.74, 0.65,
  0.63, 0.62, 0.57, 0.37, 0.22, 0.27, 0.53, 0.68, 0.56, 0.39, 0.3, 0.41, 0.53, 0.43, 0.32, 0.23, 0.14, 0.09, 0.07, 0.04,
  0.02,
];
export const mouthAt = (f: number) => MOUTH[Math.max(0, Math.round(f))] ?? 0;

type Key = [frame: number, value: number];
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Held value that switches at each key. Feed it to `settle` to turn the switches into motion. */
const hold = (f: number, keys: Key[]) => keys.reduce((v, [t, next]) => (f >= t ? next : v), keys[0][1]);

/** Eased tween between keys; an ease per segment, default in-out. */
export const tween = (f: number, keys: Key[], eases: ((t: number) => number)[] = []) => {
  let i = 0;
  while (i < keys.length - 2 && f >= keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  return interpolate(f, [a[0], b[0]], [a[1], b[1]], { ...CLAMP, easing: eases[i] ?? Easing.inOut(Easing.quad) });
};

/** Spring that chases `target`: gives every channel its own lag, overshoot and settle. */
const settle = (target: (f: number) => number, omega = 0.6, zeta = 0.5) => {
  const out: number[] = [];
  const dt = 0.25;
  let x = target(-20);
  let v = 0;
  for (let f = -20; f < LENGTH; f += dt) {
    if (f >= 0 && Number.isInteger(f)) out.push(x);
    v += (omega * omega * (target(f) - x) - 2 * zeta * omega * v) * dt;
    x += v * dt;
  }
  return (f: number) => out[Math.min(LENGTH - 1, Math.max(0, Math.round(f)))];
};

/** Decaying wobble that starts at each slam. */
export const ring = (f: number, amp: number, freq: number, decay: number, hits = SLAMS) =>
  hits.reduce((sum, t) => (f < t ? sum : sum + amp * Math.exp(-decay * (f - t)) * Math.cos(freq * (f - t))), 0);

const IN = Easing.in(Easing.quad);
const OUT = Easing.out(Easing.quad);
const LINEAR = Easing.linear;

/** 0 = gavel on the block, 1 = cocked up by his shoulder. */
const gavelLift = (f: number) =>
  tween(f, [[-3, 1], [2, 0], [3, 0], [5.6, 0.86], [6.4, 0.86], [9, 0], [11, 0], [18, 1]], [IN, LINEAR, OUT, LINEAR, IN, LINEAR]);

const BLINKS = [14, 39, 66, 84, 106];
const blink = (f: number) =>
  Math.max(0, ...BLINKS.map((t) => interpolate(f, [t - 2, t, t + 1, t + 4], [0, 1, 1, 0], CLAMP)));

const springs = {
  // torso
  lean: settle((f) => hold(f, [[-20, 0.16], [3, -0.06], [7, 0.18], [12, 0], [26, 0.03], [47, -0.1], [51, 0.17], [60, 0.09], [79, -0.09]])),
  twist: settle((f) => hold(f, [[-20, -0.12], [14, 0.14], [27, -0.1], [47, 0.16], [51, -0.08], [79, 0.12]]), 0.45, 0.6),
  sway: settle((f) => hold(f, [[-20, 0.05], [3, 0.02], [12, -0.05], [27, 0.05], [50, -0.03], [79, 0.05]]), 0.4, 0.55),
  squash: settle((f) => hold(f, [[-20, -0.02], [1, -0.1], [3, 0.05], [8, -0.13], [10.5, 0], [47, 0.05], [51, -0.06], [55, 0], [79, 0.045]]), 0.9, 0.4),
  // head trails the chest
  nod: settle((f) => hold(f, [[-20, 0.06], [1, 0.16], [4, -0.06], [8, 0.2], [12, 0], [16, 0.1], [21, 0], [30, 0.07], [41, -0.04], [48, -0.12], [53, 0.16], [60, 0.04], [69, 0.08], [80, 0.0]]), 0.55, 0.45),
  turn: settle((f) => hold(f, [[-20, 0.1], [13, -0.2], [27, 0.24], [40, -0.16], [51, 0], [79, 0.24]]), 0.5, 0.6),
  tilt: settle((f) => hold(f, [[-20, 0], [14, 0.07], [28, -0.08], [51, 0], [79, -0.13]]), 0.45, 0.5),
  // face
  browUp: settle((f) => hold(f, [[-20, -0.05], [12, 0.2], [24, 0], [30, 0.14], [46, 0.24], [52, -0.07], [78, 0.05]]), 0.9, 0.5),
  browAngry: settle((f) => hold(f, [[-20, 0.34], [12, -0.06], [24, 0.14], [46, -0.1], [52, 0.42], [77, 0.1]]), 0.9, 0.55),
  /** one brow up, one down */
  browCock: settle((f) => hold(f, [[-20, 0], [80, 0.17]]), 0.6, 0.45),
  lid: settle((f) => hold(f, [[-20, 0.2], [12, 0.04], [26, 0.14], [46, 0], [52, 0.24], [79, 0.42]]), 0.9, 0.7),
  lookX: settle((f) => hold(f, [[-20, 0.06], [3, 0.02], [12, 0.03], [27, -0.05], [40, 0.04], [51, 0], [80, -0.07]]), 1.4, 0.9),
  lookY: settle((f) => hold(f, [[-20, -0.06], [11, 0], [80, -0.01]]), 1.4, 0.9),
  smirk: settle((f) => hold(f, [[-20, 0], [78, 1]]), 0.5, 0.5),
  /** narrow for the "ow" of TOWN, wide for "day" and "banned" */
  mouthWide: settle((f) => hold(f, [[-20, 0.9], [11, 0.6], [16, 1.1], [27, 0.85], [41, 1.1], [48, 0.9], [53, 1.25], [63, 0.85], [68, 0.6], [77, 1]]), 1.1, 0.8),
  // free hand: how far into each pose it is
  present: settle((f) => hold(f, [[-20, 0], [12, 1], [25, 0]]), 0.5, 0.6),
  wagging: settle((f) => hold(f, [[-20, 0], [43, 1], [78, 0]]), 0.5, 0.62),
  preen: settle((f) => hold(f, [[-20, 0], [79, 1]]), 0.42, 0.75),
  jab: settle((f) => hold(f, [[-20, 0], [47, -0.5], [51.5, 1], [57, 0.4], [78, 0]]), 0.9, 0.5),
};

const head = (f: number) => springs.nod(f) + springs.lean(f) + 0.05 * mouthAt(f);
/** Loose parts chase the head, so the difference is how far they are dragged behind it. */
const hatLag = settle(head, 0.62, 0.28);
const tacheLag = settle((f) => head(f) * 1.1 + 0.14 * mouthAt(f), 0.95, 0.2);
const tieLag = settle((f) => springs.lean(f) + springs.squash(f), 0.55, 0.22);
const ribbonLag = settle((f) => springs.twist(f) + springs.sway(f) * 2, 0.5, 0.2);

export type Pose = ReturnType<typeof poseAt>;

export const poseAt = (f: number) => {
  const open = mouthAt(f);
  const s = Object.fromEntries(Object.entries(springs).map(([k, v]) => [k, v(f)])) as Record<keyof typeof springs, number>;
  return {
    ...s,
    open,
    lid: Math.max(s.lid, blink(f)),
    squash: s.squash + open * 0.018,
    nod: s.nod + open * 0.05,
    browUp: s.browUp + open * 0.07,
    lift: gavelLift(f) + (f > 18 ? (open - 0.3) * 0.04 : 0),
    /** wag angle, biggest right on "banned" */
    wag: interpolate(f, [50, 54, 78, 82], [0, 0.5, 0.28, 0], CLAMP) * Math.sin(((f - 51) / 8) * Math.PI * 2),
    /** twiddling the end of his moustache */
    fiddle: s.preen * interpolate(f, [88, 94], [0, 1], CLAMP) * Math.sin(f * 0.55),
    /** one victorious twirl of the gavel, in turns */
    twirl: tween(f, [[83, 0], [87, 0.06], [99, -1.05], [104, -1]], [OUT, Easing.inOut(Easing.quad)]),
    hat: hatLag(f) - head(f),
    /** the hat leaves his head on each slam and drops back */
    hatHop: SLAMS.reduce((y, t) => y + Math.max(0, Math.sin(interpolate(f, [t, t + 6.5], [0, Math.PI], CLAMP))) * 0.24, 0),
    tache: tacheLag(f) - (head(f) * 1.1 + 0.14 * open),
    tie: tieLag(f) - (s.lean + s.squash),
    ribbon: ribbonLag(f) - (s.twist + s.sway * 2),
  };
};
