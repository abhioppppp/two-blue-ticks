# TWO BLUE TICKS: build prompt

The owner's original brief, kept for reference. Where it and `DECISIONS.md` disagree, `DECISIONS.md` wins: it is newer (for example D-05, D-06 and D-39 changed scenes 1 and 2).

You are the creative technologist, 3D engineer and UI designer on this project. Build **Two Blue Ticks**, a scroll-driven 3D website that shows what happens to a WhatsApp message between "Send" and two blue ticks.

Work in the phases below. **Stop at every gate and wait for my approval.** Do not write application code in Phase 0.

My previous site, for reference: https://3dportfolio-three-beta.vercel.app/
Its code: `[PASTE LOCAL PATH OR REPO URL OF THE PORTFOLIO]`

---

## 1. The goal

A visitor types their own message, hits Send, and rides along with it from their phone to a friend's phone and back.

It succeeds when:

1. Someone non-technical can explain the flow after one scroll: locked on my phone, carried by a server that can't read it, unlocked on my friend's phone.
2. An engineer who opens the "Go deeper" panels finds them accurate.
3. A 25-second screen recording makes people stop scrolling on LinkedIn.

When clarity and spectacle conflict, clarity wins. Every 3D effect must explain something. If removing an effect loses no meaning, remove it.

---

## 2. Stack

Use the same stack as my portfolio:

- Next.js (App Router), TypeScript in strict mode
- React Three Fiber + Drei
- GSAP + ScrollTrigger for the scroll timeline
- Lenis for smooth scroll, synced to GSAP's ticker
- Tailwind CSS for the UI layer

Add only these:

- `@react-three/postprocessing`, used sparingly
- Zustand for the message state machine
- Web Crypto API (built into the browser) for real encryption
- Playwright for checks and screenshots

No backend, database, login or tracking of what people type. Check the current stable versions and that React, Next.js and React Three Fiber are compatible with each other before installing. Ask me before adding any other dependency.

**Reuse what worked.** Read the portfolio code first. Carry over the good patterns: canvas setup, scroll rig, quality tiers, loading, accessibility, centralized data files. List what you are reusing and what you are improving. Do not copy its look: this must not be another space site.

**Use your skills.** List the skills you have installed and use the relevant ones for frontend design, 3D, animation, accessibility and testing. If none fit, carry on without them.

---

## 3. The visual idea

**The message is a physical object.** The visitor's text is printed on a small, brightly coloured slip. Encryption seals it inside an opaque capsule. The camera follows that one object through the whole site, with no hard cuts. It is the main character, so it must always be easy to find on screen.

**Colour carries meaning, and the meaning never changes:**

| Colour | Means |
|---|---|
| Warm amber / marigold | Readable text |
| Deep violet | Encrypted, unreadable |
| Clear, strong blue | Receipts coming back |
| Soft white, light grey, pale clay | Phones, cables, servers, buildings |

Never use amber, violet or blue as decoration. The only time amber appears is when someone can actually read the message.

**World:** a bright, cheerful miniature set in daylight, like a beautifully made tabletop model photographed in a sunlit studio. Light, softly tinted backgrounds, matte clay and smooth plastic, a little frosted glass, large soft shadows and gentle depth of field. The set stays pale so the amber, violet and blue stand out strongly.

**Keep it bright everywhere.** The background never goes dark, including inside the phone, the tunnel and the data centre: use cutaway models, translucent walls and open tops so daylight reaches every scene. Let the light shift subtly from morning at scene 0 to golden afternoon at the finale. Bright must not mean washed out: keep real contrast, grounded shadows and rich colour on the message object. Avoid glow and bloom as a crutch, because they disappear on light backgrounds; use colour, shadow, scale and motion for emphasis instead.

**Avoid:** space, starfields, dark sci-fi, neon cyberpunk grids, floating particles with no purpose, purple gradient backgrounds, and flat plain-white emptiness.

**Type:** one characterful display face and one highly readable text face, plus a monospace used only for ciphertext and keys. Propose the pairing in Phase 0. Check that the licences allow web use.

**Motion:** objects have weight. Sealing the capsule should feel like a vault closing. Scrolling backwards must reverse everything cleanly.

---

## 4. The interface

These stay on screen and make the flow easy to follow:

1. **Route map** (slim, at the edge): Your phone → Server → Friend's phone, with a dot showing where the message is now.
2. **"Who can read it?" indicator:** shows `You`, then `Nobody in between`, then `You and your friend`. This is the most important UI element on the site.
3. **Tick status:** clock → ✓ → ✓✓ → blue ✓✓, updating at the exact right moment.
4. **Scene caption:** one headline and one sentence of 20 words or fewer, in plain language.
5. **"Go deeper" button:** opens a side panel (bottom sheet on mobile) with the engineering detail. It pauses the journey and closes with Esc.

Keep text as real HTML, never baked into the canvas, except for the slip and the ciphertext. Nothing may cover the message object. Offer a Skip and a Replay.

---

## 5. The scenes

Treat the captions as a first draft and improve them, but keep them this simple.

