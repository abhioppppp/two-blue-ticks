import type { Ticks, Who } from "@/lib/state/machine";

/** Interface words. Plain, sentence case, named for what the visitor sees. */
export const WHO_LABEL = "Who can read it?";

export const WHO_TEXT: Record<Who, string> = {
  you: "You",
  nobody: "Nobody in between",
  both: "You and your friend",
};

export const TICK_TEXT: Record<Ticks, string> = {
  none: "Not sent yet",
  clock: "Sending",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
};

export const UI = {
  skip: "Skip to the overview",
  goDeeper: "Go deeper",
  close: "Close",
  sources: "Sources",
  simplified: "Simplified here",
  composerLabel: "Your message",
  send: "Send",
  sentNote: "Sent. Scroll to follow it.",
  onlineLabel: "Your friend is online now",
  onlineOff: "Offline: the capsule waits on the server's shelf until their phone wakes up.",
  onlineOn: "Online: the capsule goes straight on to their phone.",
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
} as const;

/** Words drawn on the 3D phone screens (an original chat interface, lib/three/screenArt.ts). */
export const SCREEN_TEXT = {
  time: "10:08",
  yourChat: "Your friend",
  friendChat: "You",
  input: "Message",
} as const;

/** Labels in the 3D view that are not place names. `keyStore` relies on facts keys.upload and keys.private. */
export const SCENE_LABELS = {
  keyStore: "Server: public keys only",
} as const;
