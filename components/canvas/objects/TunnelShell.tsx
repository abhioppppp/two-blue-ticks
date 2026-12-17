"use client";

import { useEffect, useMemo, type Ref } from "react";
import { DoubleSide, LatheGeometry, MeshPhysicalMaterial, MeshStandardMaterial, TorusGeometry, Vector2, type Group } from "three";
import { neutral } from "@/config/tokens";

/**
 * The transport tunnel (scenes 4 and 5): a second, clear shell round the capsule that only the server opens
 * (docs/BLUEPRINT.md §13). Two frosted halves, each with a pale seam ring; built along +Y and turned onto the X axis
 * like the capsule. Its material is shared so the caller can fade it.
 */
export const SHELL = { radius: 0.64, barrel: 0.8 } as const;

function profile(): Vector2[] {
  const pts: Vector2[] = [new Vector2(SHELL.radius, 0)];
  for (let i = 0; i <= 18; i++) {
    const a = (Math.PI / 2) * (i / 18);
    pts.push(new Vector2(Math.max(1e-4, SHELL.radius * Math.cos(a)), SHELL.barrel + SHELL.radius * Math.sin(a)));
  }
  return pts;
}

export function useShellMaterial() {
  return useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: "#ffffff",
        roughness: 0.22,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        side: DoubleSide,
        envMapIntensity: 1.6,
      }),
    [],
  );
}

export function TunnelShellModel({ left, right, glass }: { left: Ref<Group>; right: Ref<Group>; glass: MeshPhysicalMaterial }) {
  const geo = useMemo(() => ({ half: new LatheGeometry(profile(), 56), ring: new TorusGeometry(SHELL.radius, 0.026, 10, 56) }), []);
  const ringMat = useMemo(() => new MeshStandardMaterial({ color: neutral.plaster, roughness: 0.45, transparent: true }), []);
  useEffect(
    () => () => {
      geo.half.dispose();
      geo.ring.dispose();
      ringMat.dispose();
    },
    [geo, ringMat],
  );
  const half = (side: 1 | -1, ref: Ref<Group>) => (
    <group ref={ref}>
      <group rotation-z={-side * (Math.PI / 2)}>
        <mesh geometry={geo.half} material={glass} renderOrder={2} />
        <mesh geometry={geo.ring} material={ringMat} rotation-x={Math.PI / 2} position-y={0.01} />
      </group>
    </group>
  );
  return (
    <>
      {half(-1, left)}
      {half(1, right)}
    </>
  );
}
