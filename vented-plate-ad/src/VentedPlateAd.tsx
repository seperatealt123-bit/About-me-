import type { ReactNode } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { Asset, Available, useHas } from "./assets";
import { Endcard } from "./scenes/Endcard";
import { Hook } from "./scenes/Hook";
import { Mayor } from "./scenes/Mayor";
import { Pivot } from "./scenes/Pivot";
import { Price } from "./scenes/Price";
import { Stamp } from "./scenes/Stamp";
import { Switch } from "./scenes/Switch";
import { FPS, spec, type Scene } from "./spec";
import { C } from "./three/kit";
import { Hud, Line3D } from "./three/Text3D";

export type AdProps = {
  /** filled in by calculateMetadata: files found under public/ */
  available: string[];
  /** scene ids that should play their `asset` file from scenes.json instead of the built-in 3D scene */
  useAsset: string[];
};

const SCENES: Record<string, React.FC> = {
  hook: Hook, mayor: Mayor, stamp: Stamp, pivot: Pivot, price: Price, switch: Switch, endcard: Endcard,
};

/** Frames into the scene at which the sound effect lands, to match the animation. */
const SFX: Record<string, { at: number; volume: number }> = {
  hook: { at: 0, volume: 0.5 },
  mayor: { at: 2, volume: 0.6 },
  stamp: { at: 5, volume: 0.9 },
  pivot: { at: 0, volume: 0.45 },
  price: { at: 2, volume: 0.6 },
  switch: { at: 20, volume: 0.35 },
};

/** Headline lines laid over each scene. Stamp and price carry their text on the 3D prop itself. */
const Headline: React.FC<{ scene: Scene }> = ({ scene }) => {
  const { width, height } = useVideoConfig();
  const tall = height > width * 1.2;
  const [a, b, c] = scene.onScreenText;
  let lines: ReactNode = null;
  if (scene.id === "hook") {
    lines = <Line3D text={a} top={tall ? 170 : 80} max={tall ? 250 : 150} rows={tall ? 2 : 1} delay={-7} />;
  } else if (scene.id === "mayor" || scene.id === "switch") {
    lines = (
      <>
        <Line3D text={a} top={tall ? 170 : 80} max={tall ? 200 : 115} delay={scene.id === "mayor" ? 0 : 2} />
        <Line3D text={b} top={tall ? 330 : 200} max={tall ? 250 : 125} color={C.yellow} delay={scene.id === "mayor" ? 10 : 14} />
      </>
    );
  } else if (scene.id === "pivot") {
    lines = (
      <>
        <Line3D text={a} top={tall ? 180 : 80} max={tall ? 200 : 120} delay={20} />
        <Line3D text={b} top={tall ? 375 : 205} max={tall ? 250 : 130} color={C.yellow} delay={28} />
      </>
    );
  } else if (scene.id === "endcard") {
    // Nothing animates in here: the whole card is readable for all three seconds.
    lines = (
      <>
        <Line3D text={a} top={tall ? 1130 : 610} max={tall ? 170 : 130} still />
        <Line3D text={b} top={tall ? 1290 : 745} max={tall ? 150 : 110} color={C.yellow} still />
        <Line3D text={c} top={tall ? 1460 : 895} max={tall ? 60 : 52} rows={2} still />
      </>
    );
  }
  return lines ? <Hud>{lines}</Hud> : null;
};

const Player: React.FC<{ scene: Scene; useAsset: boolean }> = ({ scene, useAsset }) => {
  const has = useHas();
  const Visual = SCENES[scene.id];
  const vo = `audio/vo_${scene.id}.wav`;
  const sfx = scene.sfx && ["wav", "mp3"].map((e) => `audio/sfx/${scene.sfx}.${e}`).find(has);
  const cue = SFX[scene.id] ?? { at: 0, volume: 0.6 };
  return (
    <AbsoluteFill style={{ backgroundColor: C.sky }}>
      {useAsset || !Visual ? <Asset path={scene.asset} fit="cover" /> : <Visual />}
      <Headline scene={scene} />
      {has(vo) ? <Audio src={staticFile(vo)} /> : null}
      {sfx ? <Sequence from={cue.at} layout="none"><Audio src={staticFile(sfx)} volume={cue.volume} /></Sequence> : null}
    </AbsoluteFill>
  );
};

export const VentedPlateAd: React.FC<AdProps> = ({ available, useAsset }) => (
  <Available.Provider value={available}>
    <AbsoluteFill>
      {spec.scenes.map((scene) => (
        <Sequence key={scene.id} name={scene.id} from={scene.start * FPS} durationInFrames={scene.duration * FPS}>
          <Player scene={scene} useAsset={useAsset.includes(scene.id)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  </Available.Provider>
);
