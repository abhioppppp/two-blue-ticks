# Two Blue Ticks: Phase 0 blueprint

Status: Phase 0, waiting for approval. No application code exists yet. Decisions are logged in `DECISIONS.md`; facts and sources are in `docs/FACTS.md`; the three concept boards are in `docs/concepts/` (open `index.html`, or the PNGs in `docs/concepts/png/`).

## 1. What I need from you at this gate

1. **Art direction.** A (Tabletop Model) is recommended; B and C are real alternatives. Mixing is possible, but tell me what to take from each.
2. **Dependencies** (§9). Includes two packages beyond your list, Vitest and @axe-core/playwright, which need your yes or no.
3. **Storyboard corrections** to scenes 1 and 2 (§5, and `docs/FACTS.md`). The sources disagree with the brief on when keys are made and when the friend's phone works out the secret.
4. **This folder** (`d:\whagtsapp`) as the new project's repository. It has a local git repository with one Phase 0 commit and no remote. If it ever goes to GitHub, I suggest naming the repository `two-blue-ticks`, so the brand name stays out of public names.

## 2. Sources read

- WhatsApp Encryption Overview white paper, **version 10 of 30 October 2026**, read in full for messaging, transport, groups, media and linked devices.
- Help Center: "How to check read receipts", "How to change your privacy settings", "Information for Law Enforcement Authorities". Privacy Policy, "Your Messages".
- Signal's X3DH and Double Ratchet specifications and the Noise Protocol Framework, only to name techniques the white paper describes without naming.
- Your portfolio repository at commit `7a1b411` (10 December 2026), cloned read-only to a scratch folder. Nothing in it was changed.

## 3. Portfolio review: reuse, improve, leave behind

The portfolio's engine is mature and tested. I will port these patterns into the new repository (adapted, not copied blindly):

| Reuse | From | Notes |
|---|---|---|
| Canvas host with engine states (`checking → loading → ready`, plus `unsupported`, `deferred`, `lost`, `error`, `static`), poster crossfade, retry and restore | `components/canvas/CanvasHost.tsx`, `stores/env.ts` | The poster becomes the scene 0 still |
| One loop: GSAP ticker drives R3F with `frameloop="never"`, clamped deltas | `engine/TickerBridge.tsx` | Unchanged in principle |
| Render gate: sleep when nothing moves, wake on input | `engine/renderGate.ts` + its test | Plus an explicit block while the tab is hidden |
| Quality tiers: device-signal guess, then measured adaptation (lower DPR first, then tier; flip-flop lock; static fallback), manual override in Settings | `lib/quality/*`, `engine/QualityMonitor.tsx`, `config/quality.ts` | New tier contents (§10) |
| Lenis on fine pointers only, synced to GSAP's ticker; native scroll on touch and reduced motion | `components/ui/SmoothScroll.tsx` | Unchanged |
| Scroll helpers: jump with resume after refresh, layout guards on resize and rotation, refresh after fonts load | `lib/animation/scroll.ts`, `components/ui/JourneyScroll.tsx` | The route map uses the jump helper |
| Camera rig as a plain object with one writer and one reader, damped, snapping under reduced motion | `lib/animation/cameraRig.ts`, `camera/CameraRig.tsx` | Keyframe path replaced (see below) |
| Motion preference sync, persisted settings store, live-region `announce()` | `MotionSync.tsx`, `stores/settings.ts`, `lib/a11y/announce.ts` | Settings persist quality, motion and sound only |
| Tokens in TypeScript generating CSS variables, with a drift test | `config/tokens.ts`, `scripts/generate-tokens.ts` | Same, new palette |
| Security headers and strict CSP, budgets script, Lighthouse CI, poster capture script, Playwright + axe | `config/security.ts`, `scripts/*`, `tests/e2e/*` | CSP stays same-origin only |
| Context-loss handling and canvas error boundary | `Experience.tsx`, `CanvasErrorBoundary.tsx` | Unchanged |
| Project conventions and the 21 vetted three.js, R3F and GSAP skills with provenance | `CLAUDE.md`, `.claude/skills/`, `.claude/SKILL_SOURCES.md` | Copied into this repository in Phase 1 (MIT) |
| Vitest drive-letter fix for `d:` working directories | `vitest.config.ts` | Only if you approve Vitest |

