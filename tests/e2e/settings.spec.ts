import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ILLUSTRATION, UI } from "@/content/ui";
import { snapshot } from "@/lib/state/machine";
import { getJ, ready, scrollToJ, send, waitSettled } from "./helpers";

/** Phase 5: settings, sound, reduced motion, quality tiers, the illustrated version and the loading sequence. */

const KEY = "tbt-settings";
const stored = (page: Page) => page.evaluate((k) => localStorage.getItem(k), KEY);
const preset = (state: Record<string, unknown>) => (page: Page) =>
  page.addInitScript(([k, s]) => localStorage.setItem(k, JSON.stringify({ state: s, version: 1 })), [KEY, state] as const);

async function openSettings(page: Page) {
  await page.getByTestId("settings-button").click();
  await expect(page.getByTestId("settings-panel")).toBeVisible();
}

/** Status card, store and state machine agree, without the 3D view (the illustrated version). */
async function expectStatusAgrees(page: Page) {
  await expect
    .poll(async () => {
      const s = await page.evaluate(() => {
        const el = [...document.querySelectorAll<HTMLElement>("[data-testid=status]")].find((n) => n.offsetParent !== null);
        return { j: window.__tbt!.j(), who: window.__tbt!.who(), ticks: window.__tbt!.ticks(), domWho: el?.dataset.who, domTicks: el?.dataset.ticks };
      });
      const want = snapshot(s.j, null);
      return s.who === want.who && s.domWho === want.who && s.ticks === want.ticks && s.domTicks === want.ticks ? "ok" : JSON.stringify({ s, want: [want.who, want.ticks] });
    })
    .toBe("ok");
}

test("settings persist only quality, motion and sound, never the message", async ({ page }) => {
  await ready(page);
  const secret = "settings must never hold this 4471";
  await send(page, secret);
  await openSettings(page);
  await page.getByTestId("quality-medium").check();
  await page.getByTestId("motion-reduce").check();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("settings-panel")).toBeHidden();
  await expect(page.getByTestId("settings-button")).toBeFocused();
  await page.getByTestId("sound-toggle").click();
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "true");

  const raw = (await stored(page))!;
  expect(JSON.parse(raw)).toEqual({ state: { quality: "medium", motion: "reduce", sound: true }, version: 1 });
  const all = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie + location.href);
  expect(all).not.toContain(secret);

  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.engine === "ready", null, { timeout: 60_000 });
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  await expect.poll(() => page.evaluate(() => window.__tbt!.quality())).toMatchObject({ tier: "medium", auto: false });
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "true");
});

test("sound stays off by default and makes no audio context until turned on", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __audioContexts: number; AudioContext: typeof AudioContext };
    w.__audioContexts = 0;
    const Real = w.AudioContext;
    w.AudioContext = class extends Real {
      constructor(...args: ConstructorParameters<typeof AudioContext>) {
        super(...args);
        w.__audioContexts++;
      }
    };
  });
  await ready(page);
  const count = () => page.evaluate(() => (window as unknown as { __audioContexts: number }).__audioContexts);
  await send(page, "quiet");
  await scrollToJ(page, 3.5);
  expect(await count()).toBe(0);
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "false");
  await page.getByTestId("sound-toggle").click();
  await expect.poll(count).toBe(1);
  await page.getByTestId("sound-toggle").click();
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "false");
});

test("the settings panel has no accessibility violations and closes from outside", async ({ page, isMobile }) => {
  await ready(page);
  await openSettings(page);
  const result = await new AxeBuilder({ page }).include("[data-testid=settings-panel]").analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  await expect(page.getByTestId("quality-auto")).toBeChecked();
  await expect(page.getByTestId("settings-panel")).toContainText(/Automatic \(now (High|Medium|Low)\)/);
  // A click outside closes it.
  if (isMobile) await page.touchscreen.tap(5, 700);
  else await page.mouse.click(5, 400);
  await expect(page.getByTestId("settings-panel")).toBeHidden();
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("holds still shots, cross-fades between them, and keeps the story in step", async ({ page }) => {
    await ready(page);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
    await scrollToJ(page, 0.2);
    await waitSettled(page);
    const a = await page.evaluate(() => window.__tbt!.camera());
    await scrollToJ(page, 0.7);
    await waitSettled(page);
    expect(await page.evaluate(() => window.__tbt!.camera())).toEqual(a);

    // Watch the cross-fade overlay: it shows at full opacity when the shot changes, then fades.
    await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>("[data-testid=crossfade]")!;
      (window as unknown as { __fades: number }).__fades = 0;
      // Opacity goes to 1 and the fade starts in the same task, so look at each change's old value.
      new MutationObserver((records) => {
        for (const r of records) if (/opacity: 1;/.test(r.oldValue ?? "")) (window as unknown as { __fades: number }).__fades++;
      }).observe(el, { attributes: true, attributeFilter: ["style"], attributeOldValue: true });
    });
    await scrollToJ(page, 1.5);
    await waitSettled(page);
    expect(await page.evaluate(() => window.__tbt!.camera())).not.toEqual(a);
    await expect.poll(() => page.evaluate(() => (window as unknown as { __fades: number }).__fades)).toBeGreaterThanOrEqual(1);
    await expect.poll(() => page.locator("[data-testid=crossfade]").evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
    expect(await getJ(page)).toBeCloseTo(1.5, 2);
  });

  test("the setting overrides the device", async ({ page }) => {
    await preset({ quality: "auto", motion: "full", sound: false })(page);
    await ready(page);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
  });
});

