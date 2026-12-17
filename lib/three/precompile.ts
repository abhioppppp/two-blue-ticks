import type { Camera, Object3D, Scene, WebGLRenderer } from "three";

/**
 * Compiles every material in `scene` up front, including objects that are hidden until later in the journey, so the
 * first time something appears (the message key, the label, the tunnel) the frame does not stall on shader
 * compilation. Measured: a 3 s stall in scene 3 with a 4× throttled CPU on Intel UHD 620 before this.
 *
 * three only compiles visible objects, so everything is shown for the synchronous part of `compileAsync` and hidden
 * again straight after: nothing is drawn in between. The browser finishes compiling in parallel where it can.
 */
export function precompile(gl: WebGLRenderer, scene: Scene, camera: Camera): Promise<unknown> {
  const hidden: Object3D[] = [];
  scene.traverse((o) => {
    if (!o.visible) {
      hidden.push(o);
      o.visible = true;
    }
  });
  try {
    return gl.compileAsync(scene, camera);
  } finally {
    for (const o of hidden) o.visible = false;
  }
}
