"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  ExtrudeGeometry,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  ShapeGeometry,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { neutral } from "@/config/tokens";
import { PHONE, type Vec3 } from "@/config/world";
import { fitUVs, roundedRectHole, roundedRectShape } from "@/lib/three/shapes";

/**
 * A phone lying screen-up, built in code (docs/BLUEPRINT.md §13, DECISIONS.md D-25): a bevelled frame band, a closed
 * back, an interior (logic board, battery and the drawer where private keys stay) that shows when the glass fades,
 * a black glass panel with the display inset into the frame, a punch-hole camera, side buttons and a soft contact
 * shadow. Sizes come from PHONE, so every anchor from Phase 1 still holds.
 */
const { width: W, length: L, thickness: T, wall: WALL } = PHONE;
/** Corner radius of the body, in world units (a phone's corners are about 14 % of its width). */
export const PHONE_RADIUS = 0.46;
const BEVEL = { size: 0.035, thick: 0.06, segments: 6 } as const;
/** The glass sits just below the frame's rounded top edge. */
const GLASS_TOP = T - 0.012;
const OPENING_W = W - 2 * WALL;
const OPENING_L = L - 2 * WALL;
const BEZEL = 0.045;
/** The display is exactly the screen canvas's aspect (lib/three/screenArt.ts), so the drawing is never stretched. */
export const DISPLAY = { w: OPENING_W - 2 * BEZEL, h: (OPENING_W - 2 * BEZEL) * (1088 / 512) } as const;
export const DISPLAY_Y = GLASS_TOP + 0.0012;
/** Where the private keys live (scene 1 card, scene 8 cutaway). Local to the phone. */
export const KEY_DRAWER = { at: [0.85, WALL + 0.1, -2.2] as Vec3, size: [0.95, 0.2, 0.75] as Vec3 };

export type PhoneFinish = "yours" | "friend";
/** The frame band is satin metal: light grey on yours, pale clay on your friend's. Never a meaning colour. */
const BAND: Record<PhoneFinish, string> = { yours: "#e9ebed", friend: "#ecd7c7" };
/** Interior: light, so the cutaway reads as a clean model, not a dark cavity. */
const INSIDE = { floor: "#e3e5e6", board: neutral.card, chip: "#aab0b6", battery: "#eceded", drawer: "#cfd3d6" } as const;
const GLASS = "#1b2026";

