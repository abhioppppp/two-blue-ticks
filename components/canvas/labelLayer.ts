import type { RefObject } from "react";

/**
 * The one DOM layer that every drei `Html` label portals into (set by CanvasHost before the engine loads).
 * Without a fixed target, `Html` follows R3F's event connection, which changes just after mount; it then remounts
 * into a new, empty React root and the label disappears (and React logs an unmount-during-render error).
 */
export const labelLayer: RefObject<HTMLElement | null> = { current: null };
