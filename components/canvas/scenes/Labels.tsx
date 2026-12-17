"use client";

import { useRef, type RefObject } from "react";
import { labelLayer } from "../labelLayer";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { SceneId } from "@/config/journey";
import { WORLD, type Vec3 } from "@/config/world";
import { scrollToScene } from "@/lib/animation/scroll";
import { journey } from "@/lib/journey/runtime";

/** When the camera is wide enough to need names on things. */
function wideShot(j: number): boolean {
  return (j >= 2.15 && j < 2.85) || (j >= 7.45 && j < 7.8) || (j >= 9.22 && j < 9.75) || j >= 10.2;
}

const PLACES: { at: Vec3; label: string; scene: SceneId; overviewOnly?: boolean }[] = [
  { at: [0, 1.4, 3.4], label: "Your phone", scene: "type" },
  { at: [WORLD.friendPhone[0], 1.4, 3.4], label: "Your friend's phone", scene: "unlock" },
  { at: [WORLD.wifiRouter[0], 1.7, WORLD.wifiRouter[2]], label: "Wi-Fi router", scene: "travel", overviewOnly: true },
  { at: [WORLD.tower.base[0], WORLD.tower.height + 1.0, WORLD.tower.base[2]], label: "Cell tower", scene: "travel", overviewOnly: true },
  { at: [13.8, 1.3, -1.3], label: "Fibre", scene: "travel", overviewOnly: true },
  { at: [19.6, 3.4, -3.4], label: "Data hall (illustration)", scene: "server", overviewOnly: true },
  { at: [25.4, 2.4, -1.6], label: "Waiting shelf", scene: "offline", overviewOnly: true },
];

/**
 * Real HTML labels in the 3D view. In wide shots the phones are named; in the overview (scene 10) every stop is a
 * button that jumps back to its scene. Shown and hidden from journey progress, without React state.
 */
export function Labels() {
  const els = useRef<(HTMLElement | null)[]>([]);
  useFrame(() => {
    const j = journey.j;
    const wide = wideShot(j);
    const overview = j >= 10.2;
    PLACES.forEach((p, i) => {
      const el = els.current[i];
      if (!el) return;
      const on = p.overviewOnly ? overview : wide;
      el.style.opacity = on ? "1" : "0";
      el.style.visibility = on ? "visible" : "hidden";
      el.tabIndex = overview ? 0 : -1;
    });
  });

  return (
    <>
      {PLACES.map((p, i) => (
        <Html key={p.label} position={p.at} center zIndexRange={[6, 0]} portal={labelLayer as RefObject<HTMLElement>}>
          <button
            ref={(el) => void (els.current[i] = el)}
            type="button"
            tabIndex={-1}
            onClick={() => scrollToScene(p.scene)}
            className="pointer-events-auto rounded-pill bg-glass/95 px-3 py-1 text-sm font-semibold whitespace-nowrap text-ink shadow ring-1 ring-line transition-opacity duration-300 hover:ring-graphite"
            style={{ opacity: 0, visibility: "hidden" }}
          >
            {p.label}
          </button>
        </Html>
      ))}
    </>
  );
}
