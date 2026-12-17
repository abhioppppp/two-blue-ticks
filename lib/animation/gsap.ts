"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

/**
 * GSAP setup, once per client (pattern from the portfolio). Import gsap and ScrollTrigger from here so registration
 * always runs first. `lagSmoothing(0)`: Lenis and R3F are stepped from the ticker and must see real elapsed time;
 * the engine clamps its own deltas instead.
 */
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  gsap.ticker.lagSmoothing(0);
}

export { gsap, ScrollTrigger, useGSAP };