test.describe("quality tiers", () => {
  for (const [tier, budget] of [["medium", 90], ["low", 60]] as const) {
    test(`${tier} stays within ${budget} draw calls`, async ({ page }) => {
      await preset({ quality: tier, motion: "system", sound: false })(page);
      await ready(page);
      await expect.poll(() => page.evaluate(() => window.__tbt!.quality().tier)).toBe(tier);
      const over: string[] = [];
      for (const j of [0.5, 1.5, 2.55, 3.3, 4.5, 5.45, 6.45, 7.5, 8.75, 9.45, 10.8]) {
        await scrollToJ(page, j);
        await waitSettled(page);
        const { calls } = await page.evaluate(() => window.__tbt!.render());
        if (calls > budget) over.push(`j=${j}: ${calls}`);
      }
      expect(over).toEqual([]);
    });
  }
});

test.describe("illustrated version", () => {
  test("without WebGL: the illustrations, the same story and status", async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
        return (orig as (...a: unknown[]) => RenderingContext | null).call(this, type, ...rest);
      } as typeof orig;
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.getByTestId("illustrated")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-engine", "unsupported");
    await expect(page.getByRole("status").filter({ hasText: UI.engineUnsupported })).toBeAttached();
    await expect(page.getByTestId("illustrated")).toContainText(ILLUSTRATION.noteNo3d);
    await expect(page.locator("[data-testid=poster]")).toHaveCount(0, { timeout: 3_000 });
    const message = "illustrated, plain text only";
    await send(page, message);
    for (const j of [1.5, 3.3, 5.45, 6.45, 8.75, 9.45, 10.8]) {
      await scrollToJ(page, j);
      await expectStatusAgrees(page);
    }
    // The message is drawn as text (no markup) and the settings offer only the illustrations.
    await scrollToJ(page, 1.5);
    await expect(page.getByTestId("illustrated").locator("[data-el=slipText]")).toHaveText(message);
    expect(await page.getByTestId("illustrated").locator("[data-el=slipText]").innerHTML()).toBe(message);
    await openSettings(page);
    await expect(page.getByTestId("quality-high")).toBeDisabled();
    await expect(page.getByTestId("quality-illustrated")).toBeEnabled();
    expect(errors).toEqual([]);
  });

  test("chosen in Settings: the 3D view gives way, and comes back", async ({ page }) => {
    await ready(page);
    await scrollToJ(page, 3.3);
    await openSettings(page);
    await page.getByTestId("quality-illustrated").check();
    await expect(page.getByTestId("illustrated")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-engine", "off");
    await expect(page.locator("canvas:not([data-testid=crossfade])")).toHaveCount(0);
    await expectStatusAgrees(page);
    await page.getByTestId("quality-auto").check();
    await page.waitForFunction(() => document.documentElement.dataset.engine === "ready", null, { timeout: 60_000 });
    await expect(page.getByTestId("illustrated")).toHaveCount(0);
  });
});

test("a lost 3D view says so, and Retry brings it back", async ({ page }) => {
  await ready(page);
  await scrollToJ(page, 3.3);
  await page.evaluate(() => {
    const gl = document.querySelector<HTMLCanvasElement>("canvas:not([data-testid=crossfade])")!.getContext("webgl2")!;
    gl.getExtension("WEBGL_lose_context")!.loseContext();
  });
  await expect(page.locator("html")).toHaveAttribute("data-engine", "lost");
  const before = (await page.evaluate(() => window.__tbt!.frames())).rendered;
  await page.getByRole("button", { name: UI.retry }).click();
  await page.waitForFunction(() => document.documentElement.dataset.engine === "ready", null, { timeout: 60_000 });
  await scrollToJ(page, 4.5);
  await waitSettled(page);
  // The new canvas draws (the old one's loss no longer holds the render gate shut).
  expect((await page.evaluate(() => window.__tbt!.frames())).rendered).toBeGreaterThan(before + 5);
});

test("loading: the poster and loading note give way to the 3D view", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("composer-input")).toBeEditable();
  await page.waitForFunction(() => document.documentElement.dataset.engine === "ready", null, { timeout: 60_000 });
  await expect(page.getByTestId("loading")).not.toHaveAttribute("data-on", "true");
  await expect(page.getByTestId("poster")).toHaveCount(0, { timeout: 3_000 });
});
