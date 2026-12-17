import { expect, test } from "@playwright/test";
import { J_MAX } from "@/config/journey";
import { expectConsistent, getJ, ready, scrollToJ, waitSettled } from "./helpers";

/**
 * Scroll consistency: whatever the route to a point (slow, fast, a jump, backwards, a refresh, a resize), the
 * interface, the state machine and the 3D object agree.
 */
test.describe("scroll consistency", () => {
  test.beforeEach(async ({ page }) => {
    await ready(page);
  });

  test("slow scrolling forwards through every milestone", async ({ page }) => {
    for (let j = 0; j <= J_MAX; j += 0.25) {
      await scrollToJ(page, Math.min(j, J_MAX));
      await expectConsistent(page);
    }
  });

  test("fast scrolling, then reversing", async ({ page, isMobile }) => {
    test.skip(!!isMobile, "Wheel input is a desktop gesture; mobile covers this through jumps and scrolling.");
    await page.mouse.move(900, 400);
    for (let i = 0; i < 30; i++) await page.mouse.wheel(0, 900);
    await page.waitForTimeout(1500);
    await expectConsistent(page);
    const far = await getJ(page);
    expect(far).toBeGreaterThan(3);
    for (let i = 0; i < 20; i++) await page.mouse.wheel(0, -900);
    await page.waitForTimeout(1500);
    await expectConsistent(page);
    expect(await getJ(page)).toBeLessThan(far);
  });

  test("backwards from the end to the start", async ({ page }) => {
    for (let j = J_MAX; j >= 0; j -= 0.37) {
      await scrollToJ(page, j);
      await expectConsistent(page);
    }
  });

  test("jumping with the route map", async ({ page, isMobile }) => {
    const nav = page.getByRole("navigation", { name: /Route map/ }).filter({ visible: true });
    const stop = isMobile ? nav.getByRole("button", { name: "Stop 9: Unlock" }) : nav.getByRole("button", { name: "Unlock" });
    await stop.click();
    await expect.poll(() => getJ(page), { timeout: 8_000 }).toBeGreaterThan(7.99);
    await expect.poll(() => getJ(page), { timeout: 8_000 }).toBeLessThan(8.1);
    await expectConsistent(page);
    // Back to an early stop: the message is readable again on your phone.
    const back = isMobile ? nav.getByRole("button", { name: "Stop 2: Keys" }) : nav.getByRole("button", { name: "Keys" });
    await back.click();
    await expect.poll(() => getJ(page), { timeout: 8_000 }).toBeLessThan(1.1);
    await expectConsistent(page);
  });

  test("refresh keeps the place and the state", async ({ page }) => {
    await scrollToJ(page, 5.7);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.engine === "ready", null, { timeout: 60_000 });
    const j = await getJ(page);
    expect(j).toBeGreaterThan(5.6);
    expect(j).toBeLessThan(5.8);
    await expectConsistent(page);
  });

  test("resizing keeps the point in the story", async ({ page, isMobile }) => {
    test.skip(!!isMobile, "Phones rotate rather than resize; covered by the desktop run.");
    await scrollToJ(page, 6.5);
    await page.setViewportSize({ width: 1024, height: 700 });
    await expect.poll(() => getJ(page), { timeout: 5_000 }).toBeCloseTo(6.5, 1);
    await expectConsistent(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(() => getJ(page), { timeout: 5_000 }).toBeCloseTo(6.5, 1);
    await expectConsistent(page);
  });

  test("the online switch changes the story, and the parts still agree", async ({ page }) => {
    await scrollToJ(page, 6.2);
    await page.getByTestId("online-switch").click();
    await expectConsistent(page, true);
    await scrollToJ(page, 6.5);
    await expectConsistent(page, true);
    expect(await page.evaluate(() => window.__tbt!.state())).toBe("inTransit");
    await page.getByTestId("online-switch").click();
    await expectConsistent(page, false);
    expect(await page.evaluate(() => window.__tbt!.state())).toBe("queued");
    // Switched off, your friend comes online only late in the scene, and the switch follows by itself.
    await scrollToJ(page, 6.8);
    await expectConsistent(page, false);
    await expect(page.getByTestId("online-switch")).toHaveAttribute("aria-checked", "false");
    await scrollToJ(page, 6.95);
    await expectConsistent(page, false);
    await expect(page.getByTestId("online-switch")).toHaveAttribute("aria-checked", "true");
  });

  test("untouched, the switch turns on when your friend comes online", async ({ page }) => {
    await scrollToJ(page, 6.5);
    await expect(page.getByTestId("online-switch")).toHaveAttribute("aria-checked", "false");
    await scrollToJ(page, 6.72);
    await expect(page.getByTestId("online-switch")).toHaveAttribute("aria-checked", "true");
    await expectConsistent(page, null);
  });

  test("the camera settles at every scene", async ({ page }) => {
    for (let i = 0; i < J_MAX; i++) {
      await scrollToJ(page, i + 0.5);
      await waitSettled(page);
    }
  });
});
