import { describe, expect, it } from "vitest";
import { BoxGeometry, Group, Mesh, PerspectiveCamera, Scene, Vector3 } from "three";
import { MIN_SIZE, resetShadowDetail, setDrawMinSize, updateShadowDetail } from "@/lib/three/shadowDetail";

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

describe("draw detail by shot size (Medium and Low)", () => {
  it("skips tiny parts of the set in wide shots, keeps story objects and marked parts, and restores them", () => {
    resetShadowDetail();
    const scene = new Scene();
    const set = new Group();
    set.userData.detail = true;
    const button = new Mesh(new BoxGeometry(0.2, 0.2, 0.2));
    const hall = new Mesh(new BoxGeometry(6, 3, 6));
    const router = new Mesh(new BoxGeometry(0.2, 0.2, 0.2));
    router.userData.detail = false;
    set.add(button, hall, router);
    const token = new Mesh(new BoxGeometry(0.2, 0.2, 0.2)); // the message: not in the set
    scene.add(set, token);
    scene.updateMatrixWorld(true);
    const camera = new PerspectiveCamera();
    const target = new Vector3();
    setDrawMinSize(0.012);
    camera.position.set(0, 40, 30);
    updateShadowDetail(scene, camera, target);
    expect(button.layers.test(camera.layers)).toBe(false);
    expect(hall.layers.test(camera.layers)).toBe(true);
    expect(router.layers.test(camera.layers)).toBe(true);
    expect(token.layers.test(camera.layers)).toBe(true);
    camera.position.set(0, 3, 4);
    updateShadowDetail(scene, camera, target);
    expect(button.layers.test(camera.layers)).toBe(true);
    // High draws everything.
    camera.position.set(0, 40, 30);
    setDrawMinSize(0);
    updateShadowDetail(scene, camera, target);
    expect(button.layers.test(camera.layers)).toBe(true);
  });
});
