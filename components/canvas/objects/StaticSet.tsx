"use client";

import { useEffect, useMemo } from "react";
import { BufferGeometry, Line, LineDashedMaterial } from "three";
import { neutral } from "@/config/tokens";
import { WORLD, type Vec3 } from "@/config/world";
import { routePoints } from "@/lib/world/path";
import { DataHall } from "./DataHall";

/**
 * Phase 1 stand-ins for the miniature world (docs/BLUEPRINT.md §13): plain shapes at the final sizes and anchors.
 * All neutral: soft white, light grey, pale clay and graphite. Only the message is coloured and glossy.
 */
const SHELL = "#f3f2ee";
const MATTE = { roughness: 0.82, metalness: 0 } as const;

function Box({ size, at, color = SHELL, rotY = 0 }: { size: Vec3; at: Vec3; color?: string; rotY?: number }) {
  return (
    <mesh position={at} rotation-y={rotY} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} {...MATTE} />
    </mesh>
  );
}

function Tower() {
  const [x, , z] = WORLD.tower.base;
  const h = WORLD.tower.height;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow rotation-y={Math.PI / 4}>
        <cylinderGeometry args={[0.18, 0.72, h, 4, 1]} />
        <meshStandardMaterial color={SHELL} {...MATTE} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return <Box key={i} size={[0.3, 1.1, 0.12]} at={[Math.sin(a) * 0.38, h - 0.9, Math.cos(a) * 0.38]} rotY={a} color={neutral.card} />;
      })}
      <Box size={[1.8, 0.12, 1.8]} at={[0, 0.06, 0]} color={neutral.card} />
    </group>
  );
}

function Router() {
  const [x, , z] = WORLD.wifiRouter;
  return (
    <group position={[x, 0, z]}>
      <Box size={[1.3, 0.32, 0.85]} at={[0, 0.16, 0]} />
      {[-0.42, 0.42].map((dx) => (
        <mesh key={dx} position={[dx, 0.75, -0.3]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.9, 8]} />
          <meshStandardMaterial color={neutral.card} {...MATTE} />
        </mesh>
      ))}
    </group>
  );
}

/** The fibre conduit: an open-topped channel, so the capsule stays visible inside it. */
function Conduit() {
  const [x0, , z0] = WORLD.conduit.from;
  const [x1, , z1] = WORLD.conduit.to;
  const len = Math.hypot(x1 - x0, z1 - z0);
  const rot = -Math.atan2(z1 - z0, x1 - x0);
  return (
    <group position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]} rotation-y={rot}>
      <Box size={[len, 0.1, 1.5]} at={[0, 0.05, 0]} color={neutral.card} />
      <Box size={[len, 0.62, 0.1]} at={[0, 0.31, -0.72]} />
      <Box size={[len, 0.62, 0.1]} at={[0, 0.31, 0.72]} />
    </group>
  );
}

function RouteLine() {
  const line = useMemo(() => {
    const geo = new BufferGeometry().setFromPoints(routePoints(200));
    const mat = new LineDashedMaterial({ color: neutral.graphite, dashSize: 0.28, gapSize: 0.22, transparent: true, opacity: 0.35 });
    const l = new Line(geo, mat);
    l.computeLineDistances();
    return l;
  }, []);
  useEffect(
    () => () => {
      line.geometry.dispose();
      (line.material as LineDashedMaterial).dispose();
    },
    [line],
  );
  return <primitive object={line} />;
}

export function StaticSet() {
  return (
    <>
      <Router />
      <Tower />
      <Conduit />
      <DataHall />
      <RouteLine />
    </>
  );
}
