import type { ExperimentId } from "@/config/experiments";
import type { SceneId } from "@/config/journey";
import type { FactId } from "./facts";

/**
 * "Go deeper" panels: the engineering detail behind each scene and each experiment. Every paragraph cites the facts it
 * states; the panel marks each paragraph's status (documented, simplified or general practice) and lists the sources.
 */
export interface DeeperParagraph {
  text: string;
  facts: readonly FactId[];
}

/** A small diagram drawn in HTML (components/ui/Diagrams.tsx). */
export type DiagramId = "flow" | "messageKey" | "layers";

export interface Deeper {
  title: string;
  paragraphs: readonly DeeperParagraph[];
  /** Shown after the first paragraph. */
  diagram?: DiagramId;
}

/** A panel is opened for a scene or an experiment. */
export type DeeperId = SceneId | ExperimentId;

export const DEEPER: Record<SceneId, Deeper> = {
  type: {
    title: "What happens after you press Send",
    diagram: "flow",
    paragraphs: [
      {
        text: "Your phone encrypts the message for your friend's phone before it leaves, sends it to WhatsApp's server inside a second encrypted channel, and the server passes it on. Your friend's phone is the only place it is decrypted.",
        facts: ["msg.cipher", "transport.noise", "server.cantRead"],
      },
      {
        text: "On this site the encryption is real: your browser encrypts your words with throwaway keys and decrypts them again in scene 8. It is an educational simulation, not WhatsApp's actual implementation.",
        facts: ["demo.what"],
      },
    ],
  },
  keys: {
    title: "Identity key, signed pre-key, one-time pre-keys",
    paragraphs: [
      {
        text: "When the app is installed, your phone makes three kinds of Curve25519 key pair: a long-term identity key, a medium-term signed pre-key that the identity key signs and that is rotated from time to time, and a queue of one-time pre-keys, each meant to be used once.",
        facts: ["keys.types", "keys.install"],
      },
      {
        text: "At registration it uploads only the public halves to the server. The private halves stay on your phone; the server has no access to them.",
        facts: ["keys.upload", "keys.private"],
      },
      {
        text: "One exception exists: when a business uses Meta's Cloud API, Meta holds that business's private keys, and WhatsApp does not count those chats as end-to-end encrypted. The app shows this in the chat.",
        facts: ["keys.cloudApi"],
      },
      { text: "A linked laptop or tablet has its own separate set of keys.", facts: ["keys.perDevice"] },
    ],
  },
  secret: {
    title: "Setting up a session",
    paragraphs: [
      {
        text: "To message a phone for the first time, your phone fetches that phone's public identity key, signed pre-key and one one-time pre-key from the server. The server hands each one-time pre-key out only once, then deletes it.",
        facts: ["session.fetch"],
      },
      {
        text: "Your phone combines four Diffie-Hellman results into a master secret and derives a root key and chain keys from it. If the one-time pre-keys have run out, setup works with three.",
        facts: ["session.secret", "session.noOtpk"],
      },
      {
        text: "Your friend's phone works out the same secret later, when your first message arrives with the setup details in its header. That is why you can message someone who is offline.",
        facts: ["session.recipient", "session.offline"],
      },
      {
        text: "This handshake follows Signal's X3DH key agreement, and it happens once per pair of devices. Most messages reuse the existing session and skip this step entirely.",
        facts: ["session.x3dh", "session.reuse"],
      },
    ],
  },
  lock: {
    title: "A fresh key for every message",
    diagram: "messageKey",
    paragraphs: [
      {
        text: "Each message gets its own 80-byte message key: 32 bytes for AES-256, 32 for HMAC-SHA256 and 16 for the IV. The message is encrypted with AES-256 in CBC mode and authenticated with HMAC-SHA256.",
        facts: ["msg.key", "msg.cipher"],
      },
      {
        text: "Message keys come from a chain key that steps forward with every message, and each round trip adds a new Diffie-Hellman exchange. The white paper calls these a hash ratchet and a DH ratchet; together they are Signal's Double Ratchet.",
        facts: ["msg.chain", "msg.dh", "msg.doubleRatchet"],
      },
      {
        text: "A used key cannot be rebuilt, so stealing today's keys does not unlock earlier messages.",
        facts: ["msg.fresh", "msg.forwardSecrecy"],
      },
      {
        text: "The ciphertext you see is real: your browser made throwaway AES-256-CBC and HMAC-SHA256 keys and encrypted your words with them. It does not reproduce WhatsApp's key exchange, ratchet or message format.",
        facts: ["demo.what", "demo.blocks"],
      },
    ],
  },
  travel: {
    title: "Two layers of encryption",
    diagram: "layers",
    paragraphs: [
      {
        text: "Between the app and WhatsApp's server everything travels inside a second encrypted channel built with the Noise Protocol Framework: Noise Pipes with Curve25519, AES-GCM and SHA-256.",
        facts: ["transport.noise"],
      },
      {
        text: "That outer layer hides metadata from anyone watching the network. The server opens the outer layer, but the message inside is still end-to-end encrypted.",
        facts: ["transport.metadata"],
      },
      { text: "The towers and cables on screen are illustrative; no real network route is shown.", facts: ["network.path"] },
    ],
  },
  server: {
    title: "What end-to-end encryption hides",
    paragraphs: [
      {
        text: "WhatsApp defines end-to-end encryption as communication that stays encrypted from a device the sender controls to one the recipient controls, with no third party able to read it in between, including WhatsApp and Meta.",
        facts: ["server.cantRead"],
      },
      {
        text: "A server still has to know where to deliver a message, so it knows which account and device it is for. This site does not guess at any other details the server may keep.",
        facts: ["server.label"],
      },
      {
        text: "The Help Center says one tick means the message was sent successfully. Here we show that as the server having it.",
        facts: ["ticks.one", "ticks.one.server"],
      },
      { text: "WhatsApp's server design is not public; the hall on screen is an illustration.", facts: ["server.design"] },
    ],
  },
  offline: {
    title: "Store and forward",
    paragraphs: [
      {
        text: "If your friend's phone is offline, the message waits on the server in encrypted form for up to 30 days while delivery is retried, and is deleted if it still cannot be delivered.",
        facts: ["offline.store"],
      },
      {
        text: "Phones are usually woken by their platform's push service, Google's on Android and Apple's on iPhone, so an app can collect waiting messages. WhatsApp does not document its own use of these.",
        facts: ["offline.push"],
      },
      {
        text: "Until it is delivered to your friend's phone or a linked device, you see one tick.",
        facts: ["ticks.two.off"],
      },
    ],
  },
  delivered: {
    title: "Receipts, retries and duplicates",
    paragraphs: [
      {
        text: "Two ticks mean the message reached your friend's phone or one of their linked devices. Once delivered, it is deleted from the server.",
        facts: ["ticks.two", "delivered.delete"],
      },
      {
        text: "How messaging systems typically make this reliable: the receiving phone sends an acknowledgement, the sending side retries until one arrives, and message IDs let a phone ignore a copy it has already seen. WhatsApp does not document its own version.",
        facts: ["delivered.ack"],
      },
      {
        text: "Messages can also arrive late or out of order without breaking decryption.",
        facts: ["msg.order"],
      },
      {
        text: "In a group, the second tick waits until everyone has received the message.",
        facts: ["ticks.group"],
      },
    ],
  },
  unlock: {
    title: "Verify, then decrypt",
    paragraphs: [
      {
        text: "On the first message, your friend's phone uses its private keys and the setup details in the message to work out the same secret your phone made, then deletes the one-time pre-key that was used.",
        facts: ["session.recipient"],
      },
      {
        text: "It checks the HMAC seal before decrypting. If even one byte had been changed on the way, the message would be rejected.",
        facts: ["unlock.verify"],
      },
      {
        text: "The message key is thrown away after use, which is what keeps earlier messages safe if a phone is ever compromised.",
        facts: ["unlock.discard", "msg.forwardSecrecy"],
      },
      {
        text: "On this site your browser verifies and decrypts the real ciphertext from scene 3, so the words you see are the result of actual decryption.",
        facts: ["demo.what"],
      },
    ],
  },
  read: {
    title: "Read receipts",
    paragraphs: [
      { text: "Two blue ticks mean your friend has read your message.", facts: ["ticks.blue"] },
      {
        text: "If your friend has turned read receipts off, you will not see blue ticks in a one-to-one chat. If you turn yours off, you cannot see other people's either.",
        facts: ["receipts.off"],
      },
      {
        text: "In groups, read receipts are always sent, and blue ticks appear only when everyone has read the message.",
        facts: ["receipts.groups", "ticks.group"],
      },
    ],
  },
  journey: {
    title: "The whole trip, once more",
    paragraphs: [
      {
        text: "Your phone locks the message with a key made for it alone, sends it inside a second encrypted channel, the server holds or forwards it without being able to read it, and only your friend's phone can open it.",
        facts: ["msg.fresh", "transport.noise", "server.cantRead", "session.recipient"],
      },
      {
        text: "Your phone actually makes a separate encrypted copy for each of your friend's devices and each of your own other devices.",
        facts: ["msg.fanout"],
      },
    ],
  },
};
