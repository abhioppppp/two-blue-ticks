# Two Blue Ticks

Scroll-driven 3D explainer of what happens to a WhatsApp message between Send and two blue ticks. Read `docs/BLUEPRINT.md` first, then `DECISIONS.md`.

## Rules that never bend

- The typed message never leaves browser memory: no network, storage, URL or console. It renders as plain text only.
- No backend, login, tracking, or requests for names, numbers or emails.
- Colours carry meaning: amber = readable text, deep violet = encrypted, blue = receipts. Everything else is soft white, light grey or pale clay.
- Every factual claim lives in `content/facts.ts` with a source. Captions: one sentence of 20 words or fewer.
- WhatsApp's name in plain text only; no logo, no brand green. Keep the footer disclaimer.
- New dependencies need the owner's approval. Do not create a remote, push or deploy without asking.
- The portfolio repository is read-only.

## Architecture

- `j` (0–11) is the only source of truth: `lib/journey/progress.ts` maps scroll to `j`, `lib/state/machine.ts` maps `j` to a snapshot. Scene `i` owns `[i, i+1)`.
- Copy in `content/`, config in `config/`, design tokens in `config/tokens.ts` (run `npm run tokens` after editing).
- One canvas, driven by the GSAP ticker (`frameloop="never"`). Never call `setState` inside `useFrame`.
- 3D labels portal into `labelLayer` (see D-31).

## Checks

`npm run check`, `npm run build`, `npm run test:e2e`. Look at the screenshots yourself before calling a visual change done.
