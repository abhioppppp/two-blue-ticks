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

## Phase 2: models, Lock and Server (done, approved)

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

## Phase 3: all scenes to that quality (done, approved)

Commit `21c51be`.


- Scene 1: key pairs (D-58) in the memory card, install bar as a 3D strip (D-66).
- Scene 2: shared-secret pieces and outline (D-59), "Server: public keys only" label (D-60).
- Scene 4: tower, router and fibre conduit (D-61).
- Scenes 6–7: blank notification card, larger receipts, the ring facing its travel (D-63).
- Scene 8: the friend's secret fills from their drawer and the capsule header; the key comes out of it; the halves fall away (D-59, D-65).
- Scene 9: your words in your friend's chat, from the real decryption only (D-64).
- Scene 0 and all close-ups: the route line fades out (D-62). Overview labels re-anchored so none overlap at 390 px.

Continuity, checked 17 December 2026: frames every 0.02 across all ten scene boundaries, 3D only, 960 × 600. No boundary
step exceeds three times the median step (largest: the fast camera move from the scene 2 wide shot back to your phone,
2.96–3.00). Scrolling back gives the same frames as scrolling forward (largest mean difference 0.16 of 255).

Frame rate, same laptop as Phase 2 (Intel UHD 620), production build, High settings:

| | Lock | Server | Whole journey (scene 1 to overview, 30 s) |
|---|---|---|---|
| Desktop 1440 × 900, DPR 1 | 59 fps | 60 fps | 59 fps, p95 16.8 ms, 3 frames over 33 ms |
| Mobile proxy 390 × 844, DPR 2, CPU 4× | 46 fps | 49 fps | 43 fps, p95 33 ms |

Draw calls 81–114 (budget on High 120), triangles 113–153 k (budget 400 k). Not measured on a real phone. Raw results
and review images: `docs/review/phase3/`.

## Phase 4: depth and play (done, approved)

- Online switch with three states; off holds the capsule on the shelf until late in scene 6 (D-67).
- Go deeper: a status mark on every paragraph, notes on accuracy, diagrams for type, lock and travel (D-73).
- "Try to break it" on the overview (D-74): cut the network, send a photo, send to a group, add a laptop. Each runs on
  its own clock with Play, Pause, Replay, step dots, Go deeper and Next (D-68); the status card follows it (D-69).
- Own camera shots and label spots per layout, checked by the framing test (D-70, D-71, D-72).
- Shadow detail by shot size, and fewer meshes in the experiments, to stay within the draw-call budget (D-75).

Draw calls, peak per experiment (High, budget 120): overview 98; network, photo, group, laptop 99, 108, 115, 118 at
1440 × 900 and 116, 115, 111, 114 at 390 × 844. The overview was 124 before D-75.

Frame rate, same laptop, on battery this time (Balanced plan, 36%): experiments 60 fps at 1440 × 900, p95 16.8 ms.
The journey measured 55 fps. On battery the CPU-throttled mobile proxy runs at about 10 fps for both this build and the
Phase 3 build (built from `21c51be` and measured the same day), so that profile needs remeasuring on mains power before it
is compared with Phase 3's 43–49 fps. Raw results and review images: `docs/review/phase4/`.

Open for Phase 5:

- Mobile: the photo experiment crops your phone on the left.
- Mobile: the far devices look small.
- Reduced motion for the experiments.
- Mobile frame rate: remeasure the CPU-throttled proxy with the laptop on its charger.
- Test on a real phone.

## How to check

```
npm run check        # typecheck, lint, unit tests
npm run build
npm run test:e2e     # builds, serves on port 3210, runs Playwright with installed Chrome
node scripts/measure-fps.mjs http://localhost:3210 desktop   # with the production build running
```

Screenshots land in `test-results/shots/{desktop,mobile}`.
