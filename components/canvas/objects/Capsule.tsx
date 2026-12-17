"use client";

import { useEffect, useMemo, type Ref } from "react";
import {
  BufferGeometry,
  CircleGeometry,
  ExtrudeGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  type Group,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { meaning } from "@/config/tokens";
import { roundedRectShape } from "@/lib/three/shapes";

/**
 * The message capsule, built in code (docs/BLUEPRINT.md §13). Two lathed halves with a real wall: the left half's
 * lip slides into a recess in the right half, a latch band with eight domed bolts and a keyhole plate (where the
 * message key goes in) sits on the left half at the seam, and the right half carries an embossed padlock. Violet
 * means encrypted, so the whole object is violet; its lacquer is the only clearcoat in the scene.
 *
 * Each half is built along +Y from the seam and turned onto the X axis, so `left` opens towards −X and `right`
 * towards +X; Message.tsx moves and tilts them.
 */
export const CAPSULE = { radius: 0.42, barrel: 0.62 } as const;
const R = CAPSULE.radius;
const LB = CAPSULE.barrel;
const WALL = 0.048;
const RI = R - WALL;
const LIP = { length: 0.07, outer: R - 0.024 } as const;
const BAND = { from: 0.016, to: 0.15, out: 0.032 } as const;
const BAND_MID = (BAND.from + BAND.to) / 2;
const DOME_STEPS = 16;

const v = (r: number, y: number) => new Vector2(Math.max(1e-4, r), y);

/** Profile of one half, (radius, distance from the seam), from the inner pole round the rim to the outer pole. */
function halfProfile(withLip: boolean): Vector2[] {
  const pts: Vector2[] = [];
  for (let i = 0; i <= DOME_STEPS; i++) {
    const a = (Math.PI / 2) * (1 - i / DOME_STEPS);
    pts.push(v(RI * Math.cos(a), LB + RI * Math.sin(a)));
  }
  if (withLip) {
    // The lip continues the inner wall past the seam; then a step out to the rim.
    pts.push(v(RI, -LIP.length + 0.006), v(RI + 0.006, -LIP.length), v(LIP.outer - 0.006, -LIP.length));
    pts.push(v(LIP.outer, -LIP.length + 0.006), v(LIP.outer, -0.004), v(LIP.outer + 0.004, 0));
  } else {
    // A recess that takes the other half's lip.
    const rr = LIP.outer + 0.003;
    pts.push(v(RI, LIP.length + 0.008), v(RI + 0.004, LIP.length + 0.002), v(rr - 0.004, LIP.length));
    pts.push(v(rr, LIP.length - 0.004), v(rr, 0.004), v(rr + 0.003, 0));
  }
  pts.push(v(R - 0.007, 0), v(R, 0.007));
  for (let i = 0; i <= DOME_STEPS; i++) {
    const a = (Math.PI / 2) * (i / DOME_STEPS);
    pts.push(v(R * Math.cos(a), LB + R * Math.sin(a)));
  }
  return pts;
}

/** The latch band: a raised ring with rounded edges, slightly sunk into the shell. */
function bandProfile(): Vector2[] {
  const o = R + BAND.out;
  return [
    v(R - 0.006, BAND.from),
    v(o - 0.012, BAND.from),
    v(o - 0.003, BAND.from + 0.004),
    v(o, BAND.from + 0.013),
    v(o, BAND.to - 0.013),
    v(o - 0.003, BAND.to - 0.004),
    v(o - 0.012, BAND.to),
    v(R - 0.006, BAND.to),
  ];
}

/** A padlock outline: body with a keyhole, and a shackle. Units: world, about 0.2 tall. */
function padlockShapes(): Shape[] {
  const body = roundedRectShape(0.17, 0.13, 0.026, 0, -0.035);
  const hole = new Shape();
  hole.absarc(0, -0.026, 0.017, 0, Math.PI * 2, false);
  body.holes.push(hole);
  const s = new Shape();
  const ro = 0.058;
  const ri = 0.036;
  s.moveTo(-ro, 0.03);
  s.lineTo(-ro, 0.07);
  s.absarc(0, 0.07, ro, Math.PI, 0, true);
  s.lineTo(ro, 0.03);
  s.lineTo(ri, 0.03);
  s.lineTo(ri, 0.07);
  s.absarc(0, 0.07, ri, 0, Math.PI, false);
  s.lineTo(-ri, 0.03);
  s.closePath();
  return [body, s];
}

/** Orientation that turns local +Z to `normal` and local +Y to `up` (both unit, perpendicular). */
function basis(normal: Vector3, up: Vector3): Quaternion {
  const x = new Vector3().crossVectors(up, normal);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, up, normal));
}

