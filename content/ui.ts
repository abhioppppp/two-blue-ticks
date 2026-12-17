import type { Ticks, Who } from "@/lib/state/machine";

/** Interface words. Plain, sentence case, named for what the visitor sees. */
export const WHO_LABEL = "Who can read it?";

export const WHO_TEXT: Record<Who, string> = {
  you: "You",
  nobody: "Nobody in between",
  both: "You and your friend",
};

/** The group experiment's last state. */
export const WHO_GROUP = "You and the group";

export const TICK_TEXT: Record<Ticks, string> = {
  none: "Not sent yet",
  clock: "Sending",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
};

export const UI = {
  skip: "Skip to the overview",
  skipShort: "Skip",
  goDeeper: "Go deeper",
  close: "Close",
  sources: "Sources",
  simplified: "Notes on accuracy",
  composerLabel: "Your message",
  send: "Send",
  sentNote: "Sent. Scroll to follow it.",
  onlineLabel: "Your friend is online",
  onlineOff: "Offline: the capsule waits on the server's shelf until their phone wakes up.",
  onlineOn: "Online: the capsule goes straight on to their phone.",
  onlineWoke: "Their phone woke up, so the capsule goes on to it.",
  sealWaiting: "Your friend's phone will check the seal first.",
  sealChecking: "Checking the seal…",
  sealOk: "Seal checked: nothing was changed. Decrypted in this tab:",
  sealSample: "Sample shown: this browser could not run the encryption.",
  sealRejected: "Rejected: this capsule was changed, so it was not opened.",
  cipherHeading: "Your message, encrypted in this tab",
  replay: "Replay from the start",
  copyLink: "Copy the site link",
  linkCopied: "Link copied",
  endHeading: "You followed one message.",
  endBody: "Locked on your phone, carried by a server that couldn't read it, opened only on your friend's phone.",
  madeBy: "Made by",
  engineUnsupported: "This device can't show the 3D view. The story still works: keep scrolling.",
  engineError: "The 3D view couldn't start.",
  retry: "Try the 3D view again",
  loading: "Setting up the 3D view…",
} as const;

/** Sound and Settings in the top bar (components/ui/Settings.tsx). */
export const SETTINGS = {
  sound: "Sound",
  soundOn: "Sound on",
  soundOff: "Sound off",
  open: "Settings",
  heading: "Settings",
  quality: "Picture quality",
  qualityNow: "now",
  qualityOptions: {
    auto: "Automatic",
    high: "High",
    medium: "Medium",
    low: "Low",
    illustrated: "Illustrations, no 3D",
  },
  qualityNote: "Automatic starts from your device and adjusts to how smoothly it runs.",
  tierNames: { high: "High", medium: "Medium", low: "Low" },
  motion: "Motion",
  motionOptions: {
    system: "Match this device",
    reduce: "Reduce motion",
    full: "Full motion",
  },
  motionNote: "Reduced motion swaps camera moves for quick fades between still views.",
  saved: "Saved in this browser: these three settings only, never your message.",
  close: "Close settings",
} as const;

/** Words drawn on the 3D phone screens (an original chat interface, lib/three/screenArt.ts). */
export const SCREEN_TEXT = {
  time: "10:08",
  yourChat: "Your friend",
  friendChat: "You",
  input: "Message",
} as const;

/** Names of the places on the model, in the 3D view and in the illustrations. */
export const PLACE_NAMES = {
  you: "Your phone",
  friend: "Your friend's phone",
  router: "Wi-Fi router",
  tower: "Cell tower",
  fibre: "Fibre",
  hall: "Data hall",
  shelf: "Waiting shelf",
} as const;

/** The illustrated version (no 3D): words drawn in the pictures. */
export const ILLUSTRATION = {
  note: "Illustrated version",
  /** When the device can't show 3D (the full sentence, UI.engineUnsupported, is read to screen readers). */
  noteNo3d: "Illustrated version: no 3D on this device",
  keysUp: "Public halves",
  keysUpNote: "go to the server",
  keysStay: "Private halves stay in this phone",
  notification: "New message",
} as const;

/** Labels in the 3D view that are not place names. `keyStore` relies on facts keys.upload and keys.private. */
export const SCENE_LABELS = {
  keyStore: "Server: public keys only",
} as const;

/** Words in the Go deeper diagrams (components/ui/Diagrams.tsx). */
export const DIAGRAMS = {
  flow: {
    you: "Your phone",
    server: "Server",
    friend: "Your friend's phone",
    words: "Your words",
    locked: "Locked",
    stillLocked: "Still locked",
    serverNote: "It reads only the delivery label.",
    receipts: "Receipts travel back to your phone",
    ticks: { sent: "Sent", delivered: "Delivered", read: "Read" },
    caption: "Locked on your phone, carried locked, opened only on your friend's phone.",
  },
  messageKey: {
    title: "One message key: 80 bytes",
    parts: [
      { name: "AES-256 key", bytes: 32 },
      { name: "HMAC-SHA256 key", bytes: 32 },
      { name: "IV", bytes: 16 },
    ],
    caption: "Made for one message, then thrown away.",
  },
  layers: {
    outer: "Outer layer: the Noise channel",
    outerNote: "Between your phone and the server. The server opens it.",
    inner: "Inner layer: the end-to-end lock",
    innerNote: "Only your friend's phone can open it.",
    caption: "Two locks, one inside the other. The server only ever opens the outer one.",
  },
} as const;

/** The status mark under each Go deeper paragraph. */
export const CLAIM_STATUS = {
  documented: "Documented by WhatsApp",
  simplified: "Simplified",
  general: "General practice, not documented by WhatsApp",
  site: "About this site's own code",
} as const;
