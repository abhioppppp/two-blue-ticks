import { expect, test, type Page } from "@playwright/test";
import { expectConsistent, ready, scrollToJ, waitSettled } from "./helpers";
import { NET_STEPS } from "../../lib/experiments/status";

/** "Try to break it": the four experiments on the overview, their cards, the status card and the 3D clock agree. */

const exp = (page: Page) => page.evaluate(() => window.__tbt!.experiment());

async function shot(page: Page, name: string, isMobile: boolean) {
  await waitSettled(page);
  await page.waitForTimeout(250);
  await page.screenshot({ path: `test-results/shots/${isMobile ? "mobile" : "desktop"}/${name}.png` });
}

/** The status card on screen shows the experiment's status, not the journey's. */
async function expectStatus(page: Page) {
  await expect
    .poll(async () => {
      const s = await exp(page);
      const dom = await page.evaluate(() => {
        const el = [...document.querySelectorAll<HTMLElement>("[data-testid=status]")].find((n) => n.offsetParent !== null);
        return { who: el?.dataset.who, ticks: el?.dataset.ticks, source: el?.dataset.source };
      });
      return dom.source === "experiment" && dom.who === s.who && dom.ticks === s.ticks ? "ok" : JSON.stringify({ s, dom });
    })
    .toBe("ok");
}

test.describe("experiments", () => {
  test.beforeEach(async ({ page }) => {
    await ready(page);
    await scrollToJ(page, 10.8);
    await waitSettled(page);
  });

  test("cut the network: the clock stays, your phone retries, reconnecting gets one tick", async ({ page, isMobile }) => {
    await page.getByTestId("exp-network").click();
    const card = page.getByTestId("experiment");
    await expect(card).toBeVisible();
    await expect(card.getByRole("heading", { name: "Cut the network." })).toBeFocused();
    // Cut while the capsule is on its way. On a loaded machine the click can land after it has arrived ("It got there
    // first"): then send again and cut sooner, as the card says.
    for (let attempt = 0; attempt < 3; attempt++) {
      await expect.poll(async () => (await exp(page)).phase).toBe("sending");
      await page.getByTestId("exp-primary").click();
      await expect.poll(async () => NET_STEPS[(await exp(page)).step]).not.toBe("sending");
      if (NET_STEPS[(await exp(page)).step] !== "arrivedNoCut") break;
      await page.getByRole("button", { name: "Send again" }).click();
    }
    // Lost, then waiting: the "Cut." note shows only briefly, so check the state rather than the words.
    expect(["lost", "waiting"]).toContain(NET_STEPS[(await exp(page)).step]);
    await expectStatus(page);
    expect((await exp(page)).ticks).toBe("clock");
    await expect.poll(async () => (await exp(page)).retries, { timeout: 15_000 }).toBeGreaterThanOrEqual(1);
    await expect(page.getByTestId("exp-retries")).toContainText("illustrative");
    await expect(page.getByText("Network cut")).toBeVisible();
    await shot(page, "exp-network", isMobile);
    await page.getByRole("button", { name: "Reconnect" }).click();
    await expect.poll(async () => (await exp(page)).phase, { timeout: 12_000 }).toBe("sending");
    await expect.poll(async () => (await exp(page)).phase, { timeout: 20_000 }).toBe("arrived");
    await expectStatus(page);
    expect((await exp(page)).ticks).toBe("sent");
    await expect(page.getByRole("button", { name: "Send again" })).toBeVisible();
    // Esc goes back to the overview, focus returns to the experiment's button, and the journey's status is back.
    await page.keyboard.press("Escape");
    await expect(card).toBeHidden();
    await expect(page.getByTestId("exp-network")).toBeFocused();
    await expectConsistent(page);
  });

  for (const [id, step, name] of [
    ["photo", 3, "exp-photo"],
    ["group", 3, "exp-group"],
    ["laptop", 2, "exp-laptop"],
  ] as const) {
    test(`${id}: plays to the end, and the status card agrees all the way`, async ({ page, isMobile }) => {
      await page.getByTestId(`exp-${id}`).click();
      await expect(page.getByTestId("experiment")).toHaveAttribute("data-experiment", id);
      // A representative moment for the review screenshots: jump to a step, let it move, pause.
      await page.getByRole("button", { name: `Step ${step + 1} of` }).click();
      await page.waitForTimeout(id === "laptop" ? 1400 : 1000);
      await page.getByRole("button", { name: "Pause", exact: true }).click();
      await expectStatus(page);
      await shot(page, name, isMobile);
      await page.getByRole("button", { name: "Play", exact: true }).click();
      await expect(page.getByTestId("experiment")).toHaveAttribute("data-done", "true", { timeout: 20_000 });
      await expectStatus(page);
      const s = await exp(page);
      expect(s.ticks).toBe("delivered");
      expect(s.who).toBe("both");
      if (id === "group") await expect(page.getByTestId("status").filter({ visible: true })).toContainText("You and the group");
      await shot(page, `${name}-end`, isMobile);
      await expect(page.getByRole("button", { name: "Replay", exact: true })).toBeVisible();
    });
  }

  test("Go deeper from an experiment pauses its clock", async ({ page }) => {
    await page.getByTestId("exp-photo").click();
    await page.getByRole("button", { name: "Go deeper: Send a photo" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "How a photo travels" })).toBeVisible();
    const t0 = (await exp(page)).t;
    await page.waitForTimeout(800);
    expect((await exp(page)).t).toBeCloseTo(t0, 3);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    // Esc closed the panel only, not the experiment.
    await expect(page.getByTestId("experiment")).toBeVisible();
  });

  test("scrolling back out of the overview ends the experiment", async ({ page }) => {
    await page.getByTestId("exp-group").click();
    await expect(page.getByTestId("experiment")).toBeVisible();
    await scrollToJ(page, 9.5);
    await expect.poll(async () => (await exp(page)).id).toBeNull();
    await expectConsistent(page);
  });
});
