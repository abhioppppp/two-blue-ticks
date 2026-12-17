import type { Camera, InstancedMesh, Mesh, Object3D, Sphere, Vector3Like } from "three";

/**
 * Shadow detail by shot size (DECISIONS.md D-75). In a wide shot the shadow of a button or a small token is a few
 * pixels, but it still costs a draw call in the shadow pass. A part that was made to cast a shadow casts it only while
 * it is big enough in the shot: its bounding radius over the camera's distance to what it looks at must exceed
 * MIN_SIZE (a radius of about 15 px on a 900 px tall screen at the usual 40° field of view). Close-ups keep every shadow.
 */
export const MIN_SIZE = 0.012;

/** Re-check when the shot's distance changes by this much, and every so many rendered frames (tokens grow and shrink). */
const STEP = 0.5;
const EVERY_FRAMES = 15;

interface ShadowData {
  /** Whether the part was made to cast a shadow. */
  casts?: boolean;
}

let lastDistance = -1;
let frames = 0;

export function updateShadowDetail(scene: Object3D, camera: Camera, target: Vector3Like): void {
  const d = camera.position.distanceTo(target);
  frames++;
  if (Math.abs(d - lastDistance) < STEP && frames < EVERY_FRAMES) return;
  lastDistance = d;
  frames = 0;
  scene.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const data = mesh.userData as ShadowData;
    data.casts ??= mesh.castShadow;
    if (!data.casts) return;
    const r = boundsOf(mesh).radius * mesh.matrixWorld.getMaxScaleOnAxis();
    mesh.castShadow = r / d > MIN_SIZE;
  });
}

/** An instanced mesh's own bounds cover all its instances; its geometry's cover only one. */
function boundsOf(mesh: Mesh): Sphere {
  const inst = mesh as InstancedMesh;
  if (inst.isInstancedMesh) {
    if (!inst.boundingSphere) inst.computeBoundingSphere();
    return inst.boundingSphere!;
  }
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  return mesh.geometry.boundingSphere!;
}

/** For tests and hot reload. */
export function resetShadowDetail(): void {
  lastDistance = -1;
  frames = 0;
}