**Improve**

- **Scroll to story.** The portfolio maps scroll to camera keyframes. Here every scene owns a progress value from 0 to 1, and one pure function, `stateAt(journeyProgress, friendOnline)`, derives the message state. Ticks, route map, the "Who can read it?" indicator and every 3D object read that one result, so they cannot disagree, and fast scrolling, jumping and reversing are correct by construction.
- **Camera follows the object.** Each scene defines a shot as a function of its own progress, and a dev check projects the message object to the screen every frame and warns if it leaves the safe area or sits under interface. That guards "always easy to find" and "nothing covers it".
- **Time of day.** A single light rig whose colour, angle and shadow length follow journey progress from morning to afternoon.
- **Mobile as its own composition.** The portfolio had a portrait layout switch. Here each scene has a separate mobile shot, scroll length and interface layout.
- **Sound off by default** (the portfolio defaults on).
- **Hidden tab** blocks rendering explicitly instead of relying on the browser pausing frames.

**Leave behind**: starfield, galaxy, nebula, particles, bloom, the space palette, Hanken Grotesk, the GitHub and résumé content model.

## 4. Skills

Installed and relevant:

- **Design**: `frontend-design` (used for the boards), `ui-ux-pro-max` (accessibility and interaction checks), `design-system` (token architecture), `ui-styling` (Tailwind patterns), `banner-design` (social preview image, Phase 6).
- **3D and animation**: the portfolio's project skills `threejs-*` (13), `r3f-best-practices`, `gsap-*` (7). Copied in Phase 1 with their provenance file. Not needed: `particles-gpu`, `shader-noise`.
- **Testing and review**: `run` (launch and screenshot the app), `code-review`, `simplify` and `security-review` before each gate.

## 5. Art directions

All three keep the brief's fixed colour meanings and share one storyboard, so the boards compare look rather than layout. Every frame was drawn at 1440 × 900 and 390 × 844 and checked in a browser.

| | A. Tabletop Model (recommended) | B. Paper Post | C. Toy Works |
|---|---|---|---|
| Idea | An architect's model of the internet in white plaster and frosted acrylic on a sunlit table | A papercraft diorama: folded card, tracing paper, a post room | A premium toy playset: soft-touch plastic, a glossy snap capsule |
| Display / text / mono | Bricolage Grotesque / Atkinson Hyperlegible Next / JetBrains Mono | Fraunces / Source Sans 3 / IBM Plex Mono | Unbounded / Figtree / Martian Mono |
| Strength | One rule does the work: matte is infrastructure, gloss and colour are the message. Trusted by engineers. Cheapest to render | Most familiar and approachable | Most energetic and shareable |
| Weakness | White on white can go flat; needs good shadows and ambient occlusion | Paper has no weight, so the vault moment is weak; the post-office metaphor suggests letters get opened | Gloss everywhere competes with the message; reads as a children's explainer; most expensive on phones |

**Why A.** The brief's success test is clarity first. A makes the message the only glossy, coloured object in a matte white world, so it is easy to find in every frame and every thumbnail. Architectural models are understood as "true, but simplified", which matches the accuracy stance. It also has the lowest rendering cost, which matters for 30 fps on mid-range Android.

### Recommended tokens (A)

| Role | Value | Contrast |
|---|---|---|
| Readable (amber) | `#F4A62A`, always a fill, with ink `#2A1B06` on it | 8.2:1. Amber text on white would be 2.0:1, so it is never used as a text colour |
| Encrypted (violet) | `#5634D0`, with white on it | 7.5:1 |
| Receipts (blue) | `#1662DB`; white on it, or as text on plaster | 5.5:1 and 5.0:1 |
| Plaster / grey card / pale clay | `#F5F4F0` / `#DCDFE0` / `#E8D5C6` | Set only |
| Graphite (keys) | `#4A4F55` | Keys never borrow a meaning colour |
| Ink / soft ink | `#1D2329` / `#525B64` | 14.4:1 / 5.6:1 on plaster |
| Tick grey | `#6F7680` | 4.6:1 on white |

Colour is never the only signal: readable is a slip (rectangle) with an eye icon and the word "You"; encrypted is a capsule (pill) with a lock icon; receipts are rings travelling backwards, and every tick state also has a word.

