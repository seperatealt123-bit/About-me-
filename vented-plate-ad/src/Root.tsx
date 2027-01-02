import { Composition, staticFile } from "remotion";
import { VentedPlateAd, type AdProps } from "./VentedPlateAd";
import { candidates, checkTimings, FPS, spec } from "./spec";

const exists = async (path: string) => {
  const res = await fetch(staticFile(path), { method: "HEAD" }).catch(() => null);
  return Boolean(res?.ok);
};

export const Root: React.FC = () => (
  <Composition
    id="VentedPlateAd"
    component={VentedPlateAd}
    width={spec.format.width}
    height={spec.format.height}
    fps={FPS}
    durationInFrames={spec.format.durationSeconds * FPS}
    defaultProps={{ available: [], useAsset: [] } as AdProps}
    calculateMetadata={async ({ props }) => {
      checkTimings();
      const wanted = candidates(props.useAsset);
      const found = await Promise.all(wanted.map(exists));
      const available = wanted.filter((_, i) => found[i]);
      // An .mp3 is only looked for when the .wav is not there.
      for (const wav of wanted.filter((c) => c.startsWith("audio/sfx/") && !available.includes(c))) {
        const mp3 = wav.replace(/wav$/, "mp3");
        if (await exists(mp3)) available.push(mp3);
      }
      return { props: { ...props, available } };
    }}
  />
);
