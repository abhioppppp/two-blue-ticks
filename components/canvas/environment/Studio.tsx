"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { PMREMGenerator, type Scene } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** How strongly the reflections light the set. Low: daylight does the lighting, this only gives surfaces something
 *  soft to reflect (bevels, glass, the capsule's lacquer). */
export const STUDIO_INTENSITY = 0.42;

const NONE: Scene[] = [];

/**
 * Soft studio reflections without a download: three's procedural RoomEnvironment, prefiltered once. Applied to the
 * main scene and to any extra scene passed in (the memory card's inset), then disposed with the canvas.
 */
export function Studio({ extra = NONE }: { extra?: Scene[] }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    for (const s of [scene, ...extra]) {
      s.environment = env;
      s.environmentIntensity = STUDIO_INTENSITY;
    }
    return () => {
      for (const s of [scene, ...extra]) s.environment = null;
      env.dispose();
    };
  }, [gl, scene, extra]);

  return null;
}
