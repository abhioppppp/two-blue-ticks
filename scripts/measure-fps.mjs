// Frame-rate measurement through Lock (j 3→4), Server (j 5→6) and the whole journey on a running production build, in Chrome on the
// machine's real GPU (headless Chrome uses it; the script prints the renderer string to prove it).
//   npm run build && npm run start -- -p 3210
//   node scripts/measure-fps.mjs http://localhost:3210 desktop     (1440×900, DPR 1)
//   node scripts/measure-fps.mjs http://localhost:3210 mobile4x    (390×844, DPR 2, CPU throttled 4×: a proxy, not a phone)
//   A third argument picks the quality as Settings would (auto, high, medium, low); the default is automatic.
// After a warm-up pass, scrolls each scene at a constant rate for 8 s and reports frames per second, median, p95 and
// worst frame times, the slow frames with their journey position, and draw calls and triangles at four moments.
// Then plays each "Try to break it" experiment on the overview and reports the same, with the most draw calls seen.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("@playwright/test");
const [base, which = "desktop", quality = "auto"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist"] });
const ctxOpts =
  which === "desktop"
    ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
    : { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };
const ctx = await browser.newContext(ctxOpts);
const page = await ctx.newPage();
// The same stored setting the Settings panel writes (stores/settings.ts).
await page.addInitScript((q) => localStorage.setItem("tbt-settings", JSON.stringify({ state: { quality: q, motion: "system", sound: false }, version: 1 })), quality);
await page.goto(base + "/", { timeout: 120000 });
await page.waitForFunction(() => document.documentElement.dataset.engine === "ready", null, { timeout: 120000 });
if (which === "mobile4x") {
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
}
const gpu = await page.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl2");
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
});
await page.fill("[data-testid=composer-input]", "Reached home? घर पहुँच गए 🏠");
await page.click("[data-testid=composer-send]");
await page.waitForTimeout(2500);

async function sweep(a, b, seconds) {
  return page.evaluate(
    async ({ a, b, seconds }) => {
      const ids = ["type", "keys", "secret", "lock", "travel", "server", "offline", "delivered", "unlock", "read", "journey"];
      const tops = ids.map((id) => document.getElementById(id).getBoundingClientRect().top + window.scrollY);
      const end = document.getElementById("journey-end").getBoundingClientRect().top + window.scrollY - window.innerHeight;
      const y = (jj) => {
        const i = Math.min(10, Math.floor(jj));
        const e = i < 10 ? tops[i + 1] : end;
        return tops[i] + (e - tops[i]) * (jj - i);
      };
      window.scrollTo({ top: y(a), behavior: "instant" });
      await new Promise((r) => setTimeout(r, 1200));
      const r0 = window.__tbt.frames().rendered;
      const times = [];
      const js = [];
      const t0 = performance.now();
      await new Promise((resolve) => {
        const step = (t) => {
          times.push(t);
          js.push(window.__tbt.j());
          const u = (t - t0) / (seconds * 1000);
          if (u >= 1) return resolve();
          window.scrollTo({ top: y(a + (b - a) * u), behavior: "instant" });
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      const rendered = window.__tbt.frames().rendered - r0;
      const dts = times.slice(1).map((t, i) => t - times[i]).sort((x, z) => x - z);
      const dur = (times[times.length - 1] - times[0]) / 1000;
      const pct = (p) => dts[Math.min(dts.length - 1, Math.floor(p * dts.length))];
      return {
        seconds: +dur.toFixed(2),
        fps: +((dts.length) / dur).toFixed(1),
        renderedPerSecond: +(rendered / dur).toFixed(1),
        medianMs: +pct(0.5).toFixed(1),
        p95Ms: +pct(0.95).toFixed(1),
        worstMs: +dts[dts.length - 1].toFixed(1),
        over33ms: dts.filter((d) => d > 33.4).length,
        frames: dts.length,
        slow: times.slice(1).map((t, i) => [+(t - times[i]).toFixed(0), +js[i].toFixed(3)]).filter(([d]) => d > 33),
      };
    },
    { a, b, seconds },
  );
}

async function statsAt(j) {
  await page.evaluate((jj) => {
    const ids = ["type", "keys", "secret", "lock", "travel", "server", "offline", "delivered", "unlock", "read", "journey"];
    const tops = ids.map((id) => document.getElementById(id).getBoundingClientRect().top + window.scrollY);
    const i = Math.floor(jj);
    window.scrollTo({ top: tops[i] + (tops[i + 1] - tops[i]) * (jj - i), behavior: "instant" });
  }, j);
  await page.waitForTimeout(1500);
  return page.evaluate(() => ({ j: +window.__tbt.j().toFixed(2), ...window.__tbt.render() }));
}

const out = { which, gpu, viewport: ctxOpts.viewport, dpr: ctxOpts.deviceScaleFactor, quality, inEffect: await page.evaluate(() => window.__tbt.quality()) };
// Warm-up pass (shader compile, texture upload), then the measured passes.
await sweep(2.9, 6.0, 3);
out.lock = await sweep(3.0, 4.0, 8);
out.server = await sweep(5.0, 6.0, 8);
out.lockAgain = await sweep(3.0, 4.0, 8);
// The whole journey after Send, scene 1 to the overview, at one scene every 3 s.
out.journey = await sweep(1.0, 10.95, 30);
out.stats = [await statsAt(3.35), await statsAt(3.62), await statsAt(5.15), await statsAt(5.42)];

/** Plays one experiment from the overview for `seconds`, sampling frame times and render stats every frame. */
async function experimentRun(id, seconds) {
  await page.click(`[data-testid=exp-${id}]`);
  await page.waitForTimeout(300);
  if (id === "network") setTimeout(() => page.click("[data-testid=exp-primary]").catch(() => {}), 1200);
  const r = await page.evaluate(async (seconds) => {
    const times = [];
    let calls = 0;
    let triangles = 0;
    await new Promise((resolve) => {
      const t0 = performance.now();
      const step = (t) => {
        times.push(t);
        const s = window.__tbt.render();
        calls = Math.max(calls, s.calls);
        triangles = Math.max(triangles, s.triangles);
        if (t - t0 >= seconds * 1000) return resolve();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const dts = times.slice(1).map((t, i) => t - times[i]).sort((x, z) => x - z);
    const dur = (times[times.length - 1] - times[0]) / 1000;
    const pct = (p) => dts[Math.min(dts.length - 1, Math.floor(p * dts.length))];
    return {
      fps: +(dts.length / dur).toFixed(1),
      p95Ms: +pct(0.95).toFixed(1),
      worstMs: +dts[dts.length - 1].toFixed(1),
      over33ms: dts.filter((d) => d > 33.4).length,
      maxCalls: calls,
      maxTriangles: triangles,
    };
  }, seconds);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  return r;
}

await page.evaluate(() => {
  const top = document.getElementById("journey").getBoundingClientRect().top + window.scrollY;
  const end = document.getElementById("journey-end").getBoundingClientRect().top + window.scrollY - window.innerHeight;
  window.scrollTo({ top: top + (end - top) * 0.8, behavior: "instant" });
});
await page.waitForTimeout(2500);
out.experiments = {};
for (const [id, seconds] of [["network", 8], ["photo", 15], ["group", 16], ["laptop", 11]]) out.experiments[id] = await experimentRun(id, seconds);
console.log(JSON.stringify(out, null, 2));
await browser.close();