**Fonts** (all SIL Open Font License 1.1, self-hosted with `next/font`): Bricolage Grotesque for headlines and the printed slip, Atkinson Hyperlegible Next for everything people read, JetBrains Mono only for ciphertext and keys. Hindi and Tamil fall back to Noto Sans Devanagari and Noto Sans Tamil, loaded only when needed through `unicode-range`. Emoji use the system font.

## 6. Storyboard

The camera follows one object, the message, with no hard cuts. Scroll lengths are in `vh` (desktop / mobile). The state column is the state machine's value across the scene; "who" is the "Who can read it?" indicator.

| # | Scene | Camera | Object | State, ticks, who | Caption (headline / sentence) | Go deeper |
|---|---|---|---|---|---|---|
| 0 | Type (100 / 80 vh) | High three-quarter view down onto a phone on a sunlit table; slow push-in as you type | The phone screen mirrors the HTML input; your words print onto an amber slip on screen | `draft`; no ticks, then clock after Send; who: You | Send a message. Then follow it. / Type anything and press Send. We'll ride along from your phone to a friend's and back. | What happens in the next few seconds, in one diagram |
| 1 | Keys (150 / 120 vh) | Dives through the screen glass into the frosted phone; cooler, earlier light marks it as a flashback | Graphite key pairs click apart: public halves fly up out of the phone toward a distant server; private halves lock into a drawer | `draft`; clock; You | Your phone made its own keys. / It did this when you installed the app. The private halves never leave your phone. | Identity key, signed pre-key, one-time pre-keys, what is uploaded |
| 2 | Shared secret (150 / 120 vh) | Pulls back to show both phones and the server on one table | Your phone fetches your friend's public pieces from the server and assembles a secret shape; a ghost outline of the same shape waits on the friend's phone | `draft`; clock; You | Both phones can work out the same secret. / Yours does it now from public pieces. Your friend's does it when the message arrives. The server can't. | X3DH-style setup, four Diffie-Hellman results, offline friends, why most messages skip this |
| 3 | Lock (200 / 150 vh) | Back inside your phone, close on the slip | A fresh key drops into the latch; capsule halves close with weight and a settle; amber letters scramble into real violet ciphertext, left to right | `draft` → `sealed` at 70 %; clock; You → Nobody in between | Locked before it leaves your phone. / A brand-new key seals your words. Below is your message, really scrambled. | A new key for every message, AES-256-CBC + HMAC-SHA256, the ratchet; the simulation label |
| 4 | Travel (150 / 120 vh) | Tracks alongside the capsule as it leaves the phone, rises to a tower, drops into a fibre conduit (cut away, daylit) and arrives at a data hall | A second, translucent outer shell closes around the capsule at the phone and opens at the server door | `inTransit`; clock; Nobody in between | It travels inside a second lock. / Over Wi-Fi or mobile signal, then fibre, wrapped in a tunnel that only the server can open. | Noise Pipes, Curve25519, AES-GCM, SHA-256; two layers |
| 5 | Server (200 / 150 vh) | Wide on an open-roofed hall, then down to a scanner arch | The outer shell opens; the scanner reads the delivery label at once, then shows gibberish for the contents; one tick clicks into the status card | `onServer` at 60 %; ✓; Nobody in between | The server can't read it. / It reads the delivery label, not the words inside. One tick: the server has your message. | What end-to-end encryption hides, what a server must know to deliver, the Cloud API exception; "illustration" note |
| 6 | Online or offline? (150 / 120 vh) | Sideways along a shelf in the hall | Offline: the capsule rests on a shelf and a small notification card flies off toward the friend's phone. Online: it leaves at once | `queued` (offline) or straight on; ✓; Nobody in between | Friend offline? The capsule waits. / Still locked, for up to 30 days. A notification nudges their phone to come and collect it. | Store and forward, push wake-ups, the 30-day limit |
| 7 | Delivered (150 / 120 vh) | Follows the capsule out and into the friend's clay phone, then turns to watch the route back | A blue ring races back along the route; the second tick lands; the shelf copy dissolves | `delivered` at 50 %; ✓✓; Nobody in between | It arrived. The second tick says so. / Your friend's phone sends back a receipt, and the server deletes its waiting copy. | Acknowledgements, retries, message IDs, duplicates (labelled general practice) |
| 8 | Unlock (200 / 150 vh) | Inside the friend's phone, afternoon light | The ghost shape from scene 2 completes; the private key turns; the seal is checked; halves fall away; the visitor's own words rise in amber | `decrypted` at 60 %; ✓✓; You and your friend | Only your friend's phone can open it. / Its private key never left that phone. It checks the seal, then your words come back. | Verify before decrypt, keys thrown away, forward secrecy |
| 9 | Read (120 / 100 vh) | Rises out of the friend's phone to see both phones at once | The friend's chat opens; a filled blue pulse travels home; the ticks on your phone turn blue | `read` at 60 %; blue ✓✓; You and your friend | Opened. Two blue ticks. / Your friend reads it, and their phone sends one more receipt home. Unless read receipts are off. | Read receipts off, the group exception |
| 10 | The whole journey (150 / 120 vh) | Long pull-back to the whole route as a labelled miniature in golden light | Every stop is a button that jumps to its scene | `read`; blue ✓✓ | All of that, every time you press Send. / Tap any stop to replay it. Then try to break it. | Replay, Share (the site address only), credits |

