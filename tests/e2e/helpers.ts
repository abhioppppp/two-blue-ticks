import { expect, type Page } from "@playwright/test";
import { snapshot } from "@/lib/state/machine";

/** Opens the page and waits for the 3D view's first frame and the test hook. */
export async function ready(page: Page, path = "/"): Promise<void> {
  await page.goto(path);
  await page.waitForFunction(() => !!window.__tbt && document.documentElement.dataset.engine === "ready", null, {
    timeout: 60_000,
  });
}

/** Scrolls to journey progress `j` using the page's own section offsets (no smooth scrolling). */
export async function scrollToJ(page: Page, j: number): Promise<void> {
  await page.evaluate((jj) => {
    const ids = ["type", "keys", "secret", "lock", "travel", "server", "offline", "delivered", "unlock", "read", "journey"];
    const tops = ids.map((id) => document.getElementById(id)!.getBoundingClientRect().top + window.scrollY);
    const end = document.getElementById("journey-end")!.getBoundingClientRect().top + window.scrollY - window.innerHeight;
    const i = Math.min(10, Math.floor(jj));
    const s = tops[i]!;
    const e = i < 10 ? tops[i + 1]! : end;
    window.scrollTo({ top: s + (e - s) * (jj - i), behavior: "instant" });
  }, j);
  await expect.poll(() => getJ(page), { timeout: 5_000 }).toBeCloseTo(j, 2);
}

export async function getJ(page: Page): Promise<number> {
  return page.evaluate(() => window.__tbt!.j());
}

export async function waitSettled(page: Page): Promise<void> {
  await page.waitForTimeout(80);
  await page.waitForFunction(() => window.__tbt!.settled(), null, { timeout: 20_000 });
}

/**
 * The core promise: the status card, the store, the 3D object and the pure state machine all agree for the
 * current progress. Polls briefly, since React commits the status card a frame after the scroll tick.
 */
export async function expectConsistent(page: Page, override: boolean | null = null): Promise<void> {
  await expect
    .poll(
      async () => {
        const s = await page.evaluate(() => {
          const el = document.querySelector("[data-testid=status]:not(.hidden *)") as HTMLElement | null;
          const visible = [...document.querySelectorAll<HTMLElement>("[data-testid=status]")].find((n) => n.offsetParent !== null) ?? el;
          return {
            j: window.__tbt!.j(),
            state: window.__tbt!.state(),
            who: window.__tbt!.who(),
            ticks: window.__tbt!.ticks(),
            domWho: visible?.dataset.who,
            domTicks: visible?.dataset.ticks,
            carrier: window.__tbt!.object().carrier,
          };
        });
        const want = snapshot(s.j, override);
        const problems: string[] = [];
        if (s.state !== want.state) problems.push(`state ${s.state}≠${want.state}`);
        if (s.who !== want.who || s.domWho !== want.who) problems.push(`who ${s.who}/${s.domWho}≠${want.who}`);
        if (s.ticks !== want.ticks || s.domTicks !== want.ticks) problems.push(`ticks ${s.ticks}/${s.domTicks}≠${want.ticks}`);
        if (s.carrier !== want.carrier) problems.push(`object ${s.carrier}≠${want.carrier}`);
        return problems.length ? `j=${s.j.toFixed(3)}: ${problems.join(", ")}` : "ok";
      },
      { timeout: 3_000 },
    )
    .toBe("ok");
}

/** Console messages from libraries that are known and harmless; everything else fails the console test. */
export const KNOWN_CONSOLE = [
  // @react-three/fiber 9.8 still constructs THREE.Clock, which three r187 marks deprecated. Not ours to fix.
  /THREE\.Clock: This module has been deprecated/,
  // Software or headless GPU driver chatter in CI browsers.
  /GL Driver Message/,
  /GPU stall due to ReadPixels/,
  /Automatic fallback to software WebGL/,
];

/** Types a message, presses Send and waits for the jump to scene 1 to land. */
export async function send(page: Page, text: string): Promise<void> {
  await page.getByTestId("composer-input").fill(text);
  await page.getByTestId("composer-send").click();
  await expect.poll(() => getJ(page), { timeout: 8_000 }).toBeCloseTo(1.04, 2);
  await page.waitForTimeout(150);
}
