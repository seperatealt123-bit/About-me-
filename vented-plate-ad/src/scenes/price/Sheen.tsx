import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";

/**
 * Sweeps a soft diagonal band of light over everything inside it.
 * `at` is the band's position along the slanted x axis, in the space of each child mesh.
 */
export const Sheen: React.FC<{ at: number; width?: number; power?: number; children: ReactNode }> = ({
  at, width = 0.35, power = 1, children,
}) => {
  const ref = useRef<THREE.Group>(null);
  const uniforms = useMemo(() => ({ sheenAt: { value: 0 }, sheenWidth: { value: 1 }, sheenPower: { value: 1 } }), []);
  uniforms.sheenAt.value = at;
  uniforms.sheenWidth.value = width;
  uniforms.sheenPower.value = power;

  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (!material || material.userData.sheen) return;
      material.userData.sheen = true;
      material.customProgramCacheKey = () => "sheen";
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = `varying vec3 vSheen;\n${shader.vertexShader}`.replace(
          "#include <begin_vertex>", "#include <begin_vertex>\nvSheen = position;");
        shader.fragmentShader = `varying vec3 vSheen;\nuniform float sheenAt, sheenWidth, sheenPower;\n${shader.fragmentShader}`.replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          float band = (vSheen.x + vSheen.y * 0.45 - sheenAt) / sheenWidth;
          totalEmissiveRadiance += vec3(1.0, 0.97, 0.88) * sheenPower * exp(-band * band * 4.0);`);
      };
      material.needsUpdate = true;
    });
  });

  return <group ref={ref}>{children}</group>;
};
