import type { ExperimentId } from "@/config/experiments";
import type { Deeper } from "./deeper";
import type { FactId } from "./facts";

/**
 * "Try to break it": the four experiments on the overview miniature. Each step is one plain sentence of 20 words or
 * fewer (like the captions), shown while that part plays. `facts` lists what the steps rely on.
 */
export interface Experiment {
  /** Button label, and the name in "Next: …". */
  name: string;
  headline: string;
  /** In order. Network: in the order of NET_STEPS (lib/experiments/status.ts). */
  steps: readonly string[];
  facts: readonly FactId[];
  deeper: Deeper;
}

export const EXPERIMENTS_HEADING = "Try to break it";

export const EXPERIMENTS: Record<ExperimentId, Experiment> = {
  network: {
    name: "Cut the network",
    headline: "Cut the network.",
    steps: [
      "On its way to the server. Cut the network before it gets there.",
      "Cut. That copy never arrived, but your phone still has the locked message.",
      "No connection, so the clock stays. Your phone keeps trying.",
      "Back online. Your phone sends the same locked message again.",
      "Through. One tick: the server has it, still locked.",
      "It got there first. Send again, and cut the network sooner.",
    ],
    facts: ["ticks.clock", "exp.network", "ticks.one"],
    deeper: {
      title: "When the connection drops",
      paragraphs: [
        { text: "A clock means the message has not been sent yet, often because of the connection.", facts: ["ticks.clock"] },
        {
          text: "Messaging apps keep an unsent message on the phone and send it again once they can. WhatsApp does not document its own retry timing, so the count on screen is illustrative.",
          facts: ["exp.network"],
        },
        {
          text: "The message was locked on your phone before it was sent, so a copy lost on the way stays unreadable to anyone who finds it.",
          facts: ["msg.cipher", "server.cantRead"],
        },
      ],
    },
  },
  photo: {
    name: "Send a photo",
    headline: "Send a photo.",
    steps: [
      "Your photo is on your phone. For now, only you can see it.",
      "Your phone locks the photo with brand-new keys made just for this file.",
      "The locked file goes to a separate file store, which has no key to it.",
      "Then a normal locked message carries the keys, a hash and the file's address.",
      "Your friend's phone fetches the locked file and checks its hash and seal.",
      "The keys from the message unlock it. Only the two phones see the photo.",
    ],
    facts: ["exp.media", "exp.media.open"],
    deeper: {
      title: "How a photo travels",
      paragraphs: [
        {
          text: "Your phone encrypts the photo with a new random AES-256 key in CBC mode, adds an HMAC-SHA256 seal, and uploads the encrypted file to a blob store.",
          facts: ["exp.media"],
        },
        {
          text: "It then sends your friend an ordinary end-to-end encrypted message carrying those keys, a SHA-256 hash of the encrypted file and a pointer to it.",
          facts: ["exp.media"],
        },
        {
          text: "Your friend's phone decrypts the message, downloads the file, checks the hash and the seal, and only then decrypts the photo.",
          facts: ["exp.media.open"],
        },
        { text: "The file store on screen is an illustration; WhatsApp's storage design is not public.", facts: ["server.design"] },
      ],
    },
  },
  group: {
    name: "Send to a group",
    headline: "Send to a group.",
    steps: [
      "A group with three friends. The first message needs a one-time setup.",
      "Your phone sends each member a Sender Key, locked separately for each one.",
      "Now your message is locked just once, with that Sender Key.",
      "The server copies that one locked message to every member. One of them is offline.",
      "Two ticks only once everyone has it. The last copy waited on the shelf.",
      "Each phone opens its copy with your Sender Key.",
    ],
    facts: ["exp.group", "ticks.group"],
    deeper: {
      title: "Sender Keys and server fan-out",
      paragraphs: [
        {
          text: "The first time you message a group, your phone makes a Sender Key and sends it to each member's device over your one-to-one encrypted sessions.",
          facts: ["exp.group"],
        },
        {
          text: "After that, each message is encrypted once with the Sender Key, and the server delivers that single copy to every member.",
          facts: ["exp.group"],
        },
        { text: "When someone leaves the group, every member clears their Sender Key and starts again.", facts: ["exp.group.leave"] },
        {
          text: "In a group, the second tick waits until everyone has received the message, and blue ticks wait until everyone has read it.",
          facts: ["ticks.group"],
        },
      ],
    },
  },
  laptop: {
    name: "Add a laptop",
    headline: "Add a laptop.",
    steps: [
      "You and your friend each have a linked laptop, with keys of its own.",
      "Your phone locks a separate copy for every other device, each with its own key.",
      "All three copies go through the server, which can read none of them.",
      "Two ticks as soon as one of your friend's devices has it.",
      "Each device opens only its own copy, with its own keys.",
    ],
    facts: ["exp.devices", "msg.fanout", "ticks.two"],
    deeper: {
      title: "Every device has its own keys",
      paragraphs: [
        { text: "A linked laptop or tablet has its own keys; it does not borrow your phone's.", facts: ["keys.perDevice", "exp.devices"] },
        {
          text: "Your phone encrypts a separate copy for each of your friend's devices and for each of your own other devices, and the server delivers each one.",
          facts: ["msg.fanout"],
        },
        { text: "Two ticks appear once the message reaches your friend's phone or any of their linked devices.", facts: ["ticks.two"] },
      ],
    },
  },
};

/** Words on the experiment card and the 3D labels. */
export const EXPERIMENT_UI = {
  listLabel: "Experiments",
  back: "Back to the overview",
  ofTotal: (i: number, n: number) => `${i} of ${n}`,
  cut: "Cut the network",
  reconnect: "Reconnect",
  sendAgain: "Send again",
  retries: (n: number) => (n === 1 ? "1 retry" : `${n} retries`),
  illustrative: "illustrative",
  networkDown: "Network cut",
  pause: "Pause",
  play: "Play",
  replay: "Replay",
  next: (name: string) => `Next: ${name}`,
  stepLabel: (i: number, n: number) => `Step ${i} of ${n}`,
  places: {
    yourPhone: "Your phone",
    friendPhone: "Your friend",
    member2: "Friend 2",
    member3: "Friend 3",
    fileStore: "File store",
    server: "Server",
    yourLaptop: "Your laptop",
    friendLaptop: "Friend's laptop",
    friendPhoneLong: "Friend's phone",
  },
} as const;