### 0. Type
A phone on a bright, sunlit surface with an original chat interface. The visitor types a message (max 80 characters, default "Reached home safe?") and hits Send.
**Caption:** "Send a message. Then follow it."

### 1. Keys
Dive through the screen. The phone makes matched key pairs. Public halves fly off to the server, and private halves lock into the phone and never leave.
**Caption:** "Your phone makes its own keys. The private ones never leave it."
**Deeper:** identity key, signed pre-key, one-time pre-keys.

### 2. Shared secret
Your phone fetches the friend's public keys. Both phones arrive at the same secret shape independently, while the server in the middle holds only public pieces that don't complete it.
**Caption:** "Both phones work out the same secret. The server can't."
**Deeper:** Signal Protocol session setup, and why one-time pre-keys let you message someone who is offline.

### 3. Lock
The slip is sealed in the capsule. Amber letters scramble into violet ciphertext. **Use real ciphertext generated from the visitor's message.**
**Caption:** "Your words are locked before they leave your phone."
**Deeper:** a fresh message key each time, AES-256 plus HMAC-SHA256, and the Double Ratchet.

### 4. Travel
The capsule enters a second, outer tunnel and moves from phone to cell tower or Wi-Fi, through fibre, to a data centre.
**Caption:** "It travels inside a second locked tunnel to the server."
**Deeper:** the Noise-based encrypted channel between app and server.

### 5. Server: one tick
The wow moment. The server scans the capsule, tries to read it, and gets only gibberish. It can read the delivery label but not the contents. Then one tick lands with a satisfying click.
**Caption:** "The server knows where it's going, not what it says."
**Deeper:** what end-to-end encryption hides, and what delivery information a server still needs.

### 6. Online or offline?
An interactive switch controls whether the friend is online. Offline: the capsule waits on a shelf and a push notification goes out. Online: it leaves at once. Scrolling on must also work without touching the switch.
**Caption:** "Friend offline? The locked message waits."
**Deeper:** store and forward, push wake-ups, and the 30-day limit on undelivered messages.

### 7. Delivered: two ticks
The capsule lands in the friend's phone. A blue receipt pulse races back along the same route and the second tick lands. The server's queued copy disappears.
**Caption:** "It arrived. The second tick is the phone saying so."
**Deeper:** acknowledgements, retries, message IDs and duplicate checks.

### 8. Unlock
The friend's private key opens the capsule. Violet turns back to amber and **the visitor's own words reappear**.
**Caption:** "Only your friend's phone can open it."
**Deeper:** verifying before decrypting, and why old keys are thrown away.

### 9. Read: blue ticks
The chat opens, a read receipt travels back, and the ticks turn blue on the first phone.
**Caption:** "Opened. Two blue ticks."
**Deeper:** what happens when read receipts are off.

### 10. The whole journey
The camera pulls back to show the entire route at once as a labelled miniature model. Every stop is clickable and jumps to its scene. Add Replay, Share, and my credit with links to my portfolio, GitHub and LinkedIn.
**Caption:** "All of that, every time you hit send."

### Try to break it (after the finale)
Four small experiments on the same miniature model:

- **Cut the network** mid-send and watch the retry. Build this one first.
- **Send a photo:** the encrypted file goes by a separate route, and the message carries the pointer and key.
- **Send to a group:** one encrypted copy is fanned out to every member.
- **Add a laptop:** each linked device has its own keys and gets its own copy.

---

## 6. Accuracy rules

Read WhatsApp's current encryption white paper and its Help Center pages on check marks before writing any copy: https://www.whatsapp.com/security/WhatsApp-Security-Whitepaper.pdf

Put every technical claim in `content/facts.ts` with a source URL and a status: `documented`, `general-knowledge` or `simplified`. Use these as the starting point, and correct me if the sources disagree:

- One grey tick: sent successfully. Two grey ticks: delivered to the recipient's phone or a linked device. Blue ticks: read.
- In groups, the second tick and the blue ticks wait for everyone.
- Blue ticks may not appear if read receipts are off.
- Undelivered messages are kept encrypted for up to 30 days.
- Encryption is based on the Signal Protocol. The server stores public keys, never private ones.

WhatsApp's internal server design is not public. Show the data centre as an illustration and say so. Never invent statistics, latency figures or server names. If a timer is shown, label it "illustrative".

**The encryption demo is real but simplified.** Generate throwaway keys in the browser with Web Crypto, encrypt the visitor's text with AES-256-CBC plus HMAC-SHA256, show the actual ciphertext, then verify and decrypt it in scene 8. State clearly in the panel that this demonstrates the idea and is not the full Signal Protocol. If Web Crypto fails, show a labelled sample instead of crashing.

---

## 7. Legal and trust rules

