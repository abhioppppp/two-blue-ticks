"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, LineDashedMaterial, LineSegments, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Vector3 } from "three";
import { MILESTONES as M } from "@/config/journey";
import { neutral } from "@/config/tokens";
import { ANCHORS, WORLD, type Vec3 } from "@/config/world";
import { journey } from "@/lib/journey/runtime";
import { ramp, smooth } from "@/lib/state/machine";
import { SECRET, useKeyHalves, useSecretPieces } from "../objects/KeyParts";
import { KEY_DRAWER } from "../objects/Phone";

const PUBLIC_YOURS = "#fbfaf7";
const PUBLIC_FRIEND = neutral.clay;
/** The shared secret: a graphite grey, darker than the set (it is key material, not text, so no meaning colour). */
const SECRET_TONE = "#848b92";
/** The secret is large and high in the wide shots of the whole table (scenes 2 and 7), and close-up size near the
 *  phones (the start of scene 3, scene 8). */
const SECRET_WIDE = { lift: 1.5, scale: 2.5 } as const;
const SECRET_CLOSE = 1.05;
/** Tilted towards the camera, which looks down from the front. */
const SECRET_TILT = 1.05;
const STORE_SCALE = 0.72;
const STORE_TOP = 1.0 + 0.06;
const [kx, , kz] = WORLD.keyStore;

/** Your three public halves (identity, signed pre-key, one-time pre-key), uploaded at install. */
const STORE_YOURS: Vec3[] = [
  [kx - 0.45, STORE_TOP, kz - 0.22],
  [kx + 0.05, STORE_TOP, kz - 0.22],
  [kx + 0.55, STORE_TOP + 0.0, kz - 0.22],
];
/** Your friend's public halves, also on the server. Two travel to your phone in scene 2. */
const STORE_FRIEND: Vec3[] = [
  [kx - 0.2, STORE_TOP, kz + 0.25],
  [kx + 0.3, STORE_TOP, kz + 0.25],
];

const drawerOf = (phone: Vec3): Vec3 => [phone[0] + KEY_DRAWER.at[0], KEY_DRAWER.at[1] + 0.1, phone[2] + KEY_DRAWER.at[2]];
const YOUR_DRAWER = drawerOf(WORLD.yourPhone);
const FRIEND_DRAWER = drawerOf(WORLD.friendPhone);

const a = new Vector3();
const b = new Vector3();
const outward = new Vector3();

/** A raised arc between two points, for pieces flying over the table. */
function arc(from: Vec3, to: Vec3, t: number, height: number, out: Vector3): Vector3 {
  a.set(...from);
  b.set(...to);
  out.lerpVectors(a, b, t);
  out.y += Math.sin(Math.PI * t) * height;
  return out;
}

/** Centre and scale of a secret: wide (high and large) blending to close (at its anchor) as `toClose` goes 0 → 1. */
function secretPlace(anchor: Vec3, toClose: number, out: Vector3): number {
  out.set(anchor[0], anchor[1] + SECRET_WIDE.lift * (1 - toClose), anchor[2]);
  return SECRET_WIDE.scale + (SECRET_CLOSE - SECRET_WIDE.scale) * toClose;
}

/** Where piece k's origin goes for a secret centred at `c` with `scale`: the centre when assembled, pushed out along
 *  the piece's own direction by `spread` (each piece's geometry already sits in its quadrant). */
function pieceHome(c: Vector3, scale: number, k: number, spread: number, out: Vector3): Vector3 {
  const ang = Math.PI / 4 + (k * Math.PI) / 2;
  const r = spread * SECRET.radius * scale;
  // In the secret's plane: x across; the shape's "up" (0, 0, −y) tilted about X becomes (0, sin, −cos).
  outward.set(Math.cos(ang) * r, Math.sin(ang) * r * Math.sin(SECRET_TILT), -Math.sin(ang) * r * Math.cos(SECRET_TILT));
  return out.copy(c).add(outward);
}

const centre = new Vector3();

/** 0 outside [a, d], 1 inside [b, c], eased in between. */
function window4(j: number, a: number, b: number, c: number, d: number): number {
  return smooth(ramp(j, a, b)) * (1 - smooth(ramp(j, c, d)));
}

/**
 * Scene 2 and scene 8: the shared secret. The server's key store holds only public halves: yours (white) and your
 * friend's (pale clay); they do not complete anything on their own. In scene 2 two pieces rise out of your phone
 * (worked out with its private keys) and two come from your friend's public halves on the server; they lock into the
 * secret above your phone. An outline of the same shape waits above your friend's phone. In scene 8 it fills in: two
 * pieces from your friend's own key drawer, two from the capsule's header (`session.recipient`).
 */
