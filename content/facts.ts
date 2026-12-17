/**
 * Every technical claim on the site, with its source and status (docs/FACTS.md). Captions and Go deeper panels cite
 * these IDs; a unit test fails if any copy cites a fact that is not here.
 *
 * - documented: WhatsApp's own white paper, Help Center or Privacy Policy says this.
 * - general-knowledge: true of messaging or cryptography in general; WhatsApp does not document its own version.
 * - simplified: a deliberate simplification of a documented fact; `note` says what was left out.
 */
export type FactStatus = "documented" | "general-knowledge" | "simplified";

export interface Source {
  label: string;
  url: string;
}

export const SOURCES = {
  WP: { label: "WhatsApp Encryption Overview, technical white paper, version 10 (30 Oct 2026)", url: "https://www.whatsapp.com/security/WhatsApp-Security-Whitepaper.pdf" },
  TICKS: { label: "WhatsApp Help Center: How to check read receipts", url: "https://faq.whatsapp.com/665923838265756" },
  PRIVSET: { label: "WhatsApp Help Center: How to change your privacy settings", url: "https://faq.whatsapp.com/3307102709559968" },
  PRIV: { label: "WhatsApp Privacy Policy", url: "https://www.whatsapp.com/legal/privacy-policy" },
  PRIV_EEA: { label: "WhatsApp Privacy Policy, European Region (effective 2 Dec 2026)", url: "https://www.whatsapp.com/legal/privacy-policy-eea" },
  LE: { label: "WhatsApp Help Center: Information for Law Enforcement Authorities", url: "https://faq.whatsapp.com/444002211197967" },
  X3DH: { label: "Signal: The X3DH Key Agreement Protocol", url: "https://signal.org/docs/specifications/x3dh/" },
  DR: { label: "Signal: The Double Ratchet Algorithm", url: "https://signal.org/docs/specifications/doubleratchet/" },
  NOISE: { label: "The Noise Protocol Framework", url: "https://noiseprotocol.org/noise.html" },
  FCM: { label: "Firebase Cloud Messaging overview", url: "https://firebase.google.com/docs/cloud-messaging" },
  APNS: { label: "Apple: Registering your app with APNs", url: "https://developer.apple.com/documentation/usernotifications/registering-your-app-with-apns" },
} as const satisfies Record<string, Source>;

export type SourceKey = keyof typeof SOURCES;

export interface Fact {
  claim: string;
  status: FactStatus;
  sources: readonly SourceKey[];
  note?: string;
}

