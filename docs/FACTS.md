# Fact sheet (Phase 0 draft of `content/facts.ts`)

Every technical claim the site makes, with its source and a status. In Phase 1 this becomes `content/facts.ts`. Captions and "Go deeper" panels then refer to fact IDs, and a unit test fails if any copy cites a missing fact.

**Status values**

- `documented`: WhatsApp's own white paper, Help Center or Privacy Policy says this.
- `general-knowledge`: true of messaging systems or cryptography in general, but WhatsApp does not document its own version. The copy must say "typically" or name the general technique, never "WhatsApp does".
- `simplified`: a deliberate simplification of a documented fact. Each one notes what was left out.

**Sources read on 17 December 2026**

| Key | Source |
|---|---|
| WP | WhatsApp Encryption Overview, technical white paper, version 10, 30 October 2026. https://www.whatsapp.com/security/WhatsApp-Security-Whitepaper.pdf (redirects to a Meta CDN copy) |
| TICKS | Help Center, "How to check read receipts". https://faq.whatsapp.com/665923838265756 |
| PRIVSET | Help Center, "How to change your privacy settings". https://faq.whatsapp.com/3307102709559968 |
| PRIV | WhatsApp Privacy Policy, "Your Messages". https://www.whatsapp.com/legal/privacy-policy (outside the European Region and the UK; "Effective January 4, 2021" and still the version in force) |
| PRIV-EEA | WhatsApp Privacy Policy for the European Region, "Effective December 2, 2026". https://www.whatsapp.com/legal/privacy-policy-eea. Confirmed 17 December 2026: "If a message cannot be delivered, we keep it in encrypted form on our servers for up to 30 days while we try to deliver it." and "We cannot see the contents of undelivered messages stored on our servers as they are encrypted." |
| LE | Help Center, "Information for Law Enforcement Authorities". https://faq.whatsapp.com/444002211197967 |
| X3DH | Signal, "The X3DH Key Agreement Protocol". https://signal.org/docs/specifications/x3dh/ |
| DR | Signal, "The Double Ratchet Algorithm". https://signal.org/docs/specifications/doubleratchet/ |
| NOISE | The Noise Protocol Framework. https://noiseprotocol.org/noise.html |
| FCM | Firebase Cloud Messaging overview. https://firebase.google.com/docs/cloud-messaging |
| APNS | Apple, "Registering your app with APNs". https://developer.apple.com/documentation/usernotifications/registering-your-app-with-apns |

## Corrections to the starting facts in the brief

1. **Two grey ticks.** Correct. The exact wording is "delivered to the recipient's phone or any of their linked devices" (TICKS). The same page adds that if the phone is off and no linked device received it, the second tick does not appear.
2. **Groups.** Correct (TICKS).
3. **Read receipts off.** Needs two refinements. Turning yours off also hides other people's receipts from you, and "Read receipts are always sent for group chats" (PRIVSET). So in groups the setting does not stop blue ticks.
4. **30 days.** Correct, with the source being the Privacy Policy: undelivered messages are kept "in encrypted form on our servers for up to 30 days", then deleted (PRIV). The law-enforcement page says the same about deletion but does not say "encrypted" (LE).
5. **Server stores public keys, never private ones.** Correct for people talking to people. One documented exception: when a business uses Meta's Cloud API, "Meta will have access to their private keys", and WhatsApp does not call those chats end-to-end encrypted (WP, "Transport Security" and "Implementation with Cloud API"). The Go deeper panel for scene 5 mentions this in one line.

## Corrections to the storyboard (they change scenes 1 and 2)

- **Keys are not made when you press Send.** The white paper says all three key types are "generated at install time" and uploaded at registration (WP, "Terms", "Client Registration"). Scene 1 is therefore a flashback: "Long before you pressed Send…".
- **The two phones do not work out the secret at the same moment.** Your phone computes it before sending. Your friend's phone computes the matching secret only when the first message arrives, from setup information in that message's header (WP, "Initiating Session Setup", "Receiving Session Setup"). And this only happens for the first message to a device: sessions are long-running and are not rebuilt unless state is lost (WP). Scene 2 shows your half now; the friend's half completes in scene 8. The panel says that most messages skip this step.

## Ticks and receipts