function buildGeometries() {
  const bs = BEVEL.size;
  const bt = BEVEL.thick;
  // The frame band: a rounded ring, bevelled top and bottom on both edges. Extrusion grows the outline by the bevel,
  // so the outline is drawn smaller (and the hole larger) to land on exactly W × L with a WALL-thick wall.
  const ring = roundedRectShape(W - 2 * bs, L - 2 * bs, PHONE_RADIUS - bs);
  ring.holes.push(roundedRectHole(OPENING_W + 2 * bs, OPENING_L + 2 * bs, PHONE_RADIUS - WALL + bs));
  const frame = new ExtrudeGeometry(ring, {
    depth: T - 2 * bt,
    bevelEnabled: true,
    bevelSize: bs,
    bevelThickness: bt,
    bevelSegments: BEVEL.segments,
    curveSegments: 20,
  });
  frame.rotateX(-Math.PI / 2).translate(0, bt, 0);

  const back = new ExtrudeGeometry(roundedRectShape(OPENING_W + 0.08, OPENING_L + 0.08, PHONE_RADIUS - WALL + 0.04), {
    depth: WALL - 0.01,
    bevelEnabled: false,
    curveSegments: 12,
  });
  back.rotateX(-Math.PI / 2).translate(0, 0.01, 0);

  const panel = new ExtrudeGeometry(roundedRectShape(OPENING_W + 0.02, OPENING_L + 0.02, PHONE_RADIUS - WALL + 0.01), {
    depth: 0.012,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 3,
    curveSegments: 16,
  });
  panel.rotateX(-Math.PI / 2).translate(0, GLASS_TOP - 0.02, 0);

  const display = fitUVs(new ShapeGeometry(roundedRectShape(DISPLAY.w, DISPLAY.h, PHONE_RADIUS - WALL - BEZEL + 0.02), 14));
  display.rotateX(-Math.PI / 2).translate(0, DISPLAY_Y, 0);

  const hole = new CircleGeometry(0.058, 28).rotateX(-Math.PI / 2);
  const lens = new RingGeometry(0.026, 0.036, 28).rotateX(-Math.PI / 2);

  const button = new CapsuleGeometry(0.034, 1, 6, 14).rotateX(Math.PI / 2).scale(0.75, 1, 1);
  // Earpiece: a thin slit where the glass meets the frame at the top.
  const slit = new CapsuleGeometry(0.011, 0.42, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.5, 1);

  const battery = new RoundedBoxGeometry(2.3, 0.2, 2.75, 3, 0.06);
  const board = new RoundedBoxGeometry(2.4, 0.04, 1.85, 2, 0.018);
  const chip = new RoundedBoxGeometry(1, 1, 1, 2, 0.12);
  const drawer = new RoundedBoxGeometry(KEY_DRAWER.size[0], KEY_DRAWER.size[1], KEY_DRAWER.size[2], 3, 0.035);
  const pull = new RoundedBoxGeometry(0.34, 0.05, 0.05, 2, 0.02);
  const shadow = new PlaneGeometry(W + 1.4, L + 1.4).rotateX(-Math.PI / 2);
  return { frame, back, panel, display, hole, lens, button, slit, battery, board, chip, drawer, pull, shadow };
}

/** A soft, rounded contact shadow, drawn once into a small canvas: white where the shadow is darkest (alpha map). */
function contactShadowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 288;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, c.width, c.height);
  const sx = c.width / (W + 1.4);
  const sy = c.height / (L + 1.4);
  ctx.filter = `blur(${Math.round(0.22 * sx)}px)`;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(0.7 * sx + 0.05 * sx, 0.7 * sy + 0.05 * sy, (W - 0.1) * sx, (L - 0.1) * sy, PHONE_RADIUS * sx);
  ctx.fill();
  return new CanvasTexture(c);
}

export interface PhoneProps {
  at: Vec3;
  finish: PhoneFinish;
  /** What the display shows. */
  screen: Texture;
  /** How opaque the glass and display are, 1 = solid, lower to see the interior. Read every frame. */
  glass?: { current: number };
  rotationY?: number;
}

