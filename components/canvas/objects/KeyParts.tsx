"use client";

import { useEffect, useMemo } from "react";
import { BufferGeometry, ExtrudeGeometry, Path, Shape, Vector2, Vector3 } from "three";

/**
 * Key material, built in code (docs/BLUEPRINT.md §13). Keys are graphite or pale, never a meaning colour (D-13).
 *
 * A key pair is a rounded tile split along a zig-zag, so the halves visibly belong together and click apart. The
 * public half has a round tag hole (it is handed out); the private half has a keyhole (it opens things). Shape, not
 * only colour, tells them apart.
 *
 * The shared secret is a rounded hexagon cut into four pieces, one per Diffie-Hellman result in the session setup
 * (`session.secret`). Both phones end up with the same shape.
 */
export const KEY_TILE = { w: 0.9, d: 0.56, thick: 0.1, teeth: 3, tooth: 0.07 } as const;
export const SECRET = { radius: 0.62, thick: 0.16, gap: 0.025 } as const;

/** The seam: a zig-zag from bottom to top at x around 0. Shared by both halves so they interlock exactly. */
function seam(): Vector2[] {
  const { d, teeth, tooth } = KEY_TILE;
  const pts: Vector2[] = [];
  const n = teeth * 2;
  for (let i = 0; i <= n; i++) pts.push(new Vector2(i === 0 || i === n ? 0 : i % 2 ? tooth : -tooth, -d / 2 + (i / n) * d));
  return pts;
}

function half(side: -1 | 1): Shape {
  const { w, d } = KEY_TILE;
  const r = 0.12;
  const x = (side * w) / 2;
  const s = new Shape();
  const sm = seam();
  // Seam bottom → outer bottom corner → outer top corner → seam top → down the seam.
  s.moveTo(sm[0]!.x, sm[0]!.y);
  s.lineTo(x - side * r, -d / 2);
  if (side === 1) {
    s.absarc(x - r, -d / 2 + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x, d / 2 - r);
    s.absarc(x - r, d / 2 - r, r, 0, Math.PI / 2, false);
  } else {
    s.absarc(x + r, -d / 2 + r, r, -Math.PI / 2, -Math.PI, true);
    s.lineTo(x, d / 2 - r);
    s.absarc(x + r, d / 2 - r, r, Math.PI, Math.PI / 2, true);
  }
  for (let i = sm.length - 1; i >= 0; i--) s.lineTo(sm[i]!.x, sm[i]!.y);
  const cx = (side * w) / 4 + side * 0.02;
  const hole = new Path();
  if (side === -1) {
    hole.absarc(cx, 0, 0.075, 0, Math.PI * 2, true);
  } else {
    // A keyhole: a circle over a narrow slot.
    hole.moveTo(cx - 0.022, -0.1);
    hole.lineTo(cx + 0.022, -0.1);
    hole.lineTo(cx + 0.03, 0.02);
    hole.absarc(cx, 0.045, 0.05, -0.93, Math.PI + 0.93, false);
    hole.lineTo(cx - 0.022, -0.1);
  }
  s.holes.push(hole);
  return s;
}

function extrude(shape: Shape, depth: number) {
  const g = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.014,
    bevelThickness: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  // Lie flat, face up, centred on its thickness.
  g.translate(0, 0, -depth / 2).rotateX(-Math.PI / 2);
  return g;
}

/** One of four pieces of the secret: the hexagon clipped to a quadrant, nudged out from the centre by the gap. */
function secretPiece(k: number): Shape {
  const R = SECRET.radius;
  const h = (R * Math.sqrt(3)) / 2;
  // Hexagon with points on the x axis; quadrant k spans angles k·90° to (k+1)·90°.
  const corners: [number, number][][] = [
    [[0, 0], [R, 0], [R / 2, h], [0, h]],
    [[0, 0], [0, h], [-R / 2, h], [-R, 0]],
    [[0, 0], [-R, 0], [-R / 2, -h], [0, -h]],
    [[0, 0], [0, -h], [R / 2, -h], [R, 0]],
  ];
  const pts = corners[k]!;
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const len = Math.hypot(cx, cy) || 1;
  const ox = (cx / len) * SECRET.gap;
  const oy = (cy / len) * SECRET.gap;
  const s = new Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x + ox, y + oy) : s.moveTo(x + ox, y + oy)));
  s.closePath();
  return s;
}

export function useKeyHalves() {
  const geo = useMemo(() => ({ pub: extrude(half(-1), KEY_TILE.thick), priv: extrude(half(1), KEY_TILE.thick) }), []);
  useEffect(
    () => () => {
      geo.pub.dispose();
      geo.priv.dispose();
    },
    [geo],
  );
  return geo;
}

/** The secret's flat outline (hexagon and the two cuts), lying face up at its top surface: the shape still to come. */
function outline(): BufferGeometry {
  const R = SECRET.radius;
  const h = (R * Math.sqrt(3)) / 2;
  const y = SECRET.thick / 2 + 0.02;
  const hex: [number, number][] = [
    [R, 0],
    [R / 2, h],
    [-R / 2, h],
    [-R, 0],
    [-R / 2, -h],
    [R / 2, -h],
  ];
  const pts: Vector3[] = [];
  // Shape (x, y) lies at (x, ·, −y) once flat, like the pieces.
  hex.forEach(([x, z], i) => {
    const [nx, nz] = hex[(i + 1) % 6]!;
    pts.push(new Vector3(x, y, -z), new Vector3(nx, y, -nz));
  });
  pts.push(new Vector3(-R, y, 0), new Vector3(R, y, 0), new Vector3(0, y, -h), new Vector3(0, y, h));
  return new BufferGeometry().setFromPoints(pts);
}

export function useSecretPieces() {
  const geo = useMemo(() => ({ pieces: [0, 1, 2, 3].map((k) => extrude(secretPiece(k), SECRET.thick)), outline: outline() }), []);
  useEffect(
    () => () => {
      geo.pieces.forEach((g) => g.dispose());
      geo.outline.dispose();
    },
    [geo],
  );
  return geo;
}
