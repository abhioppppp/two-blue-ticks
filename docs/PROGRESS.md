# Progress

## Phase 0: blueprint (done, approved with conditions)

Blueprint, fact sheet, three concept boards. Commit `3ed180c`.

## Phase 1: grey boxes (done, approved)

Built:

- Next.js app with the scroll rig (Lenis on the GSAP ticker), one journey value `j` from 0 to 11, and one state machine that derives every state from `j`.
- All 11 scenes in plain shapes with final camera moves, desktop and mobile compositions, and real captions from `content/`.
- Interface: status card ("Who can read it?" and ticks), route map (desktop rail, mobile strip), captions, Go deeper dialog (side panel / bottom sheet, pauses, Esc), Skip, Replay, flashback cue, scanner card, footer disclaimer.
- Real encryption demo in the browser (AES-256-CBC + HMAC-SHA256, verify before decrypt), with a labelled sample if Web Crypto fails.
- Development route `/dev/scene/[id]` (404 in production).

Still to come (Phase 2 onward): modelled phone, capsule, tower and server; quality tiers; the no-WebGL version; the full reduced-motion version; sound and settings controls.

## Phase 2: models, Lock and Server (at its gate)

- Flashback as an inset memory card (D-39, D-40) with the modelled phone; the camera stays on your phone.
- LinkedIn in the footer; the "Illustration" note only on the scanner card.
- Modelled phone and capsule, approved (D-43 to D-48); model review page `/dev/model/phone`, `/dev/model/capsule`.
- Lock at final quality (D-49 to D-51): message key, rolling slip, closing capsule, label, transport tunnel.
- Server at final quality (D-52): data hall, roller conveyor, scanner gantry and light sweep; the tunnel opens at the door.
- Shader precompile and faster slip redraws (D-54, D-55); frame-rate script (D-56).

Frame rate, measured 17 December 2026 on a laptop: Intel Core i5-8350U, Intel UHD Graphics 620 (Direct3D 11), 16 GB,
Windows 10, Chrome 159, production build, High settings (tiers come in Phase 5):

| | Lock | Server |
|---|---|---|
| Desktop 1440 × 900, DPR 1 | 58–59 fps, p95 16.8 ms, worst 50 ms | 60 fps, p95 16.8 ms, worst 33 ms |
| Mobile proxy 390 × 844, DPR 2, CPU throttled 4× | 34 fps, p95 50 ms, worst 50 ms | 36 fps, p95 34 ms, worst 67 ms |

Draw calls 80–111, triangles 99–125 k (budget on High: 120 and 400 k). Not measured on a real phone. Raw results:
`docs/review/phase2/fps-*.json`. Review images: `docs/review/phase2/`.

## How to check

```
npm run check        # typecheck, lint, unit tests
npm run build
npm run test:e2e     # builds, serves on port 3210, runs Playwright with installed Chrome
node scripts/measure-fps.mjs http://localhost:3210 desktop   # with the production build running
```

Screenshots land in `test-results/shots/{desktop,mobile}`.
