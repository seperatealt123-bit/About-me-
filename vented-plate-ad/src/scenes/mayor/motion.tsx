/** The mayor's performance: every animated channel, one value per frame, for both of his scenes. */
import { createContext, useContext } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { framesOf } from "../../spec";

export const LENGTH = framesOf("mayor");

/** False in the podium shot where he bans the plates, true in the one where he has changed his mind. */
export const Won = createContext(false);
/** Frame for the set and the crowd. Once he is won over it runs on far past the gavel slams, so nothing reacts to them. */
export const useStageFrame = () => useCurrentFrame() + (useContext(Won) ? 1000 : 0);

export const SLAMS = [2, 9];
/** "banned" in vo_mayor.wav */
export const BANNED = 27;

/**
 * Mouth openness per frame, from public/audio/vo_mayor.wav (python3: wave + numpy):
 * RMS of each 1/30 s window / its 95th percentile, minus a 0.06 noise floor, ^0.8,
 * release limited to x0.55 per frame, then smoothed [0.2, 0.6, 0.2] and normalised.
 */
const MOUTH = [
  0.05, 0.24, 0.5, 0.92, 1, 0.9, 0.74, 0.54, 0.54, 0.54, 0.48, 0.31, 0.17, 0.23, 0.66, 0.96, 0.95, 0.82, 0.68, 0.43,
  0.28, 0.27, 0.25, 0.42, 0.76, 0.87, 0.78, 0.5, 0.43, 0.81, 0.96, 0.83, 0.72, 0.65, 0.52, 0.37, 0.25, 0.16, 0.11, 0.09,
  0.1, 0.07, 0.04,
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

const BLINKS = [13, 42, 62, 88];
const blink = (f: number) =>
  Math.max(0, ...BLINKS.map((t) => interpolate(f, [t - 2, t, t + 1, t + 4], [0, 1, 1, 0], CLAMP)));

const springs = {
  // torso
  lean: settle((f) => hold(f, [[-20, 0.16], [3, -0.06], [7, 0.18], [12, 0], [20, -0.1], [24, 0.17], [33, 0.09], [52, -0.09]])),
  twist: settle((f) => hold(f, [[-20, -0.12], [20, 0.16], [24, -0.08], [52, 0.12]]), 0.45, 0.6),
  sway: settle((f) => hold(f, [[-20, 0.05], [3, 0.02], [12, -0.05], [23, -0.03], [52, 0.05]]), 0.4, 0.55),
  squash: settle((f) => hold(f, [[-20, -0.02], [1, -0.1], [3, 0.05], [8, -0.13], [10.5, 0], [20, 0.05], [24, -0.06], [28, 0], [52, 0.045]]), 0.9, 0.4),
  // head trails the chest
  nod: settle((f) => hold(f, [[-20, 0.06], [1, 0.16], [4, -0.06], [8, 0.2], [12, 0], [21, -0.12], [26, 0.16], [33, 0.04], [42, 0.08], [53, 0.0]]), 0.55, 0.45),
  turn: settle((f) => hold(f, [[-20, 0.1], [24, 0], [52, 0.24]]), 0.5, 0.6),
  tilt: settle((f) => hold(f, [[-20, 0], [24, 0], [52, -0.13]]), 0.45, 0.5),
  // face
  browUp: settle((f) => hold(f, [[-20, -0.05], [12, 0.2], [19, 0.24], [25, -0.07], [51, 0.05]]), 0.9, 0.5),
  browAngry: settle((f) => hold(f, [[-20, 0.34], [12, -0.06], [19, -0.1], [25, 0.42], [50, 0.1]]), 0.9, 0.55),
  /** one brow up, one down */
  browCock: settle((f) => hold(f, [[-20, 0], [53, 0.17]]), 0.6, 0.45),
  lid: settle((f) => hold(f, [[-20, 0.2], [12, 0.04], [19, 0], [25, 0.24], [52, 0.42]]), 0.9, 0.7),
  lookX: settle((f) => hold(f, [[-20, 0.06], [3, 0.02], [12, 0.03], [24, 0], [53, -0.07]]), 1.4, 0.9),
  lookY: settle((f) => hold(f, [[-20, -0.06], [11, 0], [53, -0.01]]), 1.4, 0.9),
  smirk: settle((f) => hold(f, [[-20, 0], [51, 1]]), 0.5, 0.5),
  /** wide for "banned" */
  mouthWide: settle((f) => hold(f, [[-20, 0.9], [11, 0.6], [21, 0.9], [26, 1.25], [36, 0.85], [41, 0.6], [50, 1]]), 1.1, 0.8),
  // free hand: how far into each pose it is
  present: () => 0,
  wagging: settle((f) => hold(f, [[-20, 0], [10, 1], [51, 0]]), 0.5, 0.62),
  preen: settle((f) => hold(f, [[-20, 0], [52, 1]]), 0.42, 0.75),
  jab: settle((f) => hold(f, [[-20, 0], [20, -0.5], [24.5, 1], [30, 0.4], [51, 0]]), 0.9, 0.5),
};

const head = (f: number) => springs.nod(f) + springs.lean(f) + 0.05 * mouthAt(f);
/** Loose parts chase the body, so the difference is how far they are dragged behind it. */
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
    wag: interpolate(f, [23, 27, 51, 55], [0, 0.5, 0.28, 0], CLAMP) * Math.sin(((f - 24) / 8) * Math.PI * 2),
    /** one victorious twirl of the gavel, in turns */
    twirl: tween(f, [[64, 0], [68, 0.06], [80, -1.05], [85, -1]], [OUT, Easing.inOut(Easing.quad)]),
    tache: tacheLag(f) - (head(f) * 1.1 + 0.14 * open),
    tie: tieLag(f) - (s.lean + s.squash),
    ribbon: ribbonLag(f) - (s.twist + s.sway * 2),
  };
};

