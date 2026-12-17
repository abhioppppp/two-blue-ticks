# Decisions

Decisions made without asking, with the reason. Items marked **needs approval** wait for the Phase 0 gate.

| # | Date | Decision | Why |
|---|---|---|---|
| D-01 | 2026-12-17 | `d:\whagtsapp` is the new project's own folder and git repository. Local only, no remote. **Needs approval.** If it goes to GitHub, name it `two-blue-ticks`. | The brief needs a separate repository; keeps the brand name out of public names |
| D-02 | 2026-12-17 | The portfolio was cloned read-only into a scratch folder to review. Nothing in it was changed. | Brief §2 |
| D-03 | 2026-12-17 | Recommend art direction A, Tabletop Model. **Needs approval.** | Clearest "find the message" rule (only the message is glossy and coloured), credible to engineers, cheapest to render |
| D-04 | 2026-12-17 | TypeScript 6.0.3, not 7.0.2 | `eslint-config-next` 16.5.3 requires TypeScript below 6.1 |
| D-05 | 2026-12-17 | Scene 1 becomes a flashback: keys were made when the app was installed. **Needs approval.** | White paper: all key types are "generated at install time" |
| D-06 | 2026-12-17 | Scene 2 shows your phone working out the secret now and the friend's phone finishing it in scene 8; the panel says this happens only for the first message to a device. **Needs approval.** | White paper, "Receiving Session Setup" and long-running sessions |
| D-07 | 2026-12-17 | Ticks show a clock from the moment of Send until the server step, then ✓ (`onServer`), ✓✓ (`delivered`), blue ✓✓ (`read`). | Matches the Help Center definitions |
| D-08 | 2026-12-17 | "Who can read it?" changes at the seal in scene 3 (to "Nobody in between") and at the unlock in scene 8 (to "You and your friend"). | The indicator follows the 3D object, so they never disagree |
| D-09 | 2026-12-17 | Receipts are told apart by shape: delivery receipt = hollow blue ring, read receipt = filled blue pulse. Ticks stay grey until read. | Keeps "blue = receipts coming back" without implying the delivered ticks are blue |
| D-10 | 2026-12-17 | Scene 6 with the switch untouched: offline first, friend comes online at 70 % of the scene. | Scrolling on shows both cases without needing the switch |
| D-11 | 2026-12-17 | The friend is "your friend", with no name field. | The brief forbids asking for names |
| D-12 | 2026-12-17 | The composer is an HTML input; the 3D phone screen and slip mirror it. On mobile it sits in the bottom sheet and follows `visualViewport`. | Real text stays HTML; keyboard never covers it |
| D-13 | 2026-12-17 | Keys are graphite, never amber, violet or blue. | Colour meanings stay exclusive |
| D-14 | 2026-12-17 | Sound off by default (the portfolio defaults on). | Brief §9 |
| D-15 | 2026-12-17 | Settings persist only quality, motion and sound. The message store is never persisted. | The message must stay in memory only |
| D-16 | 2026-12-17 | Proposed extra dev dependencies: Vitest and @axe-core/playwright. **Needs approval.** | Fast crypto and state tests; automated accessibility checks |
| D-17 | 2026-12-17 | Concept boards load Google Fonts from Google's servers; the site will self-host through `next/font`. | Boards are local design documents; the site keeps a same-origin CSP |
| D-18 | 2026-12-17 | The concept boards' code (`docs/concepts/frames.js`) is never imported into the app. The no-WebGL version is built fresh. | Brief §10 |
| D-19 | 2026-12-17 | Scene 5's delivery label reads "To: your friend's phone". No phone numbers or other metadata fields are shown. | The white paper does not list server metadata; never invent it |
| D-20 | 2026-12-17 | **Approved at the Phase 0 gate** (owner): direction A with softly tinted sunlit backgrounds and clear shadows; dependencies including Vitest and @axe-core/playwright; scene 1 and 2 changes; `d:\whagtsapp` as the local folder only, no remote. | Owner |
| D-21 | 2026-12-17 | Package name `two-blue-ticks`; the same name later for the GitHub repository and the Vercel project. | Owner |
| D-22 | 2026-12-17 | The flashback in scene 1 carries a visible label, "Earlier, when you installed the app", and a cooler light. | Owner |
| D-23 | 2026-12-17 | The Cloud API and read-receipt exceptions live in the Go deeper panels only, never in the main captions. | Owner |
| D-24 | 2026-12-17 | The 30-day claim is confirmed in a current source: the EEA Privacy Policy effective 2 December 2026. It may ship. | Owner's condition met |
| D-25 | 2026-12-17 | Every 3D object is built in code (blueprint §13). No third-party models without the owner's approval. | Owner's condition; control of materials, zero download, no licence risk |
| D-26 | 2026-12-17 | Ticks show what *your* phone knows: the second tick lands when the delivery receipt arrives back, slightly after the capsule reaches your friend's phone; the same for blue ticks. | Matches the real app; keeps ticks, indicator and 3D in agreement |
| D-27 | 2026-12-17 | Text on the 3D slip is drawn into a canvas texture with the browser's own text shaping, not a 3D text library. | Hindi and Tamil need complex shaping that the usual 3D text libraries lack, and they fetch fonts from a CDN |
| D-28 | 2026-12-17 | Grey boxes use NeutralToneMapping (exposure 1.08), a tinted ground that moves from cool morning to warm afternoon, a sun that follows the camera, and a cooler light in the flashback. | Owner's condition 1: bright, tinted and sunlit, never flat white |
| D-29 | 2026-12-17 | Mobile is its own composition: camera keys can carry a `mobile` pose; keys without one pull back ×1.32 and widen the lens. The picture shifts right on desktop and up on mobile so the captions never cover the message. | Brief §8 and §5: mobile is its own composition; nothing covers the message |
| D-30 | 2026-12-17 | A unit test projects the message's position through every camera pose and fails if it leaves the free area at 1440×900 or 390×844. The only exceptions are the flashback and the read moment, when the subject is the phones. | Turns "nothing covers the message" into a check, not a hope |
| D-31 | 2026-12-17 | 3D labels (drei `Html`) render into a fixed layer outside the canvas, not the canvas parent. | `Html` otherwise remounts into an empty root when R3F connects events, so labels vanished and dev logged unmount errors |
| D-32 | 2026-12-17 | What the scanner reads in scene 5 is shown in a fixed HTML card, not a label pinned to the 3D arch. | The pinned label slid under the route map on desktop and was clipped on mobile |
| D-33 | 2026-12-17 | A real resize keeps the reader's place in the journey; a mobile address-bar height change does not count as a resize. | Scroll consistency on resize (brief §11) |
| D-34 | 2026-12-17 | Playwright runs the installed Google Chrome (`channel: "chrome"`) instead of downloading its own browser. | No extra download; same engine family |
| D-35 | 2026-12-17 | The React Compiler's `react-hooks/immutability` lint rule is off for `components/canvas/**` only. | R3F mutates Three.js objects in `useFrame` by design; the rule stays on everywhere else |
| D-36 | 2026-12-17 | Next's generated agent files are switched off (`agentRules: false`). | Keeps the repository free of files nobody asked for |
| D-37 | 2026-12-17 | The renderer only draws while something moves: scroll, a message change or the camera settling. It stops while Go deeper is open, while the tab is hidden and after the WebGL context is lost. | Battery and fps on mid-range phones |
| D-38 | 2026-12-17 | Flashback in grey boxes: the label and the cool frame read clearly, but white slabs do not read as keys. Proposed alternative for the owner: keep the camera on your phone and show the install moment as an inset memory card until the modelled keys arrive in Phase 2. **Needs a decision.** | Owner asked to be told if the flashback breaks the flow in grey boxes |