export const FACTS = {
  "ticks.clock": { claim: "A clock means the message has not been sent yet, often because of the connection.", status: "documented", sources: ["TICKS"] },
  "ticks.one": { claim: "One tick: the message was sent successfully.", status: "documented", sources: ["TICKS"] },
  "ticks.one.server": { claim: "One tick means the server has your message.", status: "simplified", sources: ["TICKS"], note: "The Help Center says only \"successfully sent\"; that this means it reached WhatsApp's server is our reading of the flow." },
  "ticks.two": { claim: "Two ticks: delivered to your friend's phone or one of their linked devices.", status: "documented", sources: ["TICKS"] },
  "ticks.two.off": { claim: "If their phone is off and no linked device got it, the second tick waits.", status: "documented", sources: ["TICKS"] },
  "ticks.blue": { claim: "Two blue ticks: your friend has read it.", status: "documented", sources: ["TICKS"] },
  "ticks.group": { claim: "In a group, the second tick waits for everyone to receive it, and blue ticks wait for everyone to read it.", status: "documented", sources: ["TICKS"] },
  "receipts.off": { claim: "If your friend turned read receipts off, you will not see blue ticks in a one-to-one chat. If you turn yours off, you cannot see theirs either.", status: "documented", sources: ["PRIVSET"] },
  "receipts.groups": { claim: "Read receipts are always sent in groups.", status: "documented", sources: ["PRIVSET"] },

  "keys.types": { claim: "Each phone has three kinds of key pair: a long-term identity key, a medium-term signed pre-key (signed by the identity key and rotated), and a queue of one-time pre-keys. All are Curve25519.", status: "documented", sources: ["WP"] },
  "keys.install": { claim: "The keys are made when the app is installed.", status: "documented", sources: ["WP"] },
  "keys.upload": { claim: "At registration the phone uploads only the public halves: the identity key, the signed pre-key with its signature, and a batch of one-time pre-keys.", status: "documented", sources: ["WP"] },
  "keys.private": { claim: "The server has no access to your private keys.", status: "documented", sources: ["WP"], note: "Exception: when a business uses Meta's Cloud API, Meta has that business's private keys, and WhatsApp does not call those chats end-to-end encrypted." },
  "keys.cloudApi": { claim: "Chats with businesses that use Meta's Cloud API are not end-to-end encrypted by WhatsApp's own definition, and Meta holds those businesses' private keys. The app says so in the chat.", status: "documented", sources: ["WP"] },
  "keys.perDevice": { claim: "Every device, including a linked laptop, has its own keys.", status: "documented", sources: ["WP"] },

  "session.fetch": { claim: "To start, your phone asks the server for your friend's public identity key, signed pre-key and one one-time pre-key for each of their devices. Each one-time pre-key is handed out once, then removed.", status: "documented", sources: ["WP"] },
  "session.noOtpk": { claim: "If your friend's one-time pre-keys have run out, setup still works without one.", status: "documented", sources: ["WP"] },
  "session.secret": { claim: "Your phone combines four Diffie-Hellman results into a master secret, then derives a root key and chain keys from it.", status: "documented", sources: ["WP"] },
  "session.offline": { claim: "You can message someone who is offline: setup needs only their public keys from the server.", status: "documented", sources: ["WP"] },
  "session.recipient": { claim: "Your friend's phone works out the same secret when the first message arrives, from its private keys and the public keys in that message's header, then deletes the used one-time pre-key.", status: "documented", sources: ["WP"] },
  "session.reuse": { claim: "This setup happens once per pair of devices. Later messages reuse the session.", status: "documented", sources: ["WP"] },
  "session.x3dh": { claim: "This handshake follows Signal's X3DH key agreement.", status: "general-knowledge", sources: ["X3DH"], note: "The white paper describes the steps without naming X3DH." },

  "msg.cipher": { claim: "Messages are encrypted with AES-256 in CBC mode and authenticated with HMAC-SHA256.", status: "documented", sources: ["WP"] },
  "msg.key": { claim: "Each message key is 80 bytes: 32 for AES-256, 32 for HMAC-SHA256 and 16 for the IV.", status: "documented", sources: ["WP"] },
  "msg.fresh": { claim: "Every message gets a new key, which cannot be rebuilt after the message is sent or received.", status: "documented", sources: ["WP"] },
  "msg.chain": { claim: "Each message key comes from a chain key that moves forward one step with every message.", status: "documented", sources: ["WP"] },
  "msg.dh": { claim: "Each round trip adds a new Diffie-Hellman exchange that refreshes the chain: a \"hash ratchet\" plus a \"DH ratchet\".", status: "documented", sources: ["WP"] },
  "msg.doubleRatchet": { claim: "Together these are Signal's Double Ratchet.", status: "general-knowledge", sources: ["DR"], note: "The white paper does not use the name." },
  "msg.forwardSecrecy": { claim: "Stealing today's keys does not unlock earlier messages.", status: "documented", sources: ["WP"] },
  "msg.order": { claim: "Messages can arrive late, out of order or not at all without breaking decryption.", status: "documented", sources: ["WP"] },
  "msg.fanout": { claim: "Your phone encrypts a separate copy for each of your friend's devices and each of your own other devices.", status: "documented", sources: ["WP"] },

  "transport.noise": { claim: "Between the app and the server, everything also travels inside a second encrypted channel: Noise Pipes with Curve25519, AES-GCM and SHA-256.", status: "documented", sources: ["WP", "NOISE"] },
  "transport.metadata": { claim: "That outer channel hides metadata from people watching the network. The server opens it, so the server sees delivery details but never the locked contents.", status: "simplified", sources: ["WP"], note: "The white paper lists the channel's properties; the two-layer explanation is ours." },
  "network.path": { claim: "On the way: Wi-Fi or mobile signal, then fibre, to a data centre.", status: "general-knowledge", sources: [], note: "Illustrative. No WhatsApp network topology is claimed." },
  "server.design": { claim: "WhatsApp's internal server design is not public, so the data hall and the file store shown are illustrations.", status: "general-knowledge", sources: ["WP"], note: "The white paper covers encryption, not server architecture." },
  "server.cantRead": { claim: "Nobody in between, not WhatsApp and not Meta, can read the contents.", status: "documented", sources: ["WP"] },
  "server.label": { claim: "The server knows which account and device a message is for, because it has to deliver it.", status: "simplified", sources: ["WP"], note: "We do not list any other metadata fields." },

  "offline.store": { claim: "If your friend's phone is offline, the message waits on the server, still encrypted, for up to 30 days, then is deleted.", status: "documented", sources: ["PRIV_EEA", "PRIV", "LE"] },
  "offline.push": { claim: "Phones are usually woken by the platform's push service so the app can collect waiting messages.", status: "general-knowledge", sources: ["FCM", "APNS"], note: "WhatsApp's own use is not documented." },
  "delivered.delete": { claim: "Once delivered, the message is deleted from the server.", status: "documented", sources: ["PRIV_EEA", "PRIV", "LE"] },
  "delivered.ack": { claim: "Messaging systems typically have the receiving phone send an acknowledgement; until one arrives, the sender's side retries, and message IDs let a phone ignore duplicates.", status: "general-knowledge", sources: [], note: "WhatsApp's protocol for this is not documented." },
  "unlock.verify": { claim: "The receiving phone checks the HMAC seal before decrypting; a changed message is rejected.", status: "simplified", sources: ["WP"], note: "Verify-then-decrypt is documented for attachments; HMAC-SHA256 authentication is documented for messages." },
  "unlock.discard": { claim: "Used message keys are thrown away, which is what protects earlier messages.", status: "documented", sources: ["WP"] },

  "exp.network": { claim: "Without a connection the message shows a clock; the app keeps it and sends it again once it can.", status: "general-knowledge", sources: ["TICKS"], note: "The clock and its link to connectivity are documented; retrying is general practice. The retry count on screen is illustrative." },
  "exp.media": { claim: "A photo is encrypted with its own new random keys (AES-256 in CBC mode, with HMAC-SHA256) and uploaded to a blob store; the message carries the keys, a SHA-256 hash of the encrypted file and a pointer to it.", status: "documented", sources: ["WP"] },
  "exp.media.open": { claim: "Your friend's phone decrypts the message, downloads the encrypted file, checks its SHA-256 hash and its MAC, and only then decrypts it.", status: "documented", sources: ["WP"] },
  "exp.group": { claim: "In a group, your phone first sends each member's device a Sender Key over the one-to-one sessions; after that each message is encrypted once and the server fans that one copy out.", status: "documented", sources: ["WP"] },
  "exp.group.leave": { claim: "When someone leaves the group, every member clears their Sender Key and starts again.", status: "documented", sources: ["WP"] },
  "exp.devices": { claim: "A linked laptop has its own keys and gets its own copy, and so do your own other devices.", status: "documented", sources: ["WP"] },

  "demo.what": { claim: "This site really encrypts your text in your browser with throwaway keys (AES-256-CBC plus HMAC-SHA256), shows the real ciphertext, then verifies and decrypts it.", status: "documented", sources: [], note: "About this site's own code (lib/crypto/demo.ts), covered by unit tests." },
  "demo.blocks": { claim: "AES-256-CBC and HMAC-SHA256 are the building blocks WhatsApp's white paper documents for message encryption.", status: "documented", sources: ["WP"] },
} as const satisfies Record<string, Fact>;

export type FactId = keyof typeof FACTS;
