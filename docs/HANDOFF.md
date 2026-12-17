# Handoff: finish Phase 5 and do Phase 6 (Launch)

You are finishing "Two Blue Ticks": a Next.js 16 + React Three Fiber scroll explainer of what happens to a WhatsApp message between Send and two blue ticks. The repo is at D:\whagtsapp (Windows). Work is on branch `phase-5`: everything in Phase 5 is written but **uncommitted**. Phases 0–4 are committed on `main` (last commit aa7dab6). There is **no git remote**.

Read first, in this order: `CLAUDE.md`, `docs/BRIEF.md` (§9, §10, §11, §12), `docs/BLUEPRINT.md`, `DECISIONS.md` (last entry D-75), `docs/PROGRESS.md`.

## Rules that never bend

- The typed message never leaves browser memory: no network, storage, URL or console. It renders as plain text only.
- No backend, login, tracking or analytics, and no requests for names, numbers or emails.
- Colours carry meaning: amber = readable text, deep violet = encrypted, blue = receipts. Everything else is soft white, light grey or pale clay.
- Every factual claim lives in `content/facts.ts` with a source. Captions: one sentence of 20 words or fewer. Copy lives in `content/`, config in `config/`, design tokens in `config/tokens.ts` (run `npm run tokens` after editing).
- WhatsApp's name in plain text only: no logo, no brand green. Keep the footer disclaimer.
- No new dependencies without the owner's approval. Do not create a remote, push or deploy without asking the owner first.
- Settings may store only quality, motion and sound (localStorage key `tbt-settings`).
- Architecture: `j` (0–11) is the only source of truth (`lib/journey/progress.ts` → `lib/state/machine.ts`). There is one canvas driven by the GSAP ticker (`frameloop="never"`). Never call setState inside `useFrame`.
- Never commit `.github/modernize/`.
- Make sensible decisions yourself and log them in `DECISIONS.md`. Never leave placeholders or dead buttons at a gate. Report real results: if something fails or could not be tested, say so.

## Practical notes

- Run unit tests (Vitest) from **PowerShell**, not Git Bash (D-56).
- In PowerShell, `npm run start -- -p 3210` loses the `--`, so use `npx next start -p 3210`.
- Playwright reuses a server already on port 3210. Set `E2E_SKIP_BUILD=1` to skip its build.
- **Playwright deletes `test-results/` when it starts.** Keep helper scripts somewhere else.
- Next serves only the `public/` files that existed at build time, so rebuild after adding any.
- The test hook `window.__tbt` gives you:
  - progress and status: `j()`, `state()`, `who()`, `ticks()`, `object()`, `settled()`
  - renderer stats: `frames()`, `render()` (draw calls), `memory()`
  - `quality()`, `camera()`, `experiment()`

  `JourneyScroll` installs a basic version even when there is no canvas.
- Stop every server you start before you finish.

## Part 1: Finish Phase 5 (Polish and hardening)

### Already built (verify, don't redo)

**Settings and sound**
- Settings panel and sound toggle: `stores/settings.ts`, `components/ui/Settings.tsx`.
- Procedural Web Audio sound, with no audio files: `lib/audio/sound.ts`, `components/ui/SoundSync.tsx`. Sound is off by default, and no AudioContext is created until it is turned on.

**Quality tiers**
- Automatic quality starts with a guess from device signals, then adapts to the measured frame rate. It lowers the pixel ratio first, then the tier, and has locks against flip-flopping. Files: `config/quality.ts`, `lib/quality/adapt.ts`, `components/canvas/engine/QualityController.tsx`.
- Draw detail by shot size on Medium and Low: small parts of the set and phones (groups marked `userData.detail`) are moved off the camera layer in wide shots. The router body is kept. File: `lib/three/shadowDetail.ts`.
- Measured maximum draw calls: High 109, Medium 84, Low 57 (budgets 120, 90, 60).