- This is an unofficial educational project. Show in the footer: "Independent educational project. Not affiliated with, endorsed by or sponsored by WhatsApp or Meta."
- Use the name WhatsApp only in plain text, to describe the subject. Do not use its logo, icon, brand green, wallpaper, sounds, screenshots or a copy of its interface. Keep it out of the site name and domain.
- Design an original chat interface and original tick icons.
- Never ask for a phone number, name, email, login or QR scan.
- The typed message stays in browser memory. Never send it anywhere, log it, store it or put it in a URL. Tell the visitor this next to the input.
- Render the message as plain text only, never as HTML.
- Use only assets that are original, procedural or clearly licensed for this use. Record them in `CREDITS.md`.

---

## 8. Architecture

- One persistent canvas, with HTML layered over it.
- One master timeline. Each scene owns a normalized progress value from 0 to 1 and can be developed alone at `/dev/scene/[id]` (development only).
- One state machine: `draft → sealed → inTransit → onServer → queued → delivered → decrypted → read`. The ticks, route map, "who can read it?" indicator and 3D object all read from it, so they can never disagree.
- Scene state derives from progress, not from events that fire once. Fast scrolling, jumping and reversing must always give the correct state.
- All copy lives in `content/`, scene settings in `config/`, and design tokens in one file.
- Do not call React `setState` inside `useFrame`. Dispose of geometry, materials and textures properly.

---

## 9. Performance, mobile and accessibility

**Targets on a mid-range Android phone:** 30+ fps throughout, Largest Contentful Paint under 2.5 s, usable before the 3D finishes loading. Target 60 fps on a typical laptop.

- Instancing for repeated objects, compressed models and textures, capped pixel ratio, lazy-loaded scenes.
- Three quality tiers chosen from measured frame rate, with a manual override. Pause rendering when the tab is hidden.
- Design mobile as its own composition at 390 px wide: closer framing, shorter scroll, thumb-reachable controls. Do not just shrink the desktop version.
- The on-screen keyboard must never hide the message input or the Send button.

**Accessibility:**

- With `prefers-reduced-motion`, replace camera flights with cross-fades between still scenes.
- With no WebGL, show a complete illustrated version that tells the same story.
- Full keyboard support, visible focus, WCAG AA contrast (check amber on light backgrounds carefully: use dark text on amber, never amber text on white), screen-reader text for every scene.
- Never rely on colour alone: pair each colour with a lock icon, label or shape.
- Sound is off by default, with a clear toggle.

---

## 10. Phases

At each gate, show me what you built, screenshots at 1440 px and 390 px, what you tested and what is still weak. Commit at the end of each phase.

**Phase 0: Blueprint. No application code.**
Review the portfolio code and the sources. Deliver: what you will reuse, three distinct art directions, all bright and daylit, with your recommendation, palette and type, a storyboard (camera, object, UI and caption for each scene), the fact sheet, folder structure, dependency list, performance budget and main risks.
**GATE: wait for my approval.**

**Phase 1: Whole journey in grey boxes.**
Set up the project, scroll rig, state machine and interface. Build all 11 scenes with plain shapes, final camera moves and real captions. The story must already make sense with no styling.
**GATE.**

**Phase 2: Two finished scenes.**
Take scene 3 (Lock) and scene 5 (Server) to final quality, including real encryption, lighting, materials and motion. This sets the quality bar for everything else.
**GATE.**

**Phase 3: All scenes to that quality.**
Finish the rest, in order. Check that transitions between scenes are continuous in both directions.
**GATE.**

**Phase 4: Depth and play.**
Add the Go deeper panels, the online/offline switch and the four experiments.
**GATE.**

**Phase 5: Polish and hardening.**
Sound, micro-interactions, loading sequence, quality tiers, mobile pass, reduced motion, no-WebGL version. Run the full test list below.
**GATE.**

**Phase 6: Launch.**
- SEO metadata, social preview image, favicon, README with a short architecture note, credits.
- **Recording mode** at `?record=1`: hides the controls and auto-plays a 25-second cut (type, lock, server fails to read it, two ticks, unlock, blue ticks). It must frame well in both 16:9 and 4:5.
- Production build, then a Vercel deployment. **Ask me before deploying or pushing anything public.**

---

## 11. Tests that must pass

- TypeScript, lint and production build pass with no errors, and the browser console is clean.
- Encrypting then decrypting returns the exact original text, including emoji, Hindi and Tamil. Tampered ciphertext is rejected.
- Scroll slowly, scroll fast, jump by route map, reverse, refresh halfway and resize: ticks, indicator and object always agree.
- Empty input, 80 characters, one long unbroken word, and pasted HTML all behave.
- No network request ever contains the typed message.
- Playwright screenshots of every scene at 1440 px and 390 px. **Look at each one yourself** and fix overlap, clipping, unreadable text and a lost message object before showing me.
- Memory stays stable after five full replays.

Report real results. If something fails or could not be tested, for example on a physical phone, say so plainly.

---

## 12. How to work with me

- Make sensible decisions yourself and note them in `DECISIONS.md`. Ask only when the answer changes the direction.
- If one of my ideas hurts clarity, performance or accuracy, say so and suggest something better.
- Never leave placeholders, dead buttons or lorem ipsum at a gate.
- If time gets tight, cut the experiments first. Never cut the clarity of scenes 3, 5 and 8.
