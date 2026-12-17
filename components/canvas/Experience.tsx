"use client";

import { Canvas } from "@react-three/fiber";
import { NeutralToneMapping, PCFShadowMap } from "three";
import { useEnvStore } from "@/stores/env";
import { CameraRig } from "./camera/CameraRig";
import { QualityController } from "./engine/QualityController";
import { TickerBridge } from "./engine/TickerBridge";
import { renderGate } from "./engine/renderGate";
import { Daylight } from "./environment/Daylight";
import { Experiments } from "./experiments/Experiments";
import { Studio } from "./environment/Studio";
import { Phones } from "./objects/Phones";
import { StaticSet } from "./objects/StaticSet";
import { KeysAndSecret } from "./scenes/KeysAndSecret";
import { Labels } from "./scenes/Labels";
import { MemoryInset } from "./scenes/MemoryInset";
import { Message } from "./scenes/Message";
import { ServerActs } from "./scenes/ServerActs";

/**
 * The one persistent canvas. R3F's own loop is off (`frameloop="never"`): TickerBridge steps it from GSAP's ticker
 * through the render gate.
 */
export default function Experience() {
  return (
    <Canvas
      frameloop="never"
      shadows={{ type: PCFShadowMap }}
      dpr={useEnvStore.getState().quality.dpr}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: NeutralToneMapping, toneMappingExposure: 1.08 }}
      camera={{ fov: 38, near: 0.1, far: 240, position: [5.6, 11, 10.6] }}
      onCreated={({ gl }) => {
        // The picture is decorative: each scene's section describes it in words. Labels drawn over it stay readable.
        gl.domElement.setAttribute("aria-hidden", "true");
        // A new canvas (first start, or Retry after a loss) has a fresh context.
        renderGate.unblock("context-lost");
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          // Unmounting the canvas loses its context on purpose (the illustrations chosen in Settings): not a failure.
          if (useEnvStore.getState().engine === "off") return;
          e.preventDefault();
          renderGate.block("context-lost");
          useEnvStore.setState({ engine: "lost", engineNote: "The 3D view stopped." });
        });
      }}
    >
      <TickerBridge />
      <QualityController />
      <CameraRig />
      <Daylight />
      <Studio />
      <StaticSet />
      <Phones />
      <KeysAndSecret />
      <Message />
      <ServerActs />
      <Labels />
      <MemoryInset />
      <Experiments />
    </Canvas>
  );
}
