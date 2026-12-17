"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry, Line, LineDashedMaterial } from "three";
import { neutral } from "@/config/tokens";
import { cameraRig } from "@/lib/camera/rig";
import { ramp, smooth } from "@/lib/state/machine";
import { routePoints } from "@/lib/world/path";
import { DataHall } from "./DataHall";
import { Network } from "./Network";

/**
 * The table's fixed set: the network (router, tower, conduit), the data hall and a faint dashed line along the route.
 * The phones are in Phones.tsx; everything that moves is in scenes/.
 */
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
  // Only in wider shots: in close-ups it would run across the phone and the message.
  useFrame(({ camera }) => {
    const t = cameraRig.target;
    const d = Math.hypot(camera.position.x - t.x, camera.position.y - t.y, camera.position.z - t.z);
    const o = 0.35 * smooth(ramp(d, 9, 18));
    line.visible = o > 0.005;
    (line.material as LineDashedMaterial).opacity = o;
  });
  return <primitive object={line} />;
}

export function StaticSet() {
  return (
    // Small parts may be skipped in wide shots on lower quality (lib/three/shadowDetail.ts).
    <group userData={{ detail: true }}>
      <Network />
      <DataHall />
      <RouteLine />
    </group>
  );
}
