import { useCurrentFrame } from "remotion";
import { StampScene } from "./stamp/StampScene";

export const Stamp: React.FC = () => <StampScene frame={useCurrentFrame()} />;