**Reduced motion**
- The camera holds still shots (`STILLS` in `config/camera.ts`, `stillIndexAt` and `stillPose` in `lib/camera/pose.ts`) and cross-fades between them over 300 ms with an overlay canvas (`lib/motion/still.ts`, `TickerBridge.tsx`).
- Experiments jump on arrival. Scroll-linked object motion is kept.

**Illustrated version (no WebGL)**
- One SVG drawing whose viewBox follows `j`: `components/fallback/Illustrated.tsx`, `MemoryIllustration.tsx`, `lib/illustration/layout.ts`.
- When chosen in Settings, the engine state is `"off"`. Without WebGL it is `"unsupported"`: a corner note says so, and the full sentence is an sr-only status.

**Loading**
- `public/poster-desktop.webp` and `public/poster-mobile.webp` are rendered from the app's own first frame. They fade when the engine is ready. `components/canvas/CanvasHost.tsx` also shows a loading chip.

**Mobile pass**
- Portrait experiment shots were found by search: every device whole on screen, and within 80 units of the camera, because fog starts at 70. They are in `EXPERIMENT_SHOTS[*].mobile` (`config/camera.ts`), with label spots in `lib/experiments/labels.ts`.

**Fixes**
- `Experience.tsx` ignores context loss when the canvas is unmounted on purpose, and unblocks the render gate on a new canvas, so Retry works.
- The header is z-30, so the Settings panel sits above the scene cards.
- Below `lg`, the header shows "Skip" and hides the "Who can read it?" prefix.

**Tests added**
- Unit: `tests/unit/quality.test.ts`, `illustration.test.ts`, and `shadowDetail.test.ts` (draw detail). `framing.test.ts` now also checks that devices are whole and clear of the fog.
- E2E: `tests/e2e/settings.spec.ts` covers:
  - persistence
  - no AudioContext while sound is off
  - axe on the Settings panel
  - reduced-motion stills and cross-fade
  - draw-call budgets for Medium and Low
  - no-WebGL and the illustrated choice
  - context loss and Retry
  - loading

  It passed 22 out of 22 before the last small fixes.

### To do

1. Run all checks: `npm run check`, `npm run build`, `npm run test:e2e` (both projects: desktop 1440×900 and mobile 390×844 at DPR 2). Fix real failures. `tests/e2e/ui.spec.ts` or `screenshots.spec.ts` may need updating for the shorter header labels below `lg`. The memory-after-five-replays test and the console-clean test must pass.
2. Look at every screenshot in `test-results/shots/desktop` and `test-results/shots/mobile` yourself. Fix overlap, clipping, unreadable text and a lost message object. Also check reduced motion, the illustrated version and no-WebGL at 1440 and 390.
3. Re-measure the frame rate on the charger:
   - Check `Get-CimInstance Win32_Battery`. BatteryStatus 2 means on AC power. Record the result.
   - Start `npx next start -p 3210`, then run:
     - `node scripts/measure-fps.mjs http://localhost:3210 desktop`
     - `node scripts/measure-fps.mjs http://localhost:3210 mobile4x`

     A third argument, `auto|high|medium|low`, picks the quality setting.
   - Targets: 60 fps on a laptop, and 30+ fps on a mid-range phone. `mobile4x` is only a proxy for a phone.
