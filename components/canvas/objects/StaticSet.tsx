"use client";

import { useEffect, useMemo } from "react";
import { BufferGeometry, Line, LineDashedMaterial } from "three";
import { neutral } from "@/config/tokens";
import { PHONE, WORLD, type Vec3 } from "@/config/world";
import { routePoints } from "@/lib/world/path";

/**
 * Phase 1 stand-ins for the miniature world (docs/BLUEPRINT.md §13): plain shapes at the final sizes and anchors.
 * All neutral: soft white, light grey, pale clay and graphite. Only the message is coloured and glossy.
 */
const SHELL = "#f3f2ee";
const MATTE = { roughness: 0.82, metalness: 0 } as const;
/** Machinery (scanner arch): darker than the shell, lighter than graphite so it never reads as a hole. */
const MACHINE = "#8d949b";

function Box({ size, at, color = SHELL, rotY = 0 }: { size: Vec3; at: Vec3; color?: string; rotY?: number }) {
  return (
    <mesh position={at} rotation-y={rotY} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} {...MATTE} />
    </mesh>
  );
}

/** A phone lying screen-up: a hollow tray (so we can look inside) with a key drawer. The glass is in Screens.tsx. */
export function PhoneBody({ at }: { at: Vec3 }) {
  const { width: w, thickness: t, length: l, wall } = PHONE;
  const [x, , z] = at;
  return (
    <group position={[x, 0, z]}>
      <Box size={[w, wall, l]} at={[0, wall / 2, 0]} />
      <Box size={[wall, t, l]} at={[-(w - wall) / 2, t / 2, 0]} />
      <Box size={[wall, t, l]} at={[(w - wall) / 2, t / 2, 0]} />
      <Box size={[w - 2 * wall, t, wall]} at={[0, t / 2, -(l - wall) / 2]} />
      <Box size={[w - 2 * wall, t, wall]} at={[0, t / 2, (l - wall) / 2]} />
      {/* Key drawer: where the private keys live. */}
      <Box size={[0.95, 0.2, 0.75]} at={[0.85, wall + 0.1, -2.2]} color={neutral.card} />
    </group>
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

/** The data hall: an open-roofed illustration (WhatsApp's real server design is not public). */
function Hall() {
  const [cx, , cz] = WORLD.hall.center;
  const [sx, , sz] = WORLD.hall.size;
  const c = WORLD.conveyor;
  const racks = [18.1, 19.2, 20.3, 21.4, 26.3];
  const [shx, , shz] = WORLD.shelf.center;
  const [kx, , kz] = WORLD.keyStore;
  const sideLen = sz / 2 - 0.9;
  return (
    <group>
      <Box size={[sx, 0.15, sz]} at={[cx, 0.075, cz]} color={neutral.clay} />
      <Box size={[sx, 2.6, 0.2]} at={[cx, 1.3, cz - sz / 2]} />
      {[cx - sx / 2, cx + sx / 2].map((wx) =>
        [-1, 1].map((side) => (
          <Box key={`${wx}${side}`} size={[0.2, 1.0, sideLen]} at={[wx, 0.5, cz + side * (0.9 + sideLen / 2)]} />
        )),
      )}
      {racks.map((rx) => (
        <Box key={rx} size={[0.9, 2.1, 0.8]} at={[rx, 1.05, cz - sz / 2 + 0.6]} color={neutral.card} />
      ))}
      {/* Conveyor */}
      <Box size={[c.to - c.from, c.top, 1.0]} at={[(c.from + c.to) / 2, c.top / 2, c.z]} color={neutral.card} />
      {/* Scanner arch */}
      <Box size={[0.22, 2.3, 0.22]} at={[WORLD.scannerX, 1.15, -0.8]} color={MACHINE} />
      <Box size={[0.22, 2.3, 0.22]} at={[WORLD.scannerX, 1.15, 0.8]} color={MACHINE} />
      <Box size={[0.34, 0.28, 1.84]} at={[WORLD.scannerX, 2.3, 0]} color={MACHINE} />
      {/* Shelf for capsules that wait */}
      <Box size={[2.4, 0.1, 0.95]} at={[shx, WORLD.shelf.top - 0.05, shz]} />
      {[-1.1, 1.1].map((dx) => (
        <Box key={dx} size={[0.1, WORLD.shelf.top - 0.1, 0.8]} at={[shx + dx, (WORLD.shelf.top - 0.1) / 2, shz]} />
      ))}
      {/* Public key store */}
      <Box size={[1.5, 1.0, 1.0]} at={[kx, 0.5, kz]} color={neutral.card} />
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
      <PhoneBody at={WORLD.yourPhone} />
      <PhoneBody at={WORLD.friendPhone} />
      <Router />
      <Tower />
      <Conduit />
      <Hall />
      <RouteLine />
    </>
  );
}
