"use client";

import { useEffect, useMemo, type Ref } from "react";
import {
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  CylinderGeometry,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type Group,
  type Mesh,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { meaning, neutral } from "@/config/tokens";
import { PHONE } from "@/config/world";
import { roundedRectGeometry, roundedRectShape } from "@/lib/three/shapes";

/**
 * The experiments' pieces, built in code once and shared (D-25). They are seen from the overview's distance, so
 * each is two or three draw calls: a violet capsule (locked message), a violet box (locked file), an amber photo and
 * an amber slip (readable), a graphite key, small phones, laptops, the file store and the network-cut mark.
 * Colours keep their meanings; everything else is plaster, card or clay.
 */
const MINI = 0.8;
export const MINI_PHONE = { w: PHONE.width * MINI, l: PHONE.length * MINI, t: PHONE.thickness * MINI } as const;
export const LAPTOP = { w: 3.6, d: 2.4, base: 0.12, lid: 0.08, open: 1.95 } as const;

/** A light chat screen with grey lines (nothing readable), or a dimmed screen while asleep. */
function screenTexture(w: number, h: number, asleep: boolean): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = asleep ? "#d6dadd" : "#fbfaf7";
  ctx.fillRect(0, 0, w, h);
  if (!asleep) {
    ctx.fillStyle = "#eceae4";
    ctx.fillRect(0, 0, w, h * 0.11);
    ctx.fillStyle = neutral.line;
    const rows = [0.22, 0.36, 0.5];
    rows.forEach((y, i) => {
      ctx.beginPath();
      ctx.roundRect(i % 2 ? w * 0.38 : w * 0.08, h * y, w * 0.54, h * 0.08, h * 0.03);
      ctx.fill();
    });
  } else {
    ctx.fillStyle = "#a9b0b6";
    ctx.beginPath();
    ctx.roundRect(w * 0.3, h * 0.16, w * 0.4, h * 0.05, h * 0.02);
    ctx.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** A small picture (hills and a sun) in ink, for the photo. */
function pictureShapes(w: number, h: number): Shape[] {
  const hills = new Shape();
  hills.moveTo(-w / 2, -h / 2);
  hills.lineTo(-w * 0.18, h * 0.08);
  hills.lineTo(w * 0.02, -h * 0.12);
  hills.lineTo(w * 0.22, h * 0.14);
  hills.lineTo(w / 2, -h / 2);
  hills.closePath();
  const sun = new Shape();
  sun.absarc(w * 0.26, h * 0.3, h * 0.13, 0, Math.PI * 2, false);
  return [hills, sun];
}

/** A padlock outline for the locked file's face. */
function lockShapes(s: number): Shape[] {
  const body = roundedRectShape(0.6 * s, 0.46 * s, 0.09 * s, 0, -0.16 * s);
  const shackle = new Shape();
  const ro = 0.22 * s;
  const ri = 0.13 * s;
  shackle.moveTo(-ro, 0.05 * s);
  shackle.absarc(0, 0.1 * s, ro, Math.PI, 0, true);
  shackle.lineTo(ro, 0.05 * s);
  shackle.lineTo(ri, 0.05 * s);
  shackle.absarc(0, 0.1 * s, ri, 0, Math.PI, false);
  shackle.closePath();
  return [body, shackle];
}

function shadowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, "#000000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

export function useExperimentKit() {
  const kit = useMemo(() => {
    const shadow = shadowTexture();
    const screens = {
      phone: screenTexture(192, 384, false),
      phoneAsleep: screenTexture(192, 384, true),
      laptop: screenTexture(384, 240, false),
    };
    const g = {
      capsule: new CapsuleGeometry(0.42, 1.24, 8, 28).rotateZ(Math.PI / 2),
      band: new TorusGeometry(0.445, 0.04, 10, 40).rotateY(Math.PI / 2),
      // Bow and shaft in one geometry: one draw call per key.
      key: mergeGeometries([
        new TorusGeometry(0.12, 0.045, 10, 24).rotateX(Math.PI / 2).translate(-0.26, 0, 0).toNonIndexed(),
        new RoundedBoxGeometry(0.42, 0.07, 0.08, 2, 0.02).translate(0.08, 0, 0), // already non-indexed
      ])!,
      file: new RoundedBoxGeometry(1.0, 0.62, 0.8, 3, 0.08),
      fileLock: new ShapeGeometry(lockShapes(0.62), 10),
      photo: new RoundedBoxGeometry(1.3, 0.06, 1.0, 2, 0.025),
      picture: new ShapeGeometry(pictureShapes(1.04, 0.74), 10).rotateX(-Math.PI / 2),
      slip: new RoundedBoxGeometry(1.1, 0.05, 0.62, 2, 0.02),
      // The slip's two lines of "text", one geometry so a slip is two draw calls, not three.
      slipLines: mergeGeometries([
        new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).scale(0.72, 1, 0.07).translate(-0.08, 0.027, -0.1),
        new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).scale(0.52, 1, 0.07).translate(-0.18, 0.027, 0.1),
      ])!,
      phoneBody: new RoundedBoxGeometry(MINI_PHONE.w, MINI_PHONE.t, MINI_PHONE.l, 4, 0.12),
      phoneScreen: roundedRectGeometry(MINI_PHONE.w - 0.2, MINI_PHONE.l - 0.22, 0.24).rotateX(-Math.PI / 2),
      laptopBase: new RoundedBoxGeometry(LAPTOP.w, LAPTOP.base, LAPTOP.d, 3, 0.05),
      laptopDeck: new PlaneGeometry(LAPTOP.w - 0.5, LAPTOP.d * 0.5).rotateX(-Math.PI / 2),
      laptopLid: new RoundedBoxGeometry(LAPTOP.w, LAPTOP.lid, LAPTOP.d, 3, 0.04),
      laptopScreen: roundedRectGeometry(LAPTOP.w - 0.3, LAPTOP.d - 0.3, 0.06),
      store: new RoundedBoxGeometry(2.6, 1.62, 1.9, 3, 0.08),
      drawer: new PlaneGeometry(2.2, 0.06),
      cutDisc: new CylinderGeometry(0.62, 0.62, 0.06, 36).rotateX(Math.PI / 2),
      cutBar: new RoundedBoxGeometry(0.86, 0.14, 0.1, 2, 0.05),
      shadow: new CircleGeometry(1, 32).rotateX(-Math.PI / 2),
    };
    const m = {
      lacquer: new MeshPhysicalMaterial({ color: meaning.violet, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 }),
      violetMetal: new MeshPhysicalMaterial({ color: "#4a2fc0", roughness: 0.3, metalness: 0.6, clearcoat: 0.4, envMapIntensity: 1.4 }),
      mark: new MeshStandardMaterial({ color: "#f4f1ff", roughness: 0.38 }),
      amber: new MeshPhysicalMaterial({ color: meaning.amber, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22 }),
      amberInk: new MeshStandardMaterial({ color: meaning.amberInk, roughness: 0.6 }),
      key: new MeshPhysicalMaterial({ color: neutral.graphite, roughness: 0.35, metalness: 0.5, envMapIntensity: 1.2 }),
      phoneYours: new MeshPhysicalMaterial({ color: "#e9ebed", roughness: 0.3, metalness: 0.42, envMapIntensity: 2.1 }),
      phoneClay: new MeshPhysicalMaterial({ color: "#ecd7c7", roughness: 0.3, metalness: 0.42, envMapIntensity: 2.1 }),
      screen: new MeshStandardMaterial({ map: screens.phone, roughness: 0.3 }),
      screenAsleep: new MeshStandardMaterial({ map: screens.phoneAsleep, roughness: 0.3 }),
      laptopScreen: new MeshStandardMaterial({ map: screens.laptop, roughness: 0.3, side: 2 }),
      deck: new MeshStandardMaterial({ color: neutral.card, roughness: 0.8 }),
      plaster: new MeshStandardMaterial({ color: neutral.plaster, roughness: 0.6 }),
      line: new MeshStandardMaterial({ color: neutral.line, roughness: 0.7 }),
      graphite: new MeshStandardMaterial({ color: neutral.graphite, roughness: 0.5 }),
      white: new MeshStandardMaterial({ color: "#ffffff", roughness: 0.5 }),
      shadow: new MeshBasicMaterial({ color: "#1d2329", alphaMap: shadow, transparent: true, opacity: 0.32, depthWrite: false }),
    };
    return { g, m, textures: [shadow, ...Object.values(screens)] };
  }, []);

  useEffect(
    () => () => {
      Object.values(kit.g).forEach((x) => x.dispose());
      Object.values(kit.m).forEach((x) => x.dispose());
      kit.textures.forEach((x) => x.dispose());
    },
    [kit],
  );
  return kit;
}

