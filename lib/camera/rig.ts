/** The camera's live state, written by CameraRig each frame and read by the render gate and the test hook. */
export const cameraRig = {
  settled: false,
  /** Where the camera is looking (the light follows it so shadows stay sharp near the action). */
  target: { x: 0, y: 0, z: 0 },
};