function buildGeometries() {
  const left = new LatheGeometry(halfProfile(true), 72);
  const right = new LatheGeometry(halfProfile(false), 72);
  const band = new LatheGeometry(bandProfile(), 72);
  const bolt = new SphereGeometry(0.03, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1);
  const plate = new RoundedBoxGeometry(0.1, 0.022, 0.118, 2, 0.008);
  const keyhole = new CircleGeometry(0.016, 20);
  const keySlot = new PlaneGeometry(0.012, 0.03);
  const emblem = new ExtrudeGeometry(padlockShapes(), {
    depth: 0.01,
    bevelEnabled: true,
    bevelSize: 0.005,
    bevelThickness: 0.005,
    bevelSegments: 3,
    curveSegments: 16,
  });
  // The delivery label: a blank white sticker with two address lines. Never text in the canvas (the scanner card
  // says what it reads, in HTML).
  const label = new RoundedBoxGeometry(0.3, 0.17, 0.012, 2, 0.005);
  const line = new PlaneGeometry(1, 1);
  return { left, right, band, bolt, plate, keyhole, keySlot, emblem, label, line } satisfies Record<string, BufferGeometry>;
}

/** Bolt matrices round the band, leaving the top free for the keyhole plate. Lathe frame: top is +X. */
function boltMatrices(): Matrix4[] {
  const up = new Vector3(0, 1, 0);
  return Array.from({ length: 8 }, (_, k) => {
    const phi = Math.PI / 2 + Math.PI / 8 + (k * Math.PI) / 4;
    const n = new Vector3(Math.sin(phi), 0, Math.cos(phi));
    const p = n.clone().multiplyScalar(R + BAND.out - 0.004).setY(BAND_MID);
    return new Matrix4().compose(p, new Quaternion().setFromUnitVectors(up, n), new Vector3(1, 1, 1));
  });
}

export function CapsuleModel({ left, right, label }: { left: Ref<Group>; right: Ref<Group>; label?: Ref<Group> }) {
  const geo = useMemo(() => buildGeometries(), []);
  const mat = useMemo(
    () => ({
      lacquer: new MeshPhysicalMaterial({ color: meaning.violet, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 }),
      metal: new MeshPhysicalMaterial({ color: "#4a2fc0", roughness: 0.3, metalness: 0.6, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 1.4 }),
      mark: new MeshStandardMaterial({ color: "#f4f1ff", roughness: 0.38 }),
      paper: new MeshStandardMaterial({ color: "#fbfaf7", roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0 }),
      ink: new MeshStandardMaterial({ color: "#a9b0b6", roughness: 0.7 }),
      dark: new MeshStandardMaterial({ color: "#1c1046", roughness: 0.5 }),
    }),
    [],
  );
  const bolts = useMemo(() => {
    const m = new InstancedMesh(geo.bolt, mat.metal, 8);
    boltMatrices().forEach((mx, i) => m.setMatrixAt(i, mx));
    m.castShadow = true;
    return m;
  }, [geo, mat]);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mat).forEach((m) => m.dispose());
      bolts.dispose();
    },
    [geo, mat, bolts],
  );

  // Right half: the emblem faces up and towards the viewer. Lathe frame after turning onto +X: lathe −X is world +Y.
  const emblemN = new Vector3(-0.6, 0, 0.8);
  const emblemUp = new Vector3(-0.8, 0, -0.6);
  const emblemQ = basis(emblemN, emblemUp);
  const emblemP = emblemN.clone().multiplyScalar(R - 0.006).setY(LB * 0.55);
  // Left half's delivery label, mirroring the emblem: lathe +X is world +Y once turned onto −X.
  const labelN = new Vector3(0.6, 0, 0.8);
  const labelQ = basis(labelN, new Vector3(0.8, 0, -0.6));
  const labelP = labelN.clone().multiplyScalar(R + 0.002).setY(LB * 0.5);
  // Left half's keyhole plate: on top of the band (lathe +X is world +Y once turned onto −X).
  const plateP: [number, number, number] = [R + BAND.out + 0.008, BAND_MID, 0];

  return (
    <>
      <group ref={left}>
        <group rotation-z={Math.PI / 2}>
          <mesh geometry={geo.left} material={mat.lacquer} castShadow receiveShadow />
          <mesh geometry={geo.band} material={mat.metal} castShadow receiveShadow />
          <primitive object={bolts} />
          <group ref={label} position={labelP} quaternion={labelQ} visible={false}>
            <mesh geometry={geo.label} material={mat.paper} castShadow />
            <mesh geometry={geo.line} material={mat.ink} position={[-0.02, 0.026, 0.0065]} scale={[0.2, 0.022, 1]} />
            <mesh geometry={geo.line} material={mat.ink} position={[-0.045, -0.026, 0.0065]} scale={[0.15, 0.022, 1]} />
          </group>
          <group position={plateP} rotation-z={-Math.PI / 2}>
            <mesh geometry={geo.plate} material={mat.mark} castShadow />
            <group position-y={0.0115} rotation-x={-Math.PI / 2}>
              <mesh geometry={geo.keyhole} material={mat.dark} position-y={0.008} />
              <mesh geometry={geo.keySlot} material={mat.dark} position-y={-0.012} />
            </group>
          </group>
        </group>
      </group>
      <group ref={right}>
        <group rotation-z={-Math.PI / 2}>
          <mesh geometry={geo.right} material={mat.lacquer} castShadow receiveShadow />
          <mesh geometry={geo.emblem} material={mat.mark} position={emblemP} quaternion={emblemQ} castShadow />
        </group>
      </group>
    </>
  );
}
