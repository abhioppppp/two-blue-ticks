import type { SceneId } from "@/config/journey";
import type { FactId } from "./facts";

/**
 * One headline and one plain sentence (20 words or fewer) per scene, plus what the 3D scene shows, in words, for
 * screen readers and for the no-WebGL version. `facts` lists the claims the caption relies on.
 */
export interface Caption {
  /** Short name for the route map, scene jumps and the overview. */
  name: string;
  headline: string;
  sentence: string;
  describe: string;
  facts: readonly FactId[];
}

export const CAPTIONS: Record<SceneId, Caption> = {
  type: {
    name: "Type",
    headline: "Send a message. Then follow it.",
    sentence: "Type anything and press Send. We'll ride along from your phone to a friend's and back.",
    describe: "A phone lies on a sunlit table. As you type, your words are printed on an amber slip on its screen.",
    facts: [],
  },
  keys: {
    name: "Keys",
    headline: "Your phone made its own keys.",
    sentence: "It did this when you installed the app. The private halves never leave your phone.",
    describe:
      "A flashback in cooler light. Inside the phone, grey key pairs split apart. The public halves fly off to the server; the private halves drop into a drawer inside the phone.",
    facts: ["keys.install", "keys.upload", "keys.private"],
  },
  secret: {
    name: "Secret",
    headline: "Your phone works out a secret first.",
    sentence: "It uses your friend's public pieces from the server. Their phone works out the same secret later.",
    describe:
      "Pulled back over the whole table: two pale public pieces travel from the server to your phone, and four pieces lock together into a secret shape above it. An empty outline of the same shape waits above your friend's phone.",
    facts: ["session.fetch", "session.secret", "session.recipient"],
  },
  lock: {
    name: "Lock",
    headline: "Locked before it leaves your phone.",
    sentence: "A brand-new key seals your words. Below is your message, really scrambled.",
    describe:
      "A new key drops into the latch. Two violet halves close around the amber slip, and its letters turn into violet ciphertext.",
    facts: ["msg.fresh", "msg.cipher", "demo.what"],
  },
  travel: {
    name: "Travel",
    headline: "It travels inside a second lock.",
    sentence: "Over Wi-Fi or mobile signal, then fibre, wrapped in a tunnel that only the server can open.",
    describe:
      "A clear outer shell closes around the violet capsule. It rises out of your phone, passes over a cell tower and runs through a fibre conduit to a data hall.",
    facts: ["transport.noise", "transport.metadata", "network.path"],
  },
  server: {
    name: "Server",
    headline: "The server can't read it.",
    sentence: "It reads the delivery label, not the words inside. One tick: the server has your message.",
    describe:
      "In an open-roofed hall the outer shell opens. A scanner reads the capsule's delivery label, To: your friend's phone, but shows only scrambled text for the contents. One tick appears.",
    facts: ["server.cantRead", "server.label", "ticks.one.server"],
  },
  offline: {
    name: "Waiting",
    headline: "Friend offline? The capsule waits.",
    sentence: "Still locked, for up to 30 days. A notification nudges their phone to come and collect it.",
    describe:
      "The capsule moves to a shelf in the hall. A small notification card flies to your friend's phone, which wakes up. Then the capsule leaves the shelf.",
    facts: ["offline.store", "offline.push"],
  },
  delivered: {
    name: "Delivered",
    headline: "It arrived. The second tick says so.",
    sentence: "Your friend's phone sends a receipt back, and the server deletes its waiting copy.",
    describe:
      "The capsule lands in your friend's phone. A hollow blue ring races back along the route to your phone, the second tick appears, and the copy on the server fades away.",
    facts: ["ticks.two", "delivered.delete"],
  },
  unlock: {
    name: "Unlock",
    headline: "Only your friend's phone can open it.",
    sentence: "Its private key never left that phone. It checks the seal, then your words come back.",
    describe:
      "Inside your friend's phone the outline of the secret fills in, a key turns, the violet halves fall apart, and the amber slip rises with your words on it.",
    facts: ["session.recipient", "unlock.verify", "keys.private"],
  },
  read: {
    name: "Read",
    headline: "Opened. Two blue ticks.",
    sentence: "Your friend reads it, and their phone sends one more receipt home.",
    describe: "Your friend's chat opens. A filled blue pulse travels back to your phone, and its ticks turn blue.",
    facts: ["ticks.blue"],
  },
  journey: {
    name: "Overview",
    headline: "All of that, every time you press Send.",
    sentence: "Tap any stop on the model to watch it again. Then try to break it.",
    describe:
      "The whole route as a miniature in afternoon light: your phone, the cell tower, the fibre, the data hall and your friend's phone, each labelled. Four experiments follow: cut the network, send a photo, send to a group, add a laptop.",
    facts: [],
  },
};

/** Shown on screen in scene 1 so the flashback is unmistakable. */
export const FLASHBACK_LABEL = "Earlier, when you installed the app";

export const SERVER_ILLUSTRATION_NOTE = "Illustration. WhatsApp's real server design is not public.";

export const PRIVACY_NOTE = "Your message stays in this browser tab. It is never sent, saved or logged.";

export const DISCLAIMER = "Independent educational project. Not affiliated with, endorsed by or sponsored by WhatsApp or Meta.";
