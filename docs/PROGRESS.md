# Progress

## Phase 0: blueprint (done, approved with conditions)

Blueprint, fact sheet, three concept boards. Commit `3ed180c`.

## Phase 1: grey boxes (at its gate)

Built:

- Next.js app with the scroll rig (Lenis on the GSAP ticker), one journey value `j` from 0 to 11, and one state machine that derives every state from `j`.
- All 11 scenes in plain shapes with final camera moves, desktop and mobile compositions, and real captions from `content/`.
- Interface: status card ("Who can read it?" and ticks), route map (desktop rail, mobile strip), captions, Go deeper dialog (side panel / bottom sheet, pauses, Esc), Skip, Replay, flashback cue, scanner card, footer disclaimer.
- Real encryption demo in the browser (AES-256-CBC + HMAC-SHA256, verify before decrypt), with a labelled sample if Web Crypto fails.
- Development route `/dev/scene/[id]` (404 in production).

Still to come (Phase 2 onward): modelled phone, capsule, tower and server; quality tiers; the no-WebGL version; the full reduced-motion version; sound and settings controls.

## How to check

```
npm run check        # typecheck, lint, unit tests
npm run build
npm run test:e2e     # builds, serves on port 3210, runs Playwright with installed Chrome
```

Screenshots land in `test-results/shots/{desktop,mobile}`.
