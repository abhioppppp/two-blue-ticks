import { describe, expect, it } from "vitest";
import { BoxGeometry, Mesh, PerspectiveCamera, Scene, Vector3 } from "three";
import { MIN_SIZE, resetShadowDetail, updateShadowDetail } from "@/lib/three/shadowDetail";

function setup() {
  resetShadowDetail();
  const scene = new Scene();
  const button = new Mesh(new BoxGeometry(0.2, 0.2, 0.2));
  button.castShadow = true;
  const hall = new Mesh(new BoxGeometry(6, 3, 6));
  hall.castShadow = true;
  const glass = new Mesh(new BoxGeometry(0.2, 0.2, 0.2));
  scene.add(button, hall, glass);
  scene.updateMatrixWorld(true);
  return { scene, button, hall, glass, camera: new PerspectiveCamera() };
}

describe("shadow detail by shot size", () => {
  it("drops small shadows in a wide shot, keeps them in a close-up, and never adds one", () => {
    const { scene, button, hall, glass, camera } = setup();
    const target = new Vector3();
    camera.position.set(0, 40, 30); // 50 away: the button is 0.17 / 50 < MIN_SIZE
    updateShadowDetail(scene, camera, target);
    expect(button.castShadow).toBe(false);
    expect(hall.castShadow).toBe(true);
    expect(glass.castShadow).toBe(false);
    camera.position.set(0, 3, 4); // 5 away
    updateShadowDetail(scene, camera, target);
    expect(button.castShadow).toBe(true);
    expect(glass.castShadow).toBe(false);
    expect(0.2 * Math.sqrt(3) * 0.5 / 5).toBeGreaterThan(MIN_SIZE);
  });
});
