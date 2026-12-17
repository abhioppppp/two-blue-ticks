# Two Blue Ticks

A scroll-driven 3D explainer that follows one message from "Send" to two blue ticks: locked on your phone, carried by a server that cannot read it, unlocked on your friend's phone.

## Run

```powershell
npm i
npm run dev
npm run build
npx next start
```

## Test

```powershell
npm run check
npm run build
npm run test:e2e
```

The Playwright suite uses desktop and mobile projects. Screenshots are written to `test-results/shots/`.

## Architecture

`j` is the only journey source of truth. Scroll maps to `j`, and the state machine maps `j` to one snapshot: draft, sealed, in transit, server, queued, delivered, decrypted and read. One canvas runs on the GSAP ticker with a render gate. Quality tiers adapt DPR and scene detail. The illustrated fallback works without WebGL. The typed message remains in browser memory only.

Privacy guarantees: no backend, login, analytics or tracking. No names, numbers or emails are requested. The message is never networked, stored, logged or placed in a URL.

- [Blueprint](docs/BLUEPRINT.md)
- [Decisions](DECISIONS.md)
- [Credits](CREDITS.md)

Independent educational project. Not affiliated with, endorsed by or sponsored by WhatsApp or Meta.