Every caption sentence is 20 words or fewer. "Who can read it?" moves from **You** to **Nobody in between** at the seal in scene 3 and to **You and your friend** at the unlock in scene 8.

**Ticks and receipts are distinguished by shape.** Blue means "receipt travelling back". The delivery receipt in scene 7 is a hollow blue ring; the read receipt in scene 9 is a filled blue pulse. The second tick stays grey until scene 9, matching the real app.

**Scene 6 without the switch.** Scrolling on with the switch untouched plays the offline case and then brings the friend online at 70 % of the scene, so both ideas are shown. The switch is a real toggle that overrides this.

**Try to break it** (after scene 10, on the same miniature): Cut the network (built first; the clock stays and a retry counter labelled "illustrative" ticks up); Send a photo (the encrypted file takes a separate route to a blob store while the message carries the key, hash and pointer); Send to a group (the Sender Key goes to each member once, then one copy is fanned out by the server); Add a laptop (each device, including your own, gets its own copy). If time runs short, these are cut first, in reverse order.

**Reduced motion.** Each scene has a still "hero pose". Camera flights become 300 ms cross-fades between those stills, and state changes snap.

**No WebGL.** A complete illustrated version: the same 11 scenes as SVG illustrations in the same art direction, with the same captions and indicators, and real encryption still shown as text. Built fresh in the app as React components; the concept-board code is not reused.

## 7. Interface

- **Status card** (top centre on desktop, under the route strip on mobile): "Who can read it?" chip on the left, ticks with a word on the right. It is the most prominent interface element and announces changes politely to screen readers.
- **Route map**: vertical at the right edge on desktop, a thin strip at the top on mobile. Stops are buttons that jump to their scene. The marker is a slip or a capsule, matching the 3D object.
- **Caption**: lower left on desktop, a bottom sheet on mobile. Headline, one sentence, "Go deeper".
- **Go deeper**: a side panel on desktop, a bottom sheet on mobile. It pauses the journey (scroll locked, render gate holds a still), traps focus, closes with Esc and returns focus.
- **Composer** (scene 0): a real HTML input, 80-character limit with a counter, Send button, and the note "Your message stays in this browser tab. It is never sent, saved or logged." On mobile it lives in the bottom sheet and follows `visualViewport`, so the on-screen keyboard never covers it.
- **Skip to the end**, **Replay**, **Sound off** (default) and **Settings** (quality, motion) in the top bar.
- Footer: "Independent educational project. Not affiliated with, endorsed by or sponsored by WhatsApp or Meta."

## 8. Architecture and folder structure