export type Kit = ReturnType<typeof useExperimentKit>;
type Piece = { kit: Kit; group: Ref<Group> };

/** A locked message: violet capsule with its latch band. `withKey` adds a graphite key on top (a Sender Key). */
export function CapsulePiece({ kit, group, withKey = false }: Piece & { withKey?: boolean }) {
  return (
    <group ref={group} visible={false}>
      <mesh geometry={kit.g.capsule} material={kit.m.lacquer} castShadow />
      <mesh geometry={kit.g.band} material={kit.m.violetMetal} castShadow />
      {withKey && (
        <group position={[0.06, 0.5, 0]}>
          <mesh geometry={kit.g.key} material={kit.m.key} castShadow />
        </group>
      )}
    </group>
  );
}

/** A locked file: a violet box with a padlock on its face. */
export function FilePiece({ kit, group }: Piece) {
  return (
    <group ref={group} visible={false}>
      <mesh geometry={kit.g.file} material={kit.m.lacquer} castShadow />
      <mesh geometry={kit.g.fileLock} material={kit.m.mark} position={[0, 0.02, 0.402]} />
    </group>
  );
}

/** A readable photo: an amber tile with a picture on it. */
export function PhotoPiece({ kit, group }: Piece) {
  return (
    <group ref={group} visible={false}>
      <mesh geometry={kit.g.photo} material={kit.m.amber} castShadow />
      <mesh geometry={kit.g.picture} material={kit.m.amberInk} position-y={0.032} />
    </group>
  );
}

