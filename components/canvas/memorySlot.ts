import type { RefObject } from "react";

/**
 * The window of the scene 1 memory card (components/ui/MemoryCard.tsx). The card is HTML; the 3D install moment is
 * drawn into this element's rectangle on the one canvas (components/canvas/scenes/MemoryInset.tsx), so it needs no
 * second WebGL context. `on` is how visible the card is, 0 to 1, written by the card from journey progress.
 */
export const memorySlot: RefObject<HTMLElement | null> & { on: number } = { current: null, on: 0 };
