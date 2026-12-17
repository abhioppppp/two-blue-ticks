import {
  cryptoAvailable,
  effectiveMessage,
  limitMessage,
  open,
  SAMPLE_CIPHERTEXT,
  seal,
  TamperedError,
  toBase64,
} from "@/lib/crypto/demo";
import { INITIAL_MESSAGE, useMessageStore } from "@/stores/message";

/**
 * Message actions. The text only moves between this module, the store and the screen; nothing here stores, logs
 * or sends it. Sealing is async, so a counter drops results that a newer draft has replaced.
 */
let sealRun = 0;
let openRun = 0;

export function setDraft(value: string): void {
  useMessageStore.setState({ draft: limitMessage(value) });
}

/** Seals the current draft (or the default) unless that exact text is already sealed. */
export function ensureSealed(): void {
  const s = useMessageStore.getState();
  const text = effectiveMessage(s.draft);
  if (s.sentText === text && s.sealStatus !== "idle") return;
  const run = ++sealRun;
  openRun++;
  useMessageStore.setState({ sentText: text, sealed: null, cipherB64: null, sealStatus: "sealing", opened: null, openStatus: "idle" });
  if (!cryptoAvailable()) {
    useMessageStore.setState({ cipherB64: SAMPLE_CIPHERTEXT, sealStatus: "sample" });
    return;
  }
  seal(text).then(
    (sealed) => {
      if (run !== sealRun) return;
      useMessageStore.setState({ sealed, cipherB64: toBase64(sealed.ciphertext), sealStatus: "sealed" });
      if (pendingOpen) ensureOpened();
    },
    () => {
      if (run !== sealRun) return;
      useMessageStore.setState({ cipherB64: SAMPLE_CIPHERTEXT, sealStatus: "sample" });
    },
  );
}

let pendingOpen = false;

/** Scene 8: verify the seal, then decrypt. Runs once per sealed message. */
export function ensureOpened(): void {
  const s = useMessageStore.getState();
  if (s.openStatus !== "idle") return;
  if (s.sealStatus === "sealing" || s.sealStatus === "idle") {
    pendingOpen = true;
    return;
  }
  pendingOpen = false;
  if (s.sealStatus === "sample" || !s.sealed) {
    useMessageStore.setState({ opened: s.sentText, openStatus: "sample" });
    return;
  }
  const run = ++openRun;
  useMessageStore.setState({ openStatus: "verifying" });
  open(s.sealed).then(
    (text) => {
      if (run === openRun) useMessageStore.setState({ opened: text, openStatus: "opened" });
    },
    (err: unknown) => {
      if (run === openRun) useMessageStore.setState({ opened: null, openStatus: err instanceof TamperedError ? "rejected" : "sample" });
    },
  );
}

/** Scene 6 switch: on = online now; off = stays offline until late in the scene (DECISIONS.md D-67). */
export function setOnline(online: boolean): void {
  useMessageStore.setState({ override: online });
}

/** Replay: back to an empty draft and the scripted story. */
export function resetMessage(): void {
  sealRun++;
  openRun++;
  pendingOpen = false;
  useMessageStore.setState({ ...INITIAL_MESSAGE });
}
