"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { MILESTONES as M } from "@/config/journey";
import { neutral } from "@/config/tokens";
import { ANCHORS, WORLD, type Vec3 } from "@/config/world";
import { journey } from "@/lib/journey/runtime";
import { ramp, smooth } from "@/lib/state/machine";

const PUBLIC = "#fbfaf7";
const PRIVATE = neutral.graphite;
/** The shared secret: a two-tone neutral block (it is a key, not text, so it carries no meaning colour). */
const SECRET_DARK = "#9aa1a8";
const PIECE: Vec3 = [0.42, 0.14, 0.3];
const STORE_TOP = 1.0 + PIECE[1] / 2;
const [kx, , kz] = WORLD.keyStore;

/** Three key pairs made on your phone at install time (identity, signed pre-key, one-time pre-key). */
const PAIRS = [-0.75, 0, 0.75];
const STORE_SLOTS: Vec3[] = [
  [kx - 0.5, STORE_TOP, kz - 0.25],
  [kx, STORE_TOP, kz - 0.25],
  [kx + 0.5, STORE_TOP, kz - 0.25],
];
/** Your friend's public pieces, already on the server. */
const FRIEND_SLOTS: Vec3[] = [
  [kx - 0.25, STORE_TOP, kz + 0.25],
  [kx + 0.25, STORE_TOP, kz + 0.25],
];
const DRAWER: Vec3 = [0.85, 0.27, -2.2];

const tmp = new Vector3();
const a = new Vector3();
const b = new Vector3();

/** A raised arc between two points, for pieces flying over the table. */
function arc(from: Vec3, to: Vec3, t: number, height: number, out: Vector3): Vector3 {
  a.set(...from);
  b.set(...to);
  out.lerpVectors(a, b, t);
  out.y += Math.sin(Math.PI * t) * height;
  return out;
}

function Piece({ color, refCb }: { color: string; refCb: (m: Mesh | null) => void }) {
  return (
    <mesh ref={refCb} castShadow visible={false}>
      <boxGeometry args={PIECE} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
}

/**
 * Scene 1 (flashback): key pairs split inside your phone; public halves fly to the server's key store, private
 * halves drop into the phone's drawer. Scene 2: your friend's public pieces come to your phone and four pieces lock
 * into a secret shape; an empty outline waits above your friend's phone. Scene 8: that outline fills in.
 */
export function KeysAndSecret() {
  const pub = useRef<(Mesh | null)[]>([]);
  const priv = useRef<(Mesh | null)[]>([]);
  const friendPub = useRef<(Mesh | null)[]>([]);
  const fetched = useRef<(Mesh | null)[]>([]);
  const secret = useRef<Group>(null);
  const secretParts = useRef<(Mesh | null)[]>([]);
  const ghost = useRef<Group>(null);
  const ghostFill = useRef<Mesh>(null);

  useFrame(() => {
    const j = journey.j;
    const appear = smooth(ramp(j, 1.05, 1.18));
    const split = smooth(ramp(j, 1.22, 1.38));
    const fly = smooth(ramp(j, 1.42, 1.86));
    const drop = smooth(ramp(j, 1.42, 1.6));

    PAIRS.forEach((dx, i) => {
      const home: Vec3 = [dx, 0.32, -0.9];
      const p = pub.current[i];
      if (p) {
        p.visible = j >= 1.05;
        if (fly < 1e-4) p.position.set(home[0] - 0.24 + split * -0.1, home[1] + split * 0.55, home[2]);
        else arc([home[0] - 0.34, home[1] + 0.55, home[2]], STORE_SLOTS[i]!, fly, 6 + i * 0.6, p.position);
        p.scale.setScalar(Math.max(0.001, appear));
      }
      const q = priv.current[i];
      if (q) {
        q.visible = j >= 1.05 && j < 1.62;
        q.position.set(home[0] + 0.24 + split * 0.1, home[1], home[2]);
        if (drop > 0) q.position.lerp(tmp.set(...DRAWER), drop);
        q.scale.setScalar(Math.max(0.001, appear * (1 - smooth(ramp(j, 1.55, 1.62)))));
      }
    });

    FRIEND_SLOTS.forEach((slot, i) => {
      const f = friendPub.current[i];
      if (f) {
        f.visible = true;
        f.position.set(...slot);
      }
      // Copies of your friend's public pieces travel to your phone in scene 2.
      const c = fetched.current[i];
      if (c) {
        const t = smooth(ramp(j, M.secretFetch, 2.5));
        c.visible = j >= M.secretFetch - 0.02 && j < 2.52;
        arc(slot, [ANCHORS.secretYours[0] + (i ? 0.25 : -0.25), ANCHORS.secretYours[1], ANCHORS.secretYours[2]], t, 7, c.position);
      }
    });

    // The secret shape above your phone: four pieces come together, then stay until the message key is made.
    const s = secret.current;
    if (s) {
      const show = smooth(ramp(j, 2.42, 2.5)) * (1 - smooth(ramp(j, M.keyDrop - 0.1, M.keyDrop + 0.05)));
      s.visible = show > 0.001;
      s.scale.setScalar(Math.max(0.001, show));
      const join = smooth(ramp(j, 2.45, M.secretBuilt));
      secretParts.current.forEach((m, i) => {
        if (!m) return;
        const sx = i % 2 ? 1 : -1;
        const sz = i < 2 ? -1 : 1;
        const spread = 0.26 + (1 - join) * 0.6;
        m.position.set(sx * spread, 0, sz * spread * 0.8);
      });
    }

    // The outline above your friend's phone: empty until scene 8, then filled.
    const g = ghost.current;
    if (g) {
      const show = smooth(ramp(j, 2.2, 2.4)) * (1 - smooth(ramp(j, M.decrypted + 0.1, M.decrypted + 0.4)));
      g.visible = show > 0.001;
      g.scale.setScalar(Math.max(0.001, show));
      const fill = ghostFill.current;
      if (fill) {
        const f = smooth(ramp(j, M.glassFade + 0.05, M.secretComplete));
        fill.visible = f > 0.001;
        (fill.material as MeshStandardMaterial).opacity = f;
      }
    }
  });

  return (
    <>
      {PAIRS.map((_, i) => (
        <group key={i}>
          <Piece color={PUBLIC} refCb={(m) => void (pub.current[i] = m)} />
          <Piece color={PRIVATE} refCb={(m) => void (priv.current[i] = m)} />
        </group>
      ))}
      {FRIEND_SLOTS.map((_, i) => (
        <group key={i}>
          <Piece color={neutral.clay} refCb={(m) => void (friendPub.current[i] = m)} />
          <Piece color={neutral.clay} refCb={(m) => void (fetched.current[i] = m)} />
        </group>
      ))}
      <group ref={secret} position={ANCHORS.secretYours} visible={false}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} ref={(m) => void (secretParts.current[i] = m)} castShadow>
            <boxGeometry args={[0.5, 0.5, 0.4]} />
            <meshStandardMaterial color={i < 2 ? neutral.clay : SECRET_DARK} roughness={0.55} />
          </mesh>
        ))}
      </group>
      <group ref={ghost} position={ANCHORS.secretFriend} visible={false}>
        <mesh>
          <boxGeometry args={[1.06, 0.52, 0.86]} />
          <meshStandardMaterial color={neutral.graphite} wireframe transparent opacity={0.55} />
        </mesh>
        <mesh ref={ghostFill} visible={false}>
          <boxGeometry args={[1.02, 0.5, 0.82]} />
          <meshStandardMaterial color={SECRET_DARK} roughness={0.55} transparent opacity={0} />
        </mesh>
      </group>
    </>
  );
}
