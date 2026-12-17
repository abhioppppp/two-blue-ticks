"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, Vector3 } from "three";
import { CAMERA_DAMPING, MOBILE_FRAMING, VIEW_SHIFT } from "@/config/camera";
import { experimentPose, poseAt, stillPose, type Pose } from "@/lib/camera/pose";
import { cameraRig } from "@/lib/camera/rig";
import { experiment } from "@/lib/experiments/runtime";
import { journey } from "@/lib/journey/runtime";
import { still } from "@/lib/motion/still";
import { useEnvStore } from "@/stores/env";
import { useMessageStore } from "@/stores/message";

/**
 * Moves the camera to the pose for the current progress (config/camera.ts), with frame-rate independent damping so
 * fast scrolling never produces a cut. Reduced motion holds still shots and snaps between them (TickerBridge
 * cross-fades the change, D-78). The picture is shifted away from the interface
 * with a view offset: right of the caption on desktop, above the sheet on mobile. A running experiment has its own shot.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const goal = useRef<Pose>({ position: new Vector3(), target: new Vector3(), fov: 40 });
  const target = useRef(new Vector3());
  const first = useRef(true);

  useEffect(() => {
    const { width: w, height: h } = size;
    if (w / h < MOBILE_FRAMING.aspectBelow) camera.setViewOffset(w, h, 0, h * VIEW_SHIFT.mobileY, w, h);
    else camera.setViewOffset(w, h, -w * VIEW_SHIFT.desktopX, 0, w, h);
    camera.updateProjectionMatrix();
    first.current = true;
  }, [camera, size]);

  useFrame((_, delta) => {
    const aspect = size.width / size.height;
    const g = experiment.id
      ? experimentPose(experiment.id, aspect, goal.current)
      : still.reduced
        ? stillPose(still.index, aspect, goal.current)
        : poseAt(journey.j, aspect, useMessageStore.getState().override, goal.current);
    if (document.documentElement.dataset.record === "true" && aspect >= 1.7 && journey.j >= 9.15 && journey.j < 10.1) {
      g.position.set(17, 24, 38);
      g.target.set(17, 0, 0);
      g.fov = 38;
    }
    const snap = first.current || useEnvStore.getState().reducedMotion;
    first.current = false;
    const k = (rate: number) => (snap ? 1 : 1 - Math.exp(-rate * delta));
    const dp = camera.position.distanceTo(g.position);
    const dt = target.current.distanceTo(g.target);
    camera.position.lerp(g.position, k(CAMERA_DAMPING.position));
    target.current.lerp(g.target, k(CAMERA_DAMPING.target));
    const fov = camera.fov + (g.fov - camera.fov) * k(CAMERA_DAMPING.fov);
    if (Math.abs(fov - camera.fov) > 1e-4) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(target.current);
    cameraRig.target.x = target.current.x;
    cameraRig.target.y = target.current.y;
    cameraRig.target.z = target.current.z;
    cameraRig.settled = dp < CAMERA_DAMPING.settle && dt < CAMERA_DAMPING.settle && Math.abs(g.fov - camera.fov) < 0.01;
  });

  return null;
}
