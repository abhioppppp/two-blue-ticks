"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Shape,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MILESTONES as M } from "@/config/journey";
import { neutral } from "@/config/tokens";
import { WORLD } from "@/config/world";
import { journey } from "@/lib/journey/runtime";
import { ramp } from "@/lib/state/machine";
import { roundedRectShape } from "@/lib/three/shapes";

/**
 * The data hall (scenes 5 to 7): an illustration, because WhatsApp's real server design is not public (the scanner
 * card says so). An open-roofed room on a pale clay slab: frosted walls on plaster mullions, racks with vent grilles,
 * a roller conveyor through two doorways, the scanner arch, the shelf where capsules wait, and the public key store.
 * All neutral: only the message is coloured. Repeated parts are instanced.
 */
const [CX, , CZ] = WORLD.hall.center;
const [SX, SH, SZ] = WORLD.hall.size;
const X0 = CX - SX / 2;
const X1 = CX + SX / 2;
const ZB = CZ - SZ / 2;
const DOOR = 0.95;
const SIDE_H = 1.3;
/** The scanner: a gantry with one leg behind the conveyor and a head reaching over it, so nothing stands between the
 *  camera and the capsule. Heights from the floor; `head` is where the light comes from. */
const ARCH = { back: 1.05, leg: 0.3, front: 0.25, top: 2.35, beam: 0.6, head: 1.58, depth: 0.36 } as const;
const RACK = { w: 0.78, h: 2.0, d: 0.7 } as const;
const RACKS: [number, number][] = [
  [17.75, ZB + 0.55],
  [18.6, ZB + 0.55],
  [19.45, ZB + 0.55],
  [20.3, ZB + 0.55],
  [21.15, ZB + 0.55],
  [26.35, ZB + 0.55],
  [17.75, ZB + 1.45],
  [18.6, ZB + 1.45],
  [26.35, ZB + 1.45],
];
const C = WORLD.conveyor;
const ROLLER_STEP = 0.3;

const MAT = {
  shell: "#f3f2ee",
  frosted: "#ffffff",
  machine: "#bcc2c7",
  roller: "#d5d8db",
} as const;

function archShape(): Shape {
  // Drawn in (u, y) with u = −z: the leg is at the back (u > 0), the head at the front (u < 0).
  const { back: o, leg, front: f, top: h, beam, head } = ARCH;
  const i = o - leg;
  const under = h - beam;
  const s = new Shape();
  s.moveTo(o, 0);
  s.lineTo(o, h - 0.35);
  s.absarc(o - 0.35, h - 0.35, 0.35, 0, Math.PI / 2, false);
  s.lineTo(-f + 0.18, h);
  s.absarc(-f + 0.18, h - 0.18, 0.18, Math.PI / 2, Math.PI, false);
  s.lineTo(-f, head + 0.06);
  s.absarc(-f + 0.06, head + 0.06, 0.06, Math.PI, Math.PI * 1.5, false);
  s.lineTo(f + 0.12, head);
  s.lineTo(f + 0.12, under);
  s.lineTo(i - 0.25, under);
  s.absarc(i - 0.25, under - 0.25, 0.25, Math.PI / 2, 0, true);
  s.lineTo(i, 0);
  s.closePath();
  return s;
}

