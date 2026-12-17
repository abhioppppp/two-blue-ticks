import { create } from "zustand";
import type { SealedMessage } from "@/lib/crypto/demo";
import type { OnlineOverride } from "@/lib/state/machine";

/**
 * The visitor's message. Memory only: this store is never persisted, logged, put in a URL or sent anywhere
 * (DECISIONS.md D-05). It is rendered as plain text (React text nodes and canvas text), never as HTML.
 */
export type SealStatus = "idle" | "sealing" | "sealed" | "sample";
export type OpenStatus = "idle" | "verifying" | "opened" | "rejected" | "sample";

export interface MessageStore {
  /** What is in the input box now. */
  draft: string;
  /** The text that was sealed (the draft, or the default if the box was empty). */
  sentText: string | null;
  sealed: SealedMessage | null;
  cipherB64: string | null;
  sealStatus: SealStatus;
  /** Scene 8: the result of verify-then-decrypt. */
  opened: string | null;
  openStatus: OpenStatus;
  /** Scene 6 switch. null = the scripted story (offline, then online); true = online now. */
  override: OnlineOverride;
}

export const INITIAL_MESSAGE: MessageStore = {
  draft: "",
  sentText: null,
  sealed: null,
  cipherB64: null,
  sealStatus: "idle",
  opened: null,
  openStatus: "idle",
  override: null,
};

export const useMessageStore = create<MessageStore>()(() => ({ ...INITIAL_MESSAGE }));