| ID | Claim used on the site | Status | Source |
|---|---|---|---|
| `ticks.clock` | A clock means the message has not been sent yet, often because of the connection. | documented | TICKS: "Seeing a clock means the message is not yet sent or delivered. This could be due to connectivity issues." |
| `ticks.one` | One tick: the message was sent successfully. | documented | TICKS: "The message was successfully sent." |
| `ticks.one.server` | One tick means WhatsApp's server has your message. | simplified | TICKS says only "successfully sent". That "sent" means "reached the server" is our reading of the flow. Copy: "One tick: the server has your message." |
| `ticks.two` | Two ticks: delivered to your friend's phone or one of their linked devices. | documented | TICKS: "successfully delivered to the recipient's phone or any of their linked devices." |
| `ticks.two.off` | If their phone is off and no linked device got it, the second tick waits. | documented | TICKS |
| `ticks.blue` | Two blue ticks: your friend has read it. | documented | TICKS: "The recipient has read your message." |
| `ticks.group` | In a group, the second tick waits for everyone to receive it; blue ticks wait for everyone to read it. | documented | TICKS |
| `receipts.off` | If your friend turned read receipts off, you will not see blue ticks in a one-to-one chat. If you turn yours off, you cannot see theirs either. | documented | PRIVSET: "If you turn off read receipts, you can't see read receipts from other users." |
| `receipts.groups` | Read receipts are always sent in groups. | documented | PRIVSET: "Read receipts are always sent for group chats." |

## Keys and session setup

| ID | Claim | Status | Source |
|---|---|---|---|
| `keys.types` | Three kinds of key pair: a long-term identity key, a medium-term signed pre-key (signed by the identity key and rotated), and a queue of one-time pre-keys. All Curve25519. | documented | WP, "Terms" |
| `keys.install` | They are made when the app is installed. | documented | WP, "Terms" |
| `keys.upload` | At registration the phone uploads only the public halves: identity key, signed pre-key with its signature, and a batch of one-time pre-keys. The server stores them against your account. | documented | WP, "Primary Device Registration" |
| `keys.private` | The server has no access to your private keys. | documented | WP, "Transport Security" (note), "Encryption Has No Off Switch". Exception: businesses using Cloud API (see corrections). |
| `keys.perDevice` | Every device, including a linked laptop, has its own keys. | documented | WP, "Messaging Security" |
| `session.fetch` | To start, your phone asks the server for your friend's public identity key, signed pre-key and one one-time pre-key for each of their devices. Each one-time pre-key is handed out once and then removed from the server. | documented | WP, "Initiating Session Setup" |
| `session.noOtpk` | If your friend's one-time pre-keys have run out, setup still works without one. | documented | WP, "Initiating Session Setup" |
| `session.secret` | Your phone combines four Diffie-Hellman results into a master secret, then derives a root key and chain keys from it. | documented | WP: `master_secret = ECDH(Ii, Sr) ‖ ECDH(Ei, Ir) ‖ ECDH(Ei, Sr) ‖ ECDH(Ei, Or)` |
| `session.offline` | You can message someone who is offline: the setup needs only their public keys from the server. | documented | WP, "Receiving Session Setup": the initiator "can immediately start sending messages to the recipient, even if the recipient is offline." |
| `session.recipient` | Your friend's phone works out the same secret when the first message arrives, using its private keys and the public keys in that message's header, then deletes the used one-time pre-key. | documented | WP, "Receiving Session Setup" |
| `session.reuse` | This setup happens once per device pair. Later messages reuse the session. | documented | WP, "Initiating Session Setup" |
| `session.x3dh` | This handshake is Signal's X3DH key agreement. | general-knowledge | X3DH. The white paper describes the steps without using the name. |

## Locking the message

| ID | Claim | Status | Source |
|---|---|---|---|
| `msg.cipher` | Messages are encrypted with AES-256 in CBC mode and authenticated with HMAC-SHA256. | documented | WP, "Exchanging Messages" |
| `msg.key` | Each message key is 80 bytes: 32 for AES-256, 32 for HMAC-SHA256, 16 for the IV. | documented | WP, "Terms" |
| `msg.fresh` | Every message gets a new key, which cannot be rebuilt after the message is sent or received. | documented | WP, "Exchanging Messages" |
| `msg.chain` | Message key = HMAC-SHA256(chain key, 0x01); the chain key then moves on to HMAC-SHA256(chain key, 0x02). | documented | WP, "Calculating a Message Key from a Chain Key" |
| `msg.dh` | Each round trip adds a new Diffie-Hellman exchange that refreshes the chain. The white paper calls the pair a "hash ratchet" and a "DH ratchet". | documented | WP |
| `msg.doubleRatchet` | Together these are Signal's Double Ratchet. | general-knowledge | DR. The white paper does not use the name. |
| `msg.forwardSecrecy` | Stealing today's keys does not unlock earlier messages. | documented | WP, "Messaging Security" |
| `msg.order` | Messages can arrive late, out of order or not at all without breaking decryption. | documented | WP, "Calculating a Chain Key from a Root Key" |
| `msg.fanout` | Your phone encrypts a separate copy for each of your friend's devices and each of your own other devices. | documented | WP: "client-fanout" |

