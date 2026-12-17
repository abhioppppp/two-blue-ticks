import type { Camera, InstancedMesh, Mesh, Object3D, Sphere, Vector3Like } from "three";

/**
 * Shadow and draw detail by shot size (DECISIONS.md D-75, D-80). In a wide shot the shadow of a button or a small token is a few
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
  /** Whether it is part of the set or the phones (may be skipped when tiny). */
  inDetail?: boolean;
  /** Its own layers, to restore. */
  layers?: number;
}

let lastDistance = -1;
let frames = 0;

/** The threshold in use: MIN_SIZE on High, larger on Medium (config/quality.ts). */
let minSize = MIN_SIZE;

export function setShadowMinSize(size: number): void {
  if (size === minSize) return;
  minSize = size;
  // Re-check every part on the next frame.
  lastDistance = -1;
}

/**
 * Draw detail (Medium and Low, D-80): the same measure decides whether a part of the set or the phones is drawn at all.
 * Only parts inside a group marked `userData.detail` take part (the static set and the phones; a part marked false, such
 * as the router's body, is kept); the story's objects (the message, keys, receipts) are always drawn. A skipped part is moved off the camera's layer, so components that
 * show and hide things with `visible` are not disturbed.
 */
let drawMinSize = 0;

export function setDrawMinSize(size: number): void {
  if (size === drawMinSize) return;
  drawMinSize = size;
  lastDistance = -1;
}

/** The nearest `userData.detail` up the tree decides: true inside the set and the phones, false for a part kept anyway. */
function inDetailGroup(o: Object3D): boolean {
  for (let p: Object3D | null = o; p; p = p.parent) {
    const d = (p.userData as { detail?: boolean }).detail;
    if (d !== undefined) return d;
  }
  return false;
}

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
    data.inDetail ??= inDetailGroup(mesh);
    if (!data.casts && !data.inDetail) return;
    const size = (boundsOf(mesh).radius * mesh.matrixWorld.getMaxScaleOnAxis()) / d;
    if (data.casts) mesh.castShadow = size > minSize;
    if (data.inDetail) {
      data.layers ??= mesh.layers.mask;
      mesh.layers.mask = size > drawMinSize ? data.layers : 0;
    }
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
  minSize = MIN_SIZE;
  drawMinSize = 0;
  lastDistance = -1;
  frames = 0;
}
