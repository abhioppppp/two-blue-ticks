"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshStandardMaterial, Object3D } from "three";
import { J_MAX } from "@/config/journey";
import { TIERS } from "@/config/quality";
import { daylight } from "@/config/tokens";
import { cameraRig } from "@/lib/camera/rig";
import { journey } from "@/lib/journey/runtime";
import { smooth } from "@/lib/state/machine";
import { updateShadowDetail } from "@/lib/three/shadowDetail";
import { useEnvStore } from "@/stores/env";

const SUN_OFFSET = { x: -12, y: 22, z: 15 };

/**
 * Bright daylight that moves from morning to afternoon along the journey (DECISIONS.md D-02): tinted sky and table,
 * a warm sun with clear shadows that follows the camera's target, and a soft sky fill. The scene 1 flashback has its
 * own cooler light inside the memory card (scenes/MemoryInset.tsx); the table itself stays in the present.
 */
export function Daylight() {
  const scene = useThree((s) => s.scene);
  const tier = TIERS[useEnvStore((s) => s.quality.tier)];
  const sun = useRef<DirectionalLight>(null);
  const hemi = useRef<HemisphereLight>(null);
  const ground = useRef<Mesh>(null);
  const lightTarget = useMemo(() => new Object3D(), []);
  const c = useMemo(
    () => ({
      skyA: new Color(daylight.skyMorning),
      skyB: new Color(daylight.skyAfternoon),
      groundA: new Color(daylight.groundMorning),
      groundB: new Color(daylight.groundAfternoon),
      sunA: new Color(daylight.sunMorning),
      sunB: new Color(daylight.sunAfternoon),
      shadeA: new Color(daylight.shadeMorning),
      shadeB: new Color(daylight.shadeAfternoon),
      white: new Color("#ffffff"),
      sky: new Color(),
      ground: new Color(),
      sunNow: new Color(),
      shade: new Color(),
    }),
    [],
  );

  useEffect(() => {
    scene.background = c.sky;
    scene.fog = new Fog(c.sky, 70, 150);
    scene.add(lightTarget);
    return () => {
      scene.background = null;
      scene.fog = null;
      scene.remove(lightTarget);
    };
  }, [scene, c, lightTarget]);

  const camera = useThree((s) => s.camera);

  // The tier sets the sun's shadow map (config/quality.ts). A new size needs a new map: drop the old one.
  useEffect(() => {
    const s = sun.current;
    if (!s) return;
    s.castShadow = tier.shadows;
    if (s.shadow.mapSize.width !== tier.shadowMapSize) {
      s.shadow.mapSize.set(tier.shadowMapSize, tier.shadowMapSize);
      s.shadow.map?.dispose();
      s.shadow.map = null;
    }
    s.shadow.radius = tier.shadowRadius;
  }, [tier]);

  useFrame(() => {
    updateShadowDetail(scene, camera, cameraRig.target);
    const j = journey.j;
    const t = smooth(j / J_MAX);
    c.sky.lerpColors(c.skyA, c.skyB, t);
    c.ground.lerpColors(c.groundA, c.groundB, t);
    // The sun tints the light; half white keeps the afternoon warm without turning everything orange.
    c.sunNow.lerpColors(c.sunA, c.sunB, t).lerp(c.white, 0.45);
    c.shade.lerpColors(c.shadeA, c.shadeB, t);
    if (scene.fog instanceof Fog) scene.fog.color.copy(c.sky);
    const g = ground.current;
    if (g) (g.material as MeshStandardMaterial).color.copy(c.ground);
    const h = hemi.current;
    if (h) {
      h.color.copy(c.sky);
      h.groundColor.copy(c.shade);
      h.intensity = 1.55;
    }
    const s = sun.current;
    if (s) {
      const tg = cameraRig.target;
      s.position.set(tg.x + SUN_OFFSET.x, tg.y + SUN_OFFSET.y, tg.z + SUN_OFFSET.z);
      lightTarget.position.set(tg.x, tg.y, tg.z);
      s.target = lightTarget;
      s.color.copy(c.sunNow);
      s.intensity = 2.6;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={["#dfe8f0", "#b9c8d8", 1.25]} />
      <directionalLight
        ref={sun}
        intensity={2.3}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={1}
        shadow-camera-far={80}
      />
      <mesh ref={ground} rotation-x={-Math.PI / 2} position={[17, 0, 0]} receiveShadow>
        <planeGeometry args={[260, 200]} />
        <meshStandardMaterial color={daylight.groundMorning} roughness={0.95} />
      </mesh>
    </>
  );
}