## Travel and the server

| ID | Claim | Status | Source |
|---|---|---|---|
| `transport.noise` | Between the app and the server, everything also travels inside a second encrypted channel: Noise Pipes with Curve25519, AES-GCM and SHA-256. | documented | WP, "Transport Security"; NOISE |
| `transport.metadata` | That channel hides metadata from unauthorised network observers. The server itself opens it, so the server sees the outer delivery details but not the end-to-end encrypted contents. | simplified | WP, "Transport Security" lists the properties; the second sentence is our explanation of two layers. |
| `network.path` | On the way: Wi-Fi or mobile signal, then fibre, to a data centre. | general-knowledge | Illustrative path. No WhatsApp topology is claimed. |
| `server.design` | WhatsApp's internal server design is not public, so the data hall and the file store shown are illustrations. | general-knowledge | The white paper covers encryption, not server architecture. Shown in scene 5 and in the photo experiment. |
| `server.cantRead` | Nobody in between, not WhatsApp and not Meta, can read the contents. | documented | WP, "Defining End-to-End Encryption" |
| `server.label` | The server knows which account and device a message is for, because it has to deliver it. | simplified | WP stores keys against "the user's identifier combined with a device specific identifier", and the sender names destination devices. We do not list any other metadata fields. |

## Waiting, delivery and unlocking

| ID | Claim | Status | Source |
|---|---|---|---|
| `offline.store` | If your friend's phone is offline, the message waits on the server, still encrypted, for up to 30 days, then is deleted. | documented | PRIV-EEA (current, 2 December 2026); PRIV; LE |
| `offline.push` | Phones are usually woken by the platform's push service (Google's on Android, Apple's on iPhone) so the app can fetch waiting messages. | general-knowledge | FCM; APNS. WhatsApp's own use is not documented; copy says "a notification nudges their phone". |
| `delivered.delete` | Once delivered, the message is deleted from the server. | documented | PRIV-EEA and PRIV: "Once your messages are delivered, they are deleted from our servers."; LE |
| `delivered.ack` | The receiving phone sends an acknowledgement; until one arrives, the sender's side retries. Message IDs let a phone ignore duplicates. | general-knowledge | Standard reliable-delivery design. WhatsApp's protocol for this is not documented. Panel labels it "how messaging systems typically work". |
| `unlock.verify` | The receiving phone checks the HMAC before decrypting; a tampered message is rejected. | simplified | WP documents verify-then-decrypt for attachments ("verify the MAC, and decrypt") and HMAC-SHA256 authentication for messages. |
| `unlock.discard` | Used message keys are thrown away, which is what protects earlier messages. | documented | WP, "Exchanging Messages" |

## Experiments

| ID | Claim | Status | Source |
|---|---|---|---|
| `exp.network` | Without a connection the message shows a clock; the app keeps it and sends it again once it can. | general-knowledge | TICKS documents the clock and its link to connectivity; retrying is general practice. The retry count on screen is illustrative. |
| `exp.media` | A photo is encrypted with its own new random keys (AES-256 in CBC mode, with HMAC-SHA256) and uploaded to a blob store; the message carries the keys, a SHA-256 hash of the encrypted file and a pointer to it. | documented | WP, "Transmitting Media and Other Attachments" |
| `exp.media.open` | Your friend's phone decrypts the message, downloads the encrypted file, checks its SHA-256 hash and its MAC, and only then decrypts it. | documented | WP, "Transmitting Media and Other Attachments" |
| `exp.group` | In a group, your phone first sends each member's device a Sender Key over the one-to-one sessions; after that each message is encrypted once and the server fans that one copy out. | documented | WP, "Group Messages" |
| `exp.group.leave` | When someone leaves the group, every member clears their Sender Key and starts again. | documented | WP, "Group Messages" |
| `exp.devices` | A linked laptop has its own keys and gets its own copy, and so do your own other devices. | documented | WP, "client-fanout", "Companion Device Registration" |

## The encryption demo on this site

| ID | Claim | Status | Source |
|---|---|---|---|
| `demo.what` | The site really encrypts the visitor's text in the browser with throwaway keys (AES-256-CBC plus HMAC-SHA256), shows the real ciphertext, then verifies and decrypts it. | documented (about our code) | `lib/crypto/demo.ts`, tested |
| `demo.not` | Label wherever ciphertext appears: "Educational simulation. Not WhatsApp's actual implementation." It does not reproduce WhatsApp's code, key exchange, Double Ratchet or message format. | rule | Brief §6 |
| `demo.blocks` | AES-256-CBC and HMAC-SHA256 are the building blocks the white paper documents for message encryption. | documented | WP |

Never on the site: statistics, latency figures, server names, locations or counts. Any timer is labelled "illustrative".
