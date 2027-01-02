import { createContext, useContext, type CSSProperties } from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile } from "remotion";
import { publicPath } from "./spec";

/** Paths under public/ that were found when the composition loaded. */
export const Available = createContext<string[]>([]);

export const useHas = () => {
  const list = useContext(Available);
  return (path: string) => list.includes(publicPath(path));
};

const isVideo = (path: string) => /\.(mp4|mov|webm)$/i.test(path);

/** A scene asset, or a flat grey card with its name if the file is missing. */
export const Asset: React.FC<{ path: string; fit: "cover" | "contain"; style?: CSSProperties }> = ({ path, fit, style }) => {
  const has = useHas();
  const src = publicPath(path);
  const box: CSSProperties = { width: "100%", height: "100%", objectFit: fit, ...style };
  if (!has(src)) {
    return (
      <AbsoluteFill style={{
        backgroundColor: "#9a9a9a", color: "#1a1a1a", alignItems: "center", justifyContent: "center",
        fontFamily: "monospace", fontWeight: 700, fontSize: 38, textAlign: "center", wordBreak: "break-all", padding: 40, ...style,
      }}>
        {src.split("/").pop()}
      </AbsoluteFill>
    );
  }
  return isVideo(src)
    ? <OffthreadVideo src={staticFile(src)} muted style={box} />
    : <Img src={staticFile(src)} style={box} />;
};
