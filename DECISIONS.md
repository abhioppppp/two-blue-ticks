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
