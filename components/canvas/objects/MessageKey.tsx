"use client";

import { useEffect, useMemo, type Ref } from "react";
import { ExtrudeGeometry, MeshPhysicalMaterial, Path, Shape, type Group } from "three";
import { neutral } from "@/config/tokens";

/**
 * The message key (scene 3, and scene 8's key turn): a drawn key outline, bevelled and extruded. Graphite, never a
 * meaning colour (DECISIONS.md D-13). Its origin is the tip of the bit, so "insert into the keyhole" is just moving
 * the origin onto the keyhole.
 */
export const KEY_SIZE = { length: 0.95, bowRadius: 0.17 } as const;

function keyShape(): Shape {
  const half = 0.036;
  const bowY = 0.76;
  const r = KEY_SIZE.bowRadius;
  const join = bowY - Math.sqrt(r * r - half * half);
  const a0 = Math.atan2(join - bowY, half);
  const s = new Shape();
  s.moveTo(-half, 0);
  // The bit: two teeth with a notch, on the right of the tip.
  s.lineTo(0.16, 0);
  s.lineTo(0.16, 0.055);
  s.lineTo(0.112, 0.055);
  s.lineTo(0.112, 0.1);
  s.lineTo(0.16, 0.1);
  s.lineTo(0.16, 0.19);
  s.lineTo(half, 0.19);
  // Up the shaft, round the bow, back down.
  s.lineTo(half, join);
  s.absarc(0, bowY, r, a0, Math.PI - a0, false);
  s.lineTo(-half, join);
  s.lineTo(-half, 0);
  const hole = new Path();
  hole.absarc(0, bowY, 0.072, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
}

export function MessageKeyModel({ group }: { group: Ref<Group> }) {
  const geo = useMemo(() => {
    const g = new ExtrudeGeometry(keyShape(), {
      depth: 0.036,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.012,
      bevelSegments: 3,
      curveSegments: 28,
    });
    g.translate(0, 0, -0.018);
    return g;
  }, []);
  const mat = useMemo(
    () => new MeshPhysicalMaterial({ color: neutral.graphite, metalness: 0.65, roughness: 0.3, envMapIntensity: 1.5 }),
    [],
  );
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  return (
    <group ref={group} visible={false}>
      <mesh geometry={geo} material={mat} castShadow />
    </group>
  );
}