```
app/                      layout, page, globals.css, icon, opengraph image
  dev/scene/[id]/         one scene alone with a progress slider (development only; 404 in production)
components/
  canvas/                 CanvasHost, Experience, engine/ (TickerBridge, renderGate, QualityMonitor, PostEffects)
    camera/               CameraRig, shots per scene
    scenes/               S00Type … S10Journey, experiments/
    objects/              Phone, Slip, Capsule, Key, Tower, Rack, Conduit, ReceiptRing (shared, disposable)
    environment/          Daylight rig, Table, Backdrop
  ui/                     StatusCard, RouteMap, Caption, DeeperPanel, Composer, OnlineSwitch, TopBar, SmoothScroll, MotionSync, JourneyScroll
  fallback/               Illustrated no-WebGL journey
content/                  facts.ts, captions.ts, deeper.ts, experiments.ts, site.ts
config/                   tokens.ts (one design-token file), scenes.ts (lengths, thresholds, shots), quality.ts, budgets.ts, security.ts
lib/
  state/machine.ts        pure stateAt(), ticksFor(), whoCanRead()
  journey/progress.ts     pure scroll to per-scene progress mapping
  crypto/demo.ts          Web Crypto demo with labelled sample fallback
  animation/, quality/, a11y/, audio/
stores/                   journey (progress), message (text, ciphertext; never persisted), env, settings (persisted: quality, motion, sound)
tests/unit, tests/e2e
docs/                     BLUEPRINT.md, FACTS.md, PROGRESS.md, concepts/
DECISIONS.md  CREDITS.md  README.md  CLAUDE.md
```

**Rules**: one persistent canvas with HTML over it; one master timeline; continuous values are read inside `useFrame` from refs or `getState()`, never set as React state there; every geometry, material and texture created by hand is disposed on unmount (tracked through `renderer.info` in tests).

**Encryption demo** (`lib/crypto/demo.ts`): on Send, generate a throwaway AES-256 key, HMAC-SHA256 key and random IV with Web Crypto; encrypt the UTF-8 text with AES-CBC; MAC the IV and ciphertext; show base64. Scene 8 verifies the MAC, then decrypts. A tampered byte fails verification and the scene shows "Rejected: this capsule was changed". If Web Crypto is unavailable (for example, an insecure context), a pre-computed sample is shown and labelled "Sample: your browser could not run the encryption." The text never leaves memory: it is not stored, logged, put in the URL or sent anywhere, and a Playwright test inspects every request. Rendered as plain text only; it is drawn into the slip's canvas texture as text, never parsed as HTML.

## 9. Dependencies (nothing installed yet)

Checked against npm on 17 December 2026. Peer ranges were checked: React Three Fiber 9.8.2 requires React below 19.4, `postprocessing` requires three below 0.188, and `eslint-config-next` requires TypeScript below 6.1. So TypeScript stays on 6.0, not the newer 7.0.2.

| Package | Version | Purpose | Licence |
|---|---|---|---|
| next | 16.5.3 | Framework (App Router) | MIT |
| react, react-dom | 19.3.1 | UI | MIT |
| three | 0.187.0 | 3D renderer | MIT |
| @react-three/fiber | 9.8.2 | React renderer for three | MIT |
| @react-three/drei | 10.7.9 | Helpers (shadows, text, performance monitor) | MIT |
| @react-three/postprocessing | 3.2.2 | Ambient occlusion and tilt-shift, High tier only | MIT |
| postprocessing | 6.39.6 | Required peer of the above | Zlib |
| gsap | 3.15.1 | Timeline and ScrollTrigger | GreenSock Standard "no charge" licence (free, including commercial use; not an open-source licence) |
| @gsap/react | 2.1.2 | `useGSAP` hook | Same GreenSock licence |
| lenis | 1.3.31 | Smooth scroll | MIT |
| zustand | 5.1.0 | Message state and settings | MIT |
| tailwindcss, @tailwindcss/postcss | 4.3.5 | Styling | MIT |
| typescript | 6.0.3 | Strict typing | Apache-2.0 |
| @types/react 19.3.4, @types/react-dom 19.3.0, @types/three 0.187.0, @types/node 22.20.8 | | Types (Node 22, as installed) | MIT |
| eslint 10.17.0, eslint-config-next 16.5.3 | | Lint | MIT |
| @playwright/test | 1.66.0 | End-to-end tests and screenshots | Apache-2.0 |
| **vitest** (needs your yes) | 5.1.2 | Fast unit tests: crypto round trips (emoji, Hindi, Tamil, tampering), state machine, progress mapping | MIT |
| **@axe-core/playwright** (needs your yes) | 4.14.1 | Automated accessibility checks in Playwright | MPL-2.0 (used unmodified as a dev tool) |

