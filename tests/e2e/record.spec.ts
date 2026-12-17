import { expect, test } from "@playwright/test";

test("record mode hides controls, reaches read, and stays same-origin", async ({ page, baseURL }) => {
  test.setTimeout(40_000);
  const foreign: string[] = [];
  const origin = new URL(baseURL ?? "http://localhost:3210").origin;
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.origin !== origin) foreign.push(request.url());
  });

  await page.goto("/?record=1");
  await page.waitForFunction(() => !!window.__tbt, null, { timeout: 20_000 });
  await expect(page.locator("header")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Settings" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Go deeper/ })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.__tbt!.j()), { timeout: 32_000 }).toBeGreaterThanOrEqual(9.6);
  await expect.poll(() => page.evaluate(() => window.__tbt!.state()), { timeout: 32_000 }).toBe("read");
  expect(foreign).toEqual([]);
});
