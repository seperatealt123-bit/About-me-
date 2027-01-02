import { C } from "../../three/kit";
import { Logo3D } from "../../three/logo";
import { Sheen } from "./Sheen";

/** The WCM logo as a stacked die-cut sign, about 5.6 wide and 4.5 tall, front toward +z. */
export const LogoSign: React.FC<{ sheen: number }> = ({ sheen }) => (
  <Sheen at={sheen} width={0.55} power={0.5}>
    <group position={[0, 0, -0.62]}><Logo3D width={5} depth={0.24} grow={0.27} color={C.blue} /></group>
    <group position={[0, 0, -0.2]}><Logo3D width={5} depth={0.2} grow={0.13} color={C.ink} /></group>
    <group position={[0, 0, 0.1]}><Logo3D width={5} depth={0.3} grow={0.035} color={C.white} /></group>
  </Sheen>
);
