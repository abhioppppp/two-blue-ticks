import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { J_MAX } from "@/config/journey";
import { getJ, KNOWN_CONSOLE, ready, scrollToJ, send } from "./helpers";

test("Go deeper pauses the journey and closes with Esc", async ({ page }) => {
  await ready(page);
  await scrollToJ(page, 5.5);
  const open = page.getByRole("button", { name: "Go deeper: Server" });
  await open.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { level: 2 })).toBeVisible();
  // Paused: scrolling the page does nothing while the panel is open.
  const before = await getJ(page);
  await page.mouse.wheel(0, 1500);
  await page.keyboard.press("PageDown");
  await page.waitForTimeout(500);
  expect(await getJ(page)).toBeCloseTo(before, 3);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
});

test("the disclaimer and privacy note are on the page", async ({ page }) => {
  await ready(page);
  await expect(page.getByText("Your message stays in this browser tab. It is never sent, saved or logged.")).toBeVisible();
  await expect(page.getByTestId("disclaimer")).toHaveText(
    "Independent educational project. Not affiliated with, endorsed by or sponsored by WhatsApp or Meta.",
  );
});

test("the flashback is labelled", async ({ page }) => {
  await ready(page);
  await scrollToJ(page, 1.5);
  await expect(page.getByText("Earlier, when you installed the app")).toBeVisible();
  await scrollToJ(page, 2.5);
  await expect(page.getByText("Earlier, when you installed the app")).toBeHidden();
});

test("the console stays clean through the whole journey", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => {
    if ((m.type() === "error" || m.type() === "warning") && !KNOWN_CONSOLE.some((re) => re.test(m.text()))) {
      problems.push(`${m.type()}: ${m.text()}`);
    }
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  await ready(page);
  await send(page, "console check");
  for (let j = 0.5; j <= J_MAX; j += 0.5) await scrollToJ(page, j);
  await scrollToJ(page, 2);
  expect(problems).toEqual([]);
});

test("no automatic accessibility violations", async ({ page }) => {
  await ready(page);
  for (const j of [0.3, 3.5, 6.4, 8.9, 10.8]) {
    await scrollToJ(page, j);
    await page.waitForTimeout(400);
    const result = await new AxeBuilder({ page }).exclude("canvas").analyze();
    const serious = result.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    expect(serious, `at j=${j}`).toEqual([]);
  }
});

test("memory is stable after five replays", async ({ page, isMobile }) => {
  test.skip(!!isMobile, "One run is enough: the renderer and the page are the same on both.");
  test.setTimeout(480_000);
  await ready(page);
  const cdp = await page.context().newCDPSession(page);
  const sample = async () => {
    await page.waitForTimeout(300);
    // Measure after a full garbage collection, so the number is what is really kept alive.
    await cdp.send("HeapProfiler.collectGarbage");
    return page.evaluate(() => ({ ...window.__tbt!.memory(), heap: (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0 }));
  };
  const runs: Awaited<ReturnType<typeof sample>>[] = [];
  for (let run = 0; run < 6; run++) {
    await send(page, `replay ${run}`);
    // Fine steps, so every object (even brief ones like the notification card) is drawn in every run: the GPU
    // uploads geometry on first draw, and a coarse sweep would look like growth when it is not.
    for (let j = 1; j <= J_MAX; j += 0.1) await scrollToJ(page, Math.min(j, J_MAX));
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    await page.getByTestId("replay").click();
    await expect.poll(() => getJ(page)).toBeLessThan(0.05);
    runs.push(await sample());
  }
  // Ignore the second run's first JIT shader warm-up; compare the stable replay state after that warm-up.
  const first = runs[2]!;
  const last = runs[runs.length - 1]!;
  test.info().annotations.push({ type: "memory", description: JSON.stringify(runs) });
  console.log("memory per replay", JSON.stringify(runs));
  expect(last.geometries).toBe(first.geometries);
  expect(last.textures).toBe(first.textures);
  expect(last.programs).toBe(first.programs);
  if (first.heap) expect(last.heap).toBeLessThan(first.heap * 1.25);
});