export function KeysAndSecret() {
  const halves = useKeyHalves();
  const secretGeo = useSecretPieces();
  const mats = useMemo(
    () => ({
      yours: new MeshStandardMaterial({ color: PUBLIC_YOURS, roughness: 0.45 }),
      friend: new MeshStandardMaterial({ color: PUBLIC_FRIEND, roughness: 0.5 }),
      secret: new MeshPhysicalMaterial({ color: SECRET_TONE, roughness: 0.38, metalness: 0.3, envMapIntensity: 1.1 }),
      fill: new MeshPhysicalMaterial({ color: SECRET_TONE, roughness: 0.38, metalness: 0.3, envMapIntensity: 1.1 }),
      ghost: new LineDashedMaterial({ color: neutral.graphite, dashSize: 0.07, gapSize: 0.05, transparent: true, opacity: 0.75 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  const yourPieces = useRef<(Mesh | null)[]>([]);
  const fillPieces = useRef<(Mesh | null)[]>([]);
  const ghost = useRef<Group>(null);
  const ghostLines = useRef<LineSegments>(null);
  useEffect(() => void ghostLines.current?.computeLineDistances(), []);

  useFrame(() => {
    const j = journey.j;

    // Your secret: visible from the fetch until the message key is made from it in scene 3.
    const show = smooth(ramp(j, M.secretFetch - 0.05, M.secretFetch + 0.05)) * (1 - smooth(ramp(j, M.keyDrop - 0.1, M.keyDrop + 0.05)));
    const travel = smooth(ramp(j, M.secretFetch, 2.5));
    const join = smooth(ramp(j, 2.48, M.secretBuilt));
    const yourScale = secretPlace(ANCHORS.secretYours, smooth(ramp(j, 2.72, 2.95)), centre);
    yourPieces.current.forEach((m, k) => {
      if (!m) return;
      m.visible = show > 0.001;
      pieceHome(centre, yourScale, k, 0.9 * (1 - join), b);
      // Even pieces come up out of your phone; odd ones fly over from your friend's public halves on the server.
      const from = k % 2 === 0 ? YOUR_DRAWER : STORE_FRIEND[(k - 1) / 2]!;
      const t = travel;
      a.set(...from);
      m.position.lerpVectors(a, b, t);
      if (k % 2 === 1) m.position.y += Math.sin(Math.PI * t) * 6;
      m.scale.setScalar(Math.max(0.001, show * yourScale * (0.6 + 0.4 * t)));
    });

    // Your friend's outline, then its fill in scene 8.
    // Your friend's is large only while the camera is wide (scene 2, and scene 7 watching the receipt go home).
    const wide = Math.max(window4(j, 2.15, 2.25, 2.7, 2.8), window4(j, 7.4, 7.48, 7.64, 7.72));
    const friendScale = secretPlace(ANCHORS.secretFriend, 1 - wide, centre);
    const g = ghost.current;
    if (g) {
      const s = smooth(ramp(j, 2.2, 2.4)) * (1 - smooth(ramp(j, M.secretComplete - 0.04, M.secretComplete)));
      g.visible = s > 0.001;
      g.position.copy(centre);
      g.scale.setScalar(Math.max(0.001, s * friendScale));
    }
    const fillT = smooth(ramp(j, M.glassFade, M.secretComplete));
    const fillOut = 1 - smooth(ramp(j, M.decrypted + 0.1, M.decrypted + 0.4));
    fillPieces.current.forEach((m, k) => {
      if (!m) return;
      m.visible = fillT > 0.001 && fillOut > 0.001;
      pieceHome(centre, friendScale, k, 0, b);
      const from = k % 2 === 0 ? FRIEND_DRAWER : ANCHORS.friendHome;
      arc(from, [b.x, b.y, b.z], fillT, 0.6, m.position);
      m.scale.setScalar(Math.max(0.001, friendScale * (0.5 + 0.5 * fillT) * fillOut));
    });
  });

  const tilt = [SECRET_TILT, 0, 0] as const;
  return (
    <>
      {STORE_YOURS.map((p, i) => (
        <mesh key={`y${i}`} geometry={halves.pub} material={mats.yours} position={p} scale={STORE_SCALE} rotation-y={-0.08 + i * 0.05} castShadow receiveShadow />
      ))}
      {STORE_FRIEND.map((p, i) => (
        <mesh key={`f${i}`} geometry={halves.pub} material={mats.friend} position={p} scale={STORE_SCALE} rotation-y={0.06 - i * 0.07} castShadow receiveShadow />
      ))}
      {[0, 1, 2, 3].map((k) => (
        <mesh
          key={`s${k}`}
          ref={(m) => void (yourPieces.current[k] = m)}
          geometry={secretGeo.pieces[k]}
          material={mats.secret}
          rotation={tilt}
          castShadow
          visible={false}
        />
      ))}
      <group ref={ghost} rotation={tilt} visible={false}>
        <lineSegments ref={ghostLines} geometry={secretGeo.outline} material={mats.ghost} />
      </group>
      {[0, 1, 2, 3].map((k) => (
        <mesh
          key={`g${k}`}
          ref={(m) => void (fillPieces.current[k] = m)}
          geometry={secretGeo.pieces[k]}
          material={mats.fill}
          rotation={tilt}
          castShadow
          visible={false}
        />
      ))}
    </>
  );
}
