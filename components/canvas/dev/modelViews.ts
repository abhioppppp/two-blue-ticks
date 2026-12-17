/** Fixed review views per modelled object (ModelReview.tsx). Plain data, so the server page can validate names. */
export type View = { pos: [number, number, number]; target: [number, number, number]; fov: number };

export const MODEL_VIEWS = {
  phone: {
    hero: { pos: [5.2, 7.4, 8.6], target: [0, 0.2, 0.2], fov: 32 },
    edge: { pos: [-3.6, 1.6, 2.4], target: [-1.2, 0.3, -1.3], fov: 30 },
    corner: { pos: [3.2, 1.9, -5.6], target: [0.9, 0.35, -2.5], fov: 26 },
    inside: { pos: [3.4, 6.2, 5.4], target: [0, 0.2, -0.6], fov: 34 },
    pair: { pos: [3.4, 9.6, 12.4], target: [2.2, 0.2, 0], fov: 34 },
  },
  capsule: {
    hero: { pos: [2.0, 2.0, 3.0], target: [0, 0.45, 0], fov: 30 },
    top: { pos: [-0.5, 2.45, 1.8], target: [-0.1, 0.45, 0], fov: 26 },
    open: { pos: [1.6, 1.75, 3.6], target: [0, 0.55, 0], fov: 32 },
    side: { pos: [3.4, 1.6, 0.9], target: [0, 0.45, 0], fov: 26 },
  },
} as const satisfies Record<string, Record<string, View>>;

export type ModelName = keyof typeof MODEL_VIEWS;