Fonts come through `next/font/google`, which is part of Next and self-hosts them at build time, so there is no font package.

## 10. Performance budget

| Measure | Budget |
|---|---|
| Largest Contentful Paint | ≤ 2.5 s on a mid-range Android over 4G (aim 1.8 s); ≤ 1.5 s on a laptop. The LCP element is the HTML headline or poster, never the canvas |
| Usable before 3D | The composer, captions and route map work from the server-rendered HTML |
| First 3D frame | ≤ 4.5 s on mobile, ≤ 2.5 s on a laptop |
| Frame rate | ≥ 30 fps throughout on mid-range Android; 60 fps on a typical laptop |
| JavaScript (gzip) | Initial route ≤ 185 KB; 3D engine chunk ≤ 320 KB; post-processing chunk ≤ 60 KB (High tier only); each scene chunk ≤ 30 KB |
| Fonts | ≤ 140 KB of WOFF2 for Latin; Indic fonts only when used |
| Draw calls | High ≤ 120, Medium ≤ 90, Low ≤ 60 (instancing for racks, towers and cable segments) |
| Triangles | High ≤ 400 k, Medium ≤ 250 k, Low ≤ 120 k. Geometry is procedural; any model is glTF with meshopt, ≤ 400 KB in total |
| Textures | Two canvas textures (slip text, ciphertext), ≤ 1024 px wide; no photographic textures in A |
| Interaction to Next Paint | ≤ 200 ms; Cumulative Layout Shift ≤ 0.05 |
| Memory | JS heap ≤ 150 MB on desktop and ≤ 100 MB on mobile; `renderer.info` geometry and texture counts back within 5 % of baseline after five full replays |

**Tiers.** High: device pixel ratio up to 2, real-time soft shadows, ambient occlusion and tilt-shift depth of field, frosted acrylic with transmission. Medium: up to 1.5, shadows at half resolution, no post-processing, acrylic as plain transparency. Low: up to 1.25, baked contact shadows, no shadow maps, fewer set pieces. Chosen from device signals, then from measured frame rate, with a manual override.

## 11. Testing plan

Unit: encrypt then decrypt returns the exact text (emoji, Hindi, Tamil, 80 characters, one long word, pasted HTML); a changed byte is rejected; `stateAt` at every threshold, both online settings, forwards and backwards; progress mapping; token drift; security headers.
End-to-end (Playwright): slow scroll, fast scroll, route-map jumps, reverse, refresh halfway, resize and rotate, with ticks, indicator and 3D state compared at each step; no request ever contains the typed text; Go deeper focus and Esc; keyboard-only run; reduced motion; WebGL disabled; screenshots of every scene at 1440 and 390 px, each one looked at; memory after five replays. Physical-device checks (Android, iPhone, thermal) are reported as untested until you run them.

## 12. Main risks

| Risk | Mitigation |
|---|---|
| Copy simplifies into something false | Every caption and panel cites fact IDs; a test fails on a missing fact; `simplified` facts say what was left out |
| Scenes 1 and 2 as written in the brief are inaccurate | Reframed (flashback; asynchronous secret). Needs your approval |
| White on white looks flat | Grey-card floors, ambient occlusion on High, strong contact shadows on every tier, the warm afternoon shift |
| Mid-range Android performance with transmission, shadows and post-processing | Tiered from day one; procedural geometry; render gate sleeps when idle |
| Hindi, Tamil and emoji on the 3D slip | The slip is a canvas texture drawn with the browser's text shaping after fonts load; tested with real strings |
| Eleven scenes feel long | Shorter mobile scroll, route-map jumps, Skip, and the 25-second recording mode for sharing |
| Mobile keyboard hides the input | Composer in the bottom sheet, positioned with `visualViewport`, checked at 390 px |
| Looking like WhatsApp | Original chat interface and tick glyphs (side by side, never overlapping), no brand green or wallpaper, name in plain text only, footer disclaimer |
| Web Crypto unavailable (insecure context, old browser) | Labelled sample fallback; never crashes |
| The privacy policy page read may be an older version | Re-checked in Phase 1 before the 30-day copy ships |
| GSAP's licence is free but not open source | Fine for this project; noted in `CREDITS.md` |
| Time | Experiments are cut first; scenes 3, 5 and 8 never lose clarity |

