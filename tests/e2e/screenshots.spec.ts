import { test } from "@playwright/test";
import { SCENE_IDS } from "@/config/journey";
import { ready, scrollToJ, waitSettled } from "./helpers";

/**
 * A screenshot of every scene (at a representative moment) at 1440 and 390 px, written to test-results/shots/ to be
 * looked at by a person. `npm run shots`.
 */
const MOMENTS: Record<(typeof SCENE_IDS)[number], number> = {
  type: 0.5,
  keys: 1.5,
  secret: 2.55,
  lock: 3.55,
  travel: 4.5,
  server: 5.45,
  offline: 6.45,
  delivered: 7.5,
  unlock: 8.75,
  read: 9.45,
  journey: 10.8,
};

test("every scene", async ({ page }, info) => {
  test.setTimeout(180_000);
  await ready(page);
  await page.getByTestId("composer-input").fill("Reached home? घर पहुँच गए 🏠");
  for (const id of SCENE_IDS) {
    await scrollToJ(page, MOMENTS[id]);
    await waitSettled(page);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `test-results/shots/${info.project.name}/${String(SCENE_IDS.indexOf(id)).padStart(2, "0")}-${id}.png` });
  }
});

/** The Go deeper panels with diagrams, and one experiment's panel, for review. */
test("Go deeper panels", async ({ page }, info) => {
  test.setTimeout(120_000);
  await ready(page);
  for (const [j, name] of [
    [0.5, "Type"],
    [3.55, "Lock"],
    [4.5, "Travel"],
  ] as const) {
    await scrollToJ(page, j);
    await waitSettled(page);
    await page.getByRole("button", { name: `Go deeper: ${name}` }).filter({ visible: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    await page.waitForTimeout(450);
    await page.screenshot({ path: `test-results/shots/${info.project.name}/deeper-${name.toLowerCase()}.png` });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  }
  await scrollToJ(page, 10.8);
  await waitSettled(page);
  await page.getByTestId("exp-network").click();
  await page.getByRole("button", { name: "Go deeper: Cut the network" }).click();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(450);
  await page.screenshot({ path: `test-results/shots/${info.project.name}/deeper-exp-network.png` });
});