/** Rack front: vent slots in groups and a column of small status lights, all in greys. */
function grilleTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 320;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ecedeb";
  ctx.fillRect(0, 0, c.width, c.height);
  for (let unit = 0; unit < 6; unit++) {
    const y0 = 14 + unit * 50;
    ctx.fillStyle = "#e1e3e2";
    ctx.beginPath();
    ctx.roundRect(8, y0, 112, 42, 5);
    ctx.fill();
    ctx.fillStyle = "#b7bcc0";
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.roundRect(16, y0 + 7 + k * 8, 70, 3.5, 1.75);
      ctx.fill();
    }
    ctx.fillStyle = unit % 2 ? "#ffffff" : "#9aa1a8";
    ctx.beginPath();
    ctx.arc(104, y0 + 12, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c9cdd0";
    ctx.beginPath();
    ctx.arc(104, y0 + 26, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function instanced(geo: RoundedBoxGeometry | CylinderGeometry | PlaneGeometry, mat: MeshStandardMaterial, mats: Matrix4[], shadow = true) {
  const m = new InstancedMesh(geo, mat, mats.length);
  mats.forEach((mx, i) => m.setMatrixAt(i, mx));
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

const at = (x: number, y: number, z: number, q = new Quaternion(), s = new Vector3(1, 1, 1)) => new Matrix4().compose(new Vector3(x, y, z), q, s);

export function DataHall() {
  const beam = useRef<Mesh>(null);
  const parts = useMemo(() => {
    const grille = grilleTexture();
    const m = {
      floor: new MeshStandardMaterial({ color: neutral.clay, roughness: 0.85 }),
      shell: new MeshStandardMaterial({ color: MAT.shell, roughness: 0.6 }),
      card: new MeshStandardMaterial({ color: neutral.card, roughness: 0.7 }),
      frosted: new MeshPhysicalMaterial({ color: MAT.frosted, roughness: 0.55, transparent: true, opacity: 0.5, depthWrite: false, side: DoubleSide }),
      machine: new MeshPhysicalMaterial({ color: MAT.machine, roughness: 0.38, metalness: 0.35, envMapIntensity: 1.3 }),
      roller: new MeshPhysicalMaterial({ color: MAT.roller, roughness: 0.3, metalness: 0.55, envMapIntensity: 1.4 }),
      grille: new MeshStandardMaterial({ map: grille, roughness: 0.65 }),
      strip: new MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.15, roughness: 0.3 }),
      beam: new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }),
    };
    const g = {
      floor: new ExtrudeGeometry(roundedRectShape(SX, SZ, 0.35), { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10 })
        .rotateX(-Math.PI / 2)
        .translate(CX, 0.03, CZ),
      post: new RoundedBoxGeometry(0.12, 1, 0.12, 2, 0.03),
      rail: new RoundedBoxGeometry(1, 0.12, 0.14, 2, 0.04),
      panel: new PlaneGeometry(1, 1),
      rack: new RoundedBoxGeometry(RACK.w, RACK.h, RACK.d, 3, 0.05),
      face: new PlaneGeometry(RACK.w - 0.1, RACK.h - 0.12),
      roller: new CylinderGeometry(0.06, 0.06, 0.92, 16).rotateX(Math.PI / 2),
      belt: new RoundedBoxGeometry(C.to - C.from, 0.3, 0.98, 2, 0.05),
      side: new RoundedBoxGeometry(C.to - C.from, 0.16, 0.08, 2, 0.03),
      arch: new ExtrudeGeometry(archShape(), { depth: ARCH.depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 14 })
        .translate(0, 0, -ARCH.depth / 2)
        .rotateY(Math.PI / 2),
      strip: new PlaneGeometry(ARCH.depth - 0.08, ARCH.front * 2 + 0.06),
      beam: new PlaneGeometry(1.0, ARCH.head + 0.12 - C.top),
      shelf: new RoundedBoxGeometry(2.4, 0.08, 0.95, 2, 0.03),
      leg: new RoundedBoxGeometry(0.1, WORLD.shelf.top - 0.08, 0.8, 2, 0.03),
      store: new RoundedBoxGeometry(1.5, 1.0, 1.0, 3, 0.06),
    };

    // Mullions: posts along the back wall and at the ends and doorways of the side walls.
    const posts: Matrix4[] = [];
    for (let i = 0; i <= 8; i++) posts.push(at(X0 + (i * SX) / 8, SH / 2, ZB, undefined, new Vector3(1, SH, 1)));
    for (const x of [X0, X1]) {
      for (const z of [-DOOR, DOOR, CZ + SZ / 2]) posts.push(at(x, SIDE_H / 2, z, undefined, new Vector3(1, SIDE_H, 1)));
    }
    const rails: Matrix4[] = [at(CX, SH, ZB, undefined, new Vector3(SX, 1, 1))];
    const sideLen = SZ / 2 - DOOR;
    for (const x of [X0, X1]) {
      for (const sgn of [-1, 1]) {
        rails.push(at(x, SIDE_H, sgn * (DOOR + sideLen / 2), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2), new Vector3(sideLen, 1, 1)));
      }
    }
    const panels: Matrix4[] = [at(CX, SH / 2, ZB - 0.01, undefined, new Vector3(SX, SH, 1))];
    for (const x of [X0, X1]) {
      for (const sgn of [-1, 1]) {
        panels.push(at(x, SIDE_H / 2, sgn * (DOOR + sideLen / 2), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2), new Vector3(sideLen, SIDE_H, 1)));
      }
    }
    const racks = RACKS.map(([x, z]) => at(x, RACK.h / 2 + 0.13, z));
    const faces = RACKS.map(([x, z]) => at(x, RACK.h / 2 + 0.13, z + RACK.d / 2 + 0.004));
    const rollers: Matrix4[] = [];
    for (let x = C.from + 0.2; x <= C.to - 0.2; x += ROLLER_STEP) rollers.push(at(x, C.top - 0.06, C.z));

    const inst = {
      posts: instanced(g.post, m.shell, posts),
      rails: instanced(g.rail, m.shell, rails),
      panels: instanced(g.panel, m.frosted, panels, false),
      racks: instanced(g.rack, m.shell, racks),
      faces: instanced(g.face, m.grille, faces, false),
      rollers: instanced(g.roller, m.roller, rollers),
    };
    inst.panels.renderOrder = 1;
    return { grille, m, g, inst };
  }, []);

  useEffect(
    () => () => {
      parts.grille.dispose();
      Object.values(parts.m).forEach((x) => x.dispose());
      Object.values(parts.g).forEach((x) => x.dispose());
      Object.values(parts.inst).forEach((x) => x.dispose());
    },
    [parts],
  );

  // The scanner's light sweeps across the capsule while it reads the label.
  useFrame(() => {
    const t = ramp(journey.j, M.scanStart, M.scanEnd);
    const on = t > 0 && t < 1;
    const b = beam.current;
    if (b) {
      b.visible = on;
      b.position.x = WORLD.scannerX - 0.55 + 1.1 * t;
    }
    parts.m.beam.opacity = 0.32 * Math.sin(Math.PI * t);
    parts.m.strip.emissiveIntensity = 0.15 + 1.1 * Math.sin(Math.PI * t);
  });

  const { m, g, inst } = parts;
  const [shx, , shz] = WORLD.shelf.center;
  const [kx, , kz] = WORLD.keyStore;
  const sx = WORLD.scannerX;
  const beltY = C.top - 0.06 - 0.15 - 0.02;
  return (
    <group>
      <mesh geometry={g.floor} material={m.floor} receiveShadow />
      <primitive object={inst.posts} />
      <primitive object={inst.rails} />
      <primitive object={inst.panels} />
      <primitive object={inst.racks} />
      <primitive object={inst.faces} />
      {/* Conveyor: a base, two side rails, rollers */}
      <mesh geometry={g.belt} material={m.card} position={[(C.from + C.to) / 2, beltY, C.z]} castShadow receiveShadow />
      {([-1, 1] as const).map((sgn) => (
        <mesh key={sgn} geometry={g.side} material={m.shell} position={[(C.from + C.to) / 2, C.top - 0.02, C.z + sgn * 0.5]} castShadow receiveShadow />
      ))}
      <primitive object={inst.rollers} />
      {/* Scanner arch with its light strip and the sweep */}
      <mesh geometry={g.arch} material={m.machine} position={[sx, 0.12, C.z]} castShadow receiveShadow />
      {/* The head's light, facing down onto the capsule */}
      <mesh geometry={g.strip} material={m.strip} position={[sx, 0.12 + ARCH.head - 0.004, C.z - 0.06]} rotation-x={Math.PI / 2} />
      <mesh
        ref={beam}
        geometry={g.beam}
        material={m.beam}
        position={[sx, (0.12 + ARCH.head + C.top) / 2, C.z]}
        rotation-y={Math.PI / 2}
        visible={false}
      />
      {/* Shelf for capsules that wait */}
      <mesh geometry={g.shelf} material={m.shell} position={[shx, WORLD.shelf.top - 0.04, shz]} castShadow receiveShadow />
      {[-1.1, 1.1].map((dx) => (
        <mesh key={dx} geometry={g.leg} material={m.shell} position={[shx + dx, (WORLD.shelf.top - 0.08) / 2, shz]} castShadow receiveShadow />
      ))}
      {/* Public key store */}
      <mesh geometry={g.store} material={m.card} position={[kx, 0.5, kz]} castShadow receiveShadow />
    </group>
  );
}
