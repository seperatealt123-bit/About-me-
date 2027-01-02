/** The wind, as plain functions of the frame, so everything in the scene is pushed by the same gusts. */
const bump = (f: number, at: number, rise: number, fall: number) => {
  const d = f < at ? (at - f) / rise : (f - at) / fall;
  return Math.exp(-d * d * 1.6);
};
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** 0.5 = steady breeze, about 1.4 at the whoosh on frame 13. */
export const gust = (f: number) => 0.55 + 0.85 * bump(f, 13, 7, 11) + 0.3 * bump(f, 47, 9, 12) + 0.35 * bump(f, 76, 10, 14);

/** Distance blown by frame f: steady drift plus a shove on every gust. */
export const blown = (f: number) => f * 0.3 + 7 * ease((f - 5) / 20) + 2.4 * ease((f - 38) / 22) + 2.4 * ease((f - 66) / 24);

/** Fast rattle, scaled by the gust. Different seeds keep parts out of step. */
export const rattle = (f: number, seed = 0) =>
  gust(f) * (Math.sin(f * 2.1 + seed) * 0.6 + Math.sin(f * 1.27 + seed * 2.3) * 0.4);

/** Slow sway for things with mass. */
export const sway = (f: number, seed = 0) => gust(f) + Math.sin(f * 0.24 + seed) * 0.2 + Math.sin(f * 0.53 + seed * 1.7) * 0.1;

/** Springy kick from the gust: starts at frame 8, settled by frame 30. */
export const kick = (f: number) => (f <= 8 ? 0 : Math.exp(-(f - 8) / 6) * Math.sin((f - 8) * 0.62));