/** A readable message, opened on a device: an amber slip with two lines (the words stay in the interface). */
export function SlipPiece({ kit, group }: Piece) {
  return (
    <group ref={group} visible={false}>
      <mesh geometry={kit.g.slip} material={kit.m.amber} castShadow />
      <mesh geometry={kit.g.slipLines} material={kit.m.amberInk} />
    </group>
  );
}

/** A small phone lying screen up (group members). */
export function MiniPhone({ kit, group, screen }: Piece & { screen?: Ref<Mesh> }) {
  return (
    <group ref={group} visible={false}>
      <mesh geometry={kit.g.shadow} material={kit.m.shadow} scale={[MINI_PHONE.w * 0.75, 1, MINI_PHONE.l * 0.62]} position-y={0.004} />
      <mesh geometry={kit.g.phoneBody} material={kit.m.phoneClay} position-y={MINI_PHONE.t / 2} castShadow receiveShadow />
      <mesh ref={screen} geometry={kit.g.phoneScreen} material={kit.m.screen} position-y={MINI_PHONE.t + 0.003} />
    </group>
  );
}

/** A laptop, lid open towards the back. */
export function LaptopPiece({ kit, group, finish }: Piece & { finish: "yours" | "friend" }) {
  const body = finish === "yours" ? kit.m.phoneYours : kit.m.phoneClay;
  return (
    <group ref={group} visible={false}>
      <mesh geometry={kit.g.shadow} material={kit.m.shadow} scale={[LAPTOP.w * 0.7, 1, LAPTOP.d * 0.75]} position-y={0.004} />
      <mesh geometry={kit.g.laptopBase} material={body} position-y={LAPTOP.base / 2} castShadow receiveShadow />
      <mesh geometry={kit.g.laptopDeck} material={kit.m.deck} position={[0, LAPTOP.base + 0.002, 0.1]} />
      <group position={[0, LAPTOP.base, -LAPTOP.d / 2]} rotation-x={-LAPTOP.open + Math.PI / 2}>
        <mesh geometry={kit.g.laptopLid} material={body} position={[0, LAPTOP.d / 2, -LAPTOP.lid / 2]} rotation-x={Math.PI / 2} castShadow />
        <mesh geometry={kit.g.laptopScreen} material={kit.m.laptopScreen} position={[0, LAPTOP.d / 2, 0.003]} />
      </group>
    </group>
  );
}

/** The photo's file store: a plaster cabinet with drawers. Illustrative, like the hall. */
export function FileStorePiece({ kit, group }: Piece) {
  return (
    <group ref={group} visible={false}>
      <mesh geometry={kit.g.shadow} material={kit.m.shadow} scale={[2.0, 1, 1.6]} position-y={0.004} />
      <mesh geometry={kit.g.store} material={kit.m.plaster} position-y={0.81} castShadow receiveShadow />
      {[0.45, 0.85, 1.25].map((y) => (
        <mesh key={y} geometry={kit.g.drawer} material={kit.m.line} position={[0, y, 0.952]} />
      ))}
    </group>
  );
}

/** Where the network is cut: a white disc with a graphite cross, turned to face the camera. */
export function CutMark({ kit, group }: Piece) {
  return (
    <group ref={group} visible={false}>
      <mesh geometry={kit.g.cutDisc} material={kit.m.white} castShadow />
      <mesh geometry={kit.g.cutBar} material={kit.m.graphite} position-z={0.07} rotation-z={Math.PI / 4} />
      <mesh geometry={kit.g.cutBar} material={kit.m.graphite} position-z={0.07} rotation-z={-Math.PI / 4} />
    </group>
  );
}