4. Docs:
   - **`DECISIONS.md`**: add entries in the existing format. The code already cites D-77, D-79 and D-80, so keep those numbers.
     - D-76: settings persistence (three fields only, key `tbt-settings`, `skipHydration`, rehydrated in `MotionSync`).
     - D-77: no post-processing on any tier.
     - D-78: reduced motion uses still shots and a 300 ms cross-fade. Scroll-linked object motion is kept. Experiments jump on arrival.
     - D-79: portrait experiment shots were found by search (devices whole, labels placed, within 80 of the camera because of the fog).
     - D-80: draw detail by shot size. High: shadowMinSize 0.012, drawMinSize 0. Medium: 0.05 and 0.006. Low: no shadows, drawMinSize 0.012.
     - D-81 onward:
       - quality tiers and adaptation rules (pixel ratio first, minimum gain 8%, lock after a step up then down, ignore gaps over 250 ms and the 20 frames after a change)
       - procedural sound (only forward, non-jump moments; off by default)
       - the illustrated version (experiments show only the overview drawing plus their cards)
       - the poster loading sequence
       - header short labels and z-order
       - the basic `__tbt` hook in `JourneyScroll`
       - the context-loss guard and the render-gate unblock
   - **`docs/PROGRESS.md`**: a "Phase 5 (at gate)" section with what was built, test results with counts, frame rates with power state, and weak spots. The known weak spots are:
     - not tested on a real phone
     - mobile frame rate measured only with a throttled proxy
     - far devices still smallish in mobile experiment shots
     - Low tier drops small parts in wide shots
   - **`CREDITS.md`**: the sounds are procedural (no audio files), and the posters are rendered from the app itself.
5. **Phase 5 gate.** Stop. Show the owner the 1440 and 390 screenshots, the test results and the weak spots. Do not commit until the owner approves. After approval: commit on `phase-5` (never `.github/modernize/`), fast-forward `main`, delete `phase-5`. Do not push.

## Part 2: Phase 6 (Launch), only after Phase 5 is approved

Create branch `phase-6` from `main`.

1. **SEO and sharing**:
   - Extend `metadata` in `app/layout.tsx` with `metadataBase` (placeholder until the owner gives the domain, then fill it in), Open Graph and a Twitter card.
   - Add a social preview image, 1200×630, rendered from the app's own overview frame, as `app/opengraph-image.png` or in `public/`.
   - A favicon already exists (`app/icon.svg`). Add `app/apple-icon.png` (180×180).
   - Add `app/robots.ts` and `app/sitemap.ts`.
   - Make sure the `/dev/*` routes stay 404 in production (they already call `notFound()` when `NODE_ENV === "production"`).
   - The title and description come from `SITE` in `content/`.
2. **Recording mode** at `?record=1`:
   - Hide all controls and the header.
   - Auto-play a 25-second cut: type → lock → the server fails to read it → two ticks → unlock → blue ticks.
   - Use the built-in sample message only. The URL must never carry a message: only the `record` flag.
   - Drive it by animating `j` (scroll) along a scripted timeline, so the state machine stays the single source of truth.
   - It must frame well at 16:9 (1920×1080) and 4:5 (1080×1350). Add camera framing for those aspects if needed, and check with screenshots at both.
   - Add an e2e test: record mode shows no controls, reaches the read state, and makes no network requests beyond the app's own assets.
3. **README.md**: it still says "Phase 0". Replace it with:
   - what the project is
   - how to run it (`npm i`, `npm run dev`, `npm run build`, `npx next start`)
   - how to test
   - a short architecture note: `j` → state machine → snapshot; one canvas on the GSAP ticker; render gate; quality tiers; illustrated fallback; privacy guarantees
   - links to `docs/BLUEPRINT.md`, `DECISIONS.md` and `CREDITS.md`
   - the disclaimer
4. **Credits**: make sure `CREDITS.md` covers the fonts (with licences), the facts' sources and any tools used.
5. **Final checks**: the full test list in `docs/BRIEF.md` §11 again, plus a Lighthouse run on the production build (target LCP under 2.5 s on mobile). Confirm that the page makes no third-party requests, and that the CSP in `config/security.ts` still holds.
6. **Phase 6 gate.** Stop, show the owner the results, and commit on approval (same branch flow as above).
7. **Deploy, only when the owner says go.** Ask the owner:
   - which GitHub account and repository name to use
   - whether it is public
   - which Vercel project to use

   Then create the remote, push `main`, and deploy on Vercel. It is a standard Next.js app with no configuration and no environment variables. Afterwards, check the live URL at 1440 and 390, the console, and the network tab (no request may contain the typed message), and set `metadataBase` to the real domain if it isn't set already.