export function Phone({ at, finish, screen, glass, rotationY = 0 }: PhoneProps) {
  const geo = useMemo(() => buildGeometries(), []);
  const shadowTex = useMemo(() => contactShadowTexture(), []);
  const mat = useMemo(
    () => ({
      body: new MeshPhysicalMaterial({ color: BAND[finish], roughness: 0.3, metalness: 0.42, envMapIntensity: 2.1 }),
      floor: new MeshStandardMaterial({ color: INSIDE.floor, roughness: 0.8 }),
      board: new MeshStandardMaterial({ color: INSIDE.board, roughness: 0.7 }),
      chip: new MeshStandardMaterial({ color: INSIDE.chip, roughness: 0.45 }),
      battery: new MeshStandardMaterial({ color: INSIDE.battery, roughness: 0.55 }),
      drawer: new MeshStandardMaterial({ color: INSIDE.drawer, roughness: 0.6 }),
      glass: new MeshPhysicalMaterial({ color: GLASS, roughness: 0.12, metalness: 0, transparent: true, envMapIntensity: 0.9 }),
      // A glass coat over the picture: sharp reflections on top, the screen's own colours underneath.
      display: new MeshPhysicalMaterial({
        map: screen,
        emissiveMap: screen,
        emissive: "#ffffff",
        emissiveIntensity: 0.06,
        roughness: 0.5,
        clearcoat: 0.7,
        clearcoatRoughness: 0.05,
        transparent: true,
      }),
      hole: new MeshStandardMaterial({ color: "#0b0d0f", roughness: 0.2, transparent: true }),
      lens: new MeshStandardMaterial({ color: "#3a424b", roughness: 0.15, metalness: 0.4, transparent: true }),
      shadow: new MeshBasicMaterial({ color: "#1d2329", alphaMap: shadowTex, transparent: true, opacity: 0.62, depthWrite: false }),
    }),
    [finish, screen, shadowTex],
  );

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mat).forEach((m) => m.dispose());
      shadowTex.dispose();
    },
    [geo, mat, shadowTex],
  );

  useFrame(() => {
    const o = glass ? glass.current : 1;
    if (mat.glass.opacity === o) return;
    mat.glass.opacity = o;
    mat.display.opacity = o;
    mat.hole.opacity = o;
    mat.lens.opacity = o;
  });

  const holeZ = -(DISPLAY.h / 2 - 0.13);
  const sideY = T * 0.55;
  const chips: [Vec3, Vec3][] = [
    [[-0.55, WALL + 0.07, -1.35], [0.62, 0.06, 0.5]],
    [[-0.45, WALL + 0.065, -2.2], [0.42, 0.05, 0.42]],
    [[0.75, WALL + 0.06, -1.2], [0.36, 0.04, 0.28]],
  ];

  return (
    <group position={at} rotation-y={rotationY}>
      <mesh geometry={geo.shadow} material={mat.shadow} position-y={0.004} renderOrder={-1} />
      <mesh geometry={geo.frame} material={mat.body} castShadow receiveShadow />
      <mesh geometry={geo.back} material={mat.floor} receiveShadow />
      {/* Interior, seen when the glass fades */}
      <mesh geometry={geo.board} material={mat.board} position={[0, WALL + 0.02, -1.75]} receiveShadow />
      {chips.map(([p, s], i) => (
        <mesh key={i} geometry={geo.chip} material={mat.chip} position={p} scale={s} castShadow receiveShadow />
      ))}
      <mesh geometry={geo.battery} material={mat.battery} position={[0, WALL + 0.1, 1.15]} castShadow receiveShadow />
      <mesh geometry={geo.drawer} material={mat.drawer} position={KEY_DRAWER.at} castShadow receiveShadow />
      <mesh
        geometry={geo.pull}
        material={mat.body}
        position={[KEY_DRAWER.at[0], KEY_DRAWER.at[1] + 0.02, KEY_DRAWER.at[2] + KEY_DRAWER.size[2] / 2 + 0.02]}
      />
      {/* Side buttons: volume on the left, power on the right */}
      <mesh geometry={geo.button} material={mat.body} position={[-W / 2 - 0.004, sideY, -1.45]} scale={[1, 1, 0.42]} castShadow />
      <mesh geometry={geo.button} material={mat.body} position={[-W / 2 - 0.004, sideY, -0.88]} scale={[1, 1, 0.42]} castShadow />
      <mesh geometry={geo.button} material={mat.body} position={[W / 2 + 0.004, sideY, -1.1]} scale={[1, 1, 0.62]} castShadow />
      {/* Glass, display and the front camera */}
      <mesh geometry={geo.panel} material={mat.glass} receiveShadow />
      <mesh geometry={geo.display} material={mat.display} receiveShadow />
      <mesh geometry={geo.hole} material={mat.hole} position={[0, DISPLAY_Y + 0.0012, holeZ]} />
      <mesh geometry={geo.lens} material={mat.lens} position={[0, DISPLAY_Y + 0.0018, holeZ]} />
      <mesh geometry={geo.slit} material={mat.hole} position={[0, GLASS_TOP - 0.003, -(OPENING_L / 2 - 0.006)]} />
    </group>
  );
}
