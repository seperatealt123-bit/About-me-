/** Record-scratch and whip-pan treatment, done as SVG filters over whatever is inside. */
import { useId, type ReactNode } from "react";
import { AbsoluteFill, random, useVideoConfig } from "remotion";

export type GlitchProps = {
  /** sideways slip in frame widths; wraps round so no gap shows */
  slip?: number;
  /** colour split, px */
  split?: number;
  /** torn-slice displacement, px */
  tear?: number;
  /** sideways motion blur, px */
  blur?: number;
  saturation?: number;
  /** degrees, like a turntable being dragged */
  turn?: number;
  seed?: string;
  children: ReactNode;
};

const SLICES = 8;

export const Glitch: React.FC<GlitchProps> = ({ slip = 0, split = 0, tear = 0, blur = 0, saturation = 1, turn = 0, seed = "", children }) => {
  const { width, height } = useVideoConfig();
  const id = `glitch-${useId().replace(/[^a-z0-9]/gi, "")}`;
  const active = slip || split || tear || blur || saturation !== 1;
  const dx = ((slip % 1) + 1) % 1 * width;
  const zoom = 1 + (Math.sin((Math.abs(turn) * Math.PI) / 180) * Math.max(height / width, width / height));
  // The blur and the split fade out at the sides; a sideways stretch pushes that out of frame.
  const stretch = 1 + (5 * blur + 3 * split) / width;
  const bands = Array.from({ length: SLICES }, (_, i) => {
    const y = ((i + random(`gy${seed}${i}`) * 0.7) / SLICES) * height;
    return { y, h: height * (0.02 + 0.07 * random(`gh${seed}${i}`)), push: random(`gp${seed}${i}`) * 2 - 1 };
  });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {active ? (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feOffset in="SourceGraphic" dx={dx} result="a" />
            <feOffset in="SourceGraphic" dx={dx - width} result="b" />
            <feMerge result="pic"><feMergeNode in="a" /><feMergeNode in="b" /></feMerge>
            {tear ? (
              <>
                <feFlood floodColor="rgb(128,128,128)" result="flat" />
                {bands.map(({ y, h, push }, i) => (
                  <feFlood key={i} x={0} y={y} width={width} height={h} floodColor={`rgb(${Math.round(128 + push * 127)},128,128)`} result={`s${i}`} />
                ))}
                <feMerge result="map">
                  <feMergeNode in="flat" />
                  {bands.map((_, i) => <feMergeNode key={i} in={`s${i}`} />)}
                </feMerge>
                <feDisplacementMap in="pic" in2="map" scale={tear * 2} xChannelSelector="R" yChannelSelector="G" result="torn" />
                <feMerge result="pic2"><feMergeNode in="pic" /><feMergeNode in="torn" /></feMerge>
              </>
            ) : <feOffset in="pic" result="pic2" />}
            <feColorMatrix in="pic2" type="saturate" values={String(saturation)} result="grey" />
            <feColorMatrix in="grey" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red0" />
            <feColorMatrix in="grey" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cyan0" />
            <feOffset in="red0" dx={split} result="red" />
            <feOffset in="cyan0" dx={-split} result="cyan" />
            <feBlend in="red" in2="cyan" mode="screen" result="both" />
            <feGaussianBlur in="both" stdDeviation={`${blur} 0`} result="soft" />
            <feMerge><feMergeNode in="both" /><feMergeNode in="soft" /></feMerge>
          </filter>
        </svg>
      ) : null}
      <AbsoluteFill style={{ filter: active ? `url(#${id})` : undefined, transform: active || turn ? `scaleX(${stretch}) rotate(${turn}deg) scale(${zoom})` : undefined }}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Vinyl grooves with a sheen that turns with the drag. */
export const Grooves: React.FC<{ opacity: number; turn: number }> = ({ opacity, turn }) => {
  const { width, height } = useVideoConfig();
  const d = Math.hypot(width, height) * 1.1;
  const disc = { position: "absolute", left: (width - d) / 2, top: (height - d) / 2, width: d, height: d, borderRadius: "50%" } as const;
  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden" }}>
      <div style={{ ...disc, background: "repeating-radial-gradient(circle, rgba(10,8,24,0) 0 13px, rgba(10,8,24,.55) 17px 20px, rgba(255,255,255,.18) 22px 23px, rgba(10,8,24,0) 26px)" }} />
      <div style={{ ...disc, transform: `rotate(${turn * 9}deg)`, background: "conic-gradient(rgba(255,255,255,0) 0deg, rgba(255,255,255,.55) 24deg, rgba(255,255,255,0) 50deg 180deg, rgba(255,255,255,.55) 204deg, rgba(255,255,255,0) 230deg)" }} />
    </AbsoluteFill>
  );
};
