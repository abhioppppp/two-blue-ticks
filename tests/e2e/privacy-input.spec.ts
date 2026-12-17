import { expect, test, type Request } from "@playwright/test";
import { J_MAX } from "@/config/journey";
import { ready, scrollToJ, send } from "./helpers";

const SECRET = "zq7 pahunch gaye? घर 🦊 வீடு";

function variants(text: string): string[] {
  const words = text.split(" ").filter((w) => w.length >= 3);
  return [text, encodeURIComponent(text), encodeURI(text), ...words, ...words.map(encodeURIComponent)];
}

test("the typed message never leaves the tab", async ({ page, context }) => {
  const requests: Request[] = [];
  page.on("request", (r) => requests.push(r));
  const consoleText: string[] = [];
  page.on("console", (m) => consoleText.push(m.text()));

  await ready(page);
  await send(page, SECRET);
  await expect.poll(() => page.evaluate(() => window.__tbt!.ticks())).not.toBe("none");
  for (let j = 1; j <= J_MAX; j += 0.5) await scrollToJ(page, j);

  const origin = new URL(page.url()).origin;
  for (const r of requests) {
    expect(new URL(r.url()).origin, `request to another origin: ${r.url()}`).toBe(origin);
    const haystack = [r.url(), r.postData() ?? "", JSON.stringify(await r.allHeaders())].join("\n");
    for (const v of variants(SECRET)) expect(haystack.includes(v), `request contains the message: ${r.url()}`).toBe(false);
  }
  expect(page.url()).not.toContain("zq7");
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie);
  expect(storage).not.toContain("zq7");
  expect((await context.cookies()).map((c) => c.value).join("")).not.toContain("zq7");
  expect(consoleText.join("\n")).not.toContain("zq7");
});

test.describe("message input", () => {
  test.beforeEach(async ({ page }) => {
    await ready(page);
  });

  test("limits to 80 characters as a reader counts them", async ({ page }) => {
    const input = page.getByTestId("composer-input");
    await input.fill("👨‍👩‍👧‍👦".repeat(100));
    const value = await input.inputValue();
    const count = await page.evaluate((v) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(v)].length, value);
    expect(count).toBe(80);
    await expect(page.getByText("80/80")).toBeVisible();
  });

  test("shows HTML as plain text and decrypts it back exactly", async ({ page }) => {
    const html = '<img src=x onerror="window.__pwned=1"><b>bold</b>';
    await send(page, html);
    await scrollToJ(page, 8.9);
    const result = page.getByTestId("open-result");
    await expect(result).toHaveAttribute("data-status", "opened");
    await expect(result.locator("p.bg-amber")).toHaveText(html);
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
    expect(await page.locator("img[src=x]").count()).toBe(0);
  });

  test("Hindi, Tamil and emoji survive the real encryption round trip", async ({ page }) => {
    const text = "घर पहुँच गए? வீட்டுக்கு போயிட்டியா? 🏠✅👍🏽";
    await send(page, text);
    await scrollToJ(page, 3.8);
    await expect(page.getByTestId("cipher").filter({ visible: true })).not.toHaveText("…");
    await scrollToJ(page, 8.9);
    await expect(page.getByTestId("open-result").locator("p.bg-amber")).toHaveText(text);
  });

  test("an empty box sends the default message", async ({ page }) => {
    await scrollToJ(page, 8.9);
    await expect(page.getByTestId("open-result").locator("p.bg-amber")).toHaveText("Reached home safe?");
  });

  test("the input locks once sent and unlocks after Replay", async ({ page }) => {
    const input = page.getByTestId("composer-input");
    await send(page, "first");
    await scrollToJ(page, 0.95);
    await expect(input).toHaveAttribute("readonly", "");
    await scrollToJ(page, J_MAX);
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    await page.getByTestId("replay").click();
    await expect.poll(() => page.evaluate(() => window.__tbt!.j())).toBeLessThan(0.05);
    await expect(input).not.toHaveAttribute("readonly", "");
    await expect(input).toHaveValue("");
  });
});
