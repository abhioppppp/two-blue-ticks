"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Mesh, MeshPhysicalMaterial, Vector3 } from "three";
import { MILESTONES as M } from "@/config/journey";
import { meaning } from "@/config/tokens";
import { ANCHORS, WORLD } from "@/config/world";
import { journey } from "@/lib/journey/runtime";
import { leaveAt, ramp, receiptAt, smooth } from "@/lib/state/machine";
import { receiptPosition, waitingCopyAt } from "@/lib/world/path";
import { useMessageStore } from "@/stores/message";

const tmp = new Vector3();

/**
 * Scenes 5 to 7 around the server: the waiting copy kept until delivery, the notification card that wakes your
 * friend's phone (offline case), and the receipts that race home in blue.
 */
export function ServerActs() {
  const copy = useRef<Group>(null);
  const copyMat = useRef<MeshPhysicalMaterial>(null);
  const card = useRef<Mesh>(null);
  const ring = useRef<Mesh>(null);
  const pulse = useRef<Mesh>(null);

  useFrame(() => {
    const j = journey.j;
    const override = useMessageStore.getState().override;

    const c = copy.current;
    if (c) {
      const fade = 1 - smooth(ramp(j, M.delivered, M.copyGone));
      c.visible = j >= leaveAt(override) && j < M.copyGone;
      c.position.set(...waitingCopyAt(override));
      if (copyMat.current) copyMat.current.opacity = 0.42 * fade;
    }

    const n = card.current;
    if (n) {
      const t = ramp(j, M.notifySent, M.notifyArrive);
      n.visible = override !== true && j >= M.notifySent && j < M.notifyArrive;
      const from = ANCHORS.atScanner;
      const to = WORLD.friendPhone;
      tmp.set(from[0] + (to[0] - from[0]) * t, 2.2 + Math.sin(Math.PI * t) * 3.2, from[2] + (to[2] - from[2]) * t);
      n.position.copy(tmp);
      n.rotation.y = t * Math.PI * 2;
    }

    const r = receiptAt(j);
    if (ring.current) {
      ring.current.visible = r?.kind === "delivery";
      if (r?.kind === "delivery") receiptPosition(r.at, ring.current.position);
    }
    if (pulse.current) {
      pulse.current.visible = r?.kind === "read";
      if (r?.kind === "read") receiptPosition(r.at, pulse.current.position);
    }
  });

  return (
    <>
      <group ref={copy} visible={false}>
        <mesh rotation-z={Math.PI / 2}>
          <capsuleGeometry args={[0.42, 1.24, 8, 24]} />
          <meshPhysicalMaterial ref={copyMat} color={meaning.violet} transparent opacity={0.42} roughness={0.4} depthWrite={false} />
        </mesh>
      </group>
      <mesh ref={card} visible={false} castShadow>
        <boxGeometry args={[1.0, 0.06, 0.6]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </mesh>
      {/* Delivery receipt: a hollow blue ring. Read receipt: a filled blue pulse. */}
      <mesh ref={ring} visible={false} castShadow>
        <torusGeometry args={[0.38, 0.1, 14, 36]} />
        <meshPhysicalMaterial color={meaning.blue} roughness={0.25} clearcoat={0.7} />
      </mesh>
      <mesh ref={pulse} visible={false} castShadow>
        <sphereGeometry args={[0.36, 28, 18]} />
        <meshPhysicalMaterial color={meaning.blue} roughness={0.25} clearcoat={0.7} />
      </mesh>
    </>
  );
}