## 13. 3D asset plan (added at the Phase 0 gate)

**Decision: every object is built in code; no third-party models.** Reasons: the "only the message is glossy and coloured" rule needs exact control of every material; procedural geometry downloads nothing (it ships as roughly 25 KB of gzipped code instead of model files); there is no licence risk; and repeated parts can be instanced. If a procedural object fails the quality bar in Phase 2 or 3, the fallback is to model it ourselves in Blender (original work, exported as glTF with meshopt, at most 150 KB per object), not to buy or download one. Any third-party model would need your approval first and a `CREDITS.md` entry.

Phase 1 uses plain stand-ins (boxes, cylinders, spheres) with the **same sizes, anchor points and names** as the final objects, so Phases 2 and 3 swap meshes without touching camera moves or timing.

| Object | Built from | Detail that keeps it from looking like a basic primitive | Triangles (High) | Download |
|---|---|---|---|---|
| Your phone, your friend's phone | `ExtrudeGeometry` of a rounded-rectangle shape with a 6-segment bevel | Continuous rounded edges; inset screen glass (frosted acrylic, fades for the cutaway); camera bump with lens rings; side buttons; interior parts (battery, board, the key drawer) seen through the cutaway; screen is a canvas texture of the original chat interface, redrawn only when the state changes. Friend's phone in pale clay | 8–10 k each | 0 (code) |
| Message capsule | Two `LatheGeometry` halves from a drawn profile (barrel body, hemispherical caps, a lip at the seam), 64 segments | Heavy latch band (torus) with eight instanced bolt heads, an extruded lock emblem, clearcoat lacquer (the only clearcoat in the scene) | ≈ 8 k | 0 |
| Message slip | Thin extruded rounded rectangle with a slight curl bent into the vertices | Canvas texture of the visitor's own text (browser text shaping, so Hindi, Tamil and emoji work); a second texture for the ciphertext | ≈ 1 k | 0 |
| Outer tunnel shell (scene 4) | Larger lathed capsule | Frosted acrylic with two seam rings that open at the server door | ≈ 4 k | 0 |
| Keys (scene 1), message key (scene 3) | `ExtrudeGeometry` of a drawn key outline (bow with hole, shaft, teeth), bevelled | Public and private halves split along a zig-zag so they visibly click apart; one-time pre-keys instanced | ≈ 1.5 k each | 0 |
| Shared-secret shape (scenes 2, 8) | Four extruded puzzle pieces forming a rounded hexagon | One piece per Diffie-Hellman result; the friend's copy starts as an outline and fills in at scene 8 | ≈ 2 k | 0 |
| Cell tower | Tapered square lattice of one instanced beam geometry | Cross-bracing, three antenna panels, a small dish, a plinth; the lattice is one draw call | ≈ 6 k | 0 |
| Wi-Fi router (the "or Wi-Fi" branch) | Rounded box, two antennas | Status light in plaster white, never a meaning colour | ≈ 1 k | 0 |
| Fibre conduit | A U-shaped profile extruded along a curve (open-topped, so daylight gets in) | Three thin fibre strands inside | ≈ 5 k | 0 |
| Data hall | Floor slab, frosted walls with frame mullions, no roof | Racks are one geometry with a cut-out vent grille, instanced 24 times; conveyor with instanced rollers; an extruded scanner arch; a shelf for waiting messages. Labelled "Illustration" on screen | ≈ 40 k | 0 |
| Table, backdrop, light | Large plane in grey card; a curved backdrop with a tinted sky gradient | Window-shaped key light, soft shadows, colour shifting from morning to afternoon | < 1 k | 0 |
| Receipts | Torus (delivery, hollow ring) and sphere (read, filled pulse) | Blue only, always travelling back toward your phone | < 1 k | 0 |
| Labels, readouts, delivery tag | HTML anchored to 3D positions | Never baked into the canvas | 0 | 0 |

**Total**: about 110 k triangles on High, within the 400 k budget. **Textures** are all generated at runtime: two phone screens at 1024 × 2048 (512 × 1024 on Low) and the slip at 1024 × 256, about 18 MB of GPU memory on High and 5 MB on Low.
