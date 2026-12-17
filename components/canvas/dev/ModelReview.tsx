"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Color, Fog, NeutralToneMapping, PCFShadowMap, type DirectionalLight, type Group, type PerspectiveCamera } from "three";
import { Studio } from "@/components/canvas/environment/Studio";
import { CapsuleModel } from "@/components/canvas/objects/Capsule";
import { Phone } from "@/components/canvas/objects/Phone";
import { makeScreenCanvas } from "@/components/canvas/objects/Phones";
import { daylight } from "@/config/tokens";
import { drawFriend, drawYours } from "@/lib/three/screenArt";
import { MODEL_VIEWS, type ModelName, type View } from "./modelViews";

/**
 * Model review (development only): one object close up, in the journey's own light (morning daylight, studio
 * reflections, the same renderer settings), from a few fixed views. Portrait screens pull the camera back.
 */
/** Portrait screens: how far to pull back, per object (the capsule is wide, so it needs more room). */
const PORTRAIT_PULL: Record<ModelName, number> = { phone: 1.65, capsule: 2.15 };

function Rig({ view, pull }: { view: View; pull: number }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const portrait = size.width / size.height < 0.8;
    const [px, py, pz] = view.pos;
    const [tx, ty, tz] = view.target;
    const k = portrait ? pull : 1;
    camera.position.set(tx + (px - tx) * k, ty + (py - ty) * k, tz + (pz - tz) * k);
    camera.fov = view.fov + (portrait ? 6 : 0);
    camera.lookAt(tx, ty, tz);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, view, pull, invalidate]);
  return null;
}

function Light({ target }: { target: [number, number, number] }) {
  const sun = useRef<DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    scene.background = new Color(daylight.skyMorning);
    scene.fog = new Fog(daylight.skyMorning, 70, 150);
    const s = sun.current;
    if (s) {
      s.target.position.set(...target);
      s.target.updateMatrixWorld();
    }
  }, [scene, target]);
  const sunColor = useMemo(() => new Color(daylight.sunMorning).lerp(new Color("#ffffff"), 0.45), []);
  return (
    <>
      <hemisphereLight args={[daylight.skyMorning, daylight.shadeMorning, 1.55]} />
      <directionalLight
        ref={sun}
        position={[target[0] - 12, target[1] + 22, target[2] + 15]}
        color={sunColor}
        intensity={2.6}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-radius={4}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={1}
        shadow-camera-far={80}
      />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial color={daylight.groundMorning} roughness={0.95} />
      </mesh>
    </>
  );
}

function PhoneSubject({ view }: { view: string }) {
  const yours = useMemo(() => makeScreenCanvas(), []);
  const friend = useMemo(() => makeScreenCanvas(), []);
  const glass = useRef(1);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    glass.current = view === "inside" ? 0.1 : 1;
    invalidate();
  }, [view, invalidate]);
  useEffect(() => {
    const draw = () => {
      drawYours(yours.ctx, "Reached home? घर पहुँच गए 🏠", "sent");
      yours.tex.needsUpdate = true;
      drawFriend(friend.ctx, true, false);
      friend.tex.needsUpdate = true;
      invalidate();
    };
    draw();
    void document.fonts?.ready.then(draw);
    return () => {
      yours.tex.dispose();
      friend.tex.dispose();
    };
  }, [yours, friend, invalidate]);
  return (
    <>
      <Phone at={[0, 0, 0]} finish="yours" screen={yours.tex} glass={glass} />
      {view === "pair" && <Phone at={[4.4, 0, 0]} finish="friend" screen={friend.tex} />}
    </>
  );
}

function CapsuleSubject({ view }: { view: string }) {
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const o = view === "open" ? 1 : 0;
    if (left.current) {
      left.current.position.x = -o * 0.55;
      left.current.rotation.z = o * 0.3;
    }
    if (right.current) {
      right.current.position.x = o * 0.55;
      right.current.rotation.z = -o * 0.3;
    }
    invalidate();
  }, [view, invalidate]);
  return (
    <group position={[0, 0.455, 0]}>
      <CapsuleModel left={left} right={right} />
    </group>
  );
}

export function ModelReview({ name, initialView }: { name: ModelName; initialView?: string }) {
  const views = MODEL_VIEWS[name] as Record<string, View>;
  const [view, setView] = useState(() => (initialView && initialView in views ? initialView : Object.keys(views)[0]!));
  const v = views[view]!;
  return (
    <div className="fixed inset-0">
      <Canvas
        frameloop="demand"
        shadows={{ type: PCFShadowMap }}
        dpr={[1, 2]}
        gl={{ antialias: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1.08 }}
        camera={{ fov: 32, near: 0.05, far: 200 }}
        onCreated={({ gl }) => gl.domElement.setAttribute("data-ready", "true")}
      >
        <Rig view={v} pull={PORTRAIT_PULL[name]} />
        <Light target={v.target} />
        <Studio />
        {name === "phone" ? <PhoneSubject view={view} /> : <CapsuleSubject view={view} />}
      </Canvas>
      <div className="fixed top-2 left-2 z-10 flex flex-wrap gap-1 text-sm" data-testid="views">
        {Object.keys(views).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setView(k)}
            className={`rounded-pill px-3 py-1 ring-1 ring-line ${k === view ? "bg-ink text-plaster" : "bg-glass/90 text-ink"}`}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
