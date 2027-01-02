import raw from "../scenes.json";

export type Scene = {
  id: string;
  start: number;
  duration: number;
  visual: string;
  asset: string;
  onScreenText: string[];
  voiceover: string | null;
  sfx: string | null;
};

export const spec = raw as Omit<typeof raw, "scenes"> & { scenes: Scene[] };
export const FPS = spec.format.fps;

/** Scene length in frames. */
export const framesOf = (id: string) => spec.scenes.find((s) => s.id === id)!.duration * FPS;

/** Safe margin on all four sides, px. */
export const SAFE = 80;

/** Strip the leading slash: scenes.json uses /assets/x, staticFile wants assets/x. */
export const publicPath = (p: string) => p.replace(/^\//, "");

/** Everything this render may load from public/, whether or not it exists. */
export const candidates = (useAsset: string[]) => [
  ...spec.scenes.filter((s) => useAsset.includes(s.id)).map((s) => s.asset),
  ...spec.scenes.filter((s) => s.voiceover).map((s) => `audio/vo_${s.id}.wav`),
  ...spec.scenes.flatMap((s) => (s.sfx ? [`audio/sfx/${s.sfx}.wav`] : [])),
].map(publicPath);

/** Fail the render, with a reason, if the timings stop adding up. */
export const checkTimings = () => {
  let cursor = 0;
  for (const s of spec.scenes) {
    if (s.start !== cursor) throw new Error(`scenes.json: "${s.id}" starts at ${s.start}s, expected ${cursor}s`);
    if (s.duration < 2) throw new Error(`scenes.json: "${s.id}" is under the 2s on-screen text minimum`);
    cursor += s.duration;
  }
  if (cursor !== spec.format.durationSeconds) {
    throw new Error(`scenes.json: scenes add up to ${cursor}s, format says ${spec.format.durationSeconds}s`);
  }
  if (spec.scenes[spec.scenes.length - 1].duration < 3) throw new Error("scenes.json: end card must hold for 3s");
};