/** Second scene: a wary look at the plate, then a big grin, the plate goes up and so does his thumb. */
export const TURN = 20;
const sway = (f: number, speed: number, amp: number) => Math.sin(f * speed) * amp * interpolate(f, [TURN, TURN + 12], [0, 1], CLAMP);
const won = {
  joy: settle((f) => hold(f, [[-20, 0], [TURN, 1]]), 0.55, 0.5),
  up: settle((f) => hold(f, [[-20, 0], [TURN - 2, -0.18], [TURN + 2, 1]]), 0.5, 0.48),
  thumb: settle((f) => hold(f, [[-20, 0], [TURN + 10, 1]]), 0.6, 0.5),
  squash: settle((f) => hold(f, [[-20, 0], [TURN - 3, -0.1], [TURN + 1, 0.09], [TURN + 7, 0]]), 0.8, 0.4),
  turn: settle((f) => hold(f, [[-20, 0.4], [TURN, 0.02], [TURN + 34, 0.16], [TURN + 50, -0.02]]), 0.5, 0.6),
};
export const wonPoseAt = (f: number): Pose & { up: number; thumb: number } => {
  const joy = won.joy(f);
  return {
    ...poseAt(LENGTH - 1),
    lean: 0.06 - joy * 0.08, twist: 0.1 - joy * 0.1 + sway(f, 0.2, 0.05), sway: sway(f, 0.2, 0.05), squash: won.squash(f) + sway(f, 0.4, 0.012),
    nod: 0.1 - joy * 0.12 + sway(f, 0.4, 0.03), turn: won.turn(f), tilt: -0.08 + joy * 0.1 + sway(f, 0.2, 0.05),
    browUp: 0.02 + joy * 0.13, browAngry: 0.16 - joy * 0.28, browCock: 0.12 * (1 - joy),
    lid: Math.max(0.24 - joy * 0.16, ...[9, TURN + 22, TURN + 52].map((t) => interpolate(f, [t - 2, t, t + 1, t + 4], [0, 1, 1, 0], CLAMP))),
    lookX: 0.07 * (1 - joy), lookY: -0.03 * (1 - joy), smirk: joy, mouthWide: 0.8 + joy * 0.35, open: Math.max(0, joy) * 0.62 + sway(f, 0.5, 0.06),
    tache: 0, tie: sway(f - 4, 0.4, 0.03), ribbon: sway(f - 4, 0.2, 0.06), present: 0, wagging: 0, preen: 0, wag: 0, jab: 0,
    up: won.up(f), thumb: won.thumb(f),
  };
};
