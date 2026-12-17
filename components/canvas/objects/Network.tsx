"use client";

import { useEffect, useMemo } from "react";
import {
  CapsuleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { neutral } from "@/config/tokens";
import { WORLD } from "@/config/world";

/**
 * Scene 4's set (docs/BLUEPRINT.md §13): the Wi-Fi router, the cell tower and the fibre conduit. Illustrative, like
 * the hall: no real network route is shown (`network.path`). All neutral. The tower's lattice is one instanced beam.
 */
export const CONDUIT = { width: 1.8, height: 0.62, wall: 0.1, floor: 0.1 } as const;

const UP = new Vector3(0, 1, 0);

/** A beam (unit cylinder along Y) placed between two points. */
function beam(a: Vector3, b: Vector3): Matrix4 {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const q = new Quaternion().setFromUnitVectors(UP, dir.normalize());
  return new Matrix4().compose(mid, q, new Vector3(1, len, 1));
}

/** The tower's lattice: four tapering legs, X-bracing on every face and a ring at every level. */
function latticeMatrices(): Matrix4[] {
  const h = WORLD.tower.height - 0.9;
  const levels = 6;
  const halfAt = (y: number) => 0.72 + (0.2 - 0.72) * (y / h);
  const corner = (y: number, c: number) => {
    const s = halfAt(y);
    const sx = c === 0 || c === 3 ? -s : s;
    const sz = c < 2 ? -s : s;
    return new Vector3(sx, y, sz);
  };
  const out: Matrix4[] = [];
  for (let c = 0; c < 4; c++) out.push(beam(corner(0.18, c), corner(h, c)));
  for (let l = 0; l < levels; l++) {
    const y0 = 0.18 + (l * (h - 0.18)) / levels;
    const y1 = 0.18 + ((l + 1) * (h - 0.18)) / levels;
    for (let c = 0; c < 4; c++) {
      const n = (c + 1) % 4;
      out.push(beam(corner(y0, c), corner(y1, n)));
      out.push(beam(corner(y0, n), corner(y1, c)));
      out.push(beam(corner(y1, c), corner(y1, n)));
    }
  }
  return out;
}

function conduitShape(): Shape {
  const { width: w, height: h, wall: t, floor: f } = CONDUIT;
  const r = 0.12;
  const s = new Shape();
  s.moveTo(-w / 2 + r, 0);
  s.lineTo(w / 2 - r, 0);
  s.absarc(w / 2 - r, r, r, -Math.PI / 2, 0, false);
  s.lineTo(w / 2, h);
  s.lineTo(w / 2 - t, h);
  s.lineTo(w / 2 - t, f);
  s.lineTo(-w / 2 + t, f);
  s.lineTo(-w / 2 + t, h);
  s.lineTo(-w / 2, h);
  s.lineTo(-w / 2, r);
  s.absarc(-w / 2 + r, r, r, Math.PI, Math.PI * 1.5, false);
  s.closePath();
  return s;
}

export function Network() {
  const parts = useMemo(() => {
    const [x0, , z0] = WORLD.conduit.from;
    const [x1, , z1] = WORLD.conduit.to;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const m = {
      shell: new MeshStandardMaterial({ color: neutral.plaster, roughness: 0.6 }),
      card: new MeshStandardMaterial({ color: neutral.card, roughness: 0.7 }),
      clay: new MeshStandardMaterial({ color: "#efe4da", roughness: 0.75 }),
      metal: new MeshPhysicalMaterial({ color: "#e2e5e7", roughness: 0.32, metalness: 0.45, envMapIntensity: 1.5 }),
      fibre: new MeshPhysicalMaterial({ color: "#f7f8f8", roughness: 0.15, metalness: 0, clearcoat: 0, envMapIntensity: 1.6 }),
    };
    const g = {
      beam: new CylinderGeometry(0.035, 0.035, 1, 6),
      plinth: new RoundedBoxGeometry(1.9, 0.18, 1.9, 2, 0.05),
      mast: new CylinderGeometry(0.06, 0.07, 1.4, 12),
      panel: new RoundedBoxGeometry(0.3, 1.05, 0.1, 2, 0.04),
      dish: new SphereGeometry(0.3, 24, 10, 0, Math.PI * 2, 0, Math.PI / 3.2).scale(1, 0.55, 1),
      router: new RoundedBoxGeometry(1.3, 0.3, 0.85, 3, 0.1),
      antenna: new CapsuleGeometry(0.045, 0.85, 4, 10),
      light: new CylinderGeometry(0.035, 0.035, 0.02, 12),
      conduit: new ExtrudeGeometry(conduitShape(), { depth: len, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 6 })
        .translate(0, 0, -len / 2)
        .rotateY(Math.PI / 2),
      strand: new CylinderGeometry(0.03, 0.03, len - 0.1, 8).rotateZ(Math.PI / 2),
    };
    const lattice = new InstancedMesh(g.beam, m.metal, latticeMatrices().length);
    latticeMatrices().forEach((mx, i) => lattice.setMatrixAt(i, mx));
    lattice.castShadow = true;
    lattice.receiveShadow = true;
    // Two bundles of three fibres, one along each wall, clear of the capsule's tunnel.
    const strandM: Matrix4[] = [];
    for (const side of [-1, 1]) {
      for (const [dz, y] of [
        [0.08, 0.17],
        [0.13, 0.27],
        [0.04, 0.27],
      ] as const) {
        strandM.push(new Matrix4().makeTranslation(0, y, side * (CONDUIT.width / 2 - CONDUIT.wall - dz)));
      }
    }
    const strands = new InstancedMesh(g.strand, m.fibre, strandM.length);
    strandM.forEach((mx, i) => strands.setMatrixAt(i, mx));
    strands.castShadow = true;
    return { m, g, lattice, strands, len, rot: -Math.atan2(z1 - z0, x1 - x0), mid: [(x0 + x1) / 2, 0, (z0 + z1) / 2] as const };
  }, []);

  useEffect(
    () => () => {
      Object.values(parts.m).forEach((x) => x.dispose());
      Object.values(parts.g).forEach((x) => x.dispose());
      parts.lattice.dispose();
      parts.strands.dispose();
    },
    [parts],
  );

  const { m, g } = parts;
  const [tx, , tz] = WORLD.tower.base;
  const top = WORLD.tower.height - 0.9;
  const [rx, , rz] = WORLD.wifiRouter;
  return (
    <>
      {/* Cell tower */}
      <group position={[tx, 0, tz]}>
        <mesh geometry={g.plinth} material={m.card} position-y={0.09} castShadow receiveShadow />
        <primitive object={parts.lattice} />
        <mesh geometry={g.mast} material={m.metal} position-y={top + 0.5} castShadow />
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
          return (
            <mesh key={i} geometry={g.panel} material={m.shell} position={[Math.sin(a) * 0.32, top + 0.55, Math.cos(a) * 0.32]} rotation-y={a} castShadow receiveShadow />
          );
        })}
        <mesh geometry={g.dish} material={m.shell} position={[0.32, top - 0.5, 0.32]} rotation={[Math.PI / 2.4, 0, -Math.PI / 4]} castShadow />
      </group>
      {/* Wi-Fi router: its light is plain white, never a meaning colour */}
      <group position={[rx, 0, rz]}>
        {/* A stop on the route: always drawn, even when its small parts are skipped (lib/three/shadowDetail.ts). */}
        <mesh geometry={g.router} material={m.shell} position-y={0.15} castShadow receiveShadow userData={{ detail: false }} />
        {[-0.42, 0.42].map((dx) => (
          <mesh key={dx} geometry={g.antenna} material={m.card} position={[dx, 0.78, -0.3]} rotation-z={dx * 0.25} castShadow />
        ))}
        <mesh geometry={g.light} material={m.metal} position={[0, 0.305, 0.3]} />
      </group>
      {/* Fibre conduit: open-topped, so daylight reaches the capsule inside */}
      <group position={parts.mid} rotation-y={parts.rot}>
        <mesh geometry={g.conduit} material={m.clay} castShadow receiveShadow />
        <primitive object={parts.strands} />
      </group>
    </>
  );
}
