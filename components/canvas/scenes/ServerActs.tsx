"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CapsuleGeometry,
  CircleGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MILESTONES as M } from "@/config/journey";
import { meaning, neutral } from "@/config/tokens";
import { ANCHORS, WORLD } from "@/config/world";
import { journey } from "@/lib/journey/runtime";
import { leaveAt, ramp, receiptAt, smooth } from "@/lib/state/machine";
import { receiptPosition, waitingCopyAt } from "@/lib/world/path";
import { useMessageStore } from "@/stores/message";

/** Receipts are scaled up so they read in the wide shots where they travel. */
const RECEIPT_SCALE = 1.6;

const tmp = new Vector3();
const ahead = new Vector3();

/**
 * Scenes 5 to 7 around the server: the waiting copy kept until delivery, the notification that wakes your friend's
 * phone (offline case) and the receipts that race home in blue: a hollow ring for delivery, a filled pulse for read.
 */
export function ServerActs() {
  const copy = useRef<Group>(null);
  const card = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const pulse = useRef<Mesh>(null);

  const parts = useMemo(
    () => ({
      g: {
        copy: new CapsuleGeometry(0.42, 1.24, 8, 28).rotateZ(Math.PI / 2),
        copyBand: new TorusGeometry(0.44, 0.035, 8, 36).rotateY(Math.PI / 2),
        card: new RoundedBoxGeometry(1.0, 0.07, 0.62, 3, 0.03),
        dot: new CircleGeometry(0.09, 20).rotateX(-Math.PI / 2),
        bar: new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        ring: new TorusGeometry(0.38, 0.1, 16, 40),
        pulse: new SphereGeometry(0.36, 32, 20),
      },
      m: {
        copy: new MeshPhysicalMaterial({ color: meaning.violet, transparent: true, opacity: 0.42, roughness: 0.4, depthWrite: false }),
        card: new MeshStandardMaterial({ color: "#ffffff", roughness: 0.45 }),
        line: new MeshStandardMaterial({ color: neutral.line, roughness: 0.6 }),
        avatar: new MeshStandardMaterial({ color: neutral.clay, roughness: 0.6 }),
        blue: new MeshPhysicalMaterial({ color: meaning.blue, roughness: 0.25, clearcoat: 0.7, clearcoatRoughness: 0.15 }),
      },
    }),
    [],
  );
  useEffect(
    () => () => {
      Object.values(parts.g).forEach((g) => g.dispose());
      Object.values(parts.m).forEach((m) => m.dispose());
    },
    [parts],
  );

  useFrame(() => {
    const j = journey.j;
    const override = useMessageStore.getState().override;

    // The server's waiting copy: still violet (still locked), gone once the delivery receipt comes back.
    const c = copy.current;
    if (c) {
      const fade = 1 - smooth(ramp(j, M.delivered, M.copyGone));
      c.visible = j >= leaveAt(override) && j < M.copyGone;
      c.position.set(...waitingCopyAt(override));
      parts.m.copy.opacity = 0.42 * fade;
    }

    // The notification: it says only that something arrived; the words stay locked.
    const n = card.current;
    if (n) {
      const t = smooth(ramp(j, M.notifySent, M.notifyArrive));
      n.visible = override !== true && j >= M.notifySent && j < M.notifyArrive;
      const from = ANCHORS.atScanner;
      const to = WORLD.friendPhone;
      tmp.set(from[0] + (to[0] - from[0]) * t, 2.2 + Math.sin(Math.PI * t) * 3.2 - t * 1.4, from[2] + (to[2] - from[2]) * t);
      n.position.copy(tmp);
      // Banks into the turn and levels out to land face up.
      n.rotation.set(0.35 * Math.sin(Math.PI * t), 0, -0.4 * Math.sin(Math.PI * t));
      n.scale.setScalar(1.4);
    }

    // Receipts travel home along the route; the ring flies like a hoop, facing where it is going.
    const r = receiptAt(j);
    if (ring.current) {
      ring.current.visible = r?.kind === "delivery";
      if (r?.kind === "delivery") {
        receiptPosition(r.at, ring.current.position);
        receiptPosition(Math.max(0, r.at - 0.01), ahead);
        if (ahead.distanceToSquared(ring.current.position) > 1e-8) ring.current.lookAt(ahead);
      }
    }
    if (pulse.current) {
      pulse.current.visible = r?.kind === "read";
      if (r?.kind === "read") receiptPosition(r.at, pulse.current.position);
    }
  });

  const { g, m } = parts;
  return (
    <>
      <group ref={copy} visible={false}>
        <mesh geometry={g.copy} material={m.copy} />
        <mesh geometry={g.copyBand} material={m.copy} />
      </group>
      <group ref={card} visible={false}>
        <mesh geometry={g.card} material={m.card} castShadow />
        <mesh geometry={g.dot} material={m.avatar} position={[-0.32, 0.037, 0]} />
        <mesh geometry={g.bar} material={m.line} position={[0.08, 0.037, -0.08]} scale={[0.5, 1, 0.07]} />
        <mesh geometry={g.bar} material={m.line} position={[0.14, 0.037, 0.08]} scale={[0.62, 1, 0.07]} />
      </group>
      <mesh ref={ring} geometry={g.ring} material={m.blue} scale={RECEIPT_SCALE} visible={false} castShadow />
      <mesh ref={pulse} geometry={g.pulse} material={m.blue} scale={RECEIPT_SCALE} visible={false} castShadow />
    </>
  );
}
